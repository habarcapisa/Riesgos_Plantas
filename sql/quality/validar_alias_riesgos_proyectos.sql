-- Validaciones para homologacion de alias especificos del origen riesgos/proyectos.
-- No modifica datos.

-- 1) Plant IDs requeridos por la nueva homologacion.
WITH plant_ids_requeridos AS (
  SELECT plant_id
  FROM UNNEST([
    'ELECTROLIT',
    'FORMAS_SOLIDAS',
    'LIQUIDOS',
    'LIOFILIZADOS_NO_ONCO',
    'SAFE',
    'PENICILINICOS_ORALES',
    'CEFALOS',
    'ALMACENES',
    'CEDE',
    'FARMACIAS_LA_PAZ',
    'IGEIA',
    'REHIDRATACION',
    'SANEFRO'
  ]) AS plant_id
)
SELECT
  r.plant_id,
  p.planta,
  p.marco_sanitario,
  p.complejidad_operativa,
  p.activo,
  CASE
    WHEN p.plant_id IS NULL THEN 'FALTA_DIM_PLANTA'
    WHEN p.activo IS NOT TRUE THEN 'INACTIVO'
    ELSE 'OK'
  END AS estatus_validacion
FROM plant_ids_requeridos r
LEFT JOIN `psa-intreg-aad.riesgos_plantas_silver.dim_planta` p
  ON r.plant_id = p.plant_id
ORDER BY estatus_validacion DESC, r.plant_id;

-- 2) Alias especificos activos para riesgos/proyectos.
SELECT
  plant_alias,
  plant_alias_norm,
  plant_id,
  fuente_origen,
  prioridad_match,
  activo,
  comentario
FROM `psa-intreg-aad.riesgos_plantas_silver.dim_planta_alias_origen`
WHERE LOWER(TRIM(fuente_origen)) = 'riesgos_proyectos'
ORDER BY plant_alias_norm, plant_id;

-- 3) ABCE debe explotar hacia cuatro plantas destino.
SELECT
  planta_alias,
  plant_id,
  planta,
  COUNT(*) AS total_registros,
  COUNT(DISTINCT riesgo) AS total_riesgos
FROM `psa-intreg-aad.riesgos_plantas_silver.vw_riesgos_proyectos_planta_mes`
WHERE `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(planta_alias) =
      `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`('ABCE')
GROUP BY planta_alias, plant_id, planta
ORDER BY plant_id;

-- Resultado esperado para ABCE:
-- ELECTROLIT
-- FORMAS_SOLIDAS
-- LIQUIDOS
-- LIOFILIZADOS_NO_ONCO

-- 4) Alias solicitados y su resultado en la vista Silver.
SELECT
  planta_alias,
  plant_id,
  planta,
  COUNT(*) AS total_registros,
  COUNT(DISTINCT riesgo) AS total_riesgos
FROM `psa-intreg-aad.riesgos_plantas_silver.vw_riesgos_proyectos_planta_mes`
WHERE `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(planta_alias) IN (
  `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`('ABCE'),
  `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`('Centro de Mezclas Tampico'),
  `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`('Peni Orales'),
  `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`('Cefalosporinicos'),
  `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`('Centro de Mezclas Merida'),
  `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`('Centro de Mezclas Culiacan'),
  `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`('Centro de Mezclas Tlatilco'),
  `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`('Centro de Mezclas Guadalajara'),
  `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`('Centro de Mezclas Monterrey'),
  `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`('CDN SMO'),
  `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`('CDN TLJ1'),
  `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`('CDN Alamo'),
  `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`('Laboratorio Tlatilco'),
  `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`('STELLAB'),
  `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`('FLP Av. 8 De Julio'),
  `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`('FLP Av. Espana'),
  `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`('IGEIA'),
  `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`('Rehidratacion'),
  `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`('SANEFRO Cd. Guzman'),
  `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`('SANEFRO Colima'),
  `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`('SANEFRO Irapuato'),
  `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`('SANEFRO La Paz'),
  `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`('SANEFRO Leon'),
  `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`('SANEFRO Manzanillo'),
  `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`('SANEFRO Moctezuma')
)
GROUP BY planta_alias, plant_id, planta
ORDER BY planta_alias, plant_id;

-- 5) Pendientes de homologacion restantes en riesgos/proyectos.
SELECT
  planta_alias,
  `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(planta_alias) AS planta_alias_norm,
  COUNT(*) AS total_registros,
  COUNT(DISTINCT riesgo) AS total_riesgos
FROM `psa-intreg-aad.riesgos_plantas_silver.vw_riesgos_proyectos_planta_mes`
WHERE requiere_homologacion_planta = TRUE
GROUP BY planta_alias, planta_alias_norm
ORDER BY total_registros DESC, planta_alias;

-- 6) Impacto por plant_id en Silver.
SELECT
  plant_id,
  planta,
  unidad_negocio,
  clasificacion,
  fecha_mes,
  COUNT(DISTINCT riesgo) AS total_riesgos,
  COUNT(DISTINCT IF(DATE(fecha_inicio_del_riesgo) > DATE '2026-01-31', riesgo, NULL)) AS total_riesgos_nuevos
FROM `psa-intreg-aad.riesgos_plantas_silver.vw_riesgos_proyectos_planta_mes`
WHERE mostrar_en_visuales = 1
GROUP BY plant_id, planta, unidad_negocio, clasificacion, fecha_mes
ORDER BY fecha_mes DESC, total_riesgos DESC;

-- 7) Impacto en Gold final.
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
WHERE plant_id IN (
  'ELECTROLIT',
  'FORMAS_SOLIDAS',
  'LIQUIDOS',
  'LIOFILIZADOS_NO_ONCO',
  'SAFE',
  'PENICILINICOS_ORALES',
  'CEFALOS',
  'ALMACENES',
  'CEDE',
  'FARMACIAS_LA_PAZ',
  'IGEIA',
  'REHIDRATACION',
  'SANEFRO'
)
ORDER BY plant_id, clasificacion;

-- 8) Control de duplicados no esperados.
-- ABCE puede multiplicarse por cuatro plant_id. Para alias normales,
-- revisar si un alias especifico produce mas de un plant_id.
SELECT
  planta_alias,
  COUNT(DISTINCT plant_id) AS plant_ids_distintos,
  ARRAY_AGG(DISTINCT plant_id IGNORE NULLS ORDER BY plant_id) AS plant_ids
FROM `psa-intreg-aad.riesgos_plantas_silver.vw_riesgos_proyectos_planta_mes`
WHERE `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(planta_alias) IN (
  SELECT plant_alias_norm
  FROM `psa-intreg-aad.riesgos_plantas_silver.dim_planta_alias_origen`
  WHERE LOWER(TRIM(fuente_origen)) = 'riesgos_proyectos'
)
GROUP BY planta_alias
HAVING planta_alias <> 'ABCE'
   AND COUNT(DISTINCT plant_id) > 1
ORDER BY plant_ids_distintos DESC, planta_alias;
