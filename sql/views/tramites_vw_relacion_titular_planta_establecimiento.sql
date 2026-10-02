-- Vista de analisis para relacionar licencias sanitarias con plantas operativas.
-- Dataset: psa-intreg-aad.reporting_bd_tramites
--
-- Alcance:
-- - No modifica catalogos ni tablas productivas.
-- - No expone razon social.
-- - No une vw_plt_planta.plt_id contra vw_establecimientos.Id_Planta.
-- - Toma la planta operativa desde vw_plt_planta.plt_descripcion.
-- - Usa vw_establecimientos solo como fuente de licencia sanitaria.
-- - Usa registros y tramites como evidencia, no como llave primaria.

CREATE OR REPLACE VIEW `psa-intreg-aad.reporting_bd_tramites.vw_relacion_titular_planta_establecimiento`
OPTIONS (
  description = 'Vista intermedia que relaciona licencias sanitarias con plantas operativas usando evidencia por nombre, domicilio, registros y tramites, sin unir catalogos incompatibles por ID.'
)
AS
WITH documento_tramite AS (
  SELECT
    est_id AS documento_tramite_id,
    est_documento_tramite AS documento_tramite_descripcion,
    est_activo AS documento_tramite_activo,
    recordstamp AS documento_tramite_recordstamp
  FROM `psa-intreg-aad.reporting_bd_tramites.vw_est_documento_tramite`
),

