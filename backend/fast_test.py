from google.cloud import bigquery
client = bigquery.Client(project='psa-intreg-aad')
query = '''
SELECT 1 FROM psa-intreg-aad.riesgos_plantas_gold.vw_estado_final_planta_mes LIMIT 0
UNION ALL
SELECT 1 FROM psa-intreg-aad.riesgos_plantas_gold.vw_estado_crisis_planta_mes LIMIT 0
'''
try:
    client.query(query).result()
    print('UNION 1 SUCCESS')
except Exception as e:
    print(f'UNION 1 ERROR: {e}')

query2 = '''
SELECT * FROM (SELECT * FROM psa-intreg-aad.riesgos_plantas_gold.vw_estado_final_planta_mes LIMIT 0)
UNION ALL
SELECT * FROM (SELECT * FROM psa-intreg-aad.riesgos_plantas_gold.vw_estado_crisis_planta_mes LIMIT 0)
'''
try:
    client.query(query2).result()
    print('UNION 2 SUCCESS')
except Exception as e:
    print(f'UNION 2 ERROR: {e}')
