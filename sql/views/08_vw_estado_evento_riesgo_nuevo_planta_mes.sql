-- Foco por riesgo nuevo para el Monitor de Riesgos en Plantas.
-- Granularidad oficial: entidad_operativa/mes/unidad_negocio/clasificacion.
-- Regla:
--   riesgo nuevo = DATE(fecha_inicio_del_riesgo) > DATE '2026-01-31'.
--   SRAM queda como contexto, no como disparador principal del foco.

CREATE OR REPLACE VIEW `psa-intreg-aad.riesgos_plantas_gold.vw_estado_evento_riesgo_nuevo_planta_mes`
OPTIONS (
  description = 'Vista Gold que calcula foco por riesgos nuevos posteriores al 31/01/2026, separado por entidad operativa, unidad_negocio y clasificacion.'
)
AS
WITH base AS (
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
    riesgo,
    riesgo_ordenado,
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
    END AS peso_nivel_riesgo_limpio,
    tipo_de_proyecto,
    tipo_de_proyecto_final,
    clasificacion_de_proyecto,
    estatus_riesgo,
    fecha_inicio_del_riesgo,
    avance_real,
    plan_esperado,
    gap_vs_plan,
    total_proyectos,
    proyectos_atrasados,
    proyectos_sin_proyecto,
    nombres_proyecto,
    DATE(fecha_inicio_del_riesgo) AS fecha_inicio_riesgo_date
  FROM `psa-intreg-aad.riesgos_plantas_silver.vw_riesgos_proyectos_planta_mes`
  WHERE entidad_operativa_id IS NOT NULL
    AND mostrar_en_visuales = 1
    AND es_ultimo_mes_visible_actual = 1
    AND fecha_inicio_del_riesgo IS NOT NULL
),

riesgos_nuevos AS (
  SELECT *
  FROM base
  WHERE fecha_inicio_riesgo_date > DATE '2026-01-31'
),

agregado AS (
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
    COUNT(DISTINCT COALESCE(riesgo_ordenado, riesgo)) AS total_riesgos_nuevos,
    COUNT(DISTINCT IF(peso_nivel_riesgo_limpio = 3, COALESCE(riesgo_ordenado, riesgo), NULL)) AS total_riesgos_nuevos_criticos,
    COUNT(DISTINCT IF(peso_nivel_riesgo_limpio = 2, COALESCE(riesgo_ordenado, riesgo), NULL)) AS total_riesgos_nuevos_mayores,
    COUNT(DISTINCT IF(peso_nivel_riesgo_limpio = 1, COALESCE(riesgo_ordenado, riesgo), NULL)) AS total_riesgos_nuevos_menores,
    COUNT(DISTINCT IF(peso_nivel_riesgo_limpio = 0, COALESCE(riesgo_ordenado, riesgo), NULL)) AS total_riesgos_nuevos_sin_nivel,
    MAX(peso_nivel_riesgo_limpio) AS max_peso_riesgo_nuevo,
    MAX(fecha_inicio_riesgo_date) AS fecha_ultimo_riesgo_nuevo,
    ARRAY_AGG(
      STRUCT(
        riesgo,
        riesgo_ordenado,
        nivel_riesgo_limpio AS nivel_de_riesgo,
        tipo_de_proyecto,
        tipo_de_proyecto_final,
        clasificacion_de_proyecto,
        estatus_riesgo,
        fecha_inicio_riesgo_date,
        avance_real,
        plan_esperado,
        gap_vs_plan,
        total_proyectos,
        proyectos_atrasados,
        proyectos_sin_proyecto,
        nombres_proyecto
      )
      ORDER BY
        fecha_inicio_riesgo_date DESC,
        peso_nivel_riesgo_limpio DESC,
        riesgo_ordenado
      LIMIT 5
    ) AS riesgos_nuevos_relevantes
  FROM riesgos_nuevos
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
)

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
  total_riesgos_nuevos,
  total_riesgos_nuevos_criticos,
  total_riesgos_nuevos_mayores,
  total_riesgos_nuevos_menores,
  total_riesgos_nuevos_sin_nivel,
  fecha_ultimo_riesgo_nuevo,
  CASE
    WHEN max_peso_riesgo_nuevo = 3 THEN 'Critico'
    WHEN max_peso_riesgo_nuevo = 2 THEN 'Mayor'
    WHEN max_peso_riesgo_nuevo = 1 THEN 'Menor'
    ELSE 'Sin clasificar'
  END AS nivel_riesgo_nuevo_dominante,
  total_riesgos_nuevos > 0 AS existe_riesgo_nuevo,
  total_riesgos_nuevos > 0 AS foco_prendido,
  CASE
    WHEN total_riesgos_nuevos_criticos > 0 THEN 'red_on'
    ELSE 'yellow_on'
  END AS evento_color,
  riesgos_nuevos_relevantes,
  CASE
    WHEN total_riesgos_nuevos_criticos > 0 THEN 'Riesgo nuevo critico detectado. Requiere revision prioritaria.'
    WHEN total_riesgos_nuevos_mayores > 0 THEN 'Riesgo nuevo mayor detectado. Requiere seguimiento.'
    WHEN total_riesgos_nuevos_menores > 0 THEN 'Riesgo nuevo menor detectado. Mantener seguimiento.'
    WHEN total_riesgos_nuevos_sin_nivel > 0 THEN 'Riesgo nuevo sin nivel asignado; requiere clasificacion.'
    ELSE 'Riesgo nuevo detectado.'
  END AS motivo_evento
FROM agregado;
