-- Bronze tipado para riesgos regulatorios de establecimientos.
-- No modifica la fuente: solo limpia strings, castea campos seguros y normaliza
-- probabilidad, impacto, P x I y nivel de riesgo regulatorio.

CREATE OR REPLACE VIEW `psa-intreg-aad.riesgos_plantas_bronze.vw_riesgos_regulatorios_establecimientos_tipado`
OPTIONS (
  description = 'Vista Bronze tipada de riesgos regulatorios de establecimientos para el Monitor de Riesgos en Plantas.'
)
AS
WITH raw AS (
  SELECT *
  FROM `psa-intreg-aad.riesgos_plantas_bronze.riesgos_regulatorios_establecimientos`
  WHERE no_id IS NOT NULL
),

clean AS (
  SELECT
    SAFE_CAST(NULLIF(TRIM(no_id), '') AS INT64) AS no_id,
    NULLIF(TRIM(no_id), '') AS no_id_raw,
    NULLIF(TRIM(REGEXP_REPLACE(IFNULL(ubicacion, ''), r'\s+', ' ')), '') AS ubicacion_raw,
    NULLIF(TRIM(REGEXP_REPLACE(IFNULL(empresa, ''), r'\s+', ' ')), '') AS empresa,
    `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(empresa) AS empresa_norm,
    NULLIF(TRIM(REGEXP_REPLACE(IFNULL(proceso_documento, ''), r'\s+', ' ')), '') AS proceso_documento,
    SAFE_CAST(NULLIF(TRIM(ano), '') AS INT64) AS anio,
    NULLIF(TRIM(REGEXP_REPLACE(IFNULL(causa, ''), r'\s+', ' ')), '') AS causa,
    NULLIF(TRIM(REGEXP_REPLACE(IFNULL(efecto, ''), r'\s+', ' ')), '') AS efecto,
    NULLIF(TRIM(REGEXP_REPLACE(IFNULL(control_existente, ''), r'\s+', ' ')), '') AS control_existente,
    NULLIF(TRIM(REGEXP_REPLACE(IFNULL(probabilidad_p, ''), r'\s+', ' ')), '') AS probabilidad_p_raw,
    NULLIF(TRIM(REGEXP_REPLACE(IFNULL(impacto_i, ''), r'\s+', ' ')), '') AS impacto_i_raw,
    SAFE_CAST(NULLIF(TRIM(pxi), '') AS INT64) AS pxi,
    NULLIF(TRIM(REGEXP_REPLACE(IFNULL(nivel_de_riesgo, ''), r'\s+', ' ')), '') AS nivel_de_riesgo_raw,
    NULLIF(TRIM(REGEXP_REPLACE(IFNULL(control_propuesto, ''), r'\s+', ' ')), '') AS control_propuesto,
    NULLIF(TRIM(REGEXP_REPLACE(IFNULL(tipo_de_tramite_propuesto, ''), r'\s+', ' ')), '') AS tipo_de_tramite_propuesto,
    NULLIF(TRIM(REGEXP_REPLACE(IFNULL(responsable, ''), r'\s+', ' ')), '') AS responsable_sensible,
    NULLIF(TRIM(REGEXP_REPLACE(IFNULL(fecha_de_ejecucion, ''), r'\s+', ' ')), '') AS fecha_de_ejecucion_raw,
    NULLIF(TRIM(REGEXP_REPLACE(IFNULL(probabilidad_p_2, ''), r'\s+', ' ')), '') AS probabilidad_p_2_raw,
    NULLIF(TRIM(REGEXP_REPLACE(IFNULL(impacto_i_2, ''), r'\s+', ' ')), '') AS impacto_i_2_raw,
    NULLIF(TRIM(REGEXP_REPLACE(IFNULL(riesgo_residual, ''), r'\s+', ' ')), '') AS riesgo_residual_raw,
    NULLIF(TRIM(REGEXP_REPLACE(IFNULL(riesgo_final, ''), r'\s+', ' ')), '') AS riesgo_final_raw,
    NULLIF(TRIM(REGEXP_REPLACE(IFNULL(status, ''), r'\s+', ' ')), '') AS status_raw,
    ingestion_date
  FROM raw
),

typed AS (
  SELECT
    *,
    CASE
      WHEN LOWER(probabilidad_p_raw) = 'muy alta' THEN 'Muy Alta'
      WHEN LOWER(probabilidad_p_raw) = 'alta' THEN 'Alta'
      WHEN LOWER(probabilidad_p_raw) = 'media' THEN 'Media'
      WHEN LOWER(probabilidad_p_raw) = 'baja' THEN 'Baja'
      WHEN LOWER(probabilidad_p_raw) = 'muy baja' THEN 'Muy Baja'
      ELSE 'Sin clasificar'
    END AS probabilidad_norm,
    CASE
      WHEN LOWER(probabilidad_p_raw) = 'muy alta' THEN 5
      WHEN LOWER(probabilidad_p_raw) = 'alta' THEN 4
      WHEN LOWER(probabilidad_p_raw) = 'media' THEN 3
      WHEN LOWER(probabilidad_p_raw) = 'baja' THEN 2
      WHEN LOWER(probabilidad_p_raw) = 'muy baja' THEN 1
      ELSE NULL
    END AS probabilidad_score,
    CASE
      WHEN REGEXP_CONTAINS(LOWER(IFNULL(impacto_i_raw, '')), r'cr.tica|critica') THEN 'Critica'
      WHEN LOWER(impacto_i_raw) = 'mayor' THEN 'Mayor'
      WHEN LOWER(impacto_i_raw) = 'moderada' THEN 'Moderada'
      WHEN LOWER(impacto_i_raw) = 'menor' THEN 'Menor'
      WHEN REGEXP_CONTAINS(LOWER(IFNULL(impacto_i_raw, '')), r'm.nima|minima') THEN 'Minima'
      ELSE 'Sin clasificar'
    END AS impacto_norm,
    CASE
      WHEN REGEXP_CONTAINS(LOWER(IFNULL(impacto_i_raw, '')), r'cr.tica|critica') THEN 16
      WHEN LOWER(impacto_i_raw) = 'mayor' THEN 8
      WHEN LOWER(impacto_i_raw) = 'moderada' THEN 4
      WHEN LOWER(impacto_i_raw) = 'menor' THEN 2
      WHEN REGEXP_CONTAINS(LOWER(IFNULL(impacto_i_raw, '')), r'm.nima|minima') THEN 1
      ELSE NULL
    END AS impacto_score,
    CASE
      WHEN REGEXP_CONTAINS(LOWER(IFNULL(nivel_de_riesgo_raw, '')), r'critico|cr.tico') THEN 'Critico'
      WHEN REGEXP_CONTAINS(LOWER(IFNULL(nivel_de_riesgo_raw, '')), r'alto') THEN 'Alto'
      WHEN REGEXP_CONTAINS(LOWER(IFNULL(nivel_de_riesgo_raw, '')), r'moderado') THEN 'Moderado'
      WHEN REGEXP_CONTAINS(LOWER(IFNULL(nivel_de_riesgo_raw, '')), r'bajo') THEN 'Bajo'
      ELSE 'Sin clasificar'
    END AS nivel_riesgo_regulatorio_norm,
    SAFE_CAST(fecha_de_ejecucion_raw AS TIMESTAMP) AS fecha_ejecucion_ts,
    DATE(SAFE_CAST(fecha_de_ejecucion_raw AS TIMESTAMP)) AS fecha_ejecucion_date,
    DATE_TRUNC(DATE(ingestion_date), MONTH) AS fecha_mes_ingestion
  FROM clean
)

SELECT
  no_id,
  no_id_raw,
  ubicacion_raw,
  empresa,
  empresa_norm,
  proceso_documento,
  anio,
  causa,
  efecto,
  control_existente,
  probabilidad_p_raw,
  probabilidad_norm,
  probabilidad_score,
  impacto_i_raw,
  impacto_norm,
  impacto_score,
  pxi,
  IFNULL(pxi, probabilidad_score * impacto_score) AS pxi_score,
  nivel_de_riesgo_raw,
  nivel_riesgo_regulatorio_norm,
  CASE nivel_riesgo_regulatorio_norm
    WHEN 'Critico' THEN 4
    WHEN 'Alto' THEN 3
    WHEN 'Moderado' THEN 2
    WHEN 'Bajo' THEN 1
    ELSE 0
  END AS severidad_regulatoria_peso,
  CASE nivel_riesgo_regulatorio_norm
    WHEN 'Critico' THEN 'red_on'
    WHEN 'Alto' THEN 'red'
    WHEN 'Moderado' THEN 'yellow'
    WHEN 'Bajo' THEN 'green'
    ELSE 'gray'
  END AS estado_regulatorio,
  nivel_riesgo_regulatorio_norm = 'Critico' AS atencion_prioritaria,
  control_propuesto,
  tipo_de_tramite_propuesto,
  responsable_sensible,
  fecha_de_ejecucion_raw,
  fecha_ejecucion_ts,
  fecha_ejecucion_date,
  probabilidad_p_2_raw,
  impacto_i_2_raw,
  riesgo_residual_raw,
  riesgo_final_raw,
  status_raw,
  fecha_mes_ingestion,
  ingestion_date
FROM typed;
