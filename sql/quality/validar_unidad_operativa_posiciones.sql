-- Validacion de unidad operativa y posiciones del mapa ejecutivo.
-- Objetivo:
-- 1. Confirmar que AISSA, WACO y CALLE 7 quedan en la unidad de negocio/unidad operativa esperada.
-- 2. Confirmar que las unidades operativas distintas de PLANTAS no comparten coordenadas.
-- 3. Revisar la distribucion temporal por validar para nodos sin posicion oficial.

-- Validar asignacion corregida en Silver.
SELECT
  unidad_negocio,
  unidad_operativa,
  entidad_operativa_id,
  entidad_operativa_nombre,
  plant_id,
  planta,
  COUNT(*) AS total
FROM `psa-intreg-aad.riesgos_plantas_silver.vw_riesgos_proyectos_planta_mes`
WHERE plant_id IN ('AISSA', 'WACO', 'CALLE_7')
   OR entidad_operativa_id IN ('AISSA', 'WACO', 'CALLE_7')
GROUP BY
  unidad_negocio,
  unidad_operativa,
  entidad_operativa_id,
  entidad_operativa_nombre,
  plant_id,
  planta
ORDER BY plant_id, unidad_negocio;

-- Validar asignacion corregida en el mapa Gold actual.
SELECT
  unidad_negocio,
  unidad_operativa,
  entidad_operativa_id,
  entidad_operativa_nombre,
  plant_id,
  planta,
  marco_sanitario,
  complejidad_operativa,
  x_position,
  y_position,
  sin_posicion_mapa,
  fuente_definicion,
  total_riesgos,
  has_data
FROM `psa-intreg-aad.riesgos_plantas_gold.vw_mapa_burbujas_plantas_actual`
WHERE plant_id IN ('AISSA', 'WACO', 'CALLE_7')
   OR entidad_operativa_id IN ('AISSA', 'WACO', 'CALLE_7')
ORDER BY plant_id, unidad_negocio;

-- Validar que no haya encimamiento en unidades no PLANTAS.
SELECT
  unidad_negocio,
  unidad_operativa,
  x_position,
  y_position,
  COUNT(DISTINCT entidad_operativa_id) AS total_entidades,
  ARRAY_AGG(DISTINCT entidad_operativa_nombre IGNORE NULLS ORDER BY entidad_operativa_nombre LIMIT 50) AS entidades
FROM `psa-intreg-aad.riesgos_plantas_gold.vw_mapa_burbujas_plantas_actual`
WHERE unidad_operativa != 'PLANTAS'
GROUP BY unidad_negocio, unidad_operativa, x_position, y_position
HAVING COUNT(DISTINCT entidad_operativa_id) > 1
ORDER BY total_entidades DESC;

-- Validar distribucion temporal por unidad operativa.
SELECT
  unidad_negocio,
  unidad_operativa,
  entidad_operativa_id,
  entidad_operativa_nombre,
  marco_sanitario,
  complejidad_operativa,
  x_position,
  y_position,
  display_order,
  sin_posicion_mapa,
  fuente_definicion,
  estado_final,
  total_riesgos,
  has_data
FROM `psa-intreg-aad.riesgos_plantas_gold.vw_mapa_burbujas_plantas_actual`
WHERE unidad_operativa != 'PLANTAS'
ORDER BY unidad_negocio, unidad_operativa, display_order, entidad_operativa_nombre;
