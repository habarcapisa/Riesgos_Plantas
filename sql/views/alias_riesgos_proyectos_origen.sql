-- Homologacion de alias especificos para el origen riesgos/proyectos.
-- Producto: Monitor de Riesgos en Plantas.
--
-- Alcance:
-- - Aplica solo para fuente_origen = 'riesgos_proyectos'.
-- - No cambia SRAM, margen ni otros origenes.
-- - ABCE es un caso multi-planta: debe mapear a 4 plant_id distintos.
-- - Este archivo no inserta plant_id nuevos en dim_planta. Si faltan,
--   deben validarse con negocio antes de ejecutar un alta de planta.

-- 1) Crear tabla especifica de alias por origen.
-- Se usa una tabla separada porque SRAM consume dim_planta_alias sin filtrar
-- fuente_alias. Insertar estos alias en la tabla global podria afectar SRAM.
CREATE TABLE IF NOT EXISTS `psa-intreg-aad.riesgos_plantas_silver.dim_planta_alias_origen`
(
  fuente_origen STRING OPTIONS(description = 'Fuente o dominio donde aplica el alias. Ejemplo: riesgos_proyectos, sram, margen.'),
  plant_alias STRING OPTIONS(description = 'Alias de planta como aparece en la fuente origen.'),
  plant_alias_norm STRING OPTIONS(description = 'Alias normalizado para homologacion.'),
  plant_id STRING OPTIONS(description = 'Identificador de planta homologada destino.'),
  activo BOOL OPTIONS(description = 'Indica si la homologacion esta activa.'),
  prioridad_match INT64 OPTIONS(description = 'Prioridad de coincidencia cuando existan multiples alias posibles.'),
  comentario STRING OPTIONS(description = 'Comentario funcional o regla especial de homologacion.'),
  created_at TIMESTAMP OPTIONS(description = 'Fecha de creacion del registro.'),
  updated_at TIMESTAMP OPTIONS(description = 'Fecha de ultima actualizacion del registro.')
)
OPTIONS (
  description = 'Catalogo de alias de planta por fuente origen. Permite homologaciones especificas sin afectar SRAM, margen u otros dominios.'
);

-- 2) Validar plant_id destino existentes antes de insertar alias.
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
  p.activo,
  CASE
    WHEN p.plant_id IS NULL THEN 'PENDIENTE_EN_DIM_PLANTA'
    WHEN p.activo IS NOT TRUE THEN 'INACTIVO_EN_DIM_PLANTA'
    ELSE 'OK'
  END AS estatus_validacion
FROM plant_ids_requeridos r
LEFT JOIN `psa-intreg-aad.riesgos_plantas_silver.dim_planta` p
  ON r.plant_id = p.plant_id
ORDER BY estatus_validacion DESC, r.plant_id;

