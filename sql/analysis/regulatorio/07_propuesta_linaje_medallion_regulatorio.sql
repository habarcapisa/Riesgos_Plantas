-- Auditoria regulatoria - 07 Propuesta de linaje medallion y contrato.
-- BigQuery Standard SQL.
--
-- Este archivo documenta la propuesta en formato consultable.
-- No crea vistas productivas.

-- 1) Linaje medallion propuesto.
SELECT *
FROM UNNEST([
  STRUCT('Bronze' AS capa, 'br_reg_tramite_registro' AS objeto_sugerido, 'reporting_bd_tramites.VW_TRS_TRAMITE_REGISTRO' AS fuente, 'tramite_registro' AS granularidad, 'Espejo controlado de tramites de registro con columnas regulatorias.' AS proposito, FALSE AS crear_ahora),
  STRUCT('Bronze', 'br_reg_registro_sanitario', 'reporting_bd_tramites.vw_rgs_registro_sanitario', 'registro_sanitario', 'Espejo controlado de registros sanitarios, vigencia y banderas.', FALSE),
  STRUCT('Bronze', 'br_reg_establecimientos', 'reporting_bd_tramites.vw_establecimientos', 'documento_establecimiento', 'Espejo controlado de licencias, cBPF, FDA y documentos por establecimiento.', FALSE),
  STRUCT('Bronze', 'br_reg_prevenciones', 'reporting_bd_tramites.vw_est_prevenciones_seguimiento', 'prevencion_seguimiento', 'Espejo controlado de prevenciones y respuestas.', FALSE),
  STRUCT('Bronze', 'br_reg_planificacion_tramites', 'reporting_bd_tramites.vw_pts_planificacion_tramites_sanitarios', 'plan_tramite', 'Espejo controlado de programacion, reprogramacion e ingreso real.', FALSE),
  STRUCT('Silver', 'vw_reg_tramites_normalizados', 'br_reg_tramite_registro + catalogos', 'tramite_registro', 'Normaliza estatus, fechas, banderas de riesgo, riesgo regulatorio, producto problema y controlado.', FALSE),
  STRUCT('Silver', 'vw_reg_registros_sanitarios_normalizados', 'br_reg_registro_sanitario + catalogos', 'registro_sanitario', 'Normaliza vigencias, productos hash, controlados, cambio de titularidad e internacional.', FALSE),
  STRUCT('Silver', 'vw_reg_licencias_normalizadas', 'br_reg_establecimientos', 'licencia_sanitaria', 'Normaliza documentos de licencia sanitaria y vigencia de establecimiento.', FALSE),
  STRUCT('Silver', 'vw_reg_prevenciones_normalizadas', 'br_reg_prevenciones', 'prevencion', 'Normaliza prevenciones abiertas, respuesta y estatus COFEPRIS.', FALSE),
  STRUCT('Silver', 'vw_reg_relacion_entidad_operativa_candidata', 'vw_relacion_titular_planta_establecimiento + dim futura', 'entidad_operativa', 'Relaciona licencia/planta/regulatorio con entidad operativa usando confianza.', FALSE),
  STRUCT('Silver', 'vw_reg_riesgos_base', 'Silver normalizadas', 'riesgo_regulatorio_evento', 'Calcula riesgos regulatorios atomicos y severidad preliminar.', FALSE),
  STRUCT('Gold', 'vw_reg_estado_entidad_mes', 'vw_reg_riesgos_base + relacion_entidad', 'entidad_operativa_id, fecha_mes', 'Estado regulatorio mensual por entidad operativa.', FALSE),
  STRUCT('Gold', 'vw_reg_riesgos_por_entidad', 'vw_reg_estado_entidad_mes', 'entidad_operativa_id, riesgo_regulatorio', 'Detalle para tooltip, panel lateral y trazabilidad.', FALSE),
  STRUCT('Gold', 'vw_reg_anillo_mapa', 'vw_reg_estado_entidad_mes', 'unidad_operativa, licencia_establecimiento, fecha_mes', 'Contrato para anillo Regulatorio del mapa orbital.', FALSE),
  STRUCT('Gold', 'vw_reg_resumen_ejecutivo', 'vw_reg_estado_entidad_mes', 'fecha_mes', 'KPIs regulatorios para reporte y direccion.', FALSE)
])
ORDER BY
  CASE capa WHEN 'Bronze' THEN 1 WHEN 'Silver' THEN 2 WHEN 'Gold' THEN 3 ELSE 4 END,
  objeto_sugerido;

