-- Tabla de validacion de homologacion de plantas para revision experta.
-- No crea objetos, no modifica catalogos y no ejecuta MERGE.
-- Proyecto: psa-intreg-aad
-- Capa: riesgos_plantas_silver

WITH dim_plantas AS (
  SELECT
    plant_id,
    planta,
    planta_grupo,
    marco_sanitario,
    complejidad_operativa,
    activo,
    clasificacion_validada
  FROM `psa-intreg-aad.riesgos_plantas_silver.dim_planta`
),

alias_catalogo AS (
  SELECT
    plant_alias,
    COALESCE(
      NULLIF(TRIM(plant_alias_norm), ''),
      `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(plant_alias)
    ) AS plant_alias_norm,
    plant_id,
    fuente_alias,
    prioridad_match,
    activo,
    comentario,
    created_at,
    updated_at
  FROM `psa-intreg-aad.riesgos_plantas_silver.dim_planta_alias`
  WHERE plant_alias IS NOT NULL
    AND TRIM(plant_alias) <> ''
),

alias_lookup AS (
  SELECT
    plant_alias_norm,
    plant_alias AS alias_catalogo,
    plant_id AS plant_id_catalogo,
    fuente_alias,
    prioridad_match,
    activo AS alias_activo
  FROM alias_catalogo
  QUALIFY ROW_NUMBER() OVER (
    PARTITION BY plant_alias_norm
    ORDER BY
      activo DESC,
      prioridad_match ASC,
      updated_at DESC,
      created_at DESC,
      plant_alias ASC
  ) = 1
),

alias_conflictos AS (
  SELECT
    plant_alias_norm,
    COUNT(*) AS total_alias_catalogo,
    COUNT(DISTINCT plant_id) AS total_plant_ids_catalogo,
    STRING_AGG(DISTINCT plant_id, ', ' ORDER BY plant_id) AS plant_ids_catalogo
  FROM alias_catalogo
  GROUP BY plant_alias_norm
),

fuente_plantas_oficiales AS (
  SELECT
    p.plant_id AS plant_id_origen,
    p.planta AS planta_origen,
    p.planta AS alias_origen,
    `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(p.planta) AS alias_normalizado,
    'Catalogo maestro plantas' AS fuente_origen,
    'psa-intreg-aad.riesgos_plantas_silver.dim_planta' AS tabla_origen,
    'dim_planta.planta' AS campo_origen,
    1 AS total_registros_origen,
    IF(p.activo, 1, 0) AS total_registros_vigentes_o_visibles,
    DATE(NULL) AS primera_fecha,
    DATE(NULL) AS ultima_fecha,
    CONCAT(
      'planta_grupo=', COALESCE(p.planta_grupo, 'S/D'),
      '; marco=', COALESCE(p.marco_sanitario, 'S/D'),
      '; complejidad=', COALESCE(p.complejidad_operativa, 'S/D')
    ) AS ejemplos_contexto
  FROM dim_plantas p
),

fuente_alias_catalogo AS (
  SELECT
    a.plant_id AS plant_id_origen,
    CAST(NULL AS STRING) AS planta_origen,
    a.plant_alias AS alias_origen,
    a.plant_alias_norm AS alias_normalizado,
    'Catalogo alias maestro' AS fuente_origen,
    'psa-intreg-aad.riesgos_plantas_silver.dim_planta_alias' AS tabla_origen,
    'dim_planta_alias.plant_alias' AS campo_origen,
    COUNT(*) AS total_registros_origen,
    COUNTIF(a.activo) AS total_registros_vigentes_o_visibles,
    DATE(MIN(a.created_at)) AS primera_fecha,
    DATE(MAX(COALESCE(a.updated_at, a.created_at))) AS ultima_fecha,
    STRING_AGG(
      DISTINCT CONCAT(
        'plant_id=', COALESCE(a.plant_id, 'S/D'),
        '; fuente_alias=', COALESCE(a.fuente_alias, 'S/D'),
        '; comentario=', COALESCE(a.comentario, 'S/D')
      ),
      ' | '
      LIMIT 5
    ) AS ejemplos_contexto
  FROM alias_catalogo a
  GROUP BY
    a.plant_id,
    a.plant_alias,
    a.plant_alias_norm
),

fuente_riesgos AS (
  SELECT
    ARRAY_AGG(DISTINCT r.plant_id IGNORE NULLS LIMIT 1)[SAFE_OFFSET(0)] AS plant_id_origen,
    ARRAY_AGG(DISTINCT r.planta IGNORE NULLS LIMIT 1)[SAFE_OFFSET(0)] AS planta_origen,
    r.planta_alias AS alias_origen,
    `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(r.planta_alias) AS alias_normalizado,
    'Tabla riesgos/proyectos' AS fuente_origen,
    'psa-intreg-aad.riesgos_plantas_silver.vw_riesgos_proyectos_planta_mes' AS tabla_origen,
    'vw_riesgos_proyectos_planta_mes.planta_alias' AS campo_origen,
    COUNT(*) AS total_registros_origen,
    COUNTIF(
      COALESCE(r.mostrar_en_visuales, 0) = 1
      AND COALESCE(r.es_ultimo_mes_visible_actual, 0) = 1
    ) AS total_registros_vigentes_o_visibles,
    MIN(r.fecha_mes) AS primera_fecha,
    MAX(r.fecha_mes) AS ultima_fecha,
    STRING_AGG(
      DISTINCT CONCAT(
        COALESCE(r.riesgo_ordenado, 'S/C'),
        ': ',
        COALESCE(r.riesgo, 'Sin descripcion'),
        '; nivel=',
        COALESCE(r.nivel_de_riesgo_norm, 'S/D'),
        '; mes=',
        CAST(r.fecha_mes AS STRING)
      ),
      ' | '
      LIMIT 5
    ) AS ejemplos_contexto
  FROM `psa-intreg-aad.riesgos_plantas_silver.vw_riesgos_proyectos_planta_mes` r
  WHERE r.planta_alias IS NOT NULL
    AND TRIM(r.planta_alias) <> ''
  GROUP BY
    r.planta_alias,
    alias_normalizado
),

fuente_sram AS (
  SELECT
    ARRAY_AGG(DISTINCT s.plant_id IGNORE NULLS LIMIT 1)[SAFE_OFFSET(0)] AS plant_id_origen,
    ARRAY_AGG(DISTINCT s.planta IGNORE NULLS LIMIT 1)[SAFE_OFFSET(0)] AS planta_origen,
    s.planta_alias AS alias_origen,
    COALESCE(
      NULLIF(TRIM(s.planta_alias_norm), ''),
      `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(s.planta_alias)
    ) AS alias_normalizado,
    'Tabla SRAM' AS fuente_origen,
    'psa-intreg-aad.riesgos_plantas_silver.vw_sram_normalizadas' AS tabla_origen,
    CONCAT(
      'vw_sram_normalizadas.',
      COALESCE(NULLIF(TRIM(s.planta_alias_origen_campo), ''), 'planta_alias')
    ) AS campo_origen,
    COUNT(*) AS total_registros_origen,
    COUNTIF(
      COALESCE(s.evento_vigente, FALSE)
      AND COALESCE(s.evento_atribuible_planta, FALSE)
    ) AS total_registros_vigentes_o_visibles,
    MIN(s.fecha_evento) AS primera_fecha,
    MAX(s.fecha_evento) AS ultima_fecha,
    STRING_AGG(
      DISTINCT CONCAT(
        'case=',
        COALESCE(s.case_number, 'S/D'),
        '; producto=',
        COALESCE(s.producto, 'S/D'),
        '; lote=',
        COALESCE(s.lote, 'S/D'),
        '; institucion=',
        COALESCE(s.institucion, 'S/D'),
        '; fecha=',
        CAST(s.fecha_evento AS STRING)
      ),
      ' | '
      LIMIT 5
    ) AS ejemplos_contexto
  FROM `psa-intreg-aad.riesgos_plantas_silver.vw_sram_normalizadas` s
  WHERE s.planta_alias IS NOT NULL
    AND TRIM(s.planta_alias) <> ''
  GROUP BY
    s.planta_alias,
    alias_normalizado,
    campo_origen
),

