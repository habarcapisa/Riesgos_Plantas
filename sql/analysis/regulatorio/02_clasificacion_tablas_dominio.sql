-- Auditoria regulatoria - 02 Clasificacion de vistas por dominio.
-- BigQuery Standard SQL.

WITH columnas AS (
  SELECT
    table_name,
    ARRAY_AGG(column_name ORDER BY ordinal_position) AS columnas_vista,
    COUNT(*) AS total_columnas
  FROM `psa-intreg-aad.reporting_bd_tramites.INFORMATION_SCHEMA.COLUMNS`
  GROUP BY table_name
),
clasificacion AS (
  SELECT
    table_name,
    total_columnas,
    CASE
      WHEN LOWER(table_name) IN ('vw_trs_tramite_registro', 'vw_est_tramites', 'vw_pts_planificacion_tramites_sanitarios') THEN 'Tramites'
      WHEN LOWER(table_name) IN ('vw_rgs_registro_sanitario', 'vw_df_registros_pisa') THEN 'Registros sanitarios'
      WHEN LOWER(table_name) IN ('vw_establecimientos', 'vw_est_establecimientos', 'vw_licencias_sanitarias_plantas', 'vw_relacion_titular_planta_establecimiento') THEN 'Establecimientos y licencias'
      WHEN LOWER(table_name) IN ('vw_est_prevenciones_seguimiento', 'vw_est_prevencion', 'vw_icp_incumplimiento_prevencion') THEN 'Prevenciones'
      WHEN REGEXP_CONTAINS(LOWER(table_name), r'titular|razon') THEN 'Titular'
      WHEN REGEXP_CONTAINS(LOWER(table_name), r'linea|forma|presentacion|producto') THEN 'Producto'
      WHEN REGEXP_CONTAINS(LOWER(table_name), r'estatus|tipo|nivel|motivo|vigencia|pais|catalogo|cat') THEN 'Catalogos'
      WHEN REGEXP_CONTAINS(LOWER(table_name), r'log|bitacora|perfil|usuario|correo') THEN 'Auditoria tecnica o seguridad'
      ELSE 'Por clasificar'
    END AS dominio,
    CASE
      WHEN LOWER(table_name) IN (
        'vw_trs_tramite_registro',
        'vw_rgs_registro_sanitario',
        'vw_establecimientos',
        'vw_est_tramites',
        'vw_pts_planificacion_tramites_sanitarios',
        'vw_est_prevenciones_seguimiento',
        'vw_licencias_sanitarias_plantas',
        'vw_relacion_titular_planta_establecimiento'
      ) THEN 'Alta'
      WHEN REGEXP_CONTAINS(LOWER(table_name), r'estatus|tipo|nivel|motivo|vigencia|planta|titular|linea|forma') THEN 'Media'
      ELSE 'Baja'
    END AS prioridad_anillo_regulatorio,
    columnas_vista
  FROM columnas
)
SELECT
  dominio,
  prioridad_anillo_regulatorio,
  COUNT(*) AS total_vistas,
  ARRAY_AGG(table_name ORDER BY table_name) AS vistas
FROM clasificacion
GROUP BY dominio, prioridad_anillo_regulatorio
ORDER BY
  CASE prioridad_anillo_regulatorio WHEN 'Alta' THEN 1 WHEN 'Media' THEN 2 ELSE 3 END,
  dominio;

-- Detalle por vista con columnas principales.
WITH columnas AS (
  SELECT
    table_name,
    ARRAY_AGG(column_name ORDER BY ordinal_position) AS columnas_vista,
    COUNT(*) AS total_columnas
  FROM `psa-intreg-aad.reporting_bd_tramites.INFORMATION_SCHEMA.COLUMNS`
  GROUP BY table_name
),
clasificacion AS (
  SELECT
    table_name,
    total_columnas,
    CASE
      WHEN LOWER(table_name) IN ('vw_trs_tramite_registro', 'vw_est_tramites', 'vw_pts_planificacion_tramites_sanitarios') THEN 'Tramites'
      WHEN LOWER(table_name) IN ('vw_rgs_registro_sanitario', 'vw_df_registros_pisa') THEN 'Registros sanitarios'
      WHEN LOWER(table_name) IN ('vw_establecimientos', 'vw_est_establecimientos', 'vw_licencias_sanitarias_plantas', 'vw_relacion_titular_planta_establecimiento') THEN 'Establecimientos y licencias'
      WHEN LOWER(table_name) IN ('vw_est_prevenciones_seguimiento', 'vw_est_prevencion', 'vw_icp_incumplimiento_prevencion') THEN 'Prevenciones'
      WHEN REGEXP_CONTAINS(LOWER(table_name), r'titular|razon') THEN 'Titular'
      WHEN REGEXP_CONTAINS(LOWER(table_name), r'linea|forma|presentacion|producto') THEN 'Producto'
      WHEN REGEXP_CONTAINS(LOWER(table_name), r'estatus|tipo|nivel|motivo|vigencia|pais|catalogo|cat') THEN 'Catalogos'
      WHEN REGEXP_CONTAINS(LOWER(table_name), r'log|bitacora|perfil|usuario|correo') THEN 'Auditoria tecnica o seguridad'
      ELSE 'Por clasificar'
    END AS dominio,
    CASE
      WHEN LOWER(table_name) IN (
        'vw_trs_tramite_registro',
        'vw_rgs_registro_sanitario',
        'vw_establecimientos',
        'vw_est_tramites',
        'vw_pts_planificacion_tramites_sanitarios',
        'vw_est_prevenciones_seguimiento',
        'vw_licencias_sanitarias_plantas',
        'vw_relacion_titular_planta_establecimiento'
      ) THEN 'Alta'
      WHEN REGEXP_CONTAINS(LOWER(table_name), r'estatus|tipo|nivel|motivo|vigencia|planta|titular|linea|forma') THEN 'Media'
      ELSE 'Baja'
    END AS prioridad_anillo_regulatorio,
    columnas_vista
  FROM columnas
)
SELECT
  table_name AS vista,
  dominio,
  prioridad_anillo_regulatorio,
  total_columnas,
  ARRAY_TO_STRING(ARRAY_SLICE(columnas_vista, 0, 15), ', ') AS columnas_principales
FROM clasificacion
ORDER BY
  CASE prioridad_anillo_regulatorio WHEN 'Alta' THEN 1 WHEN 'Media' THEN 2 ELSE 3 END,
  dominio,
  vista;
