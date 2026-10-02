-- Gold base por entidad_operativa/mes/unidad_negocio/clasificacion.
-- Calcula color base apagado solo con el nivel de riesgo de la categoria.
-- Avance, plan y proyectos permanecen como contexto operativo, no como color.

CREATE OR REPLACE VIEW `psa-intreg-aad.riesgos_plantas_gold.vw_estado_base_planta_mes`
OPTIONS (
  description = 'Vista Gold de estado base por entidad operativa, mes, unidad_negocio y clasificacion funcional. El color base depende solo del nivel de riesgo.'
)
AS
WITH rows_base AS (
  SELECT
    r.*,
    CASE
      WHEN UPPER(`psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(IFNULL(nivel_de_riesgo_raw, ''))) = 'CRITICO' THEN 'Critico'
      WHEN UPPER(`psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(IFNULL(nivel_de_riesgo_raw, ''))) = 'MAYOR' THEN 'Mayor'
      WHEN UPPER(`psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(IFNULL(nivel_de_riesgo_raw, ''))) = 'MENOR' THEN 'Menor'
      ELSE 'Sin clasificar'
    END AS nivel_riesgo_limpio,
    CASE
      WHEN UPPER(`psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(IFNULL(nivel_de_riesgo_raw, ''))) = 'CRITICO' THEN 3
      WHEN UPPER(`psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(IFNULL(nivel_de_riesgo_raw, ''))) = 'MAYOR' THEN 2
      WHEN UPPER(`psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(IFNULL(nivel_de_riesgo_raw, ''))) = 'MENOR' THEN 1
      ELSE 0
    END AS peso_nivel_riesgo_limpio
  FROM `psa-intreg-aad.riesgos_plantas_silver.vw_riesgos_proyectos_planta_mes` AS r
  WHERE entidad_operativa_id IS NOT NULL
),

base AS (
  SELECT
    unidad_negocio,
    licencia_sanitaria,
    establecimiento,
    licencia_establecimiento,
    unidad_operativa,
    entidad_operativa_id,
    entidad_operativa_nombre,
    tipo_entidad_operativa,
    plant_id,
    planta_homologada,
    planta,
    marco_sanitario,
    complejidad_operativa,
    fecha_mes,
    clasificacion,

    COUNT(DISTINCT IF(riesgo IS NOT NULL, riesgo, NULL)) AS total_riesgos,
    COUNT(DISTINCT IF(peso_nivel_riesgo_limpio = 3, riesgo, NULL)) AS riesgos_criticos,
    COUNT(DISTINCT IF(peso_nivel_riesgo_limpio = 2, riesgo, NULL)) AS riesgos_mayores,
    COUNT(DISTINCT IF(peso_nivel_riesgo_limpio = 1, riesgo, NULL)) AS riesgos_menores,
    COUNT(DISTINCT IF(peso_nivel_riesgo_limpio = 0, riesgo, NULL)) AS riesgos_sin_nivel,

    SUM(IFNULL(total_proyectos, 0)) AS total_proyectos,
    SUM(IFNULL(proyectos_completados, 0)) AS proyectos_completados,
    SUM(IFNULL(proyectos_atrasados, 0)) AS proyectos_atrasados,
    SUM(IFNULL(proyectos_sin_proyecto, 0)) AS proyectos_sin_proyecto,
    SUM(IFNULL(proyectos_en_tiempo, 0)) AS proyectos_en_tiempo,

    AVG(avance_real) AS avance_real,
    AVG(plan_esperado) AS avance_plan,
    AVG(gap_vs_plan) AS diferencia_vs_plan,
    AVG(avance_real) AS avance_real_promedio,
    AVG(plan_esperado) AS plan_promedio,
    AVG(gap_vs_plan) AS gap_promedio,

    IF(
      COUNT(DISTINCT IF(riesgo IS NOT NULL, riesgo, NULL)) = 0,
      0,
      MAX(peso_nivel_riesgo_limpio)
    ) AS max_peso_nivel_riesgo,
    IF(
      COUNT(DISTINCT IF(riesgo IS NOT NULL, riesgo, NULL)) = 0,
      0,
      MAX(peso_nivel_riesgo_limpio)
    ) AS max_peso_criticidad,
    CASE
      WHEN COUNT(DISTINCT IF(riesgo IS NOT NULL, riesgo, NULL)) = 0 THEN 'Sin clasificar'
      WHEN MAX(peso_nivel_riesgo_limpio) = 3 THEN 'Critico'
      WHEN MAX(peso_nivel_riesgo_limpio) = 2 THEN 'Mayor'
      WHEN MAX(peso_nivel_riesgo_limpio) = 1 THEN 'Menor'
      ELSE 'Sin clasificar'
    END AS nivel_riesgo_dominante,
    COUNTIF(requiere_homologacion_planta) AS registros_sin_homologar
  FROM rows_base
  GROUP BY
    unidad_negocio,
    licencia_sanitaria,
    establecimiento,
    licencia_establecimiento,
    unidad_operativa,
    entidad_operativa_id,
    entidad_operativa_nombre,
    tipo_entidad_operativa,
    plant_id,
    planta_homologada,
    planta,
    marco_sanitario,
    complejidad_operativa,
    fecha_mes,
    clasificacion
),

