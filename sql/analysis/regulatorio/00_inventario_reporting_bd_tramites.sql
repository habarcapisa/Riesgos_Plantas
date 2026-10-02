-- Auditoria regulatoria - 00 Inventario del dataset reporting_bd_tramites.
-- BigQuery Standard SQL.
--
-- Alcance:
-- - Solo lectura.
-- - No crea ni modifica objetos.
-- - Prioriza vistas utiles para el anillo Regulatorio del Monitor de Riesgos.

-- 1) Inventario general de vistas con dominio y prioridad sugerida.
WITH tablas AS (
  SELECT
    table_name,
    table_type,
    creation_time,
    ddl
  FROM `psa-intreg-aad.reporting_bd_tramites.INFORMATION_SCHEMA.TABLES`
),
clasificacion AS (
  SELECT
    table_name,
    table_type,
    creation_time,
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
      WHEN REGEXP_CONTAINS(LOWER(table_name), r'estatus|tipo|nivel|motivo|vigencia|planta|titular|linea|forma|pais|catalogo|cat') THEN 'Media'
      ELSE 'Baja'
    END AS prioridad_anillo_regulatorio,
    CASE
      WHEN REGEXP_CONTAINS(LOWER(table_name), r'tramite|solicitud|folio|planificacion') THEN 'Tramites'
      WHEN REGEXP_CONTAINS(LOWER(table_name), r'registro|rgs') THEN 'Registros sanitarios'
      WHEN REGEXP_CONTAINS(LOWER(table_name), r'establecimiento|licencia') THEN 'Establecimientos y licencias'
      WHEN REGEXP_CONTAINS(LOWER(table_name), r'producto|presentacion|forma|linea') THEN 'Producto'
      WHEN REGEXP_CONTAINS(LOWER(table_name), r'titular|razon') THEN 'Titular'
      WHEN REGEXP_CONTAINS(LOWER(table_name), r'prevencion|incumplimiento') THEN 'Prevenciones'
      WHEN REGEXP_CONTAINS(LOWER(table_name), r'estatus|tipo|nivel|motivo|vigencia|catalogo|cat') THEN 'Catalogos'
      WHEN REGEXP_CONTAINS(LOWER(table_name), r'log|bitacora') THEN 'Auditoria tecnica'
      ELSE 'Por clasificar'
    END AS dominio_probable,
    CASE
      WHEN LOWER(table_name) = 'vw_trs_tramite_registro' THEN 'Tramites de registro con riesgo regulatorio, producto problema, prevencion, controlado y estatus.'
      WHEN LOWER(table_name) = 'vw_rgs_registro_sanitario' THEN 'Registro sanitario, vigencia, riesgo, controlado, internacional, titular, fabricante y producto.'
      WHEN LOWER(table_name) = 'vw_establecimientos' THEN 'Documentos de establecimiento; incluye licencia sanitaria, cBPF, registro FDA y vigencias.'
      WHEN LOWER(table_name) = 'vw_est_tramites' THEN 'Tramites de establecimiento con fechas, estatus y comentarios no visibles.'
      WHEN LOWER(table_name) = 'vw_pts_planificacion_tramites_sanitarios' THEN 'Planeacion contra ingreso real y reprogramacion de tramites.'
      WHEN LOWER(table_name) = 'vw_est_prevenciones_seguimiento' THEN 'Seguimiento de prevenciones y respuesta.'
      WHEN LOWER(table_name) = 'vw_licencias_sanitarias_plantas' THEN 'Vista antecedente para relacion licencia sanitaria con plantas del monitor.'
      WHEN LOWER(table_name) = 'vw_relacion_titular_planta_establecimiento' THEN 'Vista antecedente con evidencia y confianza de relacion licencia-planta.'
      WHEN REGEXP_CONTAINS(LOWER(table_name), r'estatus|tipo|nivel|motivo|vigencia') THEN 'Catalogo o dimension de soporte.'
      ELSE 'Uso no prioritario para la primera fase regulatoria.'
    END AS razon_prioridad
  FROM tablas
)
SELECT
  table_name AS nombre_vista,
  table_type AS tipo,
  dominio_probable,
  prioridad_anillo_regulatorio,
  razon_prioridad,
  creation_time
FROM clasificacion
ORDER BY
  CASE prioridad_anillo_regulatorio
    WHEN 'Alta' THEN 1
    WHEN 'Media' THEN 2
    ELSE 3
  END,
  dominio_probable,
  nombre_vista;

-- 2) Conteo de filas para vistas candidatas principales.
-- Para el inventario completo, usar la consulta generadora del bloque 3.
SELECT 'VW_TRS_TRAMITE_REGISTRO' AS nombre_vista, COUNT(*) AS total_filas
FROM `psa-intreg-aad.reporting_bd_tramites.VW_TRS_TRAMITE_REGISTRO`
UNION ALL
SELECT 'vw_trs_tramite_registro', COUNT(*)
FROM `psa-intreg-aad.reporting_bd_tramites.vw_trs_tramite_registro`
UNION ALL
SELECT 'vw_rgs_registro_sanitario', COUNT(*)
FROM `psa-intreg-aad.reporting_bd_tramites.vw_rgs_registro_sanitario`
UNION ALL
SELECT 'vw_establecimientos', COUNT(*)
FROM `psa-intreg-aad.reporting_bd_tramites.vw_establecimientos`
UNION ALL
SELECT 'vw_est_tramites', COUNT(*)
FROM `psa-intreg-aad.reporting_bd_tramites.vw_est_tramites`
UNION ALL
SELECT 'vw_pts_planificacion_tramites_sanitarios', COUNT(*)
FROM `psa-intreg-aad.reporting_bd_tramites.vw_pts_planificacion_tramites_sanitarios`
UNION ALL
SELECT 'vw_est_prevenciones_seguimiento', COUNT(*)
FROM `psa-intreg-aad.reporting_bd_tramites.vw_est_prevenciones_seguimiento`
UNION ALL
SELECT 'vw_plt_planta', COUNT(*)
FROM `psa-intreg-aad.reporting_bd_tramites.vw_plt_planta`
UNION ALL
SELECT 'vw_ttr_titular', COUNT(*)
FROM `psa-intreg-aad.reporting_bd_tramites.vw_ttr_titular`
UNION ALL
SELECT 'vw_licencias_sanitarias_plantas', COUNT(*)
FROM `psa-intreg-aad.reporting_bd_tramites.vw_licencias_sanitarias_plantas`
UNION ALL
SELECT 'vw_relacion_titular_planta_establecimiento', COUNT(*)
FROM `psa-intreg-aad.reporting_bd_tramites.vw_relacion_titular_planta_establecimiento`
ORDER BY nombre_vista;

-- 3) Generador de SQL para contar todas las vistas del dataset.
-- Ejecutar el texto generado solo si se requiere conteo exhaustivo.
SELECT
  STRING_AGG(
    CONCAT(
      'SELECT ',
      TO_JSON_STRING(table_name),
      ' AS nombre_vista, COUNT(*) AS total_filas FROM `psa-intreg-aad.reporting_bd_tramites.',
      table_name,
      '`'
    ),
    '\nUNION ALL\n'
    ORDER BY table_name
  ) AS sql_conteo_total_vistas
FROM `psa-intreg-aad.reporting_bd_tramites.INFORMATION_SCHEMA.TABLES`
WHERE table_type = 'VIEW';
