-- Validaciones para confirmar que una entidad operativa no mezcla riesgos
-- ni proyectos de otras entidades de la misma unidad_operativa.
--
-- Caso clave: unidad_operativa = SAFE y entidad_operativa_id especifica,
-- por ejemplo SAFE_TLATILCO vs SAFE_MONTERREY.

-- 1) Cada entidad SAFE debe conservar sus alias de origen propios.
SELECT
  entidad_operativa_id,
  entidad_operativa_nombre,
  ARRAY_AGG(DISTINCT planta_alias IGNORE NULLS ORDER BY planta_alias LIMIT 50) AS alias_origen,
  COUNT(DISTINCT riesgo) AS total_riesgos
FROM `psa-intreg-aad.riesgos_plantas_silver.vw_riesgos_proyectos_planta_mes`
WHERE unidad_operativa = 'SAFE'
GROUP BY entidad_operativa_id, entidad_operativa_nombre
ORDER BY entidad_operativa_nombre;

-- 2) Comparacion funcional Tlatilco vs Monterrey por clasificacion.
SELECT
  entidad_operativa_id,
  entidad_operativa_nombre,
  clasificacion,
  COUNT(DISTINCT riesgo) AS total_riesgos,
  ARRAY_AGG(DISTINCT riesgo IGNORE NULLS ORDER BY riesgo LIMIT 30) AS riesgos
FROM `psa-intreg-aad.riesgos_plantas_silver.vw_riesgos_proyectos_planta_mes`
WHERE unidad_operativa = 'SAFE'
  AND REGEXP_CONTAINS(
    `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(entidad_operativa_nombre),
    r'TLATILCO|MONTERREY'
  )
  AND mostrar_en_visuales = 1
  AND es_ultimo_mes_visible_actual = 1
GROUP BY entidad_operativa_id, entidad_operativa_nombre, clasificacion
ORDER BY entidad_operativa_nombre, clasificacion;

-- 3) Gold final debe calcular color y foco por entidad_operativa_id,
-- no por plant_id homologado ni por unidad_operativa completa.
SELECT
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
  total_riesgos_nuevos,
  total_riesgos_nuevos_criticos,
  motivo_color_final
FROM `psa-intreg-aad.riesgos_plantas_gold.vw_estado_final_planta_mes`
WHERE unidad_operativa = 'SAFE'
  AND entidad_operativa_id IN ('SAFE_TLATILCO', 'SAFE_MONTERREY')
ORDER BY entidad_operativa_nombre, clasificacion, fecha_mes DESC;

-- 4) Detalle de proyectos para Tlatilco: el nombre del proyecto no debe
-- mencionar otros centros SAFE cuando la entidad sea SAFE_TLATILCO.
SELECT
  r.entidad_operativa_id,
  r.entidad_operativa_nombre,
  r.clasificacion,
  r.riesgo,
  d.planta AS detalle_planta,
  d.nombre_proyecto
FROM `psa-intreg-aad.riesgos_plantas_silver.vw_riesgos_proyectos_planta_mes` AS r,
UNNEST(IFNULL(r.proyectos_detalle, [])) AS d
WHERE r.unidad_operativa = 'SAFE'
  AND r.entidad_operativa_id = 'SAFE_TLATILCO'
  AND r.mostrar_en_visuales = 1
  AND r.es_ultimo_mes_visible_actual = 1
  AND (
    STRPOS(`psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(IFNULL(d.nombre_proyecto, '')), 'MONTERREY') > 0
    OR STRPOS(`psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(IFNULL(d.nombre_proyecto, '')), 'GUADALAJARA') > 0
    OR STRPOS(`psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(IFNULL(d.nombre_proyecto, '')), 'CULIACAN') > 0
    OR STRPOS(`psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(IFNULL(d.nombre_proyecto, '')), 'MERIDA') > 0
    OR STRPOS(`psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(IFNULL(d.nombre_proyecto, '')), 'TAMPICO') > 0
  )
ORDER BY r.riesgo, d.nombre_proyecto;

-- 5) El mapa actual debe exponer el nodo visual como entidad operativa
-- cuando unidad_operativa no es PLANTAS.
SELECT
  plant_id AS visual_node_id,
  planta AS visual_node_name,
  unidad_operativa,
  entidad_operativa_id,
  entidad_operativa_nombre,
  plant_id_homologado,
  estado_final,
  total_riesgos
FROM `psa-intreg-aad.riesgos_plantas_gold.vw_mapa_burbujas_plantas_actual`
WHERE unidad_operativa = 'SAFE'
  AND entidad_operativa_id IN ('SAFE_TLATILCO', 'SAFE_MONTERREY')
ORDER BY entidad_operativa_nombre;
