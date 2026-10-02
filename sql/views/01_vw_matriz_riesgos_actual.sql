CREATE OR REPLACE VIEW `PROJECT_ID.DATASET_ID.vw_matriz_riesgos_actual` AS
WITH base AS (
  SELECT
    riesgo,
    anio_plp,
    fecha_mes,
    mes,
    meta_adicional,
    fecha_inicio_del_riesgo,
    indicador_calidad,
    unidad_negocio,
    Plantas,
    num_riesgo,
    riesgo_ordenado,
    tipo_de_proyecto,
    clasificacion_de_proyecto,
    nivel_de_riesgo,
    avg_avance_real_final,
    avg_plan_relativo_anio,
    avg_avance_real_ajustado,
    avg_ponderado_avance,
    total_proyectos,
    proyectos_completados,
    proyectos_atrasados,
    proyectos_sin_proyecto,
    proyectos_en_tiempo,
    fecha_objetivo_final,
    fecha_cuartil_real,
    lunes_mas_cercano_antes_del_7_habil,
    fecha_liberacion_visual,
    estatus_riesgo,
    es_muestra_cuartil,
    mostrar_en_visuales,
    es_ultimo_mes_visible_actual,
    ultimo_con_resultado_riesgo,
    tipo_de_proyecto_final
  FROM `PROJECT_ID.DATASET_ID.TABLE_MATRIZ_RIESGOS_AGRUPADA`
  WHERE es_ultimo_mes_visible_actual = 1
    AND mostrar_en_visuales = 1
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
    * (1 + COALESCE(tasa_sin_proyecto, 0)) AS score_prioridad,
  CASE
    WHEN nivel_de_riesgo_norm = 'Crítico' AND proyectos_sin_proyecto > 0 THEN 'Asignar ruta de mitigación'
    WHEN nivel_de_riesgo_norm = 'Crítico' AND gap_vs_plan <= -0.15 THEN 'Escalar a dirección'
    WHEN proyectos_atrasados > 0 AND gap_vs_plan < 0 THEN 'Solicitar plan de recuperación'
    WHEN fecha_objetivo_final < CURRENT_DATE() AND COALESCE(avg_avance_real_ajustado, 0) < 1 THEN 'Revisar vencimiento'
    WHEN COALESCE(avg_avance_real_ajustado, 0) >= 1 THEN 'Validar cierre documental'
    ELSE 'Monitorear'
  END AS accion_sugerida,
  CASE
    WHEN nivel_de_riesgo_norm = 'Crítico' AND proyectos_sin_proyecto > 0 THEN 'Rojo'
    WHEN nivel_de_riesgo_norm = 'Crítico' AND gap_vs_plan <= -0.15 THEN 'Rojo'
    WHEN proyectos_atrasados > 0 AND gap_vs_plan < 0 THEN 'Amarillo'
    WHEN gap_vs_plan >= 0 THEN 'Verde'
    ELSE 'Gris'
  END AS semaforo_riesgo
FROM metrics;
