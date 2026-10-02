-- Inspeccion previa requerida para foco por riesgo nuevo.

-- 1. Tipo real de fecha_inicio_del_riesgo.
SELECT
  column_name,
  data_type
FROM `psa-intreg-aad.torre_de_control.INFORMATION_SCHEMA.COLUMNS`
WHERE table_name = 'vw_proyectos_estrategicos_agrupados_ogb'
  AND column_name = 'fecha_inicio_del_riesgo';

-- 2. Muestra de registros recientes con fecha de inicio.
SELECT
  riesgo,
  Plantas,
  nivel_de_riesgo,
  fecha_inicio_del_riesgo,
  fecha_mes,
  mostrar_en_visuales,
  es_ultimo_mes_visible_actual
FROM `psa-intreg-aad.torre_de_control.vw_proyectos_estrategicos_agrupados_ogb`
WHERE fecha_inicio_del_riesgo IS NOT NULL
ORDER BY fecha_inicio_del_riesgo DESC
LIMIT 50;
