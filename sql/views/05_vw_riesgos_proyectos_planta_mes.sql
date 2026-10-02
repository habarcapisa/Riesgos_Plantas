-- Silver normalizada por entidad operativa/mes.
-- Explota Plantas, conserva unidad_negocio y clasificacion, y agrega la
-- jerarquia:
-- unidad_negocio -> licencia_establecimiento -> unidad_operativa
-- -> entidad_operativa_id -> clasificacion.

CREATE OR REPLACE VIEW `psa-intreg-aad.riesgos_plantas_silver.vw_riesgos_proyectos_planta_mes`
OPTIONS (
  description = 'Vista Silver normalizada por entidad operativa, mes, unidad_negocio y clasificacion funcional.'
)
AS
WITH src AS (
  SELECT *
  FROM `psa-intreg-aad.riesgos_plantas_bronze.vw_src_proyectos_estrategicos_agrupados`
  WHERE mostrar_en_visuales = 1
),

exploded AS (
  SELECT
    src.*,
    TRIM(planta_alias_item) AS planta_alias
  FROM src,
  UNNEST(SPLIT(IFNULL(Plantas, ''), ',')) AS planta_alias_item
),

alias_operativa AS (
  SELECT
    alias_origen_norm,
    unidad_operativa,
    entidad_operativa_id,
    plant_id,
    mantener_nombre_origen,
    MIN(IFNULL(prioridad_match, 100)) AS prioridad_match
  FROM `psa-intreg-aad.riesgos_plantas_silver.dim_entidad_operativa_alias`
  WHERE activo = TRUE
    AND LOWER(TRIM(fuente_origen)) = 'riesgos_proyectos'
  GROUP BY
    alias_origen_norm,
    unidad_operativa,
    entidad_operativa_id,
    plant_id,
    mantener_nombre_origen
),

