from google.cloud import bigquery
client = bigquery.Client(project='psa-intreg-aad')
table = client.get_table('psa-intreg-aad.riesgos_plantas_silver.dim_entidad_operativa_alias')
print("Table type:", table.table_type)
if table.table_type == "EXTERNAL":
    print("Source URIs:", table.external_data_configuration.source_uris)
elif table.table_type == "VIEW":
    print("View query:", table.view_query)