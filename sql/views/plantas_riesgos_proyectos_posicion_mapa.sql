-- Plantas y posiciones temporales para el origen riesgos/proyectos.
-- Producto: Monitor de Riesgos en Plantas.
--
-- Alcance:
-- - Habilita plant_id requeridos por alias especificos de riesgos/proyectos.
-- - No modifica dim_planta_alias global.
-- - No modifica SRAM.
-- - No modifica margen.
-- - Las clasificaciones quedan como temporales con clasificacion_validada = FALSE.

-- 1) Validacion previa: estructura esperada de dim_planta.
SELECT
  column_name,
  data_type
FROM `psa-intreg-aad.riesgos_plantas_silver.INFORMATION_SCHEMA.COLUMNS`
WHERE table_name = 'dim_planta'
ORDER BY ordinal_position;

-- 2) Validacion previa: estructura esperada de dim_planta_mapa_posicion.
SELECT
  column_name,
  data_type
FROM `psa-intreg-aad.riesgos_plantas_silver.INFORMATION_SCHEMA.COLUMNS`
WHERE table_name = 'dim_planta_mapa_posicion'
ORDER BY ordinal_position;

-- 3) Alta o habilitacion controlada de plantas.
MERGE `psa-intreg-aad.riesgos_plantas_silver.dim_planta` AS tgt
USING (
  SELECT 'ALMACENES' AS plant_id, 'ALMACENES' AS planta, 'Riesgos proyectos' AS planta_grupo,
         'Nacional' AS marco_sanitario, 'Alta' AS complejidad_operativa,
         TRUE AS es_planta_mapa, FALSE AS clasificacion_validada,
         'Temporal para riesgos/proyectos; pendiente validacion negocio' AS fuente_definicion UNION ALL
  SELECT 'CEDE', 'CEDE', 'Riesgos proyectos', 'Internacional', 'Alta', TRUE, FALSE,
         'Temporal para riesgos/proyectos; pendiente validacion negocio' UNION ALL
  SELECT 'FARMACIAS_LA_PAZ', 'FARMACIAS LA PAZ', 'Riesgos proyectos', 'Nacional', 'Media', TRUE, FALSE,
         'Temporal para riesgos/proyectos; pendiente validacion negocio' UNION ALL
  SELECT 'IGEIA', 'IGEIA', 'Riesgos proyectos', 'Nacional', 'Media', TRUE, FALSE,
         'Temporal para riesgos/proyectos; pendiente validacion negocio' UNION ALL
  SELECT 'REHIDRATACION', 'REHIDRATACION', 'Riesgos proyectos', 'Nacional', 'Media', TRUE, FALSE,
         'Temporal para riesgos/proyectos; pendiente validacion negocio' UNION ALL
  SELECT 'SANEFRO', 'SANEFRO', 'Riesgos proyectos', 'Nacional', 'Media', TRUE, FALSE,
         'Temporal para riesgos/proyectos; pendiente validacion negocio' UNION ALL
  SELECT 'MAQ', 'MAQ', 'Riesgos proyectos', 'Nacional', 'Alta', TRUE, FALSE,
         'Temporal para riesgos/proyectos; pendiente validacion negocio' UNION ALL
  SELECT 'SAFE', 'SAFE', 'Riesgos proyectos', 'Nacional', 'Alta', TRUE, FALSE,
         'Temporal para riesgos/proyectos; pendiente validacion negocio'
) AS src
ON tgt.plant_id = src.plant_id
WHEN MATCHED THEN UPDATE SET
  planta = src.planta,
  planta_grupo = src.planta_grupo,
  marco_sanitario = src.marco_sanitario,
  complejidad_operativa = src.complejidad_operativa,
  es_planta_mapa = src.es_planta_mapa,
  clasificacion_validada = src.clasificacion_validada,
  activo = TRUE,
  fuente_definicion = src.fuente_definicion,
  updated_at = CURRENT_TIMESTAMP()
WHEN NOT MATCHED THEN INSERT (
  plant_id,
  planta,
  planta_grupo,
  marco_sanitario,
  complejidad_operativa,
  es_planta_mapa,
  clasificacion_validada,
  activo,
  fuente_definicion,
  created_at,
  updated_at
)
VALUES (
  src.plant_id,
  src.planta,
  src.planta_grupo,
  src.marco_sanitario,
  src.complejidad_operativa,
  src.es_planta_mapa,
  src.clasificacion_validada,
  TRUE,
  src.fuente_definicion,
  CURRENT_TIMESTAMP(),
  CURRENT_TIMESTAMP()
);

