-- Validaciones de foco por riesgos nuevos.
-- Regla: fecha_inicio_del_riesgo > DATE '2026-01-31'.

-- 1. Riesgos nuevos por planta.
SELECT
  plant_id,
  planta,
  fecha_mes,
  total_riesgos_nuevos,
  total_riesgos_nuevos_criticos,
  total_riesgos_nuevos_mayores,
  total_riesgos_nuevos_menores,
  total_riesgos_nuevos_sin_nivel,
  nivel_riesgo_nuevo_dominante,
  fecha_ultimo_riesgo_nuevo,
  foco_prendido,
  evento_color,
  motivo_evento
FROM `psa-intreg-aad.riesgos_plantas_gold.vw_estado_evento_riesgo_nuevo_planta_mes`
ORDER BY
  total_riesgos_nuevos DESC,
  fecha_ultimo_riesgo_nuevo DESC;

-- 2. Mapa final con nueva logica de foco.
SELECT
  plant_id,
  planta,
  base_color,
  foco_prendido,
  evento_color,
  estado_final,
  total_riesgos_nuevos,
  total_riesgos_nuevos_criticos,
  total_riesgos_nuevos_mayores,
  total_riesgos_nuevos_menores,
  total_riesgos_nuevos_sin_nivel,
  nivel_riesgo_dominante,
  nivel_riesgo_nuevo_dominante,
  fecha_ultimo_riesgo_nuevo,
  motivo_evento,
  motivo_color_final
FROM `psa-intreg-aad.riesgos_plantas_gold.vw_mapa_burbujas_plantas_actual`
ORDER BY
  foco_prendido DESC,
  total_riesgos_nuevos DESC,
  planta;

-- 3. Validar que el foco ya no dependa de SRAM.
SELECT
  plant_id,
  planta,
  total_sram,
  total_sram_validas,
  total_riesgos_nuevos,
  foco_prendido,
  evento_color,
  estado_final
FROM `psa-intreg-aad.riesgos_plantas_gold.vw_mapa_burbujas_plantas_actual`
ORDER BY
  foco_prendido DESC,
  total_riesgos_nuevos DESC,
  planta;

-- 4. Casos que deben quedar con foco apagado aunque tengan SRAM.
SELECT
  plant_id,
  planta,
  total_sram,
  total_sram_validas,
  total_riesgos_nuevos,
  foco_prendido,
  estado_final
FROM `psa-intreg-aad.riesgos_plantas_gold.vw_mapa_burbujas_plantas_actual`
WHERE COALESCE(total_sram_validas, 0) > 0
  AND COALESCE(total_riesgos_nuevos, 0) = 0
ORDER BY
  total_sram_validas DESC,
  planta;
