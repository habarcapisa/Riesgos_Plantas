import os
from google.cloud import bigquery

def check_schema():
    client = bigquery.Client(project="psa-intreg-aad")
    query = """
    SELECT Anio, Tipo_indicador, tipo_de_meterial, Planta, SUM(Monto) as total_monto, SUM(Meta) as total_meta
    FROM `psa-intreg-aad.Costo_calidad_materializada.dp_costo_calidad_no_calidad_farma_mx`
    GROUP BY 1,2,3,4
    LIMIT 10
    """
    df = client.query(query).to_dataframe()
    print(df.head(10))

if __name__ == "__main__":
    check_schema()
