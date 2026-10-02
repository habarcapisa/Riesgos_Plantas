from google.cloud import bigquery
client = bigquery.Client(project='psa-intreg-aad')

query = '''
CREATE OR REPLACE VIEW psa-intreg-aad.riesgos_plantas_gold.vw_estado_crisis_planta_mes AS
WITH CTE_PlantaHomologada AS (
  SELECT c.*,
         COALESCE(dim.planta_homologada, c.Planta) AS planta_homologada,
         dim.entidad_operativa_id AS dim_entidad_operativa_id,
         dim.entidad_operativa_nombre AS dim_entidad_operativa_nombre
  FROM psa-intreg-aad.care_app.vw_riesgos_casos_crisis c
  LEFT JOIN psa-intreg-aad.riesgos_plantas_silver.dim_entidad_operativa_alias alias
    ON LOWER(TRIM(c.Planta)) = LOWER(TRIM(alias.alias_origen))
  LEFT JOIN psa-intreg-aad.riesgos_plantas_silver.dim_entidad_operativa dim
    ON alias.entidad_operativa_id = dim.entidad_operativa_id
)

SELECT
  'Operaciones' AS unidad_negocio,
  CAST(NULL AS STRING) AS licencia_sanitaria,
  planta_homologada AS establecimiento,
  CAST(NULL AS STRING) AS licencia_establecimiento,
  CAST(NULL AS STRING) AS unidad_operativa,
  dim_entidad_operativa_id AS entidad_operativa_id,
  COALESCE(dim_entidad_operativa_nombre, planta_homologada) AS entidad_operativa_nombre,
  'Planta' AS tipo_entidad_operativa,
  planta_homologada AS plant_id,
  planta_homologada,
  Planta AS planta,
  CAST(NULL AS STRING) AS marco_sanitario,
  CAST(NULL AS STRING) AS complejidad_operativa,
  DATE_TRUNC(CURRENT_DATE(), MONTH) AS fecha_mes,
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
  'Riesgo critico por caso crisis (' || CAST(Caso AS STRING) || ')' AS base_reason,
  95 AS base_attention_score,
  TRUE AS foco_prendido,
  'red_on' AS evento_color,
  
  0 AS total_sram,
  0 AS total_sram_validas,
  0 AS max_severidad_s,
  CAST(NULL AS INT64) AS max_factor_cluster_f,
  CAST(NULL AS INT64) AS max_nrt_evento,
  
  CAST([] AS ARRAY<STRUCT<evento_id STRING, case_number STRING, producto STRING, lote STRING, fecha_evento DATE, estatus_salesforce STRING, severidad_origen STRING, prioridad_origen STRING, motivo_evento STRING>>) AS eventos_relevantes,

  CAST(NULL AS STRING) AS motivo_evento_sram,
  
  0 AS total_riesgos_nuevos,
  0 AS total_riesgos_nuevos_criticos,
  0 AS total_riesgos_nuevos_mayores,
  0 AS total_riesgos_nuevos_menores,
  0 AS total_riesgos_nuevos_sin_nivel,
  CAST(NULL AS STRING) AS fecha_ultimo_riesgo_nuevo,
  CAST(NULL AS STRING) AS nivel_riesgo_nuevo_dominante,
  
  CAST([] AS ARRAY<STRUCT<riesgo STRING, riesgo_ordenado STRING, nivel_de_riesgo STRING, tipo_de_proyecto STRING, tipo_de_proyecto_final STRING, clasificacion_de_proyecto STRING, estatus_riesgo STRING, fecha_inicio_riesgo_date DATE, avance_real FLOAT64, plan_esperado FLOAT64, gap_vs_plan FLOAT64, total_proyectos INT64, proyectos_atrasados INT64, proyectos_sin_proyecto INT64, nombres_proyecto STRING>>) AS riesgos_nuevos_relevantes,
  
  CAST(NULL AS STRING) AS motivo_evento,
  
  'red' AS estado_final,
  'red' AS motivo_color_final,
  'Atencion Inmediata Requerida' AS accion_sugerida,
  
  CAST([STRUCT(
    CAST('Caso Crisis: ' || IFNULL(CAST(Caso AS STRING), '') AS STRING) AS riesgo, 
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
  )] AS ARRAY<STRUCT<riesgo STRING, riesgo_ordenado STRING, nivel_de_riesgo STRING, tipo_de_proyecto STRING, tipo_de_proyecto_final STRING, clasificacion_de_proyecto STRING, estatus_riesgo STRING, avance_real FLOAT64, plan_esperado FLOAT64, gap_vs_plan FLOAT64, total_proyectos INT64, proyectos_atrasados INT64, proyectos_sin_proyecto INT64, nombres_proyecto STRING>>) AS riesgos_relevantes,
  
  CAST([] AS ARRAY<STRUCT<id_proyecto STRING, nombre_proyecto STRING, tarea STRING, planta STRING, estatus STRING, avance_real_final FLOAT64, plan_relativo_anio FLOAT64, avance_real_ajustado FLOAT64, fecha_objetivo_final DATE, tipo_de_proyecto STRING, clasificacion STRING, clasificacion_de_proyecto STRING, nivel_de_riesgo STRING>>) AS proyectos_detalle,
  
  95 AS nivel_atencion_final

FROM CTE_PlantaHomologada
'''
query = query.replace('psa-intreg-aad.', 'psa-intreg-aad.').replace(' AS', ' AS').replace(' c\n', ' c\n').replace(' alias\n', ' alias\n').replace(' dim\n', ' dim\n')

try:
    job = client.query(query)
    job.result()
    print("SUCCESS CREATE VIEW")
except Exception as e:
    print(f"ERROR: {e}")

test_union = '''
SELECT * FROM psa-intreg-aad.riesgos_plantas_gold.vw_estado_final_planta_mes LIMIT 0
UNION ALL
SELECT * FROM psa-intreg-aad.riesgos_plantas_gold.vw_estado_crisis_planta_mes LIMIT 0
'''
try:
    job2 = client.query(test_union)
    job2.result()
    print("UNION SUCCESS")
except Exception as e:
    print(f"UNION FAILED: {e}")
