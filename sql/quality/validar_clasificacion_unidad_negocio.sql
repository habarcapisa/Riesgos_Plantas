-- Validaciones de unidad_negocio y clasificacion para el nuevo linaje.

-- Distribucion por unidad de negocio en la fuente directa.
SELECT
  unidad_negocio,
  COUNT(*) AS total
FROM `psa-cs-logistica-pharma-dev-qa.pharma_silver.proyectos_estrategicos`
GROUP BY unidad_negocio
ORDER BY total DESC;

-- Distribucion por clasificacion funcional en la fuente directa.
SELECT
  clasificacion,
  COUNT(*) AS total
FROM `psa-cs-logistica-pharma-dev-qa.pharma_silver.proyectos_estrategicos`
GROUP BY clasificacion
ORDER BY total DESC;

-- Riesgos por planta, unidad negocio y clasificacion en Silver.
SELECT
  plant_id,
  planta,
  unidad_negocio,
  clasificacion,
  fecha_mes,
  COUNT(DISTINCT riesgo) AS total_riesgos
FROM `psa-intreg-aad.riesgos_plantas_silver.vw_riesgos_proyectos_planta_mes`
WHERE mostrar_en_visuales = 1
GROUP BY plant_id, planta, unidad_negocio, clasificacion, fecha_mes
ORDER BY fecha_mes DESC, unidad_negocio, clasificacion, total_riesgos DESC;

-- Estado final por clasificacion.
SELECT
  plant_id,
  planta,
  unidad_negocio,
  clasificacion,
  base_color,
  foco_prendido,
  evento_color,
  estado_final,
  total_riesgos,
  total_riesgos_nuevos
FROM `psa-intreg-aad.riesgos_plantas_gold.vw_estado_final_planta_mes`
ORDER BY unidad_negocio, planta, clasificacion;

-- Categorias expuestas al mapa ejecutivo actual.
SELECT
  plant_id,
  planta,
  unidad_negocio,
  cat.clasificacion,
  cat.estado_final,
  cat.foco_prendido,
  cat.total_riesgos,
  cat.total_riesgos_nuevos
FROM `psa-intreg-aad.riesgos_plantas_gold.vw_mapa_burbujas_plantas_actual`,
UNNEST(categorias_riesgo) AS cat
ORDER BY unidad_negocio, planta, cat.clasificacion;