licencias AS (
  SELECT
    EST_Id_Documento AS licencia_sanitaria,
    EST_Documento_Tramite AS tipo_documento_tramite,
    dt.documento_tramite_id,
    EST_Id AS establecimiento_id,
    Id_Planta AS establecimiento_planta_id,
    EST_Planta AS establecimiento_descripcion,
    NULLIF(TRIM(SPLIT(EST_Planta, ':')[SAFE_OFFSET(0)]), '') AS establecimiento_descripcion_normalizada,
    EST_Domicilio AS establecimiento_domicilio,
    EST_Detalle AS establecimiento_detalle,
    NULLIF(TRIM(SPLIT(EST_Detalle, ':')[SAFE_OFFSET(0)]), '') AS establecimiento_detalle_normalizado,
    EST_Actividad_Documento AS establecimiento_actividad_documento,
    EST_Fecha_Emision AS establecimiento_fecha_emision,
    EST_Fecha_vigencia AS establecimiento_fecha_vigencia,
    `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(
      CONCAT(COALESCE(EST_Planta, ''), ' ', COALESCE(EST_Domicilio, ''), ' ', COALESCE(EST_Detalle, ''))
    ) AS licencia_texto_norm,
    GREATEST(
      COALESCE(MAX(_airbyte_extracted_at), TIMESTAMP '1970-01-01 00:00:00 UTC'),
      COALESCE(dt.documento_tramite_recordstamp, TIMESTAMP '1970-01-01 00:00:00 UTC')
    ) AS licencia_recordstamp
  FROM `psa-intreg-aad.reporting_bd_tramites.vw_establecimientos` ve
  LEFT JOIN documento_tramite dt
    ON ve.EST_Documento_Tramite = dt.documento_tramite_descripcion
  WHERE ve.EST_Documento_Tramite = 'Licencia sanitaria'
  GROUP BY
    licencia_sanitaria,
    tipo_documento_tramite,
    documento_tramite_id,
    establecimiento_id,
    establecimiento_planta_id,
    establecimiento_descripcion,
    establecimiento_descripcion_normalizada,
    establecimiento_domicilio,
    establecimiento_detalle,
    establecimiento_detalle_normalizado,
    establecimiento_actividad_documento,
    establecimiento_fecha_emision,
    establecimiento_fecha_vigencia,
    licencia_texto_norm,
    dt.documento_tramite_recordstamp
),

plantas_operativas AS (
  SELECT
    plt_id AS planta_fabricante_id,
    plt_descripcion AS planta_fabricante_descripcion,
    NULLIF(TRIM(SPLIT(plt_descripcion, ':')[SAFE_OFFSET(0)]), '') AS planta_fabricante_nombre_corto,
    `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(plt_descripcion) AS planta_fabricante_descripcion_norm,
    plt_activa AS planta_fabricante_activa,
    recordstamp AS planta_fabricante_recordstamp,
    'vw_plt_planta' AS planta_operativa_origen,
    CASE
      WHEN REGEXP_CONTAINS(`psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(plt_descripcion), r'BIOTEC') THEN 'BIOTEC'
      WHEN REGEXP_CONTAINS(`psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(plt_descripcion), r'FORMAS SOLIDAS') THEN 'FORMAS_SOLIDAS'
      WHEN REGEXP_CONTAINS(`psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(plt_descripcion), r'LIQUIDOS') THEN 'LIQUIDOS'
      WHEN REGEXP_CONTAINS(`psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(plt_descripcion), r'LIOFILIZADOS') THEN 'LIOFILIZADOS_NO_ONCO'
      WHEN REGEXP_CONTAINS(`psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(plt_descripcion), r'ONCO') THEN 'ONCO_INMUNO'
      WHEN REGEXP_CONTAINS(`psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(plt_descripcion), r'ZONA INDUSTRIAL CALLE 7') THEN 'CALLE_7'
      WHEN REGEXP_CONTAINS(`psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(plt_descripcion), r'CEFALOSPORINICOS') THEN 'CEFALOS'
      WHEN REGEXP_CONTAINS(`psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(plt_descripcion), r'AMSA') THEN 'AMSA'
      WHEN REGEXP_CONTAINS(`psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(plt_descripcion), r'ELECTROLIT') THEN 'ELECTROLIT'
      WHEN `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(plt_descripcion) = 'MAQ' THEN 'MAQ'
      WHEN REGEXP_CONTAINS(`psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(plt_descripcion), r'PENICILINICOS ORALES') THEN 'PENICILINICOS_ORALES'
      WHEN REGEXP_CONTAINS(`psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(plt_descripcion), r'PENICILINICOS INYECTABLE') THEN 'PENICILINICOS_INYECTABLES'
      WHEN REGEXP_CONTAINS(`psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(plt_descripcion), r'HORMONALES') THEN 'HORMONALES'
      ELSE NULL
    END AS plant_id_monitor_sugerido
  FROM `psa-intreg-aad.reporting_bd_tramites.vw_plt_planta`
  WHERE NULLIF(TRIM(plt_descripcion), '') IS NOT NULL

  UNION ALL

  -- Fallback controlado: AISSA Edif. J no aparece en vw_plt_planta,
  -- pero si existe como licencia sanitaria/planta de establecimiento.
  SELECT
    -1 * establecimiento_planta_id AS planta_fabricante_id,
    establecimiento_descripcion AS planta_fabricante_descripcion,
    establecimiento_descripcion_normalizada AS planta_fabricante_nombre_corto,
    `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(establecimiento_descripcion) AS planta_fabricante_descripcion_norm,
    TRUE AS planta_fabricante_activa,
    licencia_recordstamp AS planta_fabricante_recordstamp,
    'vw_establecimientos_fallback' AS planta_operativa_origen,
    'AISSA' AS plant_id_monitor_sugerido
  FROM licencias
  WHERE REGEXP_CONTAINS(
    `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(establecimiento_descripcion),
    r'AISSA'
  )
),

registros_por_planta AS (
  SELECT
    r.plt_id_fabricante AS planta_fabricante_id,
    COUNT(DISTINCT r.rgs_id) AS total_registros_sanitarios,
    COUNT(DISTINCT r.rgs_registro_ssa) AS total_registros_ssa,
    ARRAY_AGG(
      DISTINCT r.rgs_registro_ssa
      IGNORE NULLS
      ORDER BY r.rgs_registro_ssa
      LIMIT 20
    ) AS registros_ssa_muestra,
    ARRAY_AGG(
      DISTINCT r.rgs_nombre_comercial
      IGNORE NULLS
      ORDER BY r.rgs_nombre_comercial
      LIMIT 20
    ) AS productos_muestra,
    ARRAY_AGG(
      DISTINCT t.ttr_descripcion
      IGNORE NULLS
      ORDER BY t.ttr_descripcion
      LIMIT 20
    ) AS titulares_registro_muestra,
    MAX(
      GREATEST(
        COALESCE(r.recordstamp, TIMESTAMP '1970-01-01 00:00:00 UTC'),
        COALESCE(t.recordstamp, TIMESTAMP '1970-01-01 00:00:00 UTC')
      )
    ) AS registro_recordstamp
  FROM `psa-intreg-aad.reporting_bd_tramites.vw_rgs_registro_sanitario` r
  LEFT JOIN `psa-intreg-aad.reporting_bd_tramites.vw_ttr_titular` t
    ON r.ttr_id = t.ttr_id
  WHERE r.plt_id_fabricante IS NOT NULL
  GROUP BY r.plt_id_fabricante
),

direct_candidates AS (
  SELECT
    l.licencia_sanitaria,
    p.planta_fabricante_id,
    CASE
      WHEN p.planta_fabricante_descripcion_norm = `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(l.establecimiento_descripcion)
        THEN 'NOMBRE_EXACTO'
      WHEN REGEXP_CONTAINS(p.planta_fabricante_descripcion_norm, r'CALLE 6 NO 2750') AND REGEXP_CONTAINS(l.licencia_texto_norm, r'CALLE 6 NO 2750')
        THEN 'DOMICILIO_CALLE_NUMERO'
      WHEN REGEXP_CONTAINS(p.planta_fabricante_descripcion_norm, r'CALLE 6 NO 2676') AND REGEXP_CONTAINS(l.licencia_texto_norm, r'CALLE 6 NO 2676')
        THEN 'DOMICILIO_CALLE_NUMERO'
      WHEN REGEXP_CONTAINS(p.planta_fabricante_descripcion_norm, r'CALLE 6 NO 2819') AND REGEXP_CONTAINS(l.licencia_texto_norm, r'CALLE 6 NO 2819')
        THEN 'DOMICILIO_CALLE_NUMERO'
      WHEN REGEXP_CONTAINS(p.planta_fabricante_descripcion_norm, r'CALLE 6 NO 2924') AND REGEXP_CONTAINS(l.licencia_texto_norm, r'CALLE 6 NO 2924')
        THEN 'DOMICILIO_CALLE_NUMERO'
      WHEN REGEXP_CONTAINS(p.planta_fabricante_descripcion_norm, r'CALLE 7 NO 1308') AND REGEXP_CONTAINS(l.licencia_texto_norm, r'CALLE 7 NO 1308')
        THEN 'DOMICILIO_CALLE_NUMERO'
      WHEN REGEXP_CONTAINS(p.planta_fabricante_descripcion_norm, r'LAS FLORES NO 56') AND REGEXP_CONTAINS(l.licencia_texto_norm, r'LAS FLORES NO 56')
        THEN 'DOMICILIO_CALLE_NUMERO'
      WHEN REGEXP_CONTAINS(p.planta_fabricante_descripcion_norm, r'MIGUEL ANGEL') AND REGEXP_CONTAINS(l.licencia_texto_norm, r'MIGUEL ANGEL')
        THEN 'DOMICILIO_CALLE_NUMERO'
      WHEN REGEXP_CONTAINS(p.planta_fabricante_descripcion_norm, r'EDIFICIO A B C Y E') AND REGEXP_CONTAINS(l.licencia_texto_norm, r'EDIFICIOS? A B C Y E')
        THEN 'EDIFICIO_TLJ'
      WHEN REGEXP_CONTAINS(p.planta_fabricante_descripcion_norm, r'EDIFICIO H') AND REGEXP_CONTAINS(l.licencia_texto_norm, r'EDIFICIO H')
        THEN 'EDIFICIO_TLJ'
      WHEN REGEXP_CONTAINS(p.planta_fabricante_descripcion_norm, r'EDIFICIO I') AND REGEXP_CONTAINS(l.licencia_texto_norm, r'EDIFICIO I')
        THEN 'EDIFICIO_TLJ'
      WHEN p.planta_operativa_origen = 'vw_establecimientos_fallback'
        AND p.plant_id_monitor_sugerido = 'AISSA'
        AND REGEXP_CONTAINS(l.licencia_texto_norm, r'AISSA')
        THEN 'FALLBACK_ESTABLECIMIENTO_AISSA'
      ELSE NULL
    END AS regla_match,
    CASE
      WHEN p.planta_operativa_origen = 'vw_establecimientos_fallback' THEN 80
      ELSE 100
    END AS score_match,
    CASE
      WHEN p.planta_operativa_origen = 'vw_establecimientos_fallback'
        THEN 'Planta no encontrada en vw_plt_planta; se conserva desde EST_Planta de la licencia sanitaria.'
      ELSE 'Coincidencia directa entre descripcion/domicilio de planta operativa y licencia sanitaria.'
    END AS evidencia_match
  FROM plantas_operativas p
  CROSS JOIN licencias l
),

electrolit_tramite_candidates AS (
  SELECT DISTINCT
    l.licencia_sanitaria,
    p.planta_fabricante_id,
    'TRAMITE_SOLUCIONES_ELECTROLITICAS' AS regla_match,
    85 AS score_match,
    CONCAT(
      'Tramite de establecimiento menciona soluciones electroliticas: ',
      COALESCE(e.est_id_tramite, e.est_folio_ingreso, CAST(e.est_id AS STRING))
    ) AS evidencia_match
  FROM plantas_operativas p
  JOIN `psa-intreg-aad.reporting_bd_tramites.vw_est_tramites` e
    ON REGEXP_CONTAINS(
      `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(
        CONCAT(COALESCE(e.est_descripcion_tramite, ''), ' ', COALESCE(e.est_comentario, ''), ' ', COALESCE(e.est_folio_ingreso, ''), ' ', COALESCE(e.est_id_dictamen, ''))
      ),
      r'(ELECTROLIT|ELECTROLITICAS|SOLURAL)'
    )
  JOIN licencias l
    ON e.est_establecimiento = l.establecimiento_id
  WHERE p.plant_id_monitor_sugerido = 'ELECTROLIT'
),

electrolit_registro_candidates AS (
  SELECT DISTINCT
    l.licencia_sanitaria,
    p.planta_fabricante_id,
    'REGISTRO_TITULAR_EDIFICIO_ABCE' AS regla_match,
    75 AS score_match,
    'Registro sanitario de producto Electrolit tiene titular Edificio A, B, C y E, TLJ.' AS evidencia_match
  FROM plantas_operativas p
  JOIN `psa-intreg-aad.reporting_bd_tramites.vw_rgs_registro_sanitario` r
    ON p.planta_fabricante_id = r.plt_id_fabricante
  JOIN `psa-intreg-aad.reporting_bd_tramites.vw_ttr_titular` t
    ON r.ttr_id = t.ttr_id
  JOIN licencias l
    ON REGEXP_CONTAINS(
      `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(t.ttr_descripcion),
      r'EDIFICIO A B C Y E'
    )
   AND REGEXP_CONTAINS(l.licencia_texto_norm, r'EDIFICIOS? A B C Y E')
  WHERE p.plant_id_monitor_sugerido = 'ELECTROLIT'
    AND REGEXP_CONTAINS(
      `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(r.rgs_nombre_comercial),
      r'(ELECTROLIT|SOLURAL)'
    )
),

candidates AS (
  SELECT * FROM direct_candidates WHERE regla_match IS NOT NULL
  UNION ALL
  SELECT * FROM electrolit_tramite_candidates
  UNION ALL
  SELECT * FROM electrolit_registro_candidates
),

candidates_agg AS (
  SELECT
    licencia_sanitaria,
    planta_fabricante_id,
    MAX(score_match) AS score_match,
    ARRAY_AGG(DISTINCT regla_match IGNORE NULLS ORDER BY regla_match) AS reglas_match,
    ARRAY_AGG(DISTINCT evidencia_match IGNORE NULLS ORDER BY evidencia_match LIMIT 10) AS evidencias_match
  FROM candidates
  GROUP BY licencia_sanitaria, planta_fabricante_id
)

SELECT
  l.licencia_sanitaria,
  l.tipo_documento_tramite,
  l.documento_tramite_id,
  l.establecimiento_id,
  l.establecimiento_planta_id,
  l.establecimiento_descripcion,
  l.establecimiento_descripcion_normalizada,
  l.establecimiento_domicilio,
  l.establecimiento_detalle,
  l.establecimiento_detalle_normalizado,
  l.establecimiento_actividad_documento,
  l.establecimiento_fecha_emision,
  l.establecimiento_fecha_vigencia,

  p.planta_fabricante_id,
  p.planta_fabricante_descripcion,
  p.planta_fabricante_nombre_corto,
  p.planta_fabricante_descripcion_norm,
  p.planta_fabricante_activa,
  p.planta_operativa_origen,
  p.plant_id_monitor_sugerido,
  dp.planta AS plant_id_monitor_descripcion,

  c.score_match,
  CASE
    WHEN c.score_match >= 90 THEN 'ALTA'
    WHEN c.score_match >= 80 THEN 'MEDIA_ALTA'
    WHEN c.score_match >= 70 THEN 'MEDIA'
    ELSE 'BAJA'
  END AS confianza_match,
  c.reglas_match,
  c.evidencias_match,

  COALESCE(r.total_registros_sanitarios, 0) AS total_registros_sanitarios,
  COALESCE(r.total_registros_ssa, 0) AS total_registros_ssa,
  r.registros_ssa_muestra,
  r.productos_muestra,
  r.titulares_registro_muestra,

  'vw_establecimientos + vw_plt_planta + vw_rgs_registro_sanitario + vw_est_tramites' AS fuente_tabla,
  GREATEST(
    COALESCE(l.licencia_recordstamp, TIMESTAMP '1970-01-01 00:00:00 UTC'),
    COALESCE(p.planta_fabricante_recordstamp, TIMESTAMP '1970-01-01 00:00:00 UTC'),
    COALESCE(r.registro_recordstamp, TIMESTAMP '1970-01-01 00:00:00 UTC')
  ) AS fecha_actualizacion,

  'LICENCIA_SANITARIA_PLANTA_OPERATIVA_POR_EVIDENCIA' AS tipo_relacion
FROM candidates_agg c
JOIN licencias l
  ON c.licencia_sanitaria = l.licencia_sanitaria
JOIN plantas_operativas p
  ON c.planta_fabricante_id = p.planta_fabricante_id
LEFT JOIN registros_por_planta r
  ON p.planta_fabricante_id = r.planta_fabricante_id
LEFT JOIN `psa-intreg-aad.riesgos_plantas_silver.dim_planta` dp
  ON p.plant_id_monitor_sugerido = dp.plant_id
ORDER BY
  l.licencia_sanitaria,
  p.plant_id_monitor_sugerido,
  p.planta_fabricante_descripcion;
