from google.cloud import bigquery
import warnings

warnings.filterwarnings('ignore', category=UserWarning)

client = bigquery.Client(project='psa-intreg-aad')
table_id = 'psa-intreg-aad.riesgos_plantas_silver.dim_riesgos_plantas_proyectos_estrategicos'
try:
    table = client.get_table(table_id)
    print(f"Table/View: {table.table_id}")
    print("Schema:")
    for field in table.schema:
        print(f" - {field.name} ({field.field_type})")
        
    # Also let's get a sample of 3 rows to see the data
    query = f"SELECT * FROM {table_id} LIMIT 3"
    df = client.query(query).to_dataframe()
    print("\nSample Data:")
    print(df.to_string())
except Exception as e:
    print(f"Error: {e}")