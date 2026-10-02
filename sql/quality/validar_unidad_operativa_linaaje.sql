-- Validaciones de linaje para unidad_operativa y entidad_operativa.
-- Ejecutar despues de aplicar:
-- 12_dim_entidad_operativa.sql
-- 13_dim_entidad_operativa_alias.sql
-- 05/06/08/09/10 views.

-- Distribucion fuente por planta/unidad operativa inferida.
SELECT
  planta,
  `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(planta) AS planta_norm,
  unidad_negocio,
  clasificacion,
  COUNT(*) AS total_registros,
  COUNT(DISTINCT riesgo) AS total_riesgos
FROM `psa-cs-logistica-pharma-dev-qa.pharma_silver.proyectos_estrategicos`
GROUP BY planta, planta_norm, unidad_negocio, clasificacion
ORDER BY total_registros DESC;

-- Validacion de dimension operativa.
SELECT
  unidad_operativa,
  tipo_entidad_operativa,
  COUNT(*) AS total_entidades,
  COUNTIF(activo) AS entidades_activas
FROM `psa-intreg-aad.riesgos_plantas_silver.dim_entidad_operativa`
GROUP BY unidad_operativa, tipo_entidad_operativa
ORDER BY unidad_operativa, tipo_entidad_operativa;

-- Validacion Silver.
SELECT
  unidad_negocio,
  licencia_establecimiento,
  unidad_operativa,
  entidad_operativa_id,
  entidad_operativa_nombre,
  plant_id,
  planta,
  clasificacion,
  COUNT(*) AS total_registros,
  COUNT(DISTINCT riesgo) AS total_riesgos,
  COUNT(DISTINCT risk_plant_month_id) AS total_riesgos_mes,
  COUNTIF(mostrar_en_visuales = 1) AS visibles,
  COUNTIF(es_ultimo_mes_visible_actual = 1) AS ultimo_mes
FROM `psa-intreg-aad.riesgos_plantas_silver.vw_riesgos_proyectos_planta_mes`
GROUP BY
  unidad_negocio,
  licencia_establecimiento,
  unidad_operativa,
  entidad_operativa_id,
  entidad_operativa_nombre,
  plant_id,
  planta,
  clasificacion
ORDER BY unidad_negocio, unidad_operativa, total_riesgos DESC;

-- Validacion PLANTAS.
SELECT
  entidad_operativa_id,
  entidad_operativa_nombre,
  plant_id,
  planta,
  COUNT(DISTINCT riesgo) AS total_riesgos
FROM `psa-intreg-aad.riesgos_plantas_silver.vw_riesgos_proyectos_planta_mes`
WHERE unidad_operativa = 'PLANTAS'
GROUP BY entidad_operativa_id, entidad_operativa_nombre, plant_id, planta
ORDER BY total_riesgos DESC;

-- Validacion SAFE.
SELECT
  entidad_operativa_id,
  entidad_operativa_nombre,
  plant_id,
  planta,
  COUNT(DISTINCT riesgo) AS total_riesgos
FROM `psa-intreg-aad.riesgos_plantas_silver.vw_riesgos_proyectos_planta_mes`
WHERE unidad_operativa = 'SAFE'
GROUP BY entidad_operativa_id, entidad_operativa_nombre, plant_id, planta
ORDER BY total_riesgos DESC;

-- Validacion Farmacias La Paz.
SELECT
  entidad_operativa_id,
  entidad_operativa_nombre,
  plant_id,
  planta,
  COUNT(DISTINCT riesgo) AS total_riesgos
FROM `psa-intreg-aad.riesgos_plantas_silver.vw_riesgos_proyectos_planta_mes`
WHERE unidad_operativa = 'FARMACIAS_LA_PAZ'
GROUP BY entidad_operativa_id, entidad_operativa_nombre, plant_id, planta
ORDER BY total_riesgos DESC;

-- Validacion MAQ.
SELECT
  unidad_negocio,
  unidad_operativa,
  entidad_operativa_id,
  entidad_operativa_nombre,
  plant_id,
  planta,
  clasificacion,
  fecha_mes,
  COUNT(DISTINCT riesgo) AS total_riesgos,
  COUNTIF(es_ultimo_mes_visible_actual = 1) AS registros_ultimo_mes
FROM `psa-intreg-aad.riesgos_plantas_silver.vw_riesgos_proyectos_planta_mes`
WHERE entidad_operativa_id = 'MAQ'
GROUP BY
  unidad_negocio,
  unidad_operativa,
  entidad_operativa_id,
  entidad_operativa_nombre,
  plant_id,
  planta,
  clasificacion,
  fecha_mes
ORDER BY fecha_mes DESC, total_riesgos DESC;

-- Validacion Gold.
SELECT
  unidad_negocio,
  licencia_establecimiento,
  unidad_operativa,
  entidad_operativa_id,
  entidad_operativa_nombre,
  clasificacion,
  fecha_mes,
  base_color,
  foco_prendido,
  evento_color,
  estado_final,
  total_riesgos,
  total_riesgos_nuevos
FROM `psa-intreg-aad.riesgos_plantas_gold.vw_estado_final_planta_mes`
ORDER BY unidad_negocio, unidad_operativa, entidad_operativa_nombre, clasificacion;

-- Validacion mapa actual.
SELECT
  unidad_negocio,
  unidad_operativa,
  entidad_operativa_id,
  entidad_operativa_nombre,
  plant_id,
  planta,
  plant_id_homologado,
  planta_homologada,
  sin_posicion_mapa,
  estado_final,
  foco_prendido,
  total_riesgos,
  total_riesgos_nuevos
FROM `psa-intreg-aad.riesgos_plantas_gold.vw_mapa_burbujas_plantas_actual`
ORDER BY unidad_negocio, unidad_operativa, display_order;
