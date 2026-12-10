import os
import re

file_service = "backend/app/services/n1_general_service.py"
with open(file_service, "r", encoding="utf-8") as f:
    content = f.read()

query_target = """    last_historical AS (
        SELECT planta, riesgo as riesgo_anterior
        FROM historical_data
        WHERE rn = 1
    )
    SELECT 
        c.*,
        COALESCE(c.riesgo - h.riesgo_anterior, 0) as tendencia
    FROM current_data c
    LEFT JOIN last_historical h ON c.planta = h.planta"""

query_replacement = """    last_historical AS (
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
    LEFT JOIN historical_array ha ON c.planta = ha.planta"""

content = content.replace(query_target, query_replacement)

with open(file_service, "w", encoding="utf-8") as f:
    f.write(content)

print("Backend query updated to fetch history array.")
