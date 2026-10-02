-- Auditoria regulatoria - 05 Relaciones candidatas.
-- BigQuery Standard SQL.
--
-- Nota:
-- - No asumir que todos los IDs pertenecen al mismo catalogo funcional.
-- - La relacion licencia-planta debe usar evidencia y confianza, no cruce directo.

-- 1) Tramite de registro -> registro sanitario por RGS_ID.
SELECT
  'Tramite registro -> Registro sanitario' AS relacion,
  'VW_TRS_TRAMITE_REGISTRO' AS tabla_origen,
  'RGS_ID' AS campo_origen,
  'vw_rgs_registro_sanitario' AS tabla_destino,
  'rgs_id' AS campo_destino,
  COUNT(*) AS filas_origen,
  COUNTIF(t.RGS_ID IS NOT NULL) AS filas_con_llave_origen,
  COUNTIF(r.rgs_id IS NOT NULL) AS filas_con_match_destino,
  ROUND(100 * SAFE_DIVIDE(COUNTIF(r.rgs_id IS NOT NULL), COUNTIF(t.RGS_ID IS NOT NULL)), 2) AS pct_match_sobre_llaves_no_nulas,
  'Alta si pct_match es alto; validar si el tramite puede existir sin registro.' AS recomendacion
FROM `psa-intreg-aad.reporting_bd_tramites.VW_TRS_TRAMITE_REGISTRO` t
LEFT JOIN `psa-intreg-aad.reporting_bd_tramites.vw_rgs_registro_sanitario` r
  ON t.RGS_ID = r.rgs_id;

-- 2) Tramite de registro -> catalogo de estatus por ETR_ID.
SELECT
  'Tramite registro -> Estatus tramite' AS relacion,
  COUNT(*) AS filas_origen,
  COUNTIF(t.ETR_ID IS NOT NULL) AS filas_con_llave_origen,
  COUNTIF(e.etr_id IS NOT NULL) AS filas_con_match_destino,
  ROUND(100 * SAFE_DIVIDE(COUNTIF(e.etr_id IS NOT NULL), COUNTIF(t.ETR_ID IS NOT NULL)), 2) AS pct_match_sobre_llaves_no_nulas
FROM `psa-intreg-aad.reporting_bd_tramites.VW_TRS_TRAMITE_REGISTRO` t
LEFT JOIN `psa-intreg-aad.reporting_bd_tramites.vw_etr_estatus_tramite` e
  ON t.ETR_ID = e.etr_id;

-- 3) Tramite de registro -> estatus regulatorio por ETRE_ID.
SELECT
  'Tramite registro -> Estatus tramite regulatorio' AS relacion,
  COUNT(*) AS filas_origen,
  COUNTIF(t.ETRE_ID IS NOT NULL) AS filas_con_llave_origen,
  COUNTIF(e.etre_id IS NOT NULL) AS filas_con_match_destino,
  ROUND(100 * SAFE_DIVIDE(COUNTIF(e.etre_id IS NOT NULL), COUNTIF(t.ETRE_ID IS NOT NULL)), 2) AS pct_match_sobre_llaves_no_nulas
FROM `psa-intreg-aad.reporting_bd_tramites.VW_TRS_TRAMITE_REGISTRO` t
LEFT JOIN `psa-intreg-aad.reporting_bd_tramites.vw_etre_estatus_tramite_regulatorio` e
  ON t.ETRE_ID = e.etre_id;

-- 4) Registro sanitario -> planta fabricante por PLT_ID_FABRICANTE.
SELECT
  'Registro sanitario -> Planta fabricante' AS relacion,
  COUNT(*) AS filas_origen,
  COUNTIF(r.plt_id_fabricante IS NOT NULL) AS filas_con_llave_origen,
  COUNTIF(p.plt_id IS NOT NULL) AS filas_con_match_destino,
  ROUND(100 * SAFE_DIVIDE(COUNTIF(p.plt_id IS NOT NULL), COUNTIF(r.plt_id_fabricante IS NOT NULL)), 2) AS pct_match_sobre_llaves_no_nulas
