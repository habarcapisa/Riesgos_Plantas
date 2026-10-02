-- Dimension Silver de entidad operativa.
-- Objetivo: separar unidad_operativa del nodo visual sin modificar dim_planta
-- ni sus alias actuales. Ejecutar antes de la vista Silver 05.

CREATE TABLE IF NOT EXISTS `psa-intreg-aad.riesgos_plantas_silver.dim_entidad_operativa`
(
  entidad_operativa_id STRING OPTIONS(description = 'Identificador unico del nodo operativo usado para visualizacion y relacion con riesgos.'),
  entidad_operativa_nombre STRING OPTIONS(description = 'Nombre legible del nodo operativo o planta que se muestra en visuales.'),
  entidad_operativa_nombre_norm STRING OPTIONS(description = 'Nombre normalizado del nodo operativo para homologacion.'),
  plant_id STRING OPTIONS(description = 'Identificador de planta homologada cuando aplique. Para unidades no planta conserva el agrupador compatible.'),
  planta_homologada STRING OPTIONS(description = 'Nombre de planta homologada cuando aplique.'),
  unidad_negocio STRING OPTIONS(description = 'Unidad de negocio principal observada en la fuente de riesgos.'),
  licencia_sanitaria STRING OPTIONS(description = 'Licencia sanitaria asociada cuando exista.'),
  establecimiento STRING OPTIONS(description = 'Establecimiento asociado cuando exista.'),
  licencia_establecimiento STRING OPTIONS(description = 'Concatenacion de licencia sanitaria y establecimiento para filtro jerarquico.'),
  unidad_operativa STRING OPTIONS(description = 'Agrupador operativo superior a planta. Ejemplo: PLANTAS, SAFE, ALMACENES, SANEFRO, FARMACIAS_LA_PAZ, CEDE, IGEIA.'),
  tipo_entidad_operativa STRING OPTIONS(description = 'Tipo de nodo: PLANTA, CENTRO_MEZCLAS, FARMACIA, ALMACEN, CLINICA, CEDE, IGEIA, REHIDRATACION, OTRO.'),
  marco_sanitario STRING OPTIONS(description = 'Marco sanitario para mapa: Nacional, Internacional o Por validar.'),
  complejidad_operativa STRING OPTIONS(description = 'Complejidad operativa para mapa: Baja, Media, Alta o Por validar.'),
  activo BOOL OPTIONS(description = 'Indica si el nodo operativo esta activo para visualizacion.'),
  fuente_origen STRING OPTIONS(description = 'Fuente desde la cual se construyo o valido este nodo.'),
  comentario STRING OPTIONS(description = 'Comentario de validacion o pendiente.'),
  created_at TIMESTAMP OPTIONS(description = 'Fecha de creacion del registro.'),
  updated_at TIMESTAMP OPTIONS(description = 'Fecha de ultima actualizacion del registro.')
)
OPTIONS(
  description = 'Dimension maestra de entidades operativas para segmentar riesgos por unidad de negocio, licencia/establecimiento, unidad operativa y nodo visual.'
);

MERGE `psa-intreg-aad.riesgos_plantas_silver.dim_entidad_operativa` AS target
USING (
  WITH traditional_plants AS (
    SELECT 'ELECTROLIT' AS plant_id UNION ALL
    SELECT 'FORMAS_SOLIDAS' UNION ALL
    SELECT 'LIQUIDOS' UNION ALL
    SELECT 'LIOFILIZADOS_NO_ONCO' UNION ALL
    SELECT 'BIOTEC' UNION ALL
    SELECT 'ONCO_INMUNO' UNION ALL
    SELECT 'AMSA' UNION ALL
    SELECT 'CEFALOS' UNION ALL
    SELECT 'PENICILINICOS_INYECTABLES' UNION ALL
    SELECT 'PENICILINICOS_ORALES' UNION ALL
    SELECT 'CALLE_7' UNION ALL
    SELECT 'PYMPSA' UNION ALL
    SELECT 'SALUD_ANIMAL' UNION ALL
    SELECT 'HORMONALES' UNION ALL
    SELECT 'MAQ'
  ),

  licencias_raw AS (
    SELECT
      TRIM(plant_id_monitor) AS plant_id,
      licencia_sanitaria,
      establecimiento_descripcion
    FROM `psa-intreg-aad.reporting_bd_tramites.vw_licencias_sanitarias_plantas`,
    UNNEST(SPLIT(IFNULL(plant_ids_monitor_sugeridos, ''), ',')) AS plant_id_monitor
    WHERE TRIM(plant_id_monitor) <> ''
  ),

  licencias AS (
    SELECT
      plant_id,
      ARRAY_AGG(
        STRUCT(
          licencia_sanitaria,
          establecimiento_descripcion
        )
        ORDER BY licencia_sanitaria, establecimiento_descripcion
        LIMIT 1
      )[OFFSET(0)] AS licencia
    FROM licencias_raw
    GROUP BY plant_id
  ),

  plantas AS (
    SELECT
      p.plant_id AS entidad_operativa_id,
      p.planta AS entidad_operativa_nombre,
      `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(p.planta) AS entidad_operativa_nombre_norm,
      p.plant_id,
      p.planta AS planta_homologada,
      CASE
        WHEN p.plant_id IN ('AISSA', 'CALLE_7') THEN 'Farma'
        WHEN p.plant_id = 'WACO' THEN 'Electrolit'
        ELSE CAST(NULL AS STRING)
      END AS unidad_negocio,
      l.licencia.licencia_sanitaria AS licencia_sanitaria,
      l.licencia.establecimiento_descripcion AS establecimiento,
      CASE
        WHEN l.licencia.licencia_sanitaria IS NULL AND l.licencia.establecimiento_descripcion IS NULL THEN NULL
        ELSE CONCAT(
          IFNULL(l.licencia.licencia_sanitaria, 'Sin licencia'),
          ' - ',
          IFNULL(l.licencia.establecimiento_descripcion, 'Sin establecimiento')
        )
      END AS licencia_establecimiento,
      'PLANTAS' AS unidad_operativa,
      'PLANTA' AS tipo_entidad_operativa,
      p.marco_sanitario,
      p.complejidad_operativa,
      TRUE AS activo,
      'dim_planta' AS fuente_origen,
      IF(p.plant_id = 'MAQ', 'MAQ queda en PLANTAS por dato vigente observado; sujeto a validacion de negocio.', 'Planta productiva tradicional.') AS comentario
    FROM `psa-intreg-aad.riesgos_plantas_silver.dim_planta` p
    INNER JOIN traditional_plants t
      ON p.plant_id = t.plant_id
    LEFT JOIN licencias l
      ON p.plant_id = l.plant_id
    WHERE p.activo = TRUE
  ),

  source_nodes AS (
    SELECT
      TRIM(planta) AS alias_origen,
      UPPER(`psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(TRIM(planta))) AS alias_norm,
      REGEXP_REPLACE(UPPER(`psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(TRIM(planta))), r'[^A-Z0-9]+', '_') AS alias_key,
      ARRAY_AGG(DISTINCT unidad_negocio IGNORE NULLS ORDER BY unidad_negocio LIMIT 1)[SAFE_OFFSET(0)] AS unidad_negocio
    FROM `psa-cs-logistica-pharma-dev-qa.pharma_silver.proyectos_estrategicos`
    WHERE planta IS NOT NULL
      AND TRIM(planta) <> ''
    GROUP BY alias_origen, alias_norm, alias_key
  ),

  source_classified AS (
    SELECT
      * REPLACE (
        CASE
          WHEN alias_key IN ('AISSA', 'CALLE_7') THEN 'Farma'
          WHEN alias_key = 'WACO' THEN 'Electrolit'
          ELSE unidad_negocio
        END AS unidad_negocio
      ),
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

  plant_aliases_validated AS (
    SELECT DISTINCT plant_alias_norm
    FROM `psa-intreg-aad.riesgos_plantas_silver.dim_planta_alias_origen`
    WHERE activo = TRUE
      AND LOWER(TRIM(fuente_origen)) = 'riesgos_proyectos'
    UNION DISTINCT
    SELECT DISTINCT plant_alias_norm
    FROM `psa-intreg-aad.riesgos_plantas_silver.dim_planta_alias`
    WHERE activo = TRUE
  ),

  non_plant_nodes AS (
    SELECT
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
      alias_origen AS entidad_operativa_nombre,
      alias_norm AS entidad_operativa_nombre_norm,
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
      unidad_negocio,
      unidad_operativa,
      CASE
        WHEN unidad_operativa = 'SAFE' AND REGEXP_CONTAINS(alias_key, r'^LABORATORIO') THEN 'LABORATORIO'
        WHEN unidad_operativa = 'SAFE' THEN 'CENTRO_MEZCLAS'
        WHEN unidad_operativa = 'FARMACIAS_LA_PAZ' THEN 'FARMACIA'
        WHEN unidad_operativa = 'SANEFRO' THEN 'CLINICA'
        WHEN unidad_operativa = 'ALMACENES' THEN 'ALMACEN'
        WHEN unidad_operativa = 'CEDE' THEN 'CEDE'
        WHEN unidad_operativa = 'IGEIA' THEN 'IGEIA'
        WHEN unidad_operativa = 'REHIDRATACION' THEN 'REHIDRATACION'
        ELSE 'OTRO'
      END AS tipo_entidad_operativa
    FROM source_classified
    WHERE unidad_operativa <> 'PLANTAS'
  ),

  no_plantas AS (
    SELECT
      n.entidad_operativa_id,
      n.entidad_operativa_nombre,
      n.entidad_operativa_nombre_norm,
      n.plant_id,
      p.planta AS planta_homologada,
      n.unidad_negocio,
      CAST(NULL AS STRING) AS licencia_sanitaria,
      CAST(NULL AS STRING) AS establecimiento,
      CAST(NULL AS STRING) AS licencia_establecimiento,
      n.unidad_operativa,
      n.tipo_entidad_operativa,
      COALESCE(NULLIF(p.marco_sanitario, 'Por validar'), 'Nacional') AS marco_sanitario,
      COALESCE(NULLIF(p.complejidad_operativa, 'Por validar'), 'Media') AS complejidad_operativa,
      TRUE AS activo,
      'proyectos_estrategicos' AS fuente_origen,
      'Nodo no planta preservado desde la fuente de riesgos; licencia/establecimiento pendiente de validacion.' AS comentario
    FROM non_plant_nodes n
    LEFT JOIN `psa-intreg-aad.riesgos_plantas_silver.dim_planta` p
      ON n.plant_id = p.plant_id
     AND p.activo = TRUE
  ),

  plantas_origen_por_validar AS (
    SELECT
      sc.alias_key AS entidad_operativa_id,
      sc.alias_origen AS entidad_operativa_nombre,
      sc.alias_norm AS entidad_operativa_nombre_norm,
      sc.alias_key AS plant_id,
      sc.alias_origen AS planta_homologada,
      sc.unidad_negocio,
      CAST(NULL AS STRING) AS licencia_sanitaria,
      CAST(NULL AS STRING) AS establecimiento,
      CAST(NULL AS STRING) AS licencia_establecimiento,
      'PLANTAS' AS unidad_operativa,
      'PLANTA' AS tipo_entidad_operativa,
      'Por validar' AS marco_sanitario,
      'Media' AS complejidad_operativa,
      TRUE AS activo,
      'proyectos_estrategicos' AS fuente_origen,
      'Nodo PLANTAS observado en fuente de riesgos sin registro en dim_planta; pendiente de validacion.' AS comentario
    FROM source_classified sc
    LEFT JOIN traditional_plants t
      ON sc.alias_key = t.plant_id
    LEFT JOIN plant_aliases_validated pav
      ON sc.alias_norm = pav.plant_alias_norm
    WHERE sc.unidad_operativa = 'PLANTAS'
      AND t.plant_id IS NULL
      AND pav.plant_alias_norm IS NULL
  ),

  source AS (
    SELECT * FROM plantas
    UNION ALL
    SELECT * FROM no_plantas
    UNION ALL
    SELECT * FROM plantas_origen_por_validar
  )

  SELECT *
  FROM source
  QUALIFY ROW_NUMBER() OVER (
    PARTITION BY entidad_operativa_id
    ORDER BY CASE WHEN unidad_operativa = 'PLANTAS' THEN 0 ELSE 1 END, entidad_operativa_nombre
  ) = 1
) AS source
ON target.entidad_operativa_id = source.entidad_operativa_id
WHEN MATCHED THEN UPDATE SET
  entidad_operativa_nombre = source.entidad_operativa_nombre,
  entidad_operativa_nombre_norm = source.entidad_operativa_nombre_norm,
  plant_id = source.plant_id,
  planta_homologada = source.planta_homologada,
  unidad_negocio = source.unidad_negocio,
  licencia_sanitaria = source.licencia_sanitaria,
  establecimiento = source.establecimiento,
  licencia_establecimiento = source.licencia_establecimiento,
  unidad_operativa = source.unidad_operativa,
  tipo_entidad_operativa = source.tipo_entidad_operativa,
  marco_sanitario = source.marco_sanitario,
  complejidad_operativa = source.complejidad_operativa,
  activo = source.activo,
  fuente_origen = source.fuente_origen,
  comentario = source.comentario,
  updated_at = CURRENT_TIMESTAMP()
WHEN NOT MATCHED THEN INSERT (
  entidad_operativa_id,
  entidad_operativa_nombre,
  entidad_operativa_nombre_norm,
  plant_id,
  planta_homologada,
  unidad_negocio,
  licencia_sanitaria,
  establecimiento,
  licencia_establecimiento,
  unidad_operativa,
  tipo_entidad_operativa,
  marco_sanitario,
  complejidad_operativa,
  activo,
  fuente_origen,
  comentario,
  created_at,
  updated_at
)
VALUES (
  source.entidad_operativa_id,
  source.entidad_operativa_nombre,
  source.entidad_operativa_nombre_norm,
  source.plant_id,
  source.planta_homologada,
  source.unidad_negocio,
  source.licencia_sanitaria,
  source.establecimiento,
  source.licencia_establecimiento,
  source.unidad_operativa,
  source.tipo_entidad_operativa,
  source.marco_sanitario,
  source.complejidad_operativa,
  source.activo,
  source.fuente_origen,
  source.comentario,
  CURRENT_TIMESTAMP(),
  CURRENT_TIMESTAMP()
);

UPDATE `psa-intreg-aad.riesgos_plantas_silver.dim_entidad_operativa` AS target
SET
  activo = FALSE,
  comentario = 'Nodo PLANTAS observado en fuente, desactivado porque ya existe alias validado hacia planta oficial.',
  updated_at = CURRENT_TIMESTAMP()
WHERE target.fuente_origen = 'proyectos_estrategicos'
  AND target.unidad_operativa = 'PLANTAS'
  AND target.tipo_entidad_operativa = 'PLANTA'
  AND target.entidad_operativa_nombre_norm IN (
    SELECT DISTINCT plant_alias_norm
    FROM `psa-intreg-aad.riesgos_plantas_silver.dim_planta_alias_origen`
    WHERE activo = TRUE
      AND LOWER(TRIM(fuente_origen)) = 'riesgos_proyectos'
    UNION DISTINCT
    SELECT DISTINCT plant_alias_norm
    FROM `psa-intreg-aad.riesgos_plantas_silver.dim_planta_alias`
    WHERE activo = TRUE
  );

UPDATE `psa-intreg-aad.riesgos_plantas_silver.dim_entidad_operativa` AS target
SET
  unidad_negocio = CASE
    WHEN target.entidad_operativa_id IN ('AISSA', 'CALLE_7') THEN 'Farma'
    WHEN target.entidad_operativa_id = 'WACO' THEN 'Electrolit'
    ELSE target.unidad_negocio
  END,
  unidad_operativa = 'PLANTAS',
  tipo_entidad_operativa = 'PLANTA',
  marco_sanitario = CASE
    WHEN target.entidad_operativa_id IN ('AISSA', 'WACO')
      AND (target.marco_sanitario IS NULL OR target.marco_sanitario = 'Por validar')
      THEN 'Nacional'
    ELSE target.marco_sanitario
  END,
  complejidad_operativa = CASE
    WHEN target.entidad_operativa_id IN ('AISSA', 'WACO')
      AND (target.complejidad_operativa IS NULL OR target.complejidad_operativa = 'Por validar')
      THEN 'Media'
    ELSE target.complejidad_operativa
  END,
  comentario = CONCAT(
    IFNULL(target.comentario, ''),
    ' Normalizacion de negocio: AISSA y CALLE 7 pertenecen a Farma; WACO pertenece a Electrolit; los tres permanecen en PLANTAS. AISSA/WACO usan marco y complejidad temporal por validar cuando no exista posicion oficial.'
  ),
  updated_at = CURRENT_TIMESTAMP()
WHERE target.entidad_operativa_id IN ('AISSA', 'WACO', 'CALLE_7');