-- 2) Contrato futuro del anillo Regulatorio.
SELECT *
FROM UNNEST([
  STRUCT('unidad_negocio' AS campo, 'STRING' AS tipo, 'Agrupador de negocio; debe venir de puente validado o dimension del monitor.' AS descripcion, 'Obligatorio' AS obligatoriedad),
  STRUCT('licencia_sanitaria', 'STRING', 'Clave documental de licencia sanitaria; no debe exponerse si negocio la considera sensible.', 'Deseable'),
  STRUCT('establecimiento', 'STRING', 'Nombre corto de establecimiento; usar version gobernada, no domicilio.', 'Deseable'),
  STRUCT('licencia_establecimiento', 'STRING', 'Agrupador final licencia + establecimiento.', 'Obligatorio'),
  STRUCT('unidad_operativa', 'STRING', 'Unidad operativa visible del monitor.', 'Obligatorio'),
  STRUCT('entidad_operativa_id', 'STRING', 'Llave gobernada para unir con mapa.', 'Obligatorio'),
  STRUCT('entidad_operativa_nombre', 'STRING', 'Nombre ejecutivo de la entidad operativa.', 'Obligatorio'),
  STRUCT('clasificacion', 'STRING', 'Valor fijo Regulatorio.', 'Obligatorio'),
  STRUCT('fecha_mes', 'DATE', 'Corte mensual del estado regulatorio.', 'Obligatorio'),
  STRUCT('riesgo_regulatorio_id', 'STRING', 'Identificador atomico del riesgo regulatorio.', 'Obligatorio'),
  STRUCT('riesgo_regulatorio', 'STRING', 'Descripcion ejecutiva del riesgo.', 'Obligatorio'),
  STRUCT('segmento_regulatorio', 'STRING', 'Registro, licencia, tramite, prevencion, controlado, producto problema o planeacion.', 'Obligatorio'),
  STRUCT('nivel_de_riesgo', 'STRING', 'Critico, Mayor, Menor o Sin nivel asignado; preliminar hasta validacion.', 'Obligatorio'),
  STRUCT('estado_regulatorio', 'STRING', 'green, yellow, red, yellow_on, red_on o gray segun reglas aprobadas.', 'Obligatorio'),
  STRUCT('total_riesgos_regulatorios', 'INT64', 'Conteo de riesgos regulatorios en el corte.', 'Obligatorio'),
  STRUCT('total_riesgos_nuevos_regulatorios', 'INT64', 'Conteo de riesgos regulatorios nuevos si se valida regla temporal.', 'Deseable'),
  STRUCT('fecha_evento_regulatorio', 'DATE', 'Fecha de evento o captura regulatoria.', 'Deseable'),
  STRUCT('fecha_vencimiento', 'DATE', 'Fecha de vigencia o compromiso.', 'Deseable'),
  STRUCT('dias_a_vencimiento', 'INT64', 'Dias a vencimiento; negativo si ya vencio.', 'Deseable'),
  STRUCT('motivo_color_final', 'STRING', 'Explicacion de negocio del color.', 'Obligatorio'),
  STRUCT('accion_sugerida', 'STRING', 'Accion ejecutiva sugerida.', 'Obligatorio'),
  STRUCT('fuente_tabla', 'STRING', 'Vista fuente usada para trazabilidad.', 'Obligatorio'),
  STRUCT('fecha_actualizacion_fuente', 'TIMESTAMP', 'Frescura de la fuente.', 'Obligatorio'),
  STRUCT('confianza_relacion', 'STRING', 'Alta, Media, Baja o Pendiente.', 'Obligatorio')
]);

-- 3) Tabla puente propuesta, solo como contrato futuro.
SELECT *
FROM UNNEST([
  STRUCT('fuente_regulatoria' AS campo, 'STRING' AS tipo, 'Vista o sistema origen de la clave regulatoria.' AS descripcion),
  STRUCT('clave_regulatoria', 'STRING', 'Clave tecnica o documental de origen.'),
  STRUCT('tipo_clave_regulatoria', 'STRING', 'licencia_sanitaria, registro_sanitario, tramite, establecimiento o planta_fuente.'),
  STRUCT('licencia_sanitaria', 'STRING', 'Licencia asociada si existe.'),
  STRUCT('establecimiento', 'STRING', 'Establecimiento asociado sin domicilio visible.'),
  STRUCT('unidad_negocio', 'STRING', 'Unidad de negocio homologada.'),
  STRUCT('unidad_operativa', 'STRING', 'Unidad operativa homologada.'),
  STRUCT('entidad_operativa_id', 'STRING', 'ID final para unir con mapa.'),
  STRUCT('confianza_match', 'STRING', 'Alta, Media, Baja o Pendiente.'),
  STRUCT('criterio_match', 'STRING', 'Regla usada: licencia, domicilio normalizado, registro, tramite, catalogo o manual.'),
  STRUCT('activo', 'BOOL', 'Si la relacion esta vigente.'),
  STRUCT('comentario', 'STRING', 'Comentario de validacion funcional.')
]);
