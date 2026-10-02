from google.cloud import bigquery
client = bigquery.Client(project='psa-intreg-aad')
query = '''
  SELECT 
    entidad_operativa_nombre,
    clasificacion,
    base_color,
    estado_final,
    motivo_color_final,
    total_riesgos,
    riesgos_criticos,
    riesgos_mayores,
    riesgos_menores,
    riesgos_sin_nivel,
    nivel_riesgo_dominante
  FROM psa-intreg-aad.riesgos_plantas_gold.vw_estado_regulatorio_planta_mes
  WHERE LOWER(entidad_operativa_nombre) LIKE '%biotec%'
    AND fecha_mes = (SELECT MAX(fecha_mes) FROM psa-intreg-aad.riesgos_plantas_silver.vw_riesgos_proyectos_planta_mes)
'''
df = client.query(query).to_dataframe()
print(df.to_string())