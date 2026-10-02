-- Bronze agregado reconstruido dentro de psa-intreg-aad.
-- Mantiene el nombre legacy consumido por Silver, pero ya no depende de
-- psa-intreg-aad.torre_de_control.vw_proyectos_estrategicos_agrupados_ogb.
-- Nueva granularidad: riesgo, mes, unidad_negocio y clasificacion funcional.

CREATE OR REPLACE VIEW `psa-intreg-aad.riesgos_plantas_bronze.vw_src_proyectos_estrategicos_agrupados`
OPTIONS (
  description = 'Vista Bronze agregada de riesgos/proyectos reconstruida desde Bronze detalle, con clasificacion funcional y detalles de proyecto.'
)
AS
WITH base AS (
  SELECT *
  FROM `psa-intreg-aad.riesgos_plantas_bronze.vw_src_proyectos_estrategicos_detalle`
),

catalogo_riesgos AS (
  SELECT
    riesgo,
    MIN(anio_plp) AS primer_anio_riesgo
  FROM base
  WHERE riesgo IS NOT NULL
  GROUP BY riesgo
),

riesgos_numerados AS (
  SELECT
    riesgo,
    DENSE_RANK() OVER (
      ORDER BY primer_anio_riesgo, riesgo
    ) AS num_riesgo
  FROM catalogo_riesgos
),

base_con_riesgo AS (
  SELECT
    b.*,
    rn.num_riesgo,
    CONCAT('R ', CAST(rn.num_riesgo AS STRING)) AS riesgo_ordenado
  FROM base b
  LEFT JOIN riesgos_numerados rn
    ON b.riesgo = rn.riesgo
),

riesgo_agregado AS (
  SELECT
    riesgo,
    anio_plp,
    fecha_mes,
    mes,
    meta_adicional,
    fecha_inicio_del_riesgo,
    indicador_calidad,
    unidad_negocio,
    clasificacion,

    STRING_AGG(DISTINCT planta, ', ' ORDER BY planta) AS Plantas,
    ARRAY_AGG(DISTINCT planta IGNORE NULLS ORDER BY planta) AS plantas_array,
    ARRAY_AGG(DISTINCT nombre_proyecto IGNORE NULLS ORDER BY nombre_proyecto LIMIT 50) AS nombres_proyecto,
    ARRAY_AGG(DISTINCT id_proyecto IGNORE NULLS ORDER BY id_proyecto LIMIT 100) AS ids_proyecto,
    ARRAY_AGG(
      STRUCT(
        id_proyecto,
        nombre_proyecto,
        tarea,
        planta,
        estatus,
        avance_real_final,
        plan_relativo_anio,
        avance_real_ajustado,
        fecha_objetivo_final,
        tipo_de_proyecto,
        clasificacion,
        clasificacion_de_proyecto,
        nivel_de_riesgo
      )
      ORDER BY planta, nombre_proyecto, id_proyecto, tarea
      LIMIT 200
    ) AS proyectos_detalle,

    MIN(num_riesgo) AS num_riesgo,
    ANY_VALUE(riesgo_ordenado) AS riesgo_ordenado,

    CASE
      WHEN COUNT(DISTINCT planta) > 0
       AND COUNT(DISTINCT planta) =
           COUNT(DISTINCT IF(LOWER(TRIM(tipo_de_proyecto)) = 'remediación', planta, NULL))
      THEN 'Remediación'
      ELSE 'Contención'
    END AS tipo_de_proyecto,

    CASE
      WHEN COUNTIF(LOWER(TRIM(clasificacion_de_proyecto)) = 'inversión') > 0 THEN 'inversión'
      ELSE 'Operativo'
    END AS clasificacion_de_proyecto,

    CASE
      MAX(
        CASE
          WHEN LOWER(TRIM(nivel_de_riesgo)) IN ('critico', 'crítico') THEN 3
          WHEN LOWER(TRIM(nivel_de_riesgo)) = 'mayor' THEN 2
          WHEN LOWER(TRIM(nivel_de_riesgo)) = 'menor' THEN 1
          ELSE 0
        END
      )
      WHEN 3 THEN 'Critico'
      WHEN 2 THEN 'Mayor'
      WHEN 1 THEN 'Menor'
      ELSE NULL
    END AS nivel_de_riesgo,

    AVG(avance_real_final) AS avg_avance_real_final,
    AVG(plan_relativo_anio) AS avg_plan_relativo_anio,
    AVG(avance_real_ajustado) AS avg_avance_real_ajustado,

    SAFE_DIVIDE(
      SUM(avance_real_ajustado * plan_relativo_anio),
      SUM(plan_relativo_anio)
    ) AS avg_ponderado_avance,

    COUNT(DISTINCT id_proyecto) AS total_proyectos,
    COUNT(DISTINCT IF(estatus = 'Completado', id_proyecto, NULL)) AS proyectos_completados,
    COUNT(DISTINCT IF(estatus = 'Atrasado', id_proyecto, NULL)) AS proyectos_atrasados,
    COUNT(DISTINCT IF(estatus = 'Sin Proyecto', id_proyecto, NULL)) AS proyectos_sin_proyecto,
    COUNT(DISTINCT IF(estatus = 'En Tiempo', id_proyecto, NULL)) AS proyectos_en_tiempo,

    MIN(fecha_objetivo_final) AS fecha_objetivo_final,
    MAX(fecha_cuartil_real) AS fecha_cuartil_real,
    MIN(lunes_mas_cercano_antes_del_7_habil) AS lunes_mas_cercano_antes_del_7_habil

  FROM base_con_riesgo
  GROUP BY
    riesgo,
    anio_plp,
    fecha_mes,
    mes,
    meta_adicional,
    fecha_inicio_del_riesgo,
    indicador_calidad,
    unidad_negocio,
    clasificacion
),

