import os
from google.cloud import bigquery

client = bigquery.Client(project='psa-intreg-aad')

query_crisis = '''
CREATE OR REPLACE VIEW \psa-intreg-aad.riesgos_plantas_gold.vw_estado_crisis_planta_mes\ AS
WITH CTE_PlantaHomologada AS (
  SELECT c.*,
         COALESCE(alias.nombre_homologado, c.Planta) AS planta_homologada
  FROM \psa-intreg-aad.care_app.vw_riesgos_casos_crisis\ c
  LEFT JOIN \psa-intreg-aad.riesgos_plantas_silver.dim_entidad_operativa_alias\ alias
    ON LOWER(TRIM(c.Planta)) = LOWER(TRIM(alias.alias_nombre))
)

SELECT
  'Operaciones' AS unidad_negocio,
  CAST(NULL AS STRING) AS licencia_sanitaria,
  planta_homologada AS establecimiento,
  CAST(NULL AS STRING) AS licencia_establecimiento,
  CAST(NULL AS STRING) AS unidad_operativa,
  CAST(NULL AS STRING) AS entidad_operativa_id,
  planta_homologada AS entidad_operativa_nombre,
  'Planta' AS tipo_entidad_operativa,
  planta_homologada AS plant_id,
  planta_homologada,
  Planta AS planta,
  CAST(NULL AS STRING) AS marco_sanitario,
  CAST(NULL AS STRING) AS complejidad_operativa,
  Mes AS fecha_mes,
  'Casos Crisis' AS clasificacion,
  
  1 AS total_riesgos, 
  1 AS riesgos_criticos,
  0 AS riesgos_mayores,
  0 AS riesgos_menores,
  0 AS riesgos_sin_nivel,
  1000 AS max_peso_nivel_riesgo,
  'Critico' AS nivel_riesgo_dominante,
  
  0 AS total_proyectos,
  0 AS proyectos_completados,
  0 AS proyectos_atrasados,
  0 AS proyectos_sin_proyecto,
  0 AS proyectos_en_tiempo,
  CAST(NULL AS FLOAT64) AS avance_real,
  CAST(NULL AS FLOAT64) AS avance_plan,
  CAST(NULL AS FLOAT64) AS diferencia_vs_plan,
  CAST(NULL AS FLOAT64) AS avance_real_promedio,
  CAST(NULL AS FLOAT64) AS plan_promedio,
  CAST(NULL AS FLOAT64) AS gap_promedio,
  
  'red' AS base_color,
  'Riesgo critico por caso crisis (' || CAST(\Línea\ AS STRING) || ')' AS base_reason,
  95 AS base_attention_score,
  TRUE AS foco_prendido,
  'red_on' AS evento_color,
  
  0 AS total_sram,
  0 AS total_sram_validas,
  0 AS max_severidad_s,
  0 AS max_factor_cluster_f,
  0 AS max_nrt_evento,
  
  ARRAY(SELECT AS STRUCT 
    CAST(NULL AS STRING) AS evento_id,
    CAST(NULL AS STRING) AS case_number,
    CAST(NULL AS STRING) AS producto,
    CAST(NULL AS STRING) AS lote,
    CAST(NULL AS DATE) AS fecha_evento,
    CAST(NULL AS STRING) AS estatus_salesforce,
    CAST(NULL AS STRING) AS severidad_origen,
    CAST(NULL AS STRING) AS prioridad_origen,
    CAST(NULL AS STRING) AS motivo_evento
  LIMIT 0) AS eventos_relevantes,

  CAST(NULL AS STRING) AS motivo_evento_sram,
  
  0 AS total_riesgos_nuevos,
  0 AS total_riesgos_nuevos_criticos,
  0 AS total_riesgos_nuevos_mayores,
  0 AS total_riesgos_nuevos_menores,
  0 AS total_riesgos_nuevos_sin_nivel,
  CAST(NULL AS STRING) AS fecha_ultimo_riesgo_nuevo,
  CAST(NULL AS STRING) AS nivel_riesgo_nuevo_dominante,
  
  ARRAY(SELECT AS STRUCT 
    CAST(NULL AS STRING) AS riesgo,
    CAST(NULL AS STRING) AS riesgo_ordenado,
    CAST(NULL AS STRING) AS nivel_de_riesgo,
    CAST(NULL AS STRING) AS tipo_de_proyecto,
    CAST(NULL AS STRING) AS tipo_de_proyecto_final,
    CAST(NULL AS STRING) AS clasificacion_de_proyecto,
    CAST(NULL AS STRING) AS estatus_riesgo,
    CAST(NULL AS DATE) AS fecha_inicio_riesgo_date,
    CAST(NULL AS FLOAT64) AS avance_real,
    CAST(NULL AS FLOAT64) AS plan_esperado,
    CAST(NULL AS FLOAT64) AS gap_vs_plan,
    CAST(NULL AS INT64) AS total_proyectos,
    CAST(NULL AS INT64) AS proyectos_atrasados,
    CAST(NULL AS INT64) AS proyectos_sin_proyecto,
    CAST(NULL AS STRING) AS nombres_proyecto
  LIMIT 0) AS riesgos_nuevos_relevantes,
  
  CAST(NULL AS STRING) AS motivo_evento,
  
  'red' AS estado_final,
  'red' AS motivo_color_final,
  \Actividades de contención\ AS accion_sugerida,
  
  ARRAY(SELECT AS STRUCT 
    CAST('Caso Crisis: ' || IFNULL(CAST(\Línea\ AS STRING), '') AS STRING) AS riesgo,
    CAST('1. Critico' AS STRING) AS riesgo_ordenado,
    CAST('Critico' AS STRING) AS nivel_de_riesgo,
    CAST('Crisis' AS STRING) AS tipo_de_proyecto,
    CAST('Crisis' AS STRING) AS tipo_de_proyecto_final,
    CAST('Crisis' AS STRING) AS clasificacion_de_proyecto,
    CAST('Abierto' AS STRING) AS estatus_riesgo,
    CAST(NULL AS FLOAT64) AS avance_real,
    CAST(NULL AS FLOAT64) AS plan_esperado,
    CAST(NULL AS FLOAT64) AS gap_vs_plan,
    CAST(0 AS INT64) AS total_proyectos,
    CAST(0 AS INT64) AS proyectos_atrasados,
    CAST(0 AS INT64) AS proyectos_sin_proyecto,
    CAST(NULL AS STRING) AS nombres_proyecto
  ) AS riesgos_relevantes,
  
  ARRAY(SELECT AS STRUCT 
    CAST(NULL AS STRING) AS id_proyecto,
    CAST(NULL AS STRING) AS nombre_proyecto,
    CAST(NULL AS STRING) AS tarea,
    CAST(NULL AS STRING) AS planta,
    CAST(NULL AS STRING) AS estatus,
    CAST(NULL AS FLOAT64) AS avance_real_final,
    CAST(NULL AS FLOAT64) AS plan_relativo_anio,
    CAST(NULL AS FLOAT64) AS avance_real_ajustado,
    CAST(NULL AS DATE) AS fecha_objetivo_final,
    CAST(NULL AS STRING) AS tipo_de_proyecto,
    CAST(NULL AS STRING) AS clasificacion,
    CAST(NULL AS STRING) AS clasificacion_de_proyecto,
    CAST(NULL AS STRING) AS nivel_de_riesgo
  LIMIT 0) AS proyectos_detalle,
  
  95 AS nivel_atencion_final

FROM CTE_PlantaHomologada
'''

