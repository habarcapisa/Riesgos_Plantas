-- Alias Silver por fuente hacia entidad operativa.
-- Permite que PLANTAS use la homologacion actual, mientras SAFE/SANEFRO/etc.
-- conservan el nodo original como entidad visual.

CREATE TABLE IF NOT EXISTS `psa-intreg-aad.riesgos_plantas_silver.dim_entidad_operativa_alias`
(
  fuente_origen STRING OPTIONS(description = 'Fuente donde aplica el alias. Ejemplo: riesgos_proyectos.'),
  alias_origen STRING OPTIONS(description = 'Alias como aparece en la fuente.'),
  alias_origen_norm STRING OPTIONS(description = 'Alias normalizado para matching.'),
  unidad_operativa STRING OPTIONS(description = 'Unidad operativa asignada.'),
  entidad_operativa_id STRING OPTIONS(description = 'Nodo operativo destino.'),
  plant_id STRING OPTIONS(description = 'Plant ID homologado si aplica.'),
  mantener_nombre_origen BOOL OPTIONS(description = 'Indica si debe conservarse el nombre original como nodo visual.'),
  activo BOOL OPTIONS(description = 'Alias activo.'),
  prioridad_match INT64 OPTIONS(description = 'Prioridad de match.'),
  comentario STRING OPTIONS(description = 'Comentario de regla de homologacion.'),
  created_at TIMESTAMP OPTIONS(description = 'Fecha de creacion del registro.'),
  updated_at TIMESTAMP OPTIONS(description = 'Fecha de actualizacion del registro.')
)
OPTIONS(
  description = 'Catalogo de alias por fuente para mapear nombres de origen a entidad operativa sin perder granularidad visual.'
);

MERGE `psa-intreg-aad.riesgos_plantas_silver.dim_entidad_operativa_alias` AS target
USING (
  WITH source_nodes AS (
    SELECT
      TRIM(planta) AS alias_origen,
      UPPER(`psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(TRIM(planta))) AS alias_origen_norm,
      REGEXP_REPLACE(UPPER(`psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(TRIM(planta))), r'[^A-Z0-9]+', '_') AS alias_key
    FROM `psa-cs-logistica-pharma-dev-qa.pharma_silver.proyectos_estrategicos`
    WHERE planta IS NOT NULL
      AND TRIM(planta) <> ''
    GROUP BY alias_origen, alias_origen_norm, alias_key
  ),

  source_classified AS (
    SELECT
      *,
      CASE
        WHEN REGEXP_CONTAINS(alias_key, r'^(CENTRO_DE_MEZCLAS|CENTROS_DE_MEZCLAS|LABORATORIO_TLATILCO|SAFE)') THEN 'SAFE'
        WHEN REGEXP_CONTAINS(alias_key, r'^(FLP|FARMACIA_LA_PAZ|FARMACIAS_LA_PAZ)') THEN 'FARMACIAS_LA_PAZ'
        WHEN REGEXP_CONTAINS(alias_key, r'^SANEFRO') THEN 'SANEFRO'
        WHEN REGEXP_CONTAINS(alias_key, r'^(CDN|ALMACEN)') THEN 'ALMACENES'
        WHEN alias_key IN ('STELLAB', 'CEDE') THEN 'CEDE'
        WHEN alias_key = 'IGEIA' THEN 'IGEIA'
        WHEN REGEXP_CONTAINS(alias_key, r'^REHIDRATACION') THEN 'REHIDRATACION'
        ELSE 'PLANTAS'
      END AS unidad_operativa
    FROM source_nodes
  ),

  non_plant_alias AS (
    SELECT
      'riesgos_proyectos' AS fuente_origen,
      alias_origen,
      alias_origen_norm,
      unidad_operativa,
      CONCAT(
        unidad_operativa,
        '_',
        REGEXP_REPLACE(
          REGEXP_REPLACE(
            REGEXP_REPLACE(alias_key, r'^(CENTRO_DE_MEZCLAS_|CENTROS_DE_MEZCLAS_|FARMACIA_LA_PAZ_|FARMACIAS_LA_PAZ_|SANEFRO_|CDN_|FLP_)', ''),
            r'^_|_$',
            ''
          ),
          r'__+',
          '_'
        )
      ) AS entidad_operativa_id,
      CASE unidad_operativa
        WHEN 'SAFE' THEN 'SAFE'
        WHEN 'FARMACIAS_LA_PAZ' THEN 'FARMACIAS_LA_PAZ'
        WHEN 'SANEFRO' THEN 'SANEFRO'
        WHEN 'ALMACENES' THEN 'ALMACENES'
        WHEN 'CEDE' THEN 'CEDE'
        WHEN 'IGEIA' THEN 'IGEIA'
        WHEN 'REHIDRATACION' THEN 'REHIDRATACION'
        ELSE NULL
      END AS plant_id,
      TRUE AS mantener_nombre_origen,
      TRUE AS activo,
      10 AS prioridad_match,
      'Alias no planta: conserva nodo operativo original y usa unidad_operativa como agrupador.' AS comentario
    FROM source_classified
    WHERE unidad_operativa <> 'PLANTAS'
  ),

  plant_alias_origen AS (
    SELECT
      a.fuente_origen,
      a.plant_alias AS alias_origen,
      a.plant_alias_norm AS alias_origen_norm,
      e.unidad_operativa,
      e.entidad_operativa_id,
      a.plant_id,
      FALSE AS mantener_nombre_origen,
      TRUE AS activo,
      IFNULL(a.prioridad_match, 100) AS prioridad_match,
      'Alias heredado de dim_planta_alias_origen para plantas productivas.' AS comentario
    FROM `psa-intreg-aad.riesgos_plantas_silver.dim_planta_alias_origen` a
    INNER JOIN `psa-intreg-aad.riesgos_plantas_silver.dim_entidad_operativa` e
      ON a.plant_id = e.plant_id
     AND e.unidad_operativa = 'PLANTAS'
     AND e.activo = TRUE
    WHERE a.activo = TRUE
      AND LOWER(TRIM(a.fuente_origen)) = 'riesgos_proyectos'
  ),

  plant_alias_fallback AS (
    SELECT
      'riesgos_proyectos' AS fuente_origen,
      a.plant_alias AS alias_origen,
      a.plant_alias_norm AS alias_origen_norm,
      e.unidad_operativa,
      e.entidad_operativa_id,
      a.plant_id,
      FALSE AS mantener_nombre_origen,
      TRUE AS activo,
      IFNULL(a.prioridad_match, 999) AS prioridad_match,
      'Alias heredado de dim_planta_alias para plantas productivas.' AS comentario
    FROM `psa-intreg-aad.riesgos_plantas_silver.dim_planta_alias` a
    INNER JOIN `psa-intreg-aad.riesgos_plantas_silver.dim_entidad_operativa` e
      ON a.plant_id = e.plant_id
     AND e.unidad_operativa = 'PLANTAS'
     AND e.activo = TRUE
    WHERE a.activo = TRUE
  ),

  plant_alias_source_unvalidated AS (
    SELECT
      'riesgos_proyectos' AS fuente_origen,
      sc.alias_origen,
      sc.alias_origen_norm,
      e.unidad_operativa,
      e.entidad_operativa_id,
      e.plant_id,
      FALSE AS mantener_nombre_origen,
      TRUE AS activo,
      500 AS prioridad_match,
      'Alias PLANTAS observado en fuente de riesgos sin registro en dim_planta; pendiente de validacion.' AS comentario
    FROM source_classified sc
    INNER JOIN `psa-intreg-aad.riesgos_plantas_silver.dim_entidad_operativa` e
      ON sc.alias_key = e.entidad_operativa_id
     AND e.unidad_operativa = 'PLANTAS'
     AND e.activo = TRUE
    WHERE sc.unidad_operativa = 'PLANTAS'
  ),

  source AS (
    SELECT * FROM non_plant_alias
    UNION ALL
    SELECT * FROM plant_alias_origen
    UNION ALL
    SELECT * FROM plant_alias_fallback
    UNION ALL
    SELECT * FROM plant_alias_source_unvalidated
  )

  SELECT *
  FROM source
  QUALIFY ROW_NUMBER() OVER (
    PARTITION BY fuente_origen, alias_origen_norm, entidad_operativa_id
    ORDER BY prioridad_match, mantener_nombre_origen DESC
  ) = 1
) AS source
ON target.fuente_origen = source.fuente_origen
AND target.alias_origen_norm = source.alias_origen_norm
AND target.entidad_operativa_id = source.entidad_operativa_id
WHEN MATCHED THEN UPDATE SET
  alias_origen = source.alias_origen,
  unidad_operativa = source.unidad_operativa,
  plant_id = source.plant_id,
  mantener_nombre_origen = source.mantener_nombre_origen,
  activo = source.activo,
  prioridad_match = source.prioridad_match,
  comentario = source.comentario,
  updated_at = CURRENT_TIMESTAMP()