calendario_meses AS (
  SELECT
    fecha_mes,
    MIN(lunes_mas_cercano_antes_del_7_habil) AS lunes_mas_cercano_antes_del_7_habil
  FROM base
  GROUP BY fecha_mes
),

riesgo_con_liberacion AS (
  SELECT
    r.*,
    cal_sig.lunes_mas_cercano_antes_del_7_habil AS fecha_liberacion_visual
  FROM riesgo_agregado r
  LEFT JOIN calendario_meses cal_sig
    ON cal_sig.fecha_mes = DATE_ADD(r.fecha_mes, INTERVAL 1 MONTH)
),

estatus AS (
  SELECT
    *,

    CASE
      WHEN proyectos_completados = total_proyectos THEN 'Completado'
      WHEN proyectos_sin_proyecto = total_proyectos THEN 'Sin Proyecto'
      WHEN proyectos_atrasados = total_proyectos THEN 'Atrasado'
      WHEN proyectos_atrasados >= 1 AND proyectos_sin_proyecto >= 1 THEN 'Atrasado'
      WHEN proyectos_sin_proyecto >= 1 THEN 'Atrasado'
      WHEN SAFE_DIVIDE(avg_avance_real_ajustado, avg_plan_relativo_anio) >= 0.85 THEN 'En Tiempo'
      WHEN SAFE_DIVIDE(avg_avance_real_ajustado, avg_plan_relativo_anio) < 0.85 THEN 'Atrasado'
      WHEN fecha_objetivo_final < LAST_DAY(fecha_mes) THEN 'Atrasado'
      ELSE 'Sin Proyecto'
    END AS estatus_riesgo,

    CASE
      WHEN DATE_TRUNC(fecha_mes, MONTH) =
           MAX(DATE_TRUNC(fecha_mes, MONTH)) OVER (
             PARTITION BY riesgo, anio_plp, clasificacion,
               CASE
                 WHEN EXTRACT(MONTH FROM fecha_mes) BETWEEN 1 AND 3 THEN 'Q1'
                 WHEN EXTRACT(MONTH FROM fecha_mes) BETWEEN 4 AND 6 THEN 'Q2'
                 WHEN EXTRACT(MONTH FROM fecha_mes) BETWEEN 7 AND 9 THEN 'Q3'
                 WHEN EXTRACT(MONTH FROM fecha_mes) BETWEEN 10 AND 12 THEN 'Q4'
               END
           )
      THEN 1
      ELSE 0
    END AS es_muestra_cuartil,

    CASE
      WHEN CURRENT_DATE() >= fecha_liberacion_visual THEN 1
      ELSE 0
    END AS mostrar_en_visuales,

    CASE
      WHEN anio_plp = EXTRACT(YEAR FROM CURRENT_DATE())
       AND CURRENT_DATE() >= fecha_liberacion_visual
       AND fecha_mes = MAX(
         IF(
           anio_plp = EXTRACT(YEAR FROM CURRENT_DATE())
           AND CURRENT_DATE() >= fecha_liberacion_visual,
           fecha_mes,
           NULL
         )
       ) OVER ()
      THEN 1
      ELSE NULL
    END AS es_ultimo_mes_visible_actual,

    CASE
      WHEN fecha_mes = MAX(
        IF(CURRENT_DATE() >= fecha_liberacion_visual, fecha_mes, NULL)
      ) OVER (PARTITION BY riesgo, anio_plp, clasificacion)
      THEN 1
      ELSE 0
    END AS ultimo_con_resultado_riesgo

  FROM riesgo_con_liberacion
)

SELECT
  *,
  CASE
    WHEN estatus_riesgo = 'Sin Proyecto' THEN 'Sin Proyecto'
    ELSE tipo_de_proyecto
  END AS tipo_de_proyecto_final
FROM estatus;