-- 4) Alta o actualizacion de posiciones fijas del mapa.
-- Escala actual:
-- Baja ~ 1.x, Media ~ 2.x, Alta ~ 3.x.
-- y = 1 Nacional, y = 2 Internacional.
MERGE `psa-intreg-aad.riesgos_plantas_silver.dim_planta_mapa_posicion` AS tgt
USING (
  SELECT 'ALMACENES' AS plant_id, 3.65 AS x_position, 1.00 AS y_position, 80 AS display_order,
         28.0 AS bubble_size_default, TRUE AS activo,
         'Posicion temporal Alta/Nacional para riesgos/proyectos; pendiente validacion negocio' AS comentario UNION ALL
  SELECT 'MAQ', 3.78, 1.00, 82, 28.0, TRUE,
         'Posicion temporal Alta/Nacional para riesgos/proyectos; pendiente validacion negocio' UNION ALL
  SELECT 'SAFE', 3.52, 1.00, 84, 28.0, TRUE,
         'Posicion temporal Alta/Nacional para riesgos/proyectos; pendiente validacion negocio' UNION ALL
  SELECT 'FARMACIAS_LA_PAZ', 2.45, 1.00, 86, 28.0, TRUE,
         'Posicion temporal Media/Nacional para riesgos/proyectos; pendiente validacion negocio' UNION ALL
  SELECT 'IGEIA', 2.55, 1.00, 88, 28.0, TRUE,
         'Posicion temporal Media/Nacional para riesgos/proyectos; pendiente validacion negocio' UNION ALL
  SELECT 'REHIDRATACION', 2.68, 1.00, 90, 28.0, TRUE,
         'Posicion temporal Media/Nacional para riesgos/proyectos; pendiente validacion negocio' UNION ALL
  SELECT 'SANEFRO', 2.90, 1.00, 92, 28.0, TRUE,
         'Posicion temporal Media/Nacional para riesgos/proyectos; pendiente validacion negocio' UNION ALL
  SELECT 'CEDE', 3.70, 2.00, 152, 28.0, TRUE,
         'Posicion temporal Alta/Internacional para riesgos/proyectos; pendiente validacion negocio'
) AS src
ON tgt.plant_id = src.plant_id
WHEN MATCHED THEN UPDATE SET
  x_position = src.x_position,
  y_position = src.y_position,
  display_order = src.display_order,
  bubble_size_default = src.bubble_size_default,
  activo = src.activo,
  comentario = src.comentario,
  updated_at = CURRENT_TIMESTAMP()
WHEN NOT MATCHED THEN INSERT (
  plant_id,
  x_position,
  y_position,
  display_order,
  bubble_size_default,
  activo,
  comentario,
  created_at,
  updated_at
)
VALUES (
  src.plant_id,
  src.x_position,
  src.y_position,
  src.display_order,
  src.bubble_size_default,
  src.activo,
  src.comentario,
  CURRENT_TIMESTAMP(),
  CURRENT_TIMESTAMP()
);

-- 5) Validacion posterior.
SELECT
  p.plant_id,
  p.planta,
  p.marco_sanitario,
  p.complejidad_operativa,
  p.es_planta_mapa,
  p.clasificacion_validada,
  mp.x_position,
  mp.y_position,
  mp.display_order,
  mp.activo AS posicion_activa
FROM `psa-intreg-aad.riesgos_plantas_silver.dim_planta` p
LEFT JOIN `psa-intreg-aad.riesgos_plantas_silver.dim_planta_mapa_posicion` mp
  ON p.plant_id = mp.plant_id
WHERE p.plant_id IN (
  'ALMACENES',
  'CEDE',
  'FARMACIAS_LA_PAZ',
  'IGEIA',
  'REHIDRATACION',
  'SANEFRO',
  'MAQ',
  'SAFE'
)
ORDER BY p.plant_id;

-- 6) Conteo por complejidad en posicion del mapa.
SELECT
  p.complejidad_operativa,
  COUNT(DISTINCT p.plant_id) AS total_plantas
FROM `psa-intreg-aad.riesgos_plantas_silver.dim_planta` p
JOIN `psa-intreg-aad.riesgos_plantas_silver.dim_planta_mapa_posicion` mp
  ON p.plant_id = mp.plant_id
WHERE p.activo = TRUE
  AND p.es_planta_mapa = TRUE
  AND mp.activo = TRUE
GROUP BY p.complejidad_operativa
ORDER BY p.complejidad_operativa;
