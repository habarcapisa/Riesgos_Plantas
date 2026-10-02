from google.cloud import bigquery
client = bigquery.Client(project='psa-intreg-aad')
query = '''
  SELECT 
    no_id,
    nivel_riesgo_regulatorio_norm,
    estado_regulatorio,
    pxi_score,
    severidad_regulatoria_peso
  FROM psa-intreg-aad.riesgos_plantas_silver.fact_riesgo_regulatorio_establecimiento
  WHERE LOWER(entidad_operativa_nombre) LIKE '%biotec%'
'''
df = client.query(query).to_dataframe()
print(df.to_string())