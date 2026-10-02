-- Validaciones de calidad para el mapa ejecutivo real por planta.
-- Proyecto permitido para vistas finales del monitor: psa-intreg-aad.

-- 1. Conteo por estado final.
SELECT
  estado_final,
  COUNT(*) AS total
FROM `psa-intreg-aad.riesgos_plantas_gold.vw_mapa_burbujas_plantas_actual`
GROUP BY estado_final
ORDER BY total DESC;

-- 2. Conteo por foco prendido/apagado.
SELECT
  foco_prendido,
  COUNT(*) AS total
FROM `psa-intreg-aad.riesgos_plantas_gold.vw_mapa_burbujas_plantas_actual`
GROUP BY foco_prendido
ORDER BY total DESC;

-- 3. Plantas sin datos del corte actual.
SELECT
  COUNT(*) AS plantas_sin_datos
FROM `psa-intreg-aad.riesgos_plantas_gold.vw_mapa_burbujas_plantas_actual`
WHERE COALESCE(has_data, FALSE) = FALSE
   OR estado_final IS NULL
   OR fecha_mes IS NULL;

-- 4. SRAM totales vs SRAM validas atribuibles a planta.
SELECT
  SUM(COALESCE(total_sram, 0)) AS total_sram,
  SUM(COALESCE(total_sram_validas, 0)) AS total_sram_validas
FROM `psa-intreg-aad.riesgos_plantas_gold.vw_mapa_burbujas_plantas_actual`;

-- 5. Coordenadas nulas que requeririan fallback visual.
SELECT
  plant_id,
  planta,
  x,
  y
FROM `psa-intreg-aad.riesgos_plantas_gold.vw_mapa_burbujas_plantas_actual`
WHERE x IS NULL
   OR y IS NULL
ORDER BY planta;

-- 6. Tamano de burbuja nulo que requeriria fallback seguro.
SELECT
  plant_id,
  planta,
  bubble_size,
  margen_mensual
FROM `psa-intreg-aad.riesgos_plantas_gold.vw_mapa_burbujas_plantas_actual`
WHERE bubble_size IS NULL
ORDER BY planta;

-- 7. Plantas duplicadas en el corte del mapa.
SELECT
  plant_id,
  planta,
  COUNT(*) AS total
FROM `psa-intreg-aad.riesgos_plantas_gold.vw_mapa_burbujas_plantas_actual`
GROUP BY plant_id, planta
HAVING COUNT(*) > 1
ORDER BY total DESC, planta;

-- 8. Estados visuales fuera de catalogo oficial.
SELECT
  estado_final,
  COUNT(*) AS total
FROM `psa-intreg-aad.riesgos_plantas_gold.vw_mapa_burbujas_plantas_actual`
WHERE estado_final NOT IN ('green', 'yellow', 'red', 'yellow_on', 'red_on', 'gray')
   OR estado_final IS NULL
GROUP BY estado_final
ORDER BY total DESC;

-- 9. Muestra ejecutiva de 20 registros.
SELECT
  plant_id,
  planta,
  fecha_mes,
  marco_sanitario,
  complexity_band,
  estado_final,
  base_color,
  foco_prendido,
  evento_color,
  total_sram,
  total_sram_validas,
  total_riesgos,
  riesgos_criticos,
  riesgos_mayores,
  proyectos_atrasados,
  proyectos_sin_proyecto,
  avance_real,
  avance_plan,
  diferencia_vs_plan,
  margen_mensual,
  motivo_evento,
  motivo_color_final,
  accion_sugerida
FROM `psa-intreg-aad.riesgos_plantas_gold.vw_mapa_burbujas_plantas_actual`
ORDER BY foco_prendido DESC, total_sram_validas DESC, planta
LIMIT 20;