-- 3) MERGE seguro de alias especificos de riesgos/proyectos.
-- Ejecutar este bloque solo despues de revisar la validacion anterior.
-- Por seguridad, solo inserta alias cuyo plant_id ya existe y esta activo.
MERGE `psa-intreg-aad.riesgos_plantas_silver.dim_planta_alias_origen` AS tgt
USING (
  WITH alias_source AS (
    -- Caso especial ABCE: un alias debe salir en cuatro plantas destino.
    SELECT 'ABCE' AS plant_alias, 'ELECTROLIT' AS plant_id, 1 AS prioridad_variante, 'ABCE multi-planta para riesgos/proyectos' AS comentario UNION ALL
    SELECT 'ABCE', 'FORMAS_SOLIDAS', 1, 'ABCE multi-planta para riesgos/proyectos' UNION ALL
    SELECT 'ABCE', 'LIQUIDOS', 1, 'ABCE multi-planta para riesgos/proyectos' UNION ALL
    SELECT 'ABCE', 'LIOFILIZADOS_NO_ONCO', 1, 'ABCE multi-planta para riesgos/proyectos' UNION ALL

    SELECT 'Centro de Mezclas Tampico', 'SAFE', 1, 'Centro de Mezclas hacia SAFE solo para riesgos/proyectos' UNION ALL
    SELECT 'Peni Orales', 'PENICILINICOS_ORALES', 1, 'Alias operativo de riesgos/proyectos' UNION ALL
    SELECT 'Cefalosporinicos', 'CEFALOS', 1, 'Alias operativo de riesgos/proyectos' UNION ALL
    SELECT 'Cefalosporínicos', 'CEFALOS', 2, 'Variante con acento' UNION ALL

    SELECT 'Centro de Mezclas Mérida', 'SAFE', 1, 'Centro de Mezclas hacia SAFE solo para riesgos/proyectos' UNION ALL
    SELECT 'Centro de Mezclas Merida', 'SAFE', 2, 'Variante sin acento' UNION ALL
    SELECT 'Centro de Mezclas MÃ©rida', 'SAFE', 3, 'Variante con mojibake' UNION ALL
    SELECT 'Centro de Mezclas MÃƒÂ©rida', 'SAFE', 4, 'Variante con doble mojibake' UNION ALL

    SELECT 'Centro de Mezclas Tlatilco', 'SAFE', 1, 'Centro de Mezclas hacia SAFE solo para riesgos/proyectos' UNION ALL

    SELECT 'Centro de Mezclas Culiacán', 'SAFE', 1, 'Centro de Mezclas hacia SAFE solo para riesgos/proyectos' UNION ALL
    SELECT 'Centro de Mezclas Culiacan', 'SAFE', 2, 'Variante sin acento' UNION ALL
    SELECT 'Centro de Mezclas CuliacÃ¡n', 'SAFE', 3, 'Variante con mojibake' UNION ALL
    SELECT 'Centro de Mezclas CuliacÃƒÂ¡n', 'SAFE', 4, 'Variante con doble mojibake' UNION ALL

    SELECT 'Centro de Mezclas Guadalajara', 'SAFE', 1, 'Centro de Mezclas hacia SAFE solo para riesgos/proyectos' UNION ALL

    SELECT 'Centro de Mezclas Hospital Español', 'SAFE', 1, 'Centro de Mezclas hacia SAFE solo para riesgos/proyectos' UNION ALL
    SELECT 'Centro de Mezclas Hospital Espanol', 'SAFE', 2, 'Variante sin acento' UNION ALL
    SELECT 'Centro de Mezclas Hospital EspaÃ±ol', 'SAFE', 3, 'Variante con mojibake' UNION ALL
    SELECT 'Centro de Mezclas Hospital EspaÃƒÂ±ol', 'SAFE', 4, 'Variante con doble mojibake' UNION ALL

    SELECT 'Centro de Mezclas Monterrey', 'SAFE', 1, 'Centro de Mezclas hacia SAFE solo para riesgos/proyectos' UNION ALL

    SELECT 'CDN SMO', 'ALMACENES', 1, 'Centro de distribucion hacia ALMACENES solo para riesgos/proyectos' UNION ALL
    SELECT 'CDN TLJ1', 'ALMACENES', 1, 'Centro de distribucion hacia ALMACENES solo para riesgos/proyectos' UNION ALL
    SELECT 'CDN Álamo', 'ALMACENES', 1, 'Centro de distribucion hacia ALMACENES solo para riesgos/proyectos' UNION ALL
    SELECT 'CDN Alamo', 'ALMACENES', 2, 'Variante sin acento' UNION ALL
    SELECT 'CDN Ãlamo', 'ALMACENES', 3, 'Variante con mojibake' UNION ALL
    SELECT 'CDN ÃƒÂlamo', 'ALMACENES', 4, 'Variante con doble mojibake' UNION ALL

    SELECT 'Laboratorio Tlatilco', 'SAFE', 1, 'Laboratorio Tlatilco hacia SAFE solo para riesgos/proyectos' UNION ALL
    SELECT 'STELLAB', 'CEDE', 1, 'Alias operativo de riesgos/proyectos' UNION ALL
    SELECT 'FLP Av. 8 De Julio', 'FARMACIAS_LA_PAZ', 1, 'Alias operativo de riesgos/proyectos' UNION ALL

    SELECT 'FLP Av. España', 'FARMACIAS_LA_PAZ', 1, 'Alias operativo de riesgos/proyectos' UNION ALL
    SELECT 'FLP Av. Espana', 'FARMACIAS_LA_PAZ', 2, 'Variante sin acento' UNION ALL
    SELECT 'FLP Av. EspaÃ±a', 'FARMACIAS_LA_PAZ', 3, 'Variante con mojibake' UNION ALL
    SELECT 'FLP Av. EspaÃƒÂ±a', 'FARMACIAS_LA_PAZ', 4, 'Variante con doble mojibake' UNION ALL

    SELECT 'IGEIA', 'IGEIA', 1, 'Alias operativo de riesgos/proyectos' UNION ALL

    SELECT 'Rehidratación', 'REHIDRATACION', 1, 'Alias operativo de riesgos/proyectos' UNION ALL
    SELECT 'Rehidratacion', 'REHIDRATACION', 2, 'Variante sin acento' UNION ALL
    SELECT 'RehidrataciÃ³n', 'REHIDRATACION', 3, 'Variante con mojibake' UNION ALL
    SELECT 'RehidrataciÃƒÂ³n', 'REHIDRATACION', 4, 'Variante con doble mojibake' UNION ALL

    SELECT 'SANEFRO Cd. Guzmán', 'SANEFRO', 1, 'SANEFRO hacia plant_id homologado solo para riesgos/proyectos' UNION ALL
    SELECT 'SANEFRO Cd. Guzman', 'SANEFRO', 2, 'Variante sin acento' UNION ALL
    SELECT 'SANEFRO Cd. GuzmÃ¡n', 'SANEFRO', 3, 'Variante con mojibake' UNION ALL
    SELECT 'SANEFRO Cd. GuzmÃƒÂ¡n', 'SANEFRO', 4, 'Variante con doble mojibake' UNION ALL

    SELECT 'SANEFRO Colima', 'SANEFRO', 1, 'SANEFRO hacia plant_id homologado solo para riesgos/proyectos' UNION ALL
    SELECT 'SANEFRO Irapuato', 'SANEFRO', 1, 'SANEFRO hacia plant_id homologado solo para riesgos/proyectos' UNION ALL
    SELECT 'SANEFRO La Paz', 'SANEFRO', 1, 'SANEFRO hacia plant_id homologado solo para riesgos/proyectos' UNION ALL

    SELECT 'SANEFRO León', 'SANEFRO', 1, 'SANEFRO hacia plant_id homologado solo para riesgos/proyectos' UNION ALL
    SELECT 'SANEFRO Leon', 'SANEFRO', 2, 'Variante sin acento' UNION ALL
    SELECT 'SANEFRO LeÃ³n', 'SANEFRO', 3, 'Variante con mojibake' UNION ALL
    SELECT 'SANEFRO LeÃƒÂ³n', 'SANEFRO', 4, 'Variante con doble mojibake' UNION ALL

    SELECT 'SANEFRO Manzanillo', 'SANEFRO', 1, 'SANEFRO hacia plant_id homologado solo para riesgos/proyectos' UNION ALL
    SELECT 'SANEFRO Moctezuma', 'SANEFRO', 1, 'SANEFRO hacia plant_id homologado solo para riesgos/proyectos'
  ),
  alias_normalizados AS (
    SELECT
      plant_alias,
      `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(plant_alias) AS plant_alias_norm,
      plant_id,
      'riesgos_proyectos' AS fuente_origen,
      10 AS prioridad_match,
      TRUE AS activo,
      comentario,
      ROW_NUMBER() OVER (
        PARTITION BY
          `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(plant_alias),
          plant_id
        ORDER BY prioridad_variante, plant_alias
      ) AS rn
    FROM alias_source
  )
  SELECT
    a.plant_alias,
    a.plant_alias_norm,
    a.plant_id,
    a.fuente_origen,
    a.prioridad_match,
    a.activo,
    a.comentario
  FROM alias_normalizados a
  JOIN `psa-intreg-aad.riesgos_plantas_silver.dim_planta` p
    ON a.plant_id = p.plant_id
   AND p.activo = TRUE
  WHERE a.rn = 1
) AS src
ON tgt.plant_alias_norm = src.plant_alias_norm
AND tgt.plant_id = src.plant_id
AND LOWER(TRIM(tgt.fuente_origen)) = 'riesgos_proyectos'
WHEN MATCHED THEN UPDATE SET
  plant_alias = src.plant_alias,
  prioridad_match = src.prioridad_match,
  activo = TRUE,
  comentario = src.comentario,
  updated_at = CURRENT_TIMESTAMP()
