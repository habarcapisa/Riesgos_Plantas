-- Auditoria regulatoria - 06 Riesgos regulatorios candidatos.
-- BigQuery Standard SQL.
--
-- Las reglas de severidad son propuestas preliminares y requieren validacion
-- funcional con Regulatorio.

-- 1) Matriz agregada de riesgos medibles inmediatamente.
SELECT
  'Registro sanitario vencido' AS riesgo_regulatorio,
  'Registros sanitarios' AS segmento,
  'rgs_vigencia < CURRENT_DATE()' AS regla_propuesta,
  COUNTIF(rgs_vigencia < CURRENT_DATE()) AS casos,
  'Critico' AS nivel_sugerido,
  'Calculable ahora' AS viabilidad
FROM `psa-intreg-aad.reporting_bd_tramites.vw_rgs_registro_sanitario`
UNION ALL
SELECT
  'Registro sanitario por vencer <= 90 dias',
  'Registros sanitarios',
  'rgs_vigencia BETWEEN CURRENT_DATE() AND DATE_ADD(CURRENT_DATE(), INTERVAL 90 DAY)',
  COUNTIF(rgs_vigencia BETWEEN CURRENT_DATE() AND DATE_ADD(CURRENT_DATE(), INTERVAL 90 DAY)),
  'Mayor',
  'Calculable ahora'
FROM `psa-intreg-aad.reporting_bd_tramites.vw_rgs_registro_sanitario`
UNION ALL
SELECT
  'Registro sanitario por vencer <= 180 dias',
  'Registros sanitarios',
  'rgs_vigencia BETWEEN CURRENT_DATE() AND DATE_ADD(CURRENT_DATE(), INTERVAL 180 DAY)',
  COUNTIF(rgs_vigencia BETWEEN CURRENT_DATE() AND DATE_ADD(CURRENT_DATE(), INTERVAL 180 DAY)),
  'Menor',
  'Calculable ahora'
FROM `psa-intreg-aad.reporting_bd_tramites.vw_rgs_registro_sanitario`
UNION ALL
SELECT
  'Registro sanitario marcado con riesgo',
  'Registros sanitarios',
  'rgs_riesgo = TRUE',
  COUNTIF(rgs_riesgo),
  'Mayor',
  'Requiere validar significado funcional de la bandera'
FROM `psa-intreg-aad.reporting_bd_tramites.vw_rgs_registro_sanitario`
UNION ALL
SELECT
  'Registro sanitario controlado',
  'Controlados',
  'rgs_controlado = TRUE',
  COUNTIF(rgs_controlado),
  'Mayor',
  'Requiere validar si controlado implica riesgo o solo segmentacion'
FROM `psa-intreg-aad.reporting_bd_tramites.vw_rgs_registro_sanitario`
UNION ALL
SELECT
  'Cambio de titularidad en registro',
  'Registros sanitarios',
  'rgs_cambio_titularidad = TRUE',
  COUNTIF(rgs_cambio_titularidad),
  'Menor',
  'Requiere validar impacto operativo'
FROM `psa-intreg-aad.reporting_bd_tramites.vw_rgs_registro_sanitario`
UNION ALL
SELECT
  'Licencia sanitaria vencida',
  'Licencias sanitarias',
  'Licencia sanitaria con vigencia menor a CURRENT_DATE()',
  COUNTIF(EST_Documento_Tramite = 'Licencia sanitaria' AND EST_Fecha_vigencia < CURRENT_DATE()),
  'Critico',
  'Calculable si vigencia no viene nula'
FROM `psa-intreg-aad.reporting_bd_tramites.vw_establecimientos`
UNION ALL
SELECT
  'Licencia sanitaria por vencer <= 180 dias',
  'Licencias sanitarias',
  'Licencia sanitaria con vigencia entre hoy y 180 dias',
  COUNTIF(EST_Documento_Tramite = 'Licencia sanitaria' AND EST_Fecha_vigencia BETWEEN CURRENT_DATE() AND DATE_ADD(CURRENT_DATE(), INTERVAL 180 DAY)),
  'Mayor',
  'Calculable si vigencia no viene nula'
FROM `psa-intreg-aad.reporting_bd_tramites.vw_establecimientos`
UNION ALL
SELECT
  'Tramite marcado como riesgo regulatorio',
  'Tramites',
  'TRS_RIESGO_REGULATORIO = TRUE',
  COUNTIF(TRS_RIESGO_REGULATORIO),
  'Mayor',
  'Calculable ahora; validar definicion de la bandera'
FROM `psa-intreg-aad.reporting_bd_tramites.VW_TRS_TRAMITE_REGISTRO`
UNION ALL
SELECT
  'Producto problema',
  'Productos problema',
  'TRS_PRODUCTO_PROBLEMA = TRUE',
  COUNTIF(TRS_PRODUCTO_PROBLEMA),
  'Mayor',
  'Calculable ahora; validar uso ejecutivo'
FROM `psa-intreg-aad.reporting_bd_tramites.VW_TRS_TRAMITE_REGISTRO`
UNION ALL
SELECT
  'Tramite controlado',
  'Controlados',
  'TRS_CONTROLADO = TRUE',
  COUNTIF(TRS_CONTROLADO),
  'Mayor',
  'Calculable ahora; validar si es riesgo o segmentacion'
