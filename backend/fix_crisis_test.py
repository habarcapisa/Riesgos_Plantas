from google.cloud import bigquery
client = bigquery.Client(project='psa-intreg-aad')

test_union = '''
SELECT * FROM psa-intreg-aad.riesgos_plantas_gold.vw_estado_final_planta_mes LIMIT 0
UNION ALL
SELECT * FROM psa-intreg-aad.riesgos_plantas_gold.vw_estado_crisis_planta_mes LIMIT 0
'''
try:
    job = client.query(test_union)
    job.result()
    print('UNION SUCCESS!')
except Exception as e:
    print(f'ERROR: {e}')
