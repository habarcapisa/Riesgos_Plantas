-- Auditoria regulatoria - 01 Diccionario de columnas del dataset.
-- BigQuery Standard SQL.
--
-- Alcance:
-- - Solo lectura sobre INFORMATION_SCHEMA.
-- - Clasifica columnas por uso probable y sensibilidad.

WITH columnas AS (
  SELECT
    table_name,
    column_name,
    ordinal_position,
    data_type,
    is_nullable
  FROM `psa-intreg-aad.reporting_bd_tramites.INFORMATION_SCHEMA.COLUMNS`
),
clasificado AS (
  SELECT
    table_name AS vista,
    column_name AS campo,
    data_type AS tipo_dato,
    is_nullable,
    ordinal_position,
    REGEXP_CONTAINS(LOWER(column_name), r'(^id$|_id$|^id_|_id_|folio|registro|licencia|tramite|establecimiento|planta|titular|rgs_id|trs_id|est_id|pts_id|plt_id|tpt_id|etr_id|etre_id|ndr_id|mdr_id)') AS parece_llave,
    data_type IN ('DATE', 'DATETIME', 'TIMESTAMP') OR REGEXP_CONTAINS(LOWER(column_name), r'fecha|vigencia|vencimiento|recordstamp|extracted|anio|ano|mes|dia') AS parece_fecha,
    REGEXP_CONTAINS(LOWER(column_name), r'estatus|status|estado|activo|completo|cumple|riesgo|controlado|prioridad|prevencion') AS parece_estatus,
    REGEXP_CONTAINS(LOWER(column_name), r'correo|email|telefono|usuario|responsable|analista|domicilio|direccion|ubicacion|comentario|observacion|detalle|seguimiento|nombre|denominacion') AS parece_campo_sensible,
    REGEXP_CONTAINS(LOWER(column_name), r'riesgo|vigencia|vencimiento|prevencion|cofepris|registro|licencia|tramite|controlado|prioridad|producto|problema|planta|establecimiento|fecha|dias|ris|autorizacion|planificacion|programada|reprogramada') AS parece_util_riesgo_regulatorio
  FROM columnas
)
SELECT
  vista,
  campo,
  tipo_dato,
  is_nullable,
  parece_llave,
  parece_fecha,
  parece_estatus,
  parece_campo_sensible,
  parece_util_riesgo_regulatorio,
  CASE
    WHEN parece_campo_sensible THEN 'Campo sensible o texto libre: no exponer en visuales ni muestras.'
    WHEN parece_llave AND parece_util_riesgo_regulatorio THEN 'Llave candidata util para linaje regulatorio.'
    WHEN parece_fecha AND parece_util_riesgo_regulatorio THEN 'Fecha candidata para vigencia, frescura o evento regulatorio.'
    WHEN parece_estatus AND parece_util_riesgo_regulatorio THEN 'Estatus/bandera candidata para regla de riesgo regulatorio.'
    WHEN parece_util_riesgo_regulatorio THEN 'Campo candidato para calculo o explicacion regulatoria.'
    ELSE 'Baja prioridad para el anillo Regulatorio.'
  END AS comentario_tecnico
FROM clasificado
ORDER BY vista, ordinal_position;

-- Resumen de sensibilidad por vista.
WITH flags AS (
  SELECT
    table_name AS vista,
    COUNT(*) AS total_columnas,
    COUNTIF(REGEXP_CONTAINS(LOWER(column_name), r'correo|email|telefono|usuario|responsable|analista|domicilio|direccion|ubicacion|comentario|observacion|detalle|seguimiento|nombre|denominacion')) AS campos_sensibles,
    COUNTIF(REGEXP_CONTAINS(LOWER(column_name), r'riesgo|vigencia|prevencion|cofepris|registro|licencia|tramite|controlado|prioridad|producto|problema|planta|establecimiento|fecha|dias|ris|autorizacion')) AS campos_utiles_regulatorio
  FROM `psa-intreg-aad.reporting_bd_tramites.INFORMATION_SCHEMA.COLUMNS`
  GROUP BY vista
)
SELECT
  vista,
  total_columnas,
  campos_sensibles,
  campos_utiles_regulatorio,
  ROUND(100 * SAFE_DIVIDE(campos_utiles_regulatorio, total_columnas), 2) AS pct_columnas_utiles_regulatorio
FROM flags
ORDER BY campos_utiles_regulatorio DESC, campos_sensibles DESC, vista;