FROM `psa-intreg-aad.reporting_bd_tramites.VW_TRS_TRAMITE_REGISTRO`
UNION ALL
SELECT
  'Tramite prioritario',
  'Tramites',
  'TRS_TRAMITES_PRIORITARIO = TRUE',
  COUNTIF(TRS_TRAMITES_PRIORITARIO),
  'Menor',
  'Calculable ahora; validar si prioridad indica riesgo'
FROM `psa-intreg-aad.reporting_bd_tramites.VW_TRS_TRAMITE_REGISTRO`
UNION ALL
SELECT
  'Tramite con prevencion',
  'Prevenciones',
  'TRS_FECHA_PREVENCION IS NOT NULL',
  COUNTIF(TRS_FECHA_PREVENCION IS NOT NULL),
  'Mayor',
  'Calculable ahora'
FROM `psa-intreg-aad.reporting_bd_tramites.VW_TRS_TRAMITE_REGISTRO`
UNION ALL
SELECT
  'Tramite abierto sin autorizacion',
  'Tramites',
  'TRS_FECHA_AUTORIZACION IS NULL AND TRS_FECHA_INGRESO IS NOT NULL',
  COUNTIF(TRS_FECHA_AUTORIZACION IS NULL AND TRS_FECHA_INGRESO IS NOT NULL),
  'Menor',
  'Requiere validar estatus vigente/cerrado'
FROM `psa-intreg-aad.reporting_bd_tramites.VW_TRS_TRAMITE_REGISTRO`
UNION ALL
SELECT
  'Tramite excede dias contra RIS',
  'Tramites',
  'TRS_DIFERENCIA_DE_DIAS_CONTRA_RIS > 0',
  COUNTIF(TRS_DIFERENCIA_DE_DIAS_CONTRA_RIS > 0),
  'Mayor',
  'Calculable ahora; validar umbral de severidad'
FROM `psa-intreg-aad.reporting_bd_tramites.VW_TRS_TRAMITE_REGISTRO`
UNION ALL
SELECT
  'Prevencion sin respuesta interna',
  'Prevenciones',
  'est_fecha_pre_seg IS NOT NULL AND est_fecha_respuesta IS NULL',
  COUNTIF(est_fecha_pre_seg IS NOT NULL AND est_fecha_respuesta IS NULL),
  'Mayor',
  'Calculable ahora; requiere confirmar flujo'
FROM `psa-intreg-aad.reporting_bd_tramites.vw_est_prevenciones_seguimiento`
UNION ALL
SELECT
  'Planificacion vencida sin ingreso real',
  'Planeacion / seguimiento',
  'COALESCE(PTS_FECHA_REPROGRAMADA_INGRESO, PTS_FECHA_PROGRAMADA_INGRESO) < CURRENT_DATE() AND PTS_FECHA_REAL_INGRESO IS NULL',
  COUNTIF(COALESCE(PTS_FECHA_REPROGRAMADA_INGRESO, PTS_FECHA_PROGRAMADA_INGRESO) < CURRENT_DATE() AND PTS_FECHA_REAL_INGRESO IS NULL),
  'Mayor',
  'Calculable ahora; validar si aplica a todo tipo de tramite'
FROM `psa-intreg-aad.reporting_bd_tramites.vw_pts_planificacion_tramites_sanitarios`
ORDER BY segmento, riesgo_regulatorio;

-- 2) Distribucion de estatus COFEPRIS para clasificacion funcional posterior.
SELECT
  TRS_ESTATUS_COFEPRIS AS estatus_cofepris,
  COUNT(*) AS total_tramites,
  COUNTIF(TRS_RIESGO_REGULATORIO) AS con_riesgo_regulatorio,
  COUNTIF(TRS_FECHA_AUTORIZACION IS NULL) AS sin_autorizacion
FROM `psa-intreg-aad.reporting_bd_tramites.VW_TRS_TRAMITE_REGISTRO`
GROUP BY TRS_ESTATUS_COFEPRIS
ORDER BY total_tramites DESC;

-- 3) Riesgos por planta responsable de tramite, sin asumir equivalencia con planta monitor.
SELECT
  TRS_PLANTARESPONSABLE AS planta_responsable_id,
  COUNT(*) AS total_tramites,
  COUNTIF(TRS_RIESGO_REGULATORIO) AS tramites_riesgo_regulatorio,
  COUNTIF(TRS_PRODUCTO_PROBLEMA) AS tramites_producto_problema,
  COUNTIF(TRS_FECHA_PREVENCION IS NOT NULL) AS tramites_con_prevencion,
  COUNTIF(TRS_DIFERENCIA_DE_DIAS_CONTRA_RIS > 0) AS tramites_exceden_ris
FROM `psa-intreg-aad.reporting_bd_tramites.VW_TRS_TRAMITE_REGISTRO`
GROUP BY planta_responsable_id
ORDER BY tramites_riesgo_regulatorio DESC, total_tramites DESC;