print("Creando vista base con structs correctos...")
job = client.query(query_crisis)
job.result()
print("Vista base OK.")

print("Modificando vista maestra...")
table = client.get_table('psa-intreg-aad.riesgos_plantas_gold.vw_mapa_burbujas_plantas_actual')
view_query = table.view_query

new_union_block = '''  FROM estado_regulatorio_actual
  UNION ALL
  SELECT
    unidad_negocio, licencia_sanitaria, establecimiento, licencia_establecimiento,
    unidad_operativa, entidad_operativa_id, entidad_operativa_nombre,
    tipo_entidad_operativa, plant_id, planta_homologada, planta,
    marco_sanitario, complejidad_operativa, fecha_mes, clasificacion,
    total_riesgos, riesgos_criticos, riesgos_mayores, riesgos_menores,
    riesgos_sin_nivel, max_peso_nivel_riesgo, nivel_riesgo_dominante,
    total_proyectos, proyectos_completados, proyectos_atrasados,
    proyectos_sin_proyecto, proyectos_en_tiempo, avance_real,
    avance_plan, diferencia_vs_plan, avance_real_promedio,
    plan_promedio, gap_promedio, base_color, base_reason,
    base_attention_score, foco_prendido, evento_color,
    total_sram, total_sram_validas, max_severidad_s,
    max_factor_cluster_f, max_nrt_evento, eventos_relevantes,
    motivo_evento_sram, total_riesgos_nuevos, total_riesgos_nuevos_criticos,
    total_riesgos_nuevos_mayores, total_riesgos_nuevos_menores,
    total_riesgos_nuevos_sin_nivel, fecha_ultimo_riesgo_nuevo,
    nivel_riesgo_nuevo_dominante, riesgos_nuevos_relevantes, motivo_evento,
    estado_final, motivo_color_final, accion_sugerida, riesgos_relevantes,
    proyectos_detalle, nivel_atencion_final
  FROM \psa-intreg-aad.riesgos_plantas_gold.vw_estado_crisis_planta_mes\
),'''

lineas = view_query.split('\n')
idx_from = -1
for i, l in enumerate(lineas):
    if 'FROM estado_regulatorio_actual' in l:
        idx_from = i
        break

if idx_from != -1:
    old_block = lineas[idx_from] + '\n' + lineas[idx_from+1]
    view_query = view_query.replace(old_block, new_union_block)
    
    table.view_query = view_query
    client.update_table(table, ['view_query'])
    print('EXITO MAESTRA')
else:
    print('ERROR no se hallo estado_regulatorio_actual')
