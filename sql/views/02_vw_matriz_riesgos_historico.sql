CREATE OR REPLACE VIEW `PROJECT_ID.DATASET_ID.vw_matriz_riesgos_historico` AS
WITH base AS (
  SELECT *
  FROM `PROJECT_ID.DATASET_ID.TABLE_MATRIZ_RIESGOS_AGRUPADA`
  WHERE mostrar_en_visuales = 1
),
normalized AS (
  SELECT
    *,
    CASE
      WHEN LOWER(TRIM(nivel_de_riesgo)) IN ('critico', 'crítico') THEN 'Crítico'
      WHEN LOWER(TRIM(nivel_de_riesgo)) = 'mayor' THEN 'Mayor'
      WHEN LOWER(TRIM(nivel_de_riesgo)) = 'menor' THEN 'Menor'
      ELSE 'Sin clasificar'
    END AS nivel_de_riesgo_norm
  FROM base
),
metrics AS (
  SELECT
    *,
    CASE
      WHEN nivel_de_riesgo_norm = 'Crítico' THEN 5
      WHEN nivel_de_riesgo_norm = 'Mayor' THEN 3
      WHEN nivel_de_riesgo_norm = 'Menor' THEN 1
      ELSE 0
    END AS peso_nivel_riesgo,
    SAFE_DIVIDE(proyectos_atrasados, total_proyectos) AS tasa_atraso,
    SAFE_DIVIDE(proyectos_completados, total_proyectos) AS tasa_completado,
    SAFE_DIVIDE(proyectos_sin_proyecto, total_proyectos) AS tasa_sin_proyecto,
    SAFE_DIVIDE(proyectos_en_tiempo, total_proyectos) AS tasa_en_tiempo,
    avg_avance_real_ajustado - avg_plan_relativo_anio AS gap_vs_plan
  FROM normalized
)
SELECT
  *,
  peso_nivel_riesgo * (1 - COALESCE(avg_avance_real_ajustado, 0)) AS exposicion_residual,
  peso_nivel_riesgo
    * (1 - COALESCE(avg_avance_real_ajustado, 0))
    * (1 + COALESCE(tasa_atraso, 0))
    * (1 + COALESCE(tasa_sin_proyecto, 0)) AS score_prioridad
FROM metrics;
