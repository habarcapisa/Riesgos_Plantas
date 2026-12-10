from google.cloud import bigquery
import warnings
warnings.filterwarnings('ignore', category=UserWarning)

client = bigquery.Client(project='psa-intreg-aad')
query = '''
    SELECT entidad_operativa_id, unidad_operativa
    FROM psa-intreg-aad.riesgos_plantas_silver.dim_entidad_operativa
    WHERE LOWER(unidad_operativa) LIKE '%almacen%'
       OR LOWER(unidad_operativa) LIKE '%dimesa%'
       OR LOWER(unidad_operativa) LIKE '%farmacia%'
       OR LOWER(unidad_operativa) LIKE '%celaya%'
       OR LOWER(unidad_operativa) LIKE '%paz%'
'''
df = client.query(query).to_dataframe()
print(df.to_string())