from google.cloud import bigquery
from app.core.settings import settings
import logging

logger = logging.getLogger(__name__)

PLANT_MAPPING = {
    'CEFALOS': 'CEFALOSPORINAS',
    'ONCO INMUNO': 'ONCOLOGICOS E INMUNOSUPRESORES',
    'ELECTROLIT': 'GENERALES ELECTROLIT',
}

def get_costo_calidad(planta: str | None = None) -> dict:
    client = bigquery.Client(project=settings.gcp_project_id)
    
    target_planta = None
    if planta:
        p_upper = planta.strip().upper()
        target_planta = PLANT_MAPPING.get(p_upper, p_upper)
    
    # 1. Costo de calidad
    calidad_query = """
    SELECT 
        SUM(Monto) as total_monto, 
        SUM(Meta) as total_meta
    FROM `psa-intreg-aad.Costo_calidad_materializada.dp_costo_calidad_no_calidad_farma_mx`
    WHERE Anio = EXTRACT(YEAR FROM CURRENT_DATE())
      AND LOWER(TRIM(Tipo_indicador)) = 'costo de calidad'
    """
    
    params = []
    if target_planta:
        calidad_query += " AND UPPER(TRIM(Planta)) = @target_planta\n"
        params.append(bigquery.ScalarQueryParameter("target_planta", "STRING", target_planta))
        
    job_config = bigquery.QueryJobConfig(query_parameters=params)
    calidad_rows = list(client.query(calidad_query, job_config=job_config).result())
    
    costo_calidad_monto = 0.0
    costo_calidad_meta = 0.0
    if calidad_rows:
        row = calidad_rows[0]
        costo_calidad_monto = float(row.get("total_monto") or 0.0)
        costo_calidad_meta = float(row.get("total_meta") or 0.0)
    
    # 2. Costo de no calidad (KPIs)
    cnc_query = """
    WITH base AS (
        SELECT
            CAST(Anio AS INT64) AS anio,
            CAST(Mes AS INT64) AS mes,
            CAST(Monto AS FLOAT64) AS monto,
            planta
        FROM `psa-intreg-aad.Costo_calidad_materializada.dp_costo_calidad_no_calidad_farma_mx`
        WHERE Planta IS NOT NULL
          AND LOWER(TRIM(Tipo_indicador)) = 'costo de no calidad'
          AND (
            tipo_de_meterial IN ('PT', 'Semielaborados')
          )
    ),
    mes_corte_calc AS (
        SELECT COALESCE(MAX(mes), 12) AS mes_corte
        FROM base
        WHERE anio = 2026 AND monto > 0
    ),
    totales_por_planta AS (
        SELECT
            planta,
            COALESCE(SUM(CASE WHEN anio = 2025 THEN monto ELSE 0 END), 0.0) AS costo_2025,
            COALESCE(SUM(CASE WHEN anio = 2025 THEN monto ELSE 0 END), 0.0) * 0.90 AS meta_anual_2026,
            COALESCE(SUM(CASE WHEN anio = 2026 THEN monto ELSE 0 END), 0.0) AS cnc_real_2026,
            (SELECT mes_corte FROM mes_corte_calc) AS mes_corte
        FROM base
        GROUP BY planta
    ),
    calculo_kpis AS (
        SELECT
            planta,
            cnc_real_2026,
            (meta_anual_2026 / 12.0) * mes_corte AS cnc_proy_acumulado,
            meta_anual_2026 * 0.75 AS alerta_75,
            meta_anual_2026 AS limite_anual_menos_10,
            SUM(cnc_real_2026) OVER() AS gran_total_cnc_real
        FROM totales_por_planta
    )
    SELECT
        planta AS PLANTA,
        CASE
            WHEN cnc_real_2026 >= 1000000 THEN CONCAT('$', FORMAT('%.2f', cnc_real_2026 / 1000000.0), 'M')
            WHEN cnc_real_2026 > 0 THEN CONCAT('$', FORMAT('%.1f', cnc_real_2026 / 1000.0), 'k')
            ELSE '$0'
        END AS CNC_REAL,
        CASE
            WHEN cnc_proy_acumulado >= 1000000 THEN CONCAT('$', FORMAT('%.2f', cnc_proy_acumulado / 1000000.0), 'M')
            WHEN cnc_proy_acumulado > 0 THEN CONCAT('$', FORMAT('%.1f', cnc_proy_acumulado / 1000.0), 'k')
            ELSE '$0'
        END AS CNC_PROY,
        CASE
            WHEN alerta_75 >= 1000000 THEN CONCAT('$', FORMAT('%.2f', alerta_75 / 1000000.0), 'M')
            WHEN alerta_75 > 0 THEN CONCAT('$', FORMAT('%.1f', alerta_75 / 1000.0), 'k')
            ELSE '$0'
        END AS ALERTA_75,
        CASE
            WHEN limite_anual_menos_10 >= 1000000 THEN CONCAT('$', FORMAT('%.2f', limite_anual_menos_10 / 1000000.0), 'M')
            WHEN limite_anual_menos_10 > 0 THEN CONCAT('$', FORMAT('%.1f', limite_anual_menos_10 / 1000.0), 'k')
            ELSE '$0'
        END AS LIMITE_MENOS_10,
        CASE
            WHEN cnc_real_2026 < (cnc_proy_acumulado * 0.75) THEN 'Cumple'
            WHEN cnc_real_2026 <= cnc_proy_acumulado THEN 'Alerta'
            ELSE 'Desv.'
        END AS ESTATUS,
        CONCAT(FORMAT('%.1f', (cnc_real_2026 / NULLIF(gran_total_cnc_real, 0)) * 100), '%') AS PCT_PARTICIPACION,
        cnc_real_2026 AS cnc_real_num,
        cnc_proy_acumulado AS cnc_proy_num,
        alerta_75 AS alerta_75_raw_num,
        limite_anual_menos_10 AS limite_menos_10_raw_num
    FROM calculo_kpis
    ORDER BY cnc_real_2026 DESC
    """
    
    cnc_rows = client.query(cnc_query).result()
    all_kpis = []
    selected_kpi = None

    def format_margen(val: float) -> str:
        if abs(val) < 0.01:
            return "$0"
        sign = "+" if val > 0 else "-"
        abs_v = abs(val)
        if abs_v >= 1000000:
            return f"{sign}${abs_v / 1000000.0:.2f}M"
        elif abs_v >= 1000:
            return f"{sign}${abs_v / 1000.0:.1f}k"
        else:
            return f"{sign}${abs_v:,.0f}"

    for row in cnc_rows:
        real_n = float(row.get("cnc_real_num") or 0.0)
        limite_n = float(row.get("limite_menos_10_raw_num") or 0.0)
        margen_n = limite_n - real_n

        item = {
            "planta": row.get("PLANTA"),
            "cnc_real": row.get("CNC_REAL"),
            "cnc_proy": row.get("CNC_PROY"),
            "alerta_75": row.get("ALERTA_75"),
            "limite_menos_10": row.get("LIMITE_MENOS_10"),
            "margen": format_margen(margen_n),
            "margen_num": margen_n,
            "estatus": row.get("ESTATUS"),
            "pct_participacion": row.get("PCT_PARTICIPACION"),
            "cnc_real_num": real_n,
            "cnc_proy_num": float(row.get("cnc_proy_num") or 0.0),
            "alerta_75_num": float(row.get("alerta_75_raw_num") or 0.0),
            "limite_menos_10_num": limite_n,
        }
        all_kpis.append(item)
        if target_planta and item["planta"] and item["planta"].strip().upper() == target_planta:
            selected_kpi = item

    return {
        "costo_calidad": {
            "monto": costo_calidad_monto,
            "meta": costo_calidad_meta
        },
        "costo_no_calidad_kpis": all_kpis,
        "selected_kpi": selected_kpi
    }
