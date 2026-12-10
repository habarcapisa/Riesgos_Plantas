from google.cloud import bigquery
client = bigquery.Client(project='psa-intreg-aad')
query = 'SELECT * FROM psa-intreg-aad.riesgos_plantas_silver.fact_riesgos_plantas_general LIMIT 5'
try:
    rows = list(client.query(query).result())
    print('GOT ROWS:', len(rows))
    print(dict(rows[0]))
except Exception as e:
    print('ERROR:', e)
