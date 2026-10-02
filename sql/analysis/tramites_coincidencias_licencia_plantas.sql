-- Analisis de coincidencias entre licencias sanitarias y plantas normalizadas.
-- Objetivo:
-- - Buscar si plantas del monitor como ELECTROLIT, FORMAS_SOLIDAS,
--   LIQUIDOS y LIOFILIZADOS_NO_ONCO pueden relacionarse con licencias
--   sanitarias mediante nombres, registros, titulares o domicilio.
-- - No crea ni modifica objetos BigQuery.

-- 1) Normalizacion de terminos relevantes.
WITH terminos AS (
  SELECT 'ABCE' AS termino UNION ALL
  SELECT 'ELECTROLIT' UNION ALL
  SELECT 'FORMAS_SOLIDAS' UNION ALL
  SELECT 'FORMAS SOLIDAS' UNION ALL
  SELECT 'LIQUIDOS' UNION ALL
  SELECT 'LIOFILIZADOS_NO_ONCO' UNION ALL
  SELECT 'LIOFILIZADOS NO ONCO' UNION ALL
  SELECT 'LNO' UNION ALL
  SELECT 'EDIFICIO A B C Y E' UNION ALL
  SELECT 'EDIFICIOS A B C Y E'
)
SELECT
  termino,
  `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(termino) AS termino_norm
FROM terminos
ORDER BY termino;

-- 2) Coincidencias por texto en fuentes regulatorias principales.
WITH terminos AS (
  SELECT 'ABCE' AS termino UNION ALL
  SELECT 'ELECTROLIT' UNION ALL
  SELECT 'FORMAS_SOLIDAS' UNION ALL
  SELECT 'FORMAS SOLIDAS' UNION ALL
  SELECT 'LIQUIDOS' UNION ALL
  SELECT 'LIOFILIZADOS_NO_ONCO' UNION ALL
  SELECT 'LIOFILIZADOS NO ONCO' UNION ALL
  SELECT 'LIOFILIZADOS' UNION ALL
  SELECT 'EDIFICIO A B C Y E' UNION ALL
  SELECT 'EDIFICIOS A B C Y E'
),
fuentes AS (
  SELECT
    'vw_establecimientos' AS fuente,
    CAST(EST_Id AS STRING) AS id,
    'EST_Planta' AS campo,
    EST_Planta AS valor
  FROM `psa-intreg-aad.reporting_bd_tramites.vw_establecimientos`
  UNION ALL
  SELECT 'vw_establecimientos', CAST(EST_Id AS STRING), 'EST_Domicilio', EST_Domicilio
  FROM `psa-intreg-aad.reporting_bd_tramites.vw_establecimientos`
  UNION ALL
  SELECT 'vw_establecimientos', CAST(EST_Id AS STRING), 'EST_Detalle', EST_Detalle
  FROM `psa-intreg-aad.reporting_bd_tramites.vw_establecimientos`
  UNION ALL
  SELECT 'vw_est_plantas', CAST(est_id AS STRING), 'est_planta', est_planta
  FROM `psa-intreg-aad.reporting_bd_tramites.vw_est_plantas`
  UNION ALL
  SELECT 'vw_est_plantas', CAST(est_id AS STRING), 'est_domicilio', est_domicilio
  FROM `psa-intreg-aad.reporting_bd_tramites.vw_est_plantas`
  UNION ALL
  SELECT 'vw_plt_planta', CAST(plt_id AS STRING), 'plt_descripcion', plt_descripcion
  FROM `psa-intreg-aad.reporting_bd_tramites.vw_plt_planta`
  UNION ALL
  SELECT 'vw_df_registros_pisa', num_registro, 'planta', planta
  FROM `psa-intreg-aad.reporting_bd_tramites.vw_df_registros_pisa`
)
SELECT
  t.termino,
  f.fuente,
  f.campo,
  COUNT(*) AS coincidencias,
  ARRAY_AGG(DISTINCT f.valor IGNORE NULLS ORDER BY f.valor LIMIT 20) AS valores_muestra
FROM terminos t
JOIN fuentes f
  ON REGEXP_CONTAINS(
    `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(COALESCE(f.valor, '')),
    `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(t.termino)
  )
GROUP BY t.termino, f.fuente, f.campo
ORDER BY t.termino, coincidencias DESC, f.fuente, f.campo;

-- 3) Registros sanitarios por plantas normalizadas del monitor.
WITH target_plt AS (
  SELECT
    CASE
      WHEN REGEXP_CONTAINS(`psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(plt_descripcion), r'ELECTROLIT') THEN 'ELECTROLIT'
      WHEN REGEXP_CONTAINS(`psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(plt_descripcion), r'FORMAS SOLIDAS') THEN 'FORMAS_SOLIDAS'
      WHEN REGEXP_CONTAINS(`psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(plt_descripcion), r'LIQUIDOS') THEN 'LIQUIDOS'
      WHEN REGEXP_CONTAINS(`psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(plt_descripcion), r'LIOFILIZADOS') THEN 'LIOFILIZADOS_NO_ONCO'
    END AS plant_id_monitor,
    plt_id,
    plt_descripcion
  FROM `psa-intreg-aad.reporting_bd_tramites.vw_plt_planta`
  WHERE REGEXP_CONTAINS(
    `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(plt_descripcion),
    r'(ELECTROLIT|FORMAS SOLIDAS|LIQUIDOS|LIOFILIZADOS)'
  )
)
SELECT
  tp.plant_id_monitor,
  tp.plt_id,
  tp.plt_descripcion,
  COUNT(DISTINCT r.rgs_id) AS total_registros,
  COUNT(DISTINCT r.rgs_registro_ssa) AS total_registros_ssa,
  ARRAY_AGG(DISTINCT r.rgs_registro_ssa IGNORE NULLS ORDER BY r.rgs_registro_ssa LIMIT 20) AS registros_muestra,
  ARRAY_AGG(DISTINCT r.rgs_nombre_comercial IGNORE NULLS ORDER BY r.rgs_nombre_comercial LIMIT 20) AS productos_muestra
