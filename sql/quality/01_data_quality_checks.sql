SELECT
  COUNT(*) AS rows_actuales_visibles
FROM `PROJECT_ID.DATASET_ID.TABLE_MATRIZ_RIESGOS_AGRUPADA`
WHERE es_ultimo_mes_visible_actual = 1
  AND mostrar_en_visuales = 1;

SELECT
  COUNT(*) AS riesgos_sin_nombre
FROM `PROJECT_ID.DATASET_ID.TABLE_MATRIZ_RIESGOS_AGRUPADA`
WHERE es_ultimo_mes_visible_actual = 1
  AND mostrar_en_visuales = 1
  AND (riesgo IS NULL OR TRIM(riesgo) = '');

SELECT
  COUNT(*) AS plantas_vacias
FROM `PROJECT_ID.DATASET_ID.TABLE_MATRIZ_RIESGOS_AGRUPADA`
WHERE es_ultimo_mes_visible_actual = 1
  AND mostrar_en_visuales = 1
  AND (Plantas IS NULL OR TRIM(Plantas) = '');

SELECT
  nivel_de_riesgo,
  COUNT(*) AS rows
FROM `PROJECT_ID.DATASET_ID.TABLE_MATRIZ_RIESGOS_AGRUPADA`
GROUP BY nivel_de_riesgo
ORDER BY rows DESC;

SELECT
  MIN(avg_avance_real_ajustado) AS min_avance,
  MAX(avg_avance_real_ajustado) AS max_avance,
  MIN(avg_plan_relativo_anio) AS min_plan,
  MAX(avg_plan_relativo_anio) AS max_plan
FROM `PROJECT_ID.DATASET_ID.TABLE_MATRIZ_RIESGOS_AGRUPADA`
WHERE es_ultimo_mes_visible_actual = 1;
