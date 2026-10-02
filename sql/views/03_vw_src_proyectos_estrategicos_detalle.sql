-- Bronze detalle directo para proyectos estrategicos.
-- Fuente validada: psa-cs-logistica-pharma-dev-qa.pharma_silver.proyectos_estrategicos.
-- No usa SELECT * para conservar trazabilidad de campos y evitar cambios silenciosos.

CREATE OR REPLACE VIEW `psa-intreg-aad.riesgos_plantas_bronze.vw_src_proyectos_estrategicos_detalle`
OPTIONS (
  description = 'Vista Bronze de detalle directo desde pharma_silver.proyectos_estrategicos para reconstruir el linaje de riesgos por unidad_negocio y clasificacion.'
)
AS
SELECT
  indicador,
  nombre_proyecto,
  riesgo,
  anio_plp,
  unidad_negocio,
  planta,
  id_proyecto,
  tarea,
  cuartil_objetivo,
  fecha_cuartil_real,
  cuartil_objetivo_ajustado,
  eje_x,
  meta_adicional,
  fecha_inicio_del_riesgo,
  indicador_calidad,
  mes,
  proyeccion,
  avance,
  fecha_mes,
  nivel_de_riesgo,
  tipo_de_proyecto,
  clasificacion,
  clasificacion_de_proyecto,
  septimo_dia_habil,
  lunes_mas_cercano_antes_del_7_habil,
  key_join,
  key_obj,
  Folio,
  `% Avance Real`,
  `% Completado PWA`,
  suma_avance_ponderado_etapas,
  suma_proyeccion_ponderada_etapas,
  avance_real_final,
  plan_relativo_anio,
  avance_real_ajustado,
  fecha_objetivo_final,
  estatus
FROM `psa-cs-logistica-pharma-dev-qa.pharma_silver.proyectos_estrategicos`;
