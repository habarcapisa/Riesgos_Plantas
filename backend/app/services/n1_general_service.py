from google.cloud import bigquery
from app.db.bigquery_client import get_bigquery_client
from typing import Any


def get_n1_general_map_from_bigquery(filters: dict = None) -> list[dict[str, Any]]:
    client = get_bigquery_client()
    query = """
    WITH current_data AS (
        SELECT 
            planta,
            unidad_operativa,
            unidad_negocio,
            criticidad_final,
            riesgo,
            cantidad_casos_crisis,
            cantidad_regulatorio,
            cantidad_proyectos_estrategicos,
            cantidad_riesgos_mara,
            cantidad_gmp_regulatorio,
            informacion_general,
            director_planta,
            director_calidad
        FROM `psa-intreg-aad.riesgos_plantas_silver.fact_riesgos_plantas_general`
    ),
    historical_data AS (
        SELECT 
            planta,
            riesgo,
            fecha_deteccion,
            ROW_NUMBER() OVER(PARTITION BY planta ORDER BY fecha_deteccion DESC) as rn
        FROM `psa-intreg-aad.riesgos_plantas_silver.hist_riesgos_plantas_general`
    ),
    last_historical AS (
        SELECT planta, riesgo as riesgo_anterior
        FROM historical_data
        WHERE rn = 1
    ),
    historical_array AS (
        SELECT planta, ARRAY_AGG(STRUCT(CAST(fecha_deteccion AS STRING) as fecha, riesgo) ORDER BY fecha_deteccion ASC LIMIT 12) as historia
        FROM `psa-intreg-aad.riesgos_plantas_silver.hist_riesgos_plantas_general`
        GROUP BY planta
    )
    SELECT 
        c.*,
        COALESCE(c.riesgo - h.riesgo_anterior, 0) as tendencia,
        ha.historia as historia
    FROM current_data c
    LEFT JOIN last_historical h ON c.planta = h.planta
    LEFT JOIN historical_array ha ON c.planta = ha.planta
    """
    try:
        rows = client.query(query).result()
        result = [{k: (None if isinstance(v, float) and v != v else v) for k, v in dict(row).items()} for row in rows]
        print('RETURNING N1:', len(result))
        return result
    except Exception as e:
        print(f"Error querying fact_riesgos_plantas_general with history: {e}")
        return []


