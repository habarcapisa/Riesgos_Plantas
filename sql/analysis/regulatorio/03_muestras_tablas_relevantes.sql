-- Auditoria regulatoria - 03 Muestras seguras de tablas relevantes.
-- BigQuery Standard SQL.
--
-- Las muestras usan hashes y omiten correos, responsables, domicilios,
-- comentarios, observaciones, nombres completos y texto libre sensible.

-- 1) Tramites de registro: muestra segura.
SELECT
  SUBSTR(TO_HEX(SHA256(CAST(TRS_ID AS STRING))), 1, 12) AS tramite_hash,
  TRS_FECHA_INGRESO AS fecha_ingreso,
  TRS_FECHA_AUTORIZACION AS fecha_autorizacion,
  TRS_RIESGO AS riesgo,
  TRS_RIESGO_REGULATORIO AS riesgo_regulatorio,
  TRS_PRODUCTO_PROBLEMA AS producto_problema,
  TRS_CONTROLADO AS controlado,
  TRS_TRAMITES_PRIORITARIO AS tramite_prioritario,
  TRS_FECHA_PREVENCION IS NOT NULL AS tiene_prevencion,
  TRS_ESTATUS_COFEPRIS AS estatus_cofepris,
  TRS_DIFERENCIA_DE_DIAS_CONTRA_RIS AS diferencia_dias_contra_ris
FROM `psa-intreg-aad.reporting_bd_tramites.VW_TRS_TRAMITE_REGISTRO`
ORDER BY TRS_FECHA_INGRESO DESC
LIMIT 10;

-- 2) Registros sanitarios: muestra segura.
SELECT
  SUBSTR(TO_HEX(SHA256(CAST(rgs_id AS STRING))), 1, 12) AS registro_hash,
  SUBSTR(TO_HEX(SHA256(COALESCE(rgs_registro_ssa, ''))), 1, 12) AS registro_ssa_hash,
  SUBSTR(TO_HEX(SHA256(COALESCE(rgs_nombre_comercial, ''))), 1, 12) AS producto_hash,
  rgs_expedicion,
  rgs_vigencia,
  rgs_riesgo,
  rgs_controlado,
  rgs_internacional,
  rgs_cambio_titularidad,
  ndr_id,
  mdr_id,
  recordstamp
FROM `psa-intreg-aad.reporting_bd_tramites.vw_rgs_registro_sanitario`
ORDER BY rgs_vigencia DESC
LIMIT 10;

-- 3) Establecimientos/licencias: muestra segura.
SELECT
  SUBSTR(TO_HEX(SHA256(CAST(EST_Id AS STRING))), 1, 12) AS establecimiento_hash,
  SUBSTR(TO_HEX(SHA256(COALESCE(EST_Id_Documento, ''))), 1, 12) AS documento_hash,
  EST_Documento_Tramite AS documento_tramite,
  EST_Fecha_Emision AS fecha_emision,
  EST_Fecha_vigencia AS fecha_vigencia,
  Planta_Activa AS planta_activa,
  _airbyte_extracted_at AS fecha_extraccion
FROM `psa-intreg-aad.reporting_bd_tramites.vw_establecimientos`
WHERE EST_Documento_Tramite IN ('Licencia sanitaria', 'cBPF COFEPRIS Planta', 'Registro de planta FDA')
ORDER BY EST_Fecha_Emision DESC
LIMIT 10;

-- 4) Tramites de establecimiento: muestra segura.
SELECT
  SUBSTR(TO_HEX(SHA256(CAST(est_id AS STRING))), 1, 12) AS tramite_establecimiento_hash,
  SUBSTR(TO_HEX(SHA256(CAST(est_establecimiento AS STRING))), 1, 12) AS establecimiento_hash,
  est_fecha_ingreso,
  est_fecha_tentativa_inicio,
  est_fecha_tentativa_fin,
  est_fecha_dictamen,
  est_fecha_emision,
  est_fecha_vigencia,
  est_estatus_cofepris,
  est_riesgo,
  recordstamp
FROM `psa-intreg-aad.reporting_bd_tramites.vw_est_tramites`
ORDER BY est_fecha_ingreso DESC
LIMIT 10;

-- 5) Prevenciones y seguimiento: muestra segura.
SELECT
  SUBSTR(TO_HEX(SHA256(CAST(est_id AS STRING))), 1, 12) AS prevencion_hash,
  SUBSTR(TO_HEX(SHA256(CAST(est_tramite AS STRING))), 1, 12) AS tramite_hash,
  est_fecha_pre_seg,
  est_aplica_prevencion,
  est_fecha_autoridad_respuesta_pre_seg,
  est_fecha_respuesta,
  est_estatus_cofepris,
  recordstamp
FROM `psa-intreg-aad.reporting_bd_tramites.vw_est_prevenciones_seguimiento`
ORDER BY est_fecha_pre_seg DESC
LIMIT 10;

-- 6) Planificacion de tramites sanitarios: muestra segura.
SELECT
  SUBSTR(TO_HEX(SHA256(CAST(PTS_ID AS STRING))), 1, 12) AS plan_hash,
  SUBSTR(TO_HEX(SHA256(CAST(RGS_ID AS STRING))), 1, 12) AS registro_hash,
  PTS_RIESGO AS riesgo,
  PTS_FECHA_PROGRAMADA_INGRESO AS fecha_programada,
  PTS_FECHA_REPROGRAMADA_INGRESO AS fecha_reprogramada,
  PTS_FECHA_REAL_INGRESO AS fecha_real,
  RGS_ID IS NOT NULL AS tiene_registro
FROM `psa-intreg-aad.reporting_bd_tramites.vw_pts_planificacion_tramites_sanitarios`
ORDER BY COALESCE(PTS_FECHA_REPROGRAMADA_INGRESO, PTS_FECHA_PROGRAMADA_INGRESO) DESC
LIMIT 10;

-- 7) Relacion licencia-planta: muestra segura con confianza, sin domicilio ni nombres.
SELECT
  SUBSTR(TO_HEX(SHA256(COALESCE(licencia_sanitaria, ''))), 1, 12) AS licencia_hash,
  SUBSTR(TO_HEX(SHA256(CAST(establecimiento_id AS STRING))), 1, 12) AS establecimiento_hash,
  plant_id_monitor_sugerido,
  confianza_match,
  score_match,
  total_registros_sanitarios,
  total_registros_ssa,
  tipo_relacion
FROM `psa-intreg-aad.reporting_bd_tramites.vw_relacion_titular_planta_establecimiento`
ORDER BY licencia_hash, plant_id_monitor_sugerido
LIMIT 10;
