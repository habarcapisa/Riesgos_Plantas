from google.cloud import bigquery
client = bigquery.Client()
table = client.get_table('psa-intreg-aad.riesgos_plantas_silver.dim_entidad_operativa_alias')
for field in table.schema:
    print(field.name)