detalles AS (
  SELECT
    unidad_negocio,
    licencia_sanitaria,
    establecimiento,
    licencia_establecimiento,
    unidad_operativa,
    entidad_operativa_id,
    entidad_operativa_nombre,
    tipo_entidad_operativa,
    plant_id,
    planta_homologada,
    planta,
    marco_sanitario,
    complejidad_operativa,
    fecha_mes,
    clasificacion,
    ARRAY_AGG(
      STRUCT(
        riesgo,
        riesgo_ordenado,
        nivel_riesgo_limpio AS nivel_de_riesgo,
        tipo_de_proyecto,
        tipo_de_proyecto_final,
        clasificacion_de_proyecto,
        estatus_riesgo,
        avance_real,
        plan_esperado,
        gap_vs_plan,
        total_proyectos,
        proyectos_atrasados,
        proyectos_sin_proyecto,
        nombres_proyecto
      )
      ORDER BY
        peso_nivel_riesgo_limpio DESC,
        proyectos_sin_proyecto DESC,
        proyectos_atrasados DESC,
        gap_vs_plan ASC,
        riesgo_ordenado
      LIMIT 10
    ) AS riesgos_relevantes,
    ARRAY_CONCAT_AGG(proyectos_detalle LIMIT 200) AS proyectos_detalle
  FROM rows_base
  GROUP BY
    unidad_negocio,
    licencia_sanitaria,
    establecimiento,
    licencia_establecimiento,
    unidad_operativa,
    entidad_operativa_id,
    entidad_operativa_nombre,
    tipo_entidad_operativa,
    plant_id,
    planta_homologada,
    planta,
    marco_sanitario,
    complejidad_operativa,
    fecha_mes,
    clasificacion
),

clasificado AS (
  SELECT
    b.*,

    CASE
      WHEN total_riesgos IS NULL OR total_riesgos = 0 THEN 'gray'
      WHEN riesgos_criticos > 0 THEN 'red'
      WHEN riesgos_mayores > 0 THEN 'yellow'
      WHEN riesgos_menores > 0 THEN 'green'
      WHEN riesgos_sin_nivel > 0 THEN 'gray'
      ELSE 'gray'
    END AS base_color,

    CASE
      WHEN total_riesgos IS NULL OR total_riesgos = 0 THEN 'Sin riesgos registrados en el corte actual.'
      WHEN riesgos_criticos > 0 THEN 'Riesgo critico vigente.'
      WHEN riesgos_mayores > 0 THEN 'Riesgo mayor bajo seguimiento.'
      WHEN riesgos_menores > 0 THEN 'Riesgo menor registrado.'
      WHEN riesgos_sin_nivel > 0 THEN 'Riesgo sin nivel asignado; requiere clasificacion para seguimiento.'
      ELSE 'Sin riesgos registrados en el corte actual.'
    END AS base_reason,

    (
      riesgos_criticos * 100
      + riesgos_mayores * 60
      + riesgos_menores * 20
      + riesgos_sin_nivel * 30
    ) AS base_attention_score

  FROM base b
)

SELECT
  c.*,
  d.riesgos_relevantes,
  d.proyectos_detalle
FROM clasificado c
LEFT JOIN detalles d
  ON c.entidad_operativa_id = d.entidad_operativa_id
 AND c.fecha_mes = d.fecha_mes
 AND IFNULL(c.unidad_negocio, '') = IFNULL(d.unidad_negocio, '')
 AND IFNULL(c.clasificacion, '') = IFNULL(d.clasificacion, '');