WHEN NOT MATCHED THEN INSERT (
  plant_alias,
  plant_alias_norm,
  plant_id,
  fuente_origen,
  prioridad_match,
  activo,
  comentario,
  created_at,
  updated_at
)
VALUES (
  src.plant_alias,
  src.plant_alias_norm,
  src.plant_id,
  src.fuente_origen,
  src.prioridad_match,
  src.activo,
  src.comentario,
  CURRENT_TIMESTAMP(),
  CURRENT_TIMESTAMP()
);

-- 4) SQL preparado para plantas faltantes.
-- NO ejecutar sin validacion de negocio. Se deja como SELECT para revision.
SELECT
  plant_id,
  plant_id AS planta,
  plant_id AS planta_grupo,
  'Por validar' AS marco_sanitario,
  'Por validar' AS complejidad_operativa,
  FALSE AS es_planta_mapa,
  FALSE AS clasificacion_validada,
  TRUE AS activo,
  'Pendiente de validacion por homologacion riesgos/proyectos' AS fuente_definicion
FROM UNNEST([
  'ALMACENES',
  'CEDE',
  'FARMACIAS_LA_PAZ',
  'IGEIA',
  'REHIDRATACION',
  'SANEFRO'
]) AS plant_id
WHERE plant_id NOT IN (
  SELECT plant_id
  FROM `psa-intreg-aad.riesgos_plantas_silver.dim_planta`
);

