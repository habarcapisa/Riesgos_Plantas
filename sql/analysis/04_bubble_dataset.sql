SELECT
  riesgo_ordenado AS label,
  num_riesgo,
  riesgo,
  Plantas,
  nivel_de_riesgo_norm,
  peso_nivel_riesgo AS x_severidad,
  gap_vs_plan AS y_gap_vs_plan,
  total_proyectos AS bubble_size,
  semaforo_riesgo,
  estatus_riesgo,
  avg_avance_real_ajustado,
  avg_plan_relativo_anio,
  proyectos_atrasados,
  proyectos_sin_proyecto,
  fecha_objetivo_final,
  accion_sugerida,
  score_prioridad
FROM `PROJECT_ID.DATASET_ID.vw_matriz_riesgos_actual`
WHERE riesgo IS NOT NULL
ORDER BY peso_nivel_riesgo DESC, gap_vs_plan ASC;
