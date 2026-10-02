-- Validaciones para el dashboard real del Monitor de Riesgos en Plantas.
-- Fuente esperada:
-- psa-intreg-aad.riesgos_plantas_gold.vw_mapa_burbujas_plantas_actual

-- 1. Conteo total de filas.
SELECT
  COUNT(1) AS total_filas
FROM `psa-intreg-aad.riesgos_plantas_gold.vw_mapa_burbujas_plantas_actual`;

-- 2. Conteo por estado final.
SELECT
  COALESCE(estado_final, 'gray') AS estado_final,
  COUNT(1) AS plantas,
  SUM(COALESCE(margen_mensual, 0)) AS margen_mensual_total
FROM `psa-intreg-aad.riesgos_plantas_gold.vw_mapa_burbujas_plantas_actual`
GROUP BY estado_final
ORDER BY plantas DESC;

-- 3. Conteo por foco prendido.
SELECT
  COALESCE(foco_prendido, FALSE) AS foco_prendido,
  COUNT(1) AS plantas,
  SUM(COALESCE(total_sram, 0)) AS total_sram,
  SUM(COALESCE(total_sram_validas, 0)) AS total_sram_validas
FROM `psa-intreg-aad.riesgos_plantas_gold.vw_mapa_burbujas_plantas_actual`
GROUP BY foco_prendido
ORDER BY foco_prendido DESC;

-- 4. Plantas sin datos del corte.
SELECT
  COUNT(1) AS plantas_sin_datos
FROM `psa-intreg-aad.riesgos_plantas_gold.vw_mapa_burbujas_plantas_actual`
WHERE COALESCE(has_data, FALSE) = FALSE
   OR fecha_mes IS NULL
   OR COALESCE(estado_final, 'gray') = 'gray';

-- 5. Duplicados por plant_id.
SELECT
  plant_id,
  COUNT(1) AS filas
FROM `psa-intreg-aad.riesgos_plantas_gold.vw_mapa_burbujas_plantas_actual`
GROUP BY plant_id
HAVING COUNT(1) > 1
ORDER BY filas DESC, plant_id;

-- 6. Nulos en coordenadas y tamano de burbuja.
SELECT
  COUNTIF(x IS NULL OR y IS NULL) AS plantas_sin_coordenadas,
  COUNTIF(bubble_size IS NULL) AS plantas_sin_bubble_size,
  COUNTIF(margen_mensual IS NULL) AS plantas_sin_margen_mensual
FROM `psa-intreg-aad.riesgos_plantas_gold.vw_mapa_burbujas_plantas_actual`;

-- 7. SRAM totales y validas.
SELECT
  SUM(COALESCE(total_sram, 0)) AS total_sram,
  SUM(COALESCE(total_sram_validas, 0)) AS total_sram_validas
FROM `psa-intreg-aad.riesgos_plantas_gold.vw_mapa_burbujas_plantas_actual`;

-- 8. Top plantas por SRAM validas.
SELECT
  plant_id,
  planta,
  estado_final,
  foco_prendido,
  total_sram,
  total_sram_validas,
  motivo_evento
FROM `psa-intreg-aad.riesgos_plantas_gold.vw_mapa_burbujas_plantas_actual`
ORDER BY COALESCE(total_sram_validas, 0) DESC, planta
LIMIT 20;

-- 9. Muestra acotada de registros usados por el dashboard.
SELECT
  plant_id,
  planta,
  fecha_mes,
  marco_sanitario,
  complexity_band,
  estado_final,
  base_color,
  foco_prendido,
  total_sram,
  total_sram_validas,
  riesgos_criticos,
  riesgos_mayores,
  proyectos_atrasados,
  proyectos_sin_proyecto,
  margen_mensual,
  bubble_size,
  motivo_color_final,
  accion_sugerida
FROM `psa-intreg-aad.riesgos_plantas_gold.vw_mapa_burbujas_plantas_actual`
ORDER BY marco_sanitario, complexity_band, planta
LIMIT 20;