-- 5) Validaciones posteriores al MERGE y a la actualizacion de la vista Silver.

-- ABCE debe aparecer en 4 plantas.
SELECT
  planta_alias,
  plant_id,
  planta,
  COUNT(*) AS total_registros
FROM `psa-intreg-aad.riesgos_plantas_silver.vw_riesgos_proyectos_planta_mes`
WHERE `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(planta_alias) =
      `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`('ABCE')
GROUP BY planta_alias, plant_id, planta
ORDER BY plant_id;

-- Alias especificos agregados y su destino.
SELECT
  plant_alias,
  plant_alias_norm,
  plant_id,
  fuente_origen,
  activo,
  comentario
FROM `psa-intreg-aad.riesgos_plantas_silver.dim_planta_alias_origen`
WHERE LOWER(TRIM(fuente_origen)) = 'riesgos_proyectos'
ORDER BY plant_alias_norm, plant_id;

-- Pendientes de homologacion en riesgos/proyectos despues del cambio.
SELECT
  planta_alias,
  `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(planta_alias) AS planta_alias_norm,
  COUNT(*) AS total_registros
FROM `psa-intreg-aad.riesgos_plantas_silver.vw_riesgos_proyectos_planta_mes`
WHERE requiere_homologacion_planta = TRUE
GROUP BY planta_alias, planta_alias_norm
ORDER BY total_registros DESC, planta_alias;
