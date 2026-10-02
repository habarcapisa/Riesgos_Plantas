from google.cloud import bigquery
client = bigquery.Client(project='psa-intreg-aad')
query = '''
  SELECT 
    Planta,
    Status,
    COUNT(*) as count
  FROM psa-intreg-aad.care_app.vw_riesgos_casos_crisis
  GROUP BY Planta, Status
'''
df = client.query(query).to_dataframe()
print(df.to_string())