FROM `psa-intreg-aad.reporting_bd_tramites.vw_rgs_registro_sanitario` r
LEFT JOIN `psa-intreg-aad.reporting_bd_tramites.vw_plt_planta` p
  ON r.plt_id_fabricante = p.plt_id;

-- 5) Tramite de establecimiento -> establecimiento por est_establecimiento.
SELECT
  'Tramite establecimiento -> Establecimiento' AS relacion,
  COUNT(*) AS filas_origen,
  COUNTIF(t.est_establecimiento IS NOT NULL) AS filas_con_llave_origen,
  COUNTIF(e.EST_Id IS NOT NULL) AS filas_con_match_destino,
  ROUND(100 * SAFE_DIVIDE(COUNTIF(e.EST_Id IS NOT NULL), COUNTIF(t.est_establecimiento IS NOT NULL)), 2) AS pct_match_sobre_llaves_no_nulas
FROM `psa-intreg-aad.reporting_bd_tramites.vw_est_tramites` t
LEFT JOIN `psa-intreg-aad.reporting_bd_tramites.vw_establecimientos` e
  ON t.est_establecimiento = e.EST_Id;

-- 6) Licencia sanitaria -> planta monitor por vista antecedente de evidencia.
SELECT
  'Licencia sanitaria -> Planta monitor sugerida' AS relacion,
  COUNT(*) AS relaciones,
  COUNT(DISTINCT licencia_sanitaria) AS licencias,
  COUNT(DISTINCT plant_id_monitor_sugerido) AS plantas_monitor,
  COUNTIF(confianza_match = 'ALTA') AS confianza_alta,
  COUNTIF(confianza_match = 'MEDIA_ALTA') AS confianza_media_alta,
  ROUND(100 * SAFE_DIVIDE(COUNTIF(confianza_match IN ('ALTA', 'MEDIA_ALTA')), COUNT(*)), 2) AS pct_match_confiable
FROM `psa-intreg-aad.reporting_bd_tramites.vw_relacion_titular_planta_establecimiento`;

-- 7) Evidencia de que vw_plt_planta.plt_id NO debe cruzarse directo con vw_establecimientos.Id_Planta.
SELECT
  e.Id_Planta AS id_compartido,
  COUNT(*) AS filas_licencia,
  ARRAY_AGG(DISTINCT e.EST_Planta IGNORE NULLS ORDER BY e.EST_Planta LIMIT 5) AS establecimiento_planta_muestra,
  ARRAY_AGG(DISTINCT p.plt_descripcion IGNORE NULLS ORDER BY p.plt_descripcion LIMIT 5) AS catalogo_plt_muestra
FROM `psa-intreg-aad.reporting_bd_tramites.vw_establecimientos` e
JOIN `psa-intreg-aad.reporting_bd_tramites.vw_plt_planta` p
  ON e.Id_Planta = p.plt_id
WHERE e.EST_Documento_Tramite = 'Licencia sanitaria'
  AND `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(e.EST_Planta)
    != `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(p.plt_descripcion)
GROUP BY e.Id_Planta
ORDER BY id_compartido
LIMIT 20;

-- 8) Relacion futura propuesta: registros y tramites hacia entidad operativa.
-- Este bloque muestra cobertura de campos que podrian alimentar una tabla puente.
SELECT
  'Campos puente candidatos' AS analisis,
  (
    SELECT COUNT(DISTINCT plt_id_fabricante)
    FROM `psa-intreg-aad.reporting_bd_tramites.vw_rgs_registro_sanitario`
  ) AS plantas_fabricante_en_registros,
  (
    SELECT COUNT(DISTINCT TRS_PLANTARESPONSABLE)
    FROM `psa-intreg-aad.reporting_bd_tramites.VW_TRS_TRAMITE_REGISTRO`
  ) AS plantas_responsables_en_tramites,
  (
    SELECT COUNT(DISTINCT plant_id_monitor_sugerido)
    FROM `psa-intreg-aad.reporting_bd_tramites.vw_relacion_titular_planta_establecimiento`
  ) AS plantas_monitor_en_licencias,
  (
    SELECT COUNT(DISTINCT licencia_sanitaria)
    FROM `psa-intreg-aad.reporting_bd_tramites.vw_relacion_titular_planta_establecimiento`
  ) AS licencias_con_evidencia;
