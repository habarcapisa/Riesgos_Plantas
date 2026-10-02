-- Vista resumen para agrupar plantas operativas por licencia sanitaria.
-- Dataset: psa-intreg-aad.reporting_bd_tramites
--
-- Alcance:
-- - No modifica catalogos ni tablas productivas.
-- - No expone razon social.
-- - Toma como base la vista detallada de licencia sanitaria y planta operativa.
-- - Devuelve una fila por licencia sanitaria con las plantas operativas asociadas.

CREATE OR REPLACE VIEW `psa-intreg-aad.reporting_bd_tramites.vw_licencias_sanitarias_plantas`
OPTIONS (
  description = 'Vista resumen de licencias sanitarias con plantas operativas asociadas por evidencia regulatoria.'
)
AS
WITH detalle AS (
  SELECT *
  FROM `psa-intreg-aad.reporting_bd_tramites.vw_relacion_titular_planta_establecimiento`
),

plantas AS (
  SELECT DISTINCT
    licencia_sanitaria,
    planta_fabricante_id,
    planta_fabricante_descripcion,
    planta_fabricante_nombre_corto,
    planta_fabricante_descripcion_norm,
    planta_fabricante_activa,
    planta_operativa_origen,
    plant_id_monitor_sugerido,
    plant_id_monitor_descripcion,
    score_match,
    confianza_match,
    reglas_match,
    evidencias_match,
    total_registros_sanitarios,
    total_registros_ssa,
    registros_ssa_muestra,
    productos_muestra,
    titulares_registro_muestra
  FROM detalle
),

plantas_por_licencia AS (
  SELECT
    licencia_sanitaria,
    COUNT(DISTINCT planta_fabricante_id) AS total_plantas_fabricante,
    COUNT(DISTINCT plant_id_monitor_sugerido) AS total_plantas_monitor,
    STRING_AGG(
      DISTINCT planta_fabricante_descripcion,
      ', '
      ORDER BY planta_fabricante_descripcion
    ) AS plantas_fabricante_descripcion,
    STRING_AGG(
      DISTINCT plant_id_monitor_sugerido,
      ', '
      ORDER BY plant_id_monitor_sugerido
    ) AS plant_ids_monitor_sugeridos,
    ARRAY_AGG(
      STRUCT(
        planta_fabricante_id,
        planta_fabricante_descripcion,
        planta_fabricante_nombre_corto,
        planta_fabricante_descripcion_norm,
        planta_fabricante_activa,
        planta_operativa_origen,
        plant_id_monitor_sugerido,
        plant_id_monitor_descripcion,
        score_match,
        confianza_match,
        reglas_match,
        evidencias_match,
        total_registros_sanitarios,
        total_registros_ssa,
        registros_ssa_muestra,
        productos_muestra,
        titulares_registro_muestra
      )
      ORDER BY plant_id_monitor_sugerido, planta_fabricante_descripcion
    ) AS plantas_asociadas
  FROM plantas
  GROUP BY licencia_sanitaria
),

metricas AS (
  SELECT
    licencia_sanitaria,
    ANY_VALUE(tipo_documento_tramite) AS tipo_documento_tramite,
    ANY_VALUE(documento_tramite_id) AS documento_tramite_id,
    ANY_VALUE(establecimiento_id) AS establecimiento_id,
    ANY_VALUE(establecimiento_planta_id) AS establecimiento_planta_id,
    ANY_VALUE(establecimiento_descripcion) AS establecimiento_descripcion,
    ANY_VALUE(establecimiento_descripcion_normalizada) AS establecimiento_descripcion_normalizada,
    ANY_VALUE(establecimiento_domicilio) AS establecimiento_domicilio,
    ANY_VALUE(establecimiento_detalle) AS establecimiento_detalle,
    ANY_VALUE(establecimiento_fecha_emision) AS establecimiento_fecha_emision,
    ANY_VALUE(establecimiento_fecha_vigencia) AS establecimiento_fecha_vigencia,
    SUM(COALESCE(total_registros_sanitarios, 0)) AS total_registros_sanitarios,
    SUM(COALESCE(total_registros_ssa, 0)) AS total_registros_ssa,
    MAX(fecha_actualizacion) AS fecha_actualizacion
  FROM detalle
  GROUP BY licencia_sanitaria
)

SELECT
  m.licencia_sanitaria,
  m.tipo_documento_tramite,
  m.documento_tramite_id,
  m.establecimiento_id,
  m.establecimiento_planta_id,
  m.establecimiento_descripcion,
  m.establecimiento_descripcion_normalizada,
  m.establecimiento_domicilio,
  m.establecimiento_detalle,
  m.establecimiento_fecha_emision,
  m.establecimiento_fecha_vigencia,

  p.total_plantas_fabricante,
  p.total_plantas_monitor,
  p.plantas_fabricante_descripcion,
  p.plant_ids_monitor_sugeridos,
  p.plantas_asociadas,

  m.total_registros_sanitarios,
  m.total_registros_ssa,
  m.fecha_actualizacion,

  CASE
    WHEN p.total_plantas_monitor > 1 THEN 'LICENCIA_CON_VARIAS_PLANTAS_MONITOR'
    WHEN p.total_plantas_monitor = 1 THEN 'LICENCIA_CON_UNA_PLANTA_MONITOR'
    ELSE 'LICENCIA_SIN_PLANTA_MONITOR'
  END AS tipo_relacion_licencia_planta
FROM metricas m
LEFT JOIN plantas_por_licencia p
  ON m.licencia_sanitaria = p.licencia_sanitaria
ORDER BY
  m.licencia_sanitaria;