homologado AS (
  SELECT
    e.*,

    ao.entidad_operativa_id,
    eo.entidad_operativa_nombre,
    eo.tipo_entidad_operativa,
    COALESCE(eo.unidad_operativa, ao.unidad_operativa) AS unidad_operativa,
    eo.licencia_sanitaria,
    eo.establecimiento,
    eo.licencia_establecimiento,

    CASE
      WHEN COALESCE(eo.entidad_operativa_id, ao.entidad_operativa_id) IN ('AISSA', 'CALLE_7') THEN 'Farma'
      WHEN COALESCE(eo.entidad_operativa_id, ao.entidad_operativa_id) = 'WACO' THEN 'Electrolit'
      ELSE COALESCE(eo.unidad_negocio, e.unidad_negocio)
    END AS unidad_negocio_modelo,

    COALESCE(eo.plant_id, ao.plant_id) AS plant_id,
    COALESCE(eo.planta_homologada, p.planta) AS planta_homologada,

    CASE
      WHEN COALESCE(eo.unidad_operativa, ao.unidad_operativa) = 'PLANTAS'
        THEN COALESCE(eo.planta_homologada, p.planta, eo.entidad_operativa_nombre, e.planta_alias)
      ELSE COALESCE(eo.entidad_operativa_nombre, e.planta_alias)
    END AS planta,

    COALESCE(eo.marco_sanitario, p.marco_sanitario) AS marco_sanitario,
    COALESCE(eo.complejidad_operativa, p.complejidad_operativa) AS complejidad_operativa,
    IFNULL(ao.mantener_nombre_origen, FALSE) AS mantener_nombre_origen

  FROM exploded e
  LEFT JOIN alias_operativa ao
    ON `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(e.planta_alias) = ao.alias_origen_norm
  LEFT JOIN `psa-intreg-aad.riesgos_plantas_silver.dim_entidad_operativa` eo
    ON ao.entidad_operativa_id = eo.entidad_operativa_id
   AND eo.activo = TRUE
  LEFT JOIN `psa-intreg-aad.riesgos_plantas_silver.dim_planta` p
    ON COALESCE(eo.plant_id, ao.plant_id) = p.plant_id
   AND p.activo = TRUE
),

detallado AS (
  SELECT
    h.*,
    ARRAY(
      SELECT AS STRUCT d.*
      FROM UNNEST(IFNULL(h.proyectos_detalle, [])) AS d
      WHERE d.planta IS NULL
         OR `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(d.planta)
          = `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(h.planta_alias)
      ORDER BY d.nombre_proyecto, d.id_proyecto, d.tarea
      LIMIT 100
    ) AS proyectos_detalle_planta
  FROM homologado h
)

SELECT
  TO_HEX(SHA256(CONCAT(
    IFNULL(CAST(num_riesgo AS STRING), ''),
    '|',
    IFNULL(riesgo, ''),
    '|',
    IFNULL(CAST(fecha_mes AS STRING), ''),
    '|',
    IFNULL(entidad_operativa_id, IFNULL(plant_id, IFNULL(planta_alias, ''))),
    '|',
    IFNULL(unidad_negocio_modelo, ''),
    '|',
    IFNULL(licencia_establecimiento, ''),
    '|',
    IFNULL(unidad_operativa, ''),
    '|',
    IFNULL(clasificacion, '')
  ))) AS risk_plant_month_id,

  riesgo,
  num_riesgo,
  riesgo_ordenado,

  fecha_mes,
  anio_plp,
  mes,

  unidad_negocio_modelo AS unidad_negocio,
  clasificacion,

  licencia_sanitaria,
  establecimiento,
  licencia_establecimiento,
  unidad_operativa,
  entidad_operativa_id,
  entidad_operativa_nombre,
  tipo_entidad_operativa,

  planta_alias,
  plant_id,
  planta_homologada,
  planta,

  marco_sanitario,
  complejidad_operativa,

  nivel_de_riesgo AS nivel_de_riesgo_raw,

  CASE
    WHEN LOWER(TRIM(nivel_de_riesgo)) IN ('critico', 'crÃ­tico') THEN 'CrÃ­tico'
    WHEN LOWER(TRIM(nivel_de_riesgo)) = 'mayor' THEN 'Mayor'
    WHEN LOWER(TRIM(nivel_de_riesgo)) = 'menor' THEN 'Menor'
    ELSE 'Sin clasificar'
  END AS nivel_de_riesgo_norm,

  CASE
    WHEN LOWER(TRIM(nivel_de_riesgo)) IN ('critico', 'crÃ­tico') THEN 5
    WHEN LOWER(TRIM(nivel_de_riesgo)) = 'mayor' THEN 3
    WHEN LOWER(TRIM(nivel_de_riesgo)) = 'menor' THEN 1
    ELSE 0
  END AS peso_criticidad,

  tipo_de_proyecto,
  tipo_de_proyecto_final,
  clasificacion_de_proyecto,

  COALESCE(avg_avance_real_ajustado, avg_avance_real_final) AS avance_real,
  avg_plan_relativo_anio AS plan_esperado,
  COALESCE(avg_avance_real_ajustado, avg_avance_real_final) - avg_plan_relativo_anio AS gap_vs_plan,

  avg_avance_real_final,
  avg_avance_real_ajustado,
  avg_plan_relativo_anio,
  avg_ponderado_avance,

  total_proyectos,
  proyectos_completados,
  proyectos_atrasados,
  proyectos_sin_proyecto,
  proyectos_en_tiempo,

  fecha_inicio_del_riesgo,
  fecha_objetivo_final,
  fecha_cuartil_real,
  lunes_mas_cercano_antes_del_7_habil,
  fecha_liberacion_visual,

  estatus_riesgo,
  es_muestra_cuartil,
  mostrar_en_visuales,
  es_ultimo_mes_visible_actual,
  ultimo_con_resultado_riesgo,

  nombres_proyecto,
  ids_proyecto,
  plantas_array,
  proyectos_detalle_planta AS proyectos_detalle,

  CASE
    WHEN entidad_operativa_id IS NULL THEN TRUE
    ELSE FALSE
  END AS requiere_homologacion_planta

FROM detallado
WHERE planta_alias IS NOT NULL
  AND TRIM(planta_alias) <> '';