FROM target_plt tp
LEFT JOIN `psa-intreg-aad.reporting_bd_tramites.vw_rgs_registro_sanitario` r
  ON tp.plt_id = r.plt_id_fabricante
GROUP BY tp.plant_id_monitor, tp.plt_id, tp.plt_descripcion
ORDER BY tp.plant_id_monitor;

-- 4) Coincidencia candidata con licencia sanitaria por edificio/domicilio.
WITH licencia AS (
  SELECT DISTINCT
    EST_Id AS establecimiento_id,
    Id_Planta AS id_planta_establecimiento,
    EST_Planta AS establecimiento_planta,
    EST_Id_Documento AS licencia_sanitaria,
    EST_Domicilio,
    EST_Detalle,
    `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(
      CONCAT(EST_Planta, ' ', EST_Domicilio, ' ', EST_Detalle)
    ) AS licencia_texto_norm
  FROM `psa-intreg-aad.reporting_bd_tramites.vw_establecimientos`
  WHERE EST_Documento_Tramite = 'Licencia sanitaria'
),
target_plt AS (
  SELECT
    CASE
      WHEN REGEXP_CONTAINS(`psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(plt_descripcion), r'ELECTROLIT') THEN 'ELECTROLIT'
      WHEN REGEXP_CONTAINS(`psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(plt_descripcion), r'FORMAS SOLIDAS') THEN 'FORMAS_SOLIDAS'
      WHEN REGEXP_CONTAINS(`psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(plt_descripcion), r'LIQUIDOS') THEN 'LIQUIDOS'
      WHEN REGEXP_CONTAINS(`psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(plt_descripcion), r'LIOFILIZADOS') THEN 'LIOFILIZADOS_NO_ONCO'
    END AS plant_id_monitor,
    plt_id,
    plt_descripcion
  FROM `psa-intreg-aad.reporting_bd_tramites.vw_plt_planta`
  WHERE REGEXP_CONTAINS(
    `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(plt_descripcion),
    r'(ELECTROLIT|FORMAS SOLIDAS|LIQUIDOS|LIOFILIZADOS)'
  )
),
evidencia_registro AS (
  SELECT
    tp.plant_id_monitor,
    tp.plt_id,
    tp.plt_descripcion,
    r.rgs_id,
    r.rgs_nombre_comercial,
    t.ttr_descripcion,
    `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(
      CONCAT(tp.plt_descripcion, ' ', COALESCE(t.ttr_descripcion, ''))
    ) AS evidencia_norm
  FROM target_plt tp
  LEFT JOIN `psa-intreg-aad.reporting_bd_tramites.vw_rgs_registro_sanitario` r
    ON tp.plt_id = r.plt_id_fabricante
  LEFT JOIN `psa-intreg-aad.reporting_bd_tramites.vw_ttr_titular` t
    ON r.ttr_id = t.ttr_id
)
SELECT
  er.plant_id_monitor,
  er.plt_id,
  er.plt_descripcion,
  l.licencia_sanitaria,
  l.establecimiento_id,
  l.establecimiento_planta,
  l.EST_Domicilio,
  COUNT(DISTINCT er.rgs_id) AS registros_evidencia,
  ARRAY_AGG(DISTINCT er.rgs_nombre_comercial IGNORE NULLS ORDER BY er.rgs_nombre_comercial LIMIT 15) AS productos_evidencia,
  ARRAY_AGG(DISTINCT er.ttr_descripcion IGNORE NULLS ORDER BY er.ttr_descripcion LIMIT 15) AS titulares_evidencia,
  'MATCH_EDIFICIO_ABCE' AS tipo_match
FROM evidencia_registro er
JOIN licencia l
  ON REGEXP_CONTAINS(er.evidencia_norm, r'EDIFICIO A B C Y E')
 AND REGEXP_CONTAINS(l.licencia_texto_norm, r'EDIFICIOS? A B C Y E')
GROUP BY
  er.plant_id_monitor,
  er.plt_id,
  er.plt_descripcion,
  l.licencia_sanitaria,
  l.establecimiento_id,
  l.establecimiento_planta,
  l.EST_Domicilio
ORDER BY er.plant_id_monitor, l.licencia_sanitaria;

-- 5) Evidencia adicional para Electrolit desde tramites de establecimiento.
SELECT DISTINCT
  e.est_id,
  e.est_establecimiento,
  lic.EST_Id_Documento AS licencia_sanitaria,
  lic.EST_Planta AS licencia_planta,
  e.est_planta,
  e.est_documento,
  e.est_id_tramite,
  e.est_descripcion_tramite,
  e.est_folio_ingreso,
  e.est_id_dictamen,
  e.est_fecha_ingreso,
  e.est_fecha_emision
FROM `psa-intreg-aad.reporting_bd_tramites.vw_est_tramites` e
LEFT JOIN `psa-intreg-aad.reporting_bd_tramites.vw_establecimientos` lic
  ON e.est_establecimiento = lic.EST_Id
 AND lic.EST_Documento_Tramite = 'Licencia sanitaria'
WHERE REGEXP_CONTAINS(
  `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`(
    CONCAT(COALESCE(e.est_descripcion_tramite, ''), ' ', COALESCE(e.est_comentario, ''), ' ', COALESCE(e.est_folio_ingreso, ''), ' ', COALESCE(e.est_id_dictamen, ''))
  ),
  r'(ELECTROLIT|ELECTROLITICAS|SOLURAL)'
)
ORDER BY e.est_id;
