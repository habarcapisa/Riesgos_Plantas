-- Auditoria regulatoria - 04 Perfilamiento de volumen, frescura y calidad basica.
-- BigQuery Standard SQL.

-- 1) Volumen y fecha de actualizacion de vistas candidatas.
SELECT 'vw_rgs_registro_sanitario' AS vista, COUNT(*) AS filas, MAX(recordstamp) AS fecha_actualizacion
FROM `psa-intreg-aad.reporting_bd_tramites.vw_rgs_registro_sanitario`
UNION ALL
SELECT 'vw_establecimientos', COUNT(*), MAX(_airbyte_extracted_at)
FROM `psa-intreg-aad.reporting_bd_tramites.vw_establecimientos`
UNION ALL
SELECT 'vw_est_tramites', COUNT(*), MAX(recordstamp)
FROM `psa-intreg-aad.reporting_bd_tramites.vw_est_tramites`
UNION ALL
SELECT 'vw_est_prevenciones_seguimiento', COUNT(*), MAX(recordstamp)
FROM `psa-intreg-aad.reporting_bd_tramites.vw_est_prevenciones_seguimiento`
UNION ALL
SELECT 'vw_plt_planta', COUNT(*), MAX(recordstamp)
FROM `psa-intreg-aad.reporting_bd_tramites.vw_plt_planta`
UNION ALL
SELECT 'vw_ttr_titular', COUNT(*), MAX(recordstamp)
FROM `psa-intreg-aad.reporting_bd_tramites.vw_ttr_titular`
ORDER BY vista;

-- 2) Llaves candidatas: nulos y duplicados.
SELECT
  'VW_TRS_TRAMITE_REGISTRO.TRS_ID' AS llave_candidata,
  COUNT(*) AS filas,
  COUNTIF(TRS_ID IS NULL) AS nulos_llave,
  COUNT(*) - COUNT(DISTINCT TRS_ID) AS duplicados_llave
FROM `psa-intreg-aad.reporting_bd_tramites.VW_TRS_TRAMITE_REGISTRO`
UNION ALL
SELECT
  'vw_rgs_registro_sanitario.rgs_id',
  COUNT(*),
  COUNTIF(rgs_id IS NULL),
  COUNT(*) - COUNT(DISTINCT rgs_id)
FROM `psa-intreg-aad.reporting_bd_tramites.vw_rgs_registro_sanitario`
UNION ALL
SELECT
  'vw_establecimientos.EST_Id',
  COUNT(*),
  COUNTIF(EST_Id IS NULL),
  COUNT(*) - COUNT(DISTINCT EST_Id)
FROM `psa-intreg-aad.reporting_bd_tramites.vw_establecimientos`
UNION ALL
SELECT
  'vw_est_tramites.est_id',
  COUNT(*),
  COUNTIF(est_id IS NULL),
  COUNT(*) - COUNT(DISTINCT est_id)
FROM `psa-intreg-aad.reporting_bd_tramites.vw_est_tramites`
UNION ALL
SELECT
  'vw_pts_planificacion_tramites_sanitarios.PTS_ID',
  COUNT(*),
  COUNTIF(PTS_ID IS NULL),
  COUNT(*) - COUNT(DISTINCT PTS_ID)
FROM `psa-intreg-aad.reporting_bd_tramites.vw_pts_planificacion_tramites_sanitarios`;

-- 3) Rango de fechas principales.
SELECT
  'VW_TRS_TRAMITE_REGISTRO.TRS_FECHA_INGRESO' AS campo_fecha,
  MIN(TRS_FECHA_INGRESO) AS fecha_minima,
  MAX(TRS_FECHA_INGRESO) AS fecha_maxima,
  COUNTIF(TRS_FECHA_INGRESO IS NULL) AS nulos_fecha
FROM `psa-intreg-aad.reporting_bd_tramites.VW_TRS_TRAMITE_REGISTRO`
UNION ALL
SELECT
  'vw_rgs_registro_sanitario.rgs_vigencia',
  MIN(rgs_vigencia),
  MAX(rgs_vigencia),
  COUNTIF(rgs_vigencia IS NULL)
FROM `psa-intreg-aad.reporting_bd_tramites.vw_rgs_registro_sanitario`
UNION ALL
SELECT
  'vw_establecimientos.EST_Fecha_vigencia',
  MIN(EST_Fecha_vigencia),
  MAX(EST_Fecha_vigencia),
  COUNTIF(EST_Fecha_vigencia IS NULL)
FROM `psa-intreg-aad.reporting_bd_tramites.vw_establecimientos`
UNION ALL
SELECT
  'vw_pts_planificacion_tramites_sanitarios.PTS_FECHA_PROGRAMADA_INGRESO',
  MIN(PTS_FECHA_PROGRAMADA_INGRESO),
  MAX(PTS_FECHA_PROGRAMADA_INGRESO),
  COUNTIF(PTS_FECHA_PROGRAMADA_INGRESO IS NULL)
FROM `psa-intreg-aad.reporting_bd_tramites.vw_pts_planificacion_tramites_sanitarios`;

-- 4) Fechas invalidas o inconsistentes.
SELECT
  'Registro sanitario con vigencia anterior a expedicion' AS validacion,
  COUNTIF(rgs_vigencia < rgs_expedicion) AS casos
FROM `psa-intreg-aad.reporting_bd_tramites.vw_rgs_registro_sanitario`
UNION ALL
SELECT
  'Establecimiento con vigencia anterior a emision',
  COUNTIF(EST_Fecha_vigencia < EST_Fecha_Emision)
FROM `psa-intreg-aad.reporting_bd_tramites.vw_establecimientos`
UNION ALL
SELECT
  'Tramite autorizado antes de ingreso',
  COUNTIF(TRS_FECHA_AUTORIZACION < TRS_FECHA_INGRESO)
FROM `psa-intreg-aad.reporting_bd_tramites.VW_TRS_TRAMITE_REGISTRO`
UNION ALL
SELECT
  'Plan con ingreso real antes de programacion',
  COUNTIF(PTS_FECHA_REAL_INGRESO < PTS_FECHA_PROGRAMADA_INGRESO)
FROM `psa-intreg-aad.reporting_bd_tramites.vw_pts_planificacion_tramites_sanitarios`;

-- 5) Posibles problemas de encoding en campos de texto de alto valor.
SELECT
  'VW_TRS_TRAMITE_REGISTRO.TPT_DESCRIPCION' AS campo,
  COUNTIF(REGEXP_CONTAINS(TPT_DESCRIPCION, r'Ã|Â|�')) AS casos_encoding_roto
FROM `psa-intreg-aad.reporting_bd_tramites.VW_TRS_TRAMITE_REGISTRO`
UNION ALL
SELECT
  'vw_establecimientos.EST_Documento_Tramite',
  COUNTIF(REGEXP_CONTAINS(EST_Documento_Tramite, r'Ã|Â|�'))
FROM `psa-intreg-aad.reporting_bd_tramites.vw_establecimientos`
UNION ALL
SELECT
  'vw_rgs_registro_sanitario.rgs_generico',
  COUNTIF(REGEXP_CONTAINS(rgs_generico, r'Ã|Â|�'))
FROM `psa-intreg-aad.reporting_bd_tramites.vw_rgs_registro_sanitario`;
