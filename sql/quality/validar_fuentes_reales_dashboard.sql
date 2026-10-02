-- Validacion minima de fuentes reales para el dashboard.
-- No crea ni modifica objetos.

SELECT
  COUNT(*) AS total_rows
FROM `psa-intreg-aad.riesgos_plantas_gold.vw_mapa_burbujas_plantas_actual`;

SELECT
  estado_final,
  COUNT(*) AS total
FROM `psa-intreg-aad.riesgos_plantas_gold.vw_mapa_burbujas_plantas_actual`
GROUP BY estado_final
ORDER BY total DESC;

SELECT
  foco_prendido,
  COUNT(*) AS total
FROM `psa-intreg-aad.riesgos_plantas_gold.vw_mapa_burbujas_plantas_actual`
GROUP BY foco_prendido
ORDER BY total DESC;

SELECT
  plant_id,
  planta,
  fecha_mes,
  estado_final,
  foco_prendido,
  total_sram,
  total_sram_validas
FROM `psa-intreg-aad.riesgos_plantas_gold.vw_mapa_burbujas_plantas_actual`
ORDER BY foco_prendido DESC, total_sram_validas DESC, planta
LIMIT 20;
