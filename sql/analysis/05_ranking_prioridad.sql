SELECT
  riesgo_ordenado,
  num_riesgo,
  riesgo,
  Plantas,
  unidad_negocio,
  indicador_calidad,
  nivel_de_riesgo_norm,
  tipo_de_proyecto_final,
  clasificacion_de_proyecto,
  avg_avance_real_ajustado,
  avg_plan_relativo_anio,
  gap_vs_plan,
  total_proyectos,
  proyectos_atrasados,
  proyectos_sin_proyecto,
  fecha_objetivo_final,
  exposicion_residual,
  score_prioridad,
  accion_sugerida,
  semaforo_riesgo
FROM `PROJECT_ID.DATASET_ID.vw_matriz_riesgos_actual`
ORDER BY score_prioridad DESC
LIMIT 50;
