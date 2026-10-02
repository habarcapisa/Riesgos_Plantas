-- Vista semántica futura para el mapa ejecutivo fijo por planta.
-- No sustituye la matriz operativa. Combina catálogo fijo de plantas,
-- riesgos visibles del corte actual y eventos detonadores.

CREATE OR REPLACE VIEW `PROJECT_ID.DATASET_ID.vw_matriz_riesgos_mapa_ejecutivo` AS
WITH plant_catalog AS (
  SELECT
    plant_id,
    plant_name,
    marco_sanitario,
    complexity_band,
    x_position,
    y_position,
    revenue_size,
    bubble_size,
    display_order,
    is_active
  FROM `PROJECT_ID.DATASET_ID.dim_matriz_riesgos_plantas_posicion`
  WHERE is_active = TRUE
),
risks_by_plant AS (
  SELECT
    TRIM(planta) AS plant_name,
    COUNTIF(nivel_de_riesgo_norm = 'Mayor') AS active_major_risk_count,
    COUNTIF(nivel_de_riesgo_norm = 'Crítico') AS active_critical_risk_count,
    COUNTIF(LOWER(tipo_de_proyecto_final) LIKE '%contenci%') AS containment_risk_count,
    COUNTIF(LOWER(tipo_de_proyecto_final) LIKE '%remediaci%') AS remediation_risk_count,
    ARRAY_AGG(
      STRUCT(
        riesgo_ordenado,
        riesgo,
        nivel_de_riesgo_norm,
        tipo_de_proyecto_final,
        proyectos_atrasados,
        proyectos_sin_proyecto,
        accion_sugerida
      )
      ORDER BY score_prioridad DESC
      LIMIT 5
    ) AS explaining_risks
  FROM `PROJECT_ID.DATASET_ID.vw_matriz_riesgos_actual`,
  UNNEST(SPLIT(Plantas, ',')) AS planta
  GROUP BY plant_name
),
trigger_events AS (
  SELECT
    plant_name,
    COUNTIF(is_active = TRUE) AS trigger_event_count,
    MAX(trigger_weight) AS max_trigger_weight,
    COUNTIF(event_type = 'RAM') > 0 AS has_ram,
    COUNTIF(event_type = 'SRAM') > 0 AS has_sram,
    COUNTIF(event_type = 'FALSIFICADO') > 0 AS has_falsificado,
    COUNTIF(event_type = 'CCILE') > 0 AS has_ccile,
    COUNTIF(event_type = 'QUEJA_CRITICA_CALIDAD') > 0 AS has_active_complaint,
    COUNTIF(event_type = 'CASO_CRISIS') > 0 AS has_active_crisis_case,
    COUNTIF(event_type = 'CASO_CRISIS' AND trigger_weight >= 0.90) > 0 AS has_high_crisis_case
  FROM `PROJECT_ID.DATASET_ID.TABLE_EVENTOS_DETONADORES`
  GROUP BY plant_name
),
joined AS (
  SELECT
    c.*,
    COALESCE(r.active_major_risk_count, 0) AS active_major_risk_count,
    COALESCE(r.active_critical_risk_count, 0) AS active_critical_risk_count,
    COALESCE(r.containment_risk_count, 0) AS containment_risk_count,
    COALESCE(r.remediation_risk_count, 0) AS remediation_risk_count,
    COALESCE(e.trigger_event_count, 0) AS trigger_event_count,
    COALESCE(e.max_trigger_weight, 0) AS max_trigger_weight,
    COALESCE(e.has_ram, FALSE) AS has_ram,
    COALESCE(e.has_sram, FALSE) AS has_sram,
    COALESCE(e.has_falsificado, FALSE) AS has_falsificado,
    COALESCE(e.has_ccile, FALSE) AS has_ccile,
    COALESCE(e.has_active_complaint, FALSE) AS has_active_complaint,
    COALESCE(e.has_active_crisis_case, FALSE) AS has_active_crisis_case,
    COALESCE(e.has_high_crisis_case, FALSE) AS has_high_crisis_case,
    r.explaining_risks
  FROM plant_catalog c
  LEFT JOIN risks_by_plant r
    ON LOWER(TRIM(c.plant_name)) = LOWER(TRIM(r.plant_name))
  LEFT JOIN trigger_events e
    ON LOWER(TRIM(c.plant_name)) = LOWER(TRIM(e.plant_name))
)
SELECT
  *,
  active_major_risk_count > 0 AS has_active_major_containment_or_remediation_risk,
  active_critical_risk_count > 0 AS has_active_critical_containment_or_remediation_risk,
  trigger_event_count > 0 AS has_active_trigger_event,
  CASE
    WHEN active_major_risk_count = 0
      AND active_critical_risk_count = 0
      AND trigger_event_count = 0 THEN 'green'
    WHEN active_critical_risk_count > 0 AND trigger_event_count > 0 THEN 'red_on'
    WHEN has_ram OR has_sram OR has_falsificado OR max_trigger_weight >= 1 OR has_high_crisis_case THEN 'red_on'
    WHEN active_major_risk_count > 0 AND trigger_event_count > 0 THEN 'yellow_on'
    WHEN active_critical_risk_count > 0 THEN 'red'
    WHEN active_major_risk_count > 0 THEN 'yellow'
    WHEN trigger_event_count > 0 THEN 'yellow_on'
    ELSE 'gray'
  END AS calculated_state
FROM joined;