WHEN NOT MATCHED THEN INSERT (
  fuente_origen,
  alias_origen,
  alias_origen_norm,
  unidad_operativa,
  entidad_operativa_id,
  plant_id,
  mantener_nombre_origen,
  activo,
  prioridad_match,
  comentario,
  created_at,
  updated_at
)
VALUES (
  source.fuente_origen,
  source.alias_origen,
  source.alias_origen_norm,
  source.unidad_operativa,
  source.entidad_operativa_id,
  source.plant_id,
  source.mantener_nombre_origen,
  source.activo,
  source.prioridad_match,
  source.comentario,
  CURRENT_TIMESTAMP(),
  CURRENT_TIMESTAMP()
);

UPDATE `psa-intreg-aad.riesgos_plantas_silver.dim_entidad_operativa_alias` AS target
SET
  activo = FALSE,
  comentario = 'Alias PLANTAS por validar desactivado porque ya existe alias validado hacia planta oficial.',
  updated_at = CURRENT_TIMESTAMP()
WHERE target.fuente_origen = 'riesgos_proyectos'
  AND target.unidad_operativa = 'PLANTAS'
  AND target.comentario LIKE 'Alias PLANTAS observado%'
  AND target.alias_origen_norm IN (
    SELECT DISTINCT plant_alias_norm
    FROM `psa-intreg-aad.riesgos_plantas_silver.dim_planta_alias_origen`
    WHERE activo = TRUE
      AND LOWER(TRIM(fuente_origen)) = 'riesgos_proyectos'
    UNION DISTINCT
    SELECT DISTINCT plant_alias_norm
    FROM `psa-intreg-aad.riesgos_plantas_silver.dim_planta_alias`
    WHERE activo = TRUE
  );
