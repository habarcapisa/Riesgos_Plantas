-- Validaciones de la relacion licencia sanitaria -> planta operativa -> planta monitor.
--
-- Objetivo:
-- - Confirmar que la vista NO depende del cruce directo
--   vw_plt_planta.plt_id = vw_establecimientos.Id_Planta.
-- - Validar que la licencia sanitaria agrupe plantas por evidencia de nombre,
--   domicilio, edificio, tramites y registros sanitarios.
-- - Confirmar que la vista resumen conserva una fila por licencia sanitaria.
--
-- Vistas:
-- psa-intreg-aad.reporting_bd_tramites.vw_relacion_titular_planta_establecimiento
-- psa-intreg-aad.reporting_bd_tramites.vw_licencias_sanitarias_plantas

-- 1) Resumen general de la vista detallada.
SELECT
  COUNT(*) AS total_filas,
  COUNT(DISTINCT licencia_sanitaria) AS licencias_sanitarias_distintas,
  COUNT(DISTINCT establecimiento_id) AS establecimientos_distintos,
  COUNT(DISTINCT planta_fabricante_id) AS plantas_operativas_origen,
  COUNT(DISTINCT plant_id_monitor_sugerido) AS plantas_monitor_sugeridas,
  COUNTIF(planta_operativa_origen = 'vw_establecimientos_fallback') AS filas_por_fallback_establecimiento,
  COUNTIF(licencia_sanitaria IS NULL) AS filas_sin_licencia,
  COUNTIF(planta_fabricante_id IS NULL) AS filas_sin_planta_operativa,
  COUNTIF(plant_id_monitor_sugerido IS NULL) AS filas_sin_planta_monitor,
  COUNTIF(score_match < 70) AS filas_baja_confianza
FROM `psa-intreg-aad.reporting_bd_tramites.vw_relacion_titular_planta_establecimiento`;

-- 2) Vista resumen: una fila por licencia sanitaria.
SELECT
  licencia_sanitaria,
  establecimiento_descripcion,
  total_plantas_monitor,
  plant_ids_monitor_sugeridos,
  tipo_relacion_licencia_planta
FROM `psa-intreg-aad.reporting_bd_tramites.vw_licencias_sanitarias_plantas`
ORDER BY total_plantas_monitor DESC, licencia_sanitaria;

-- 3) Validacion especifica de la licencia ABCE.
-- Debe agrupar las plantas monitor del edificio A, B, C y E.
SELECT
  licencia_sanitaria,
  establecimiento_descripcion,
  total_plantas_monitor,
  plant_ids_monitor_sugeridos,
  REGEXP_CONTAINS(plant_ids_monitor_sugeridos, r'ELECTROLIT') AS contiene_electrolit,
  REGEXP_CONTAINS(plant_ids_monitor_sugeridos, r'FORMAS_SOLIDAS') AS contiene_formas_solidas,
  REGEXP_CONTAINS(plant_ids_monitor_sugeridos, r'LIOFILIZADOS_NO_ONCO') AS contiene_liofilizados_no_onco,
  REGEXP_CONTAINS(plant_ids_monitor_sugeridos, r'LIQUIDOS') AS contiene_liquidos
FROM `psa-intreg-aad.reporting_bd_tramites.vw_licencias_sanitarias_plantas`
WHERE licencia_sanitaria = '14 097 02 0004';

-- 4) Detalle de evidencia por licencia y planta monitor.
SELECT
  licencia_sanitaria,
  establecimiento_descripcion,
  planta_fabricante_id,
  planta_fabricante_descripcion,
  planta_operativa_origen,
  plant_id_monitor_sugerido,
  confianza_match,
  reglas_match,
  evidencias_match
FROM `psa-intreg-aad.reporting_bd_tramites.vw_relacion_titular_planta_establecimiento`
ORDER BY licencia_sanitaria, plant_id_monitor_sugerido, planta_fabricante_descripcion;

-- 5) Distribucion de confianza y origen de planta.
SELECT
  planta_operativa_origen,
  confianza_match,
  COUNT(*) AS total_relaciones
FROM `psa-intreg-aad.reporting_bd_tramites.vw_relacion_titular_planta_establecimiento`
GROUP BY planta_operativa_origen, confianza_match
ORDER BY planta_operativa_origen, confianza_match;

-- 6) Duplicados tecnicos por llave logica.
SELECT
  COUNT(*) AS grupos_duplicados_llave_logica
FROM (
  SELECT
    licencia_sanitaria,
    planta_fabricante_id,
    plant_id_monitor_sugerido,
    COUNT(*) AS filas
  FROM `psa-intreg-aad.reporting_bd_tramites.vw_relacion_titular_planta_establecimiento`
  GROUP BY
    licencia_sanitaria,
    planta_fabricante_id,
    plant_id_monitor_sugerido
  HAVING COUNT(*) > 1
);

-- 7) Evidencia de que los IDs no son catalogos equivalentes.
-- Esta consulta muestra casos donde el mismo numero de ID apunta a nombres distintos.
-- Por eso la vista productiva no usa esta union directa.
SELECT
  e.Id_Planta AS id_compartido,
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
