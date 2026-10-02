-- Estado final por entidad_operativa/mes/unidad_negocio/clasificacion.
-- Conserva SRAM como contexto por planta/mes, pero el estado prendido
-- depende exclusivamente de riesgos nuevos de la misma entidad y clasificacion.

CREATE OR REPLACE VIEW `psa-intreg-aad.riesgos_plantas_gold.vw_estado_final_planta_mes`
OPTIONS (
  description = 'Vista Gold que combina estado base por nivel de riesgo con foco por riesgo nuevo, separado por entidad operativa, unidad_negocio y clasificacion. SRAM permanece como contexto.'
)
AS
WITH base AS (
  SELECT *
  FROM `psa-intreg-aad.riesgos_plantas_gold.vw_estado_base_planta_mes`
),

riesgo_nuevo AS (
  SELECT *
  FROM `psa-intreg-aad.riesgos_plantas_gold.vw_estado_evento_riesgo_nuevo_planta_mes`
),

sram_contexto AS (
  SELECT *
  FROM `psa-intreg-aad.riesgos_plantas_gold.vw_estado_evento_sram_planta_mes`
)

SELECT
  b.unidad_negocio,
  b.licencia_sanitaria,
  b.establecimiento,
  b.licencia_establecimiento,
  b.unidad_operativa,
  b.entidad_operativa_id,
  b.entidad_operativa_nombre,
  b.tipo_entidad_operativa,
  b.plant_id,
  b.planta_homologada,
  b.planta,
  b.marco_sanitario,
  b.complejidad_operativa,
  b.fecha_mes,
  b.clasificacion,

  b.total_riesgos,
  b.riesgos_criticos,
  b.riesgos_mayores,
  b.riesgos_menores,
  b.riesgos_sin_nivel,
  b.max_peso_nivel_riesgo,
  b.nivel_riesgo_dominante,

  b.total_proyectos,
  b.proyectos_completados,
  b.proyectos_atrasados,
  b.proyectos_sin_proyecto,
  b.proyectos_en_tiempo,

  b.avance_real,
  b.avance_plan,
  b.diferencia_vs_plan,
  b.avance_real_promedio,
  b.plan_promedio,
  b.gap_promedio,

  b.base_color,
  b.base_reason,
  b.base_attention_score,

  IFNULL(rn.foco_prendido, FALSE) AS foco_prendido,
  rn.evento_color,

  IFNULL(s.total_sram, 0) AS total_sram,
  IFNULL(s.total_sram_validas, 0) AS total_sram_validas,
  s.max_severidad_s,
  s.max_factor_cluster_f,
  s.max_nrt_evento,
  s.eventos_relevantes,
  s.motivo_evento AS motivo_evento_sram,

  IFNULL(rn.total_riesgos_nuevos, 0) AS total_riesgos_nuevos,
  IFNULL(rn.total_riesgos_nuevos_criticos, 0) AS total_riesgos_nuevos_criticos,
  IFNULL(rn.total_riesgos_nuevos_mayores, 0) AS total_riesgos_nuevos_mayores,
  IFNULL(rn.total_riesgos_nuevos_menores, 0) AS total_riesgos_nuevos_menores,
  IFNULL(rn.total_riesgos_nuevos_sin_nivel, 0) AS total_riesgos_nuevos_sin_nivel,
  rn.fecha_ultimo_riesgo_nuevo,
  rn.nivel_riesgo_nuevo_dominante,
  IFNULL(rn.riesgos_nuevos_relevantes, []) AS riesgos_nuevos_relevantes,
  IFNULL(rn.motivo_evento, 'Sin riesgos nuevos detectados en la categoria.') AS motivo_evento,

  CASE
    WHEN IFNULL(rn.foco_prendido, FALSE) = FALSE THEN IFNULL(b.base_color, 'gray')
    WHEN IFNULL(rn.total_riesgos_nuevos_criticos, 0) > 0 THEN 'red_on'
    WHEN b.base_color = 'red' THEN 'red_on'
    ELSE 'yellow_on'
  END AS estado_final,

  CASE
    WHEN IFNULL(rn.foco_prendido, FALSE) = FALSE THEN b.base_reason
    WHEN IFNULL(rn.total_riesgos_nuevos_criticos, 0) > 0
      THEN CONCAT(b.base_reason, ' Riesgo nuevo critico detectado.')
    WHEN IFNULL(rn.total_riesgos_nuevos_sin_nivel, 0) > 0
      AND IFNULL(rn.total_riesgos_nuevos_mayores, 0) = 0
      AND IFNULL(rn.total_riesgos_nuevos_menores, 0) = 0
      THEN CONCAT(b.base_reason, ' Riesgo nuevo sin nivel asignado; requiere clasificacion.')
    ELSE CONCAT(b.base_reason, ' Riesgo nuevo detectado.')
  END AS motivo_color_final,

  CASE
    WHEN IFNULL(rn.foco_prendido, FALSE) = TRUE AND IFNULL(rn.total_riesgos_nuevos_criticos, 0) > 0
      THEN 'Revision prioritaria por riesgo nuevo critico.'
    WHEN IFNULL(rn.foco_prendido, FALSE) = TRUE AND b.base_color = 'red'
      THEN 'Revision prioritaria por riesgo nuevo sobre condicion critica.'
    WHEN IFNULL(rn.foco_prendido, FALSE) = TRUE AND IFNULL(rn.total_riesgos_nuevos_sin_nivel, 0) > 0
      AND IFNULL(rn.total_riesgos_nuevos_mayores, 0) = 0
      AND IFNULL(rn.total_riesgos_nuevos_menores, 0) = 0
      THEN 'Clasificar el riesgo nuevo y definir seguimiento.'
    WHEN IFNULL(rn.foco_prendido, FALSE) = TRUE
      THEN 'Revisar riesgo nuevo y confirmar seguimiento.'
    WHEN b.base_color = 'red'
      THEN 'Revisar riesgos criticos vigentes.'
    WHEN b.base_color = 'yellow'
      THEN 'Mantener seguimiento de riesgo mayor.'
    WHEN b.base_color = 'green'
      THEN 'Monitoreo ordinario.'
    WHEN IFNULL(b.riesgos_sin_nivel, 0) > 0
      THEN 'Clasificar riesgo sin nivel asignado.'
    ELSE 'Validar datos de la entidad.'
  END AS accion_sugerida,

  b.riesgos_relevantes,
  b.proyectos_detalle,

  b.base_attention_score
    + CASE
        WHEN IFNULL(rn.total_riesgos_nuevos_criticos, 0) > 0 THEN 140
        WHEN IFNULL(rn.total_riesgos_nuevos_mayores, 0) > 0 THEN 90
        WHEN IFNULL(rn.total_riesgos_nuevos_menores, 0) > 0 THEN 50
        WHEN IFNULL(rn.total_riesgos_nuevos_sin_nivel, 0) > 0 THEN 70
        WHEN IFNULL(rn.foco_prendido, FALSE) THEN 50
        ELSE 0
      END AS nivel_atencion_final

FROM base b
LEFT JOIN riesgo_nuevo rn
  ON b.entidad_operativa_id = rn.entidad_operativa_id
 AND b.fecha_mes = rn.fecha_mes
 AND IFNULL(b.unidad_negocio, '') = IFNULL(rn.unidad_negocio, '')
 AND IFNULL(b.clasificacion, '') = IFNULL(rn.clasificacion, '')
LEFT JOIN sram_contexto s
  ON b.plant_id = s.plant_id
 AND b.fecha_mes = s.fecha_mes;
