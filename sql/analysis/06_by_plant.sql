WITH exploded AS (
  SELECT
    TRIM(planta) AS planta,
    nivel_de_riesgo_norm,
    peso_nivel_riesgo,
    avg_avance_real_ajustado,
    gap_vs_plan,
    total_proyectos,
    proyectos_atrasados,
    proyectos_sin_proyecto,
    exposicion_residual,
    score_prioridad
  FROM `PROJECT_ID.DATASET_ID.vw_matriz_riesgos_actual`,
  UNNEST(SPLIT(COALESCE(Plantas, 'Sin planta'), ',')) AS planta
)
SELECT
  planta,
  COUNT(*) AS total_riesgos,
  COUNTIF(nivel_de_riesgo_norm = 'Crítico') AS riesgos_criticos,
  COUNTIF(gap_vs_plan < 0) AS riesgos_fuera_de_plan,
  SUM(total_proyectos) AS total_proyectos,
  SUM(proyectos_atrasados) AS proyectos_atrasados,
  SUM(proyectos_sin_proyecto) AS proyectos_sin_proyecto,
  AVG(avg_avance_real_ajustado) AS avance_promedio,
  AVG(gap_vs_plan) AS gap_promedio,
  SUM(exposicion_residual) AS exposicion_residual_total,
  SUM(score_prioridad) AS score_prioridad_total
FROM exploded
GROUP BY planta
ORDER BY score_prioridad_total DESC;
