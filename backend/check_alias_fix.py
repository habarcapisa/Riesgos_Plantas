from google.cloud import bigquery
import warnings
warnings.filterwarnings('ignore', category=UserWarning)

client = bigquery.Client(project='psa-intreg-aad')
query = '''
    SELECT 
        e.planta as planta_en_estrategicos,
        a.entidad_operativa_id,
        a.alias_origen
    FROM psa-intreg-aad.riesgos_plantas_silver.dim_riesgos_plantas_proyectos_estrategicos e
    LEFT JOIN psa-intreg-aad.riesgos_plantas_silver.dim_entidad_operativa_alias a
        ON LOWER(TRIM(e.planta)) = LOWER(TRIM(a.alias_origen))
    GROUP BY 1, 2, 3
    ORDER BY 1
'''
try:
    df = client.query(query).to_dataframe()
    print(df.to_string())
except Exception as e:
    print(e)