fuente_margen AS (
  SELECT
    ARRAY_AGG(DISTINCT m.plant_id IGNORE NULLS LIMIT 1)[SAFE_OFFSET(0)] AS plant_id_origen,
    CAST(NULL AS STRING) AS planta_origen,
    m.planta_alias AS alias_origen,
    `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(m.planta_alias) AS alias_normalizado,
    'Tabla margen' AS fuente_origen,
    'psa-intreg-aad.riesgos_plantas_silver.fact_margen_planta_mes' AS tabla_origen,
    'fact_margen_planta_mes.planta_alias' AS campo_origen,
    COUNT(*) AS total_registros_origen,
    COUNTIF(COALESCE(m.activo, FALSE)) AS total_registros_vigentes_o_visibles,
    MIN(m.fecha_mes) AS primera_fecha,
    MAX(m.fecha_mes) AS ultima_fecha,
    STRING_AGG(
      DISTINCT CONCAT(
        'fecha=',
        CAST(m.fecha_mes AS STRING),
        '; margen_mensual_mxn=',
        COALESCE(CAST(m.mgn_mensual_mxn AS STRING), 'S/D'),
        '; fuente=',
        COALESCE(m.fuente_dato, 'S/D')
      ),
      ' | '
      LIMIT 5
    ) AS ejemplos_contexto
  FROM `psa-intreg-aad.riesgos_plantas_silver.fact_margen_planta_mes` m
  WHERE m.planta_alias IS NOT NULL
    AND TRIM(m.planta_alias) <> ''
  GROUP BY
    m.planta_alias,
    alias_normalizado
),

aliases_unificados AS (
  SELECT * FROM fuente_plantas_oficiales
  UNION ALL
  SELECT * FROM fuente_alias_catalogo
  UNION ALL
  SELECT * FROM fuente_riesgos
  UNION ALL
  SELECT * FROM fuente_sram
  UNION ALL
  SELECT * FROM fuente_margen
),

validacion AS (
  SELECT
    COALESCE(u.plant_id_origen, l.plant_id_catalogo) AS plant_id,
    p.planta AS planta_homologada,
    p.activo AS planta_activa,
    p.planta_grupo,
    p.marco_sanitario,
    p.complejidad_operativa,
    p.clasificacion_validada,
    u.alias_origen,
    u.alias_normalizado,
    u.fuente_origen,
    u.tabla_origen,
    u.campo_origen,
    u.total_registros_origen,
    u.total_registros_vigentes_o_visibles,
    u.primera_fecha,
    u.ultima_fecha,
    u.ejemplos_contexto,
    l.alias_catalogo,
    l.plant_id_catalogo,
    l.fuente_alias,
    l.alias_activo,
    c.total_alias_catalogo,
    c.total_plant_ids_catalogo,
    c.plant_ids_catalogo,
    CASE
      WHEN COALESCE(u.plant_id_origen, l.plant_id_catalogo) IS NULL
        THEN 'Pendiente sin plant_id homologado'
      WHEN u.plant_id_origen IS NOT NULL
        AND l.plant_id_catalogo IS NOT NULL
        AND u.plant_id_origen <> l.plant_id_catalogo
        THEN 'Posible conflicto entre fuente y catalogo de alias'
      WHEN COALESCE(c.total_plant_ids_catalogo, 0) > 1
        THEN 'Alias apunta a mas de una planta en catalogo'
      WHEN p.activo IS FALSE
        THEN 'Planta homologada inactiva'
      WHEN l.plant_id_catalogo IS NULL
        AND u.fuente_origen NOT IN ('Catalogo maestro plantas', 'Catalogo alias maestro')
        THEN 'Alias existe en fuente pero no en catalogo de alias'
      ELSE 'Alias homologado; validar correspondencia tecnica'
    END AS sugerencia_revision
  FROM aliases_unificados u
  LEFT JOIN alias_lookup l
    ON u.alias_normalizado = l.plant_alias_norm
  LEFT JOIN alias_conflictos c
    ON u.alias_normalizado = c.plant_alias_norm
  LEFT JOIN dim_plantas p
    ON COALESCE(u.plant_id_origen, l.plant_id_catalogo) = p.plant_id
)

SELECT
  plant_id,
  planta_homologada,
  planta_activa,
  planta_grupo,
  marco_sanitario,
  complejidad_operativa,
  clasificacion_validada,
  alias_origen,
  alias_normalizado,
  fuente_origen,
  tabla_origen,
  campo_origen,
  total_registros_origen,
  total_registros_vigentes_o_visibles,
  primera_fecha,
  ultima_fecha,
  ejemplos_contexto,
  alias_catalogo,
  plant_id_catalogo,
  fuente_alias,
  alias_activo,
  total_alias_catalogo,
  total_plant_ids_catalogo,
  plant_ids_catalogo,
  sugerencia_revision,
  CAST(NULL AS STRING) AS planta_correcta_validada_por_experto,
  CAST(NULL AS STRING) AS comentario_experto
FROM validacion
ORDER BY
  CASE
    WHEN plant_id IS NULL THEN 0
    WHEN sugerencia_revision LIKE 'Posible conflicto%' THEN 1
    WHEN sugerencia_revision LIKE 'Alias apunta%' THEN 2
    WHEN sugerencia_revision LIKE 'Alias existe%' THEN 3
    WHEN planta_activa IS FALSE THEN 4
    ELSE 5
  END,
  total_registros_vigentes_o_visibles DESC,
  total_registros_origen DESC,
  planta_homologada,
  alias_origen,
  fuente_origen;
