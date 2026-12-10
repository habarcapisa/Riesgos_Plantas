from app.core.settings import settings
from google.cloud import bigquery

from app.core.data_policy import assert_mock_allowed

from app.db.bigquery_client import get_bigquery_client
from app.domain.risk_rules import TRIGGER_EVENT_RULES, calculate_plant_risk_state, get_state_label, is_focus_on
from app.services.risk_map_service import get_executive_plant_map_from_bigquery
from app.services.risk_map_service import (
    build_executive_kpis,
    build_plant_priority_ranking,
    build_state_distribution,
    get_dashboard_summary_from_bigquery,
    get_executive_kpis_from_bigquery,
    get_filter_options_from_bigquery,
    get_plant_priority_ranking_from_bigquery,
    get_state_distribution_from_bigquery,
)


def _rows_to_dicts(rows):
    return [dict(row) for row in rows]


def _mock_data():
    assert_mock_allowed("risk_service mock_data import")
    from app.services import mock_data

    return mock_data


def _norm(value) -> str:
    return str(value or "").strip().lower()


def _split_plantas(value) -> list[str]:
    return [part.strip() for part in str(value or "Sin planta").split(",") if part.strip()]


def _matches_filter(risk: dict, key: str, expected) -> bool:
    if key == "anio_plp":
        return risk.get("anio_plp") == expected
    if key == "fecha_mes":
        return str(risk.get("fecha_mes")) == str(expected)
    if key == "planta":
        return _norm(expected) in [_norm(planta) for planta in _split_plantas(risk.get("Plantas"))]
    if key == "nivel_de_riesgo":
        return _norm(expected) in {_norm(risk.get("nivel_de_riesgo")), _norm(risk.get("nivel_de_riesgo_norm"))}
    return _norm(risk.get(key)) == _norm(expected)


def _apply_mock_filters(risks: list[dict], filters: dict[str, str | int] | None) -> list[dict]:
    if not filters:
        return risks
    return [
        risk
        for risk in risks
        if all(_matches_filter(risk, key, expected) for key, expected in filters.items())
    ]


def _normalize_regulatory_focus(risk: dict) -> dict:
    enriched = dict(risk)
    event_details = enriched.get("eventos_detonadores") or []
    events = enriched.get("eventos_foco_regulatorio") or [
        event.get("tipo_evento")
        for event in event_details
        if isinstance(event, dict) and event.get("tipo_evento")
    ]
    if isinstance(events, str):
        events = [event.strip() for event in events.split("|") if event.strip()]

    score_focus = float(enriched.get("score_foco_regulatorio") or enriched.get("max_peso_total_evento") or 0)
    focus_active = bool(
        enriched.get("tiene_foco_regulatorio")
        if "tiene_foco_regulatorio" in enriched
        else bool(events) or score_focus > 0 or _norm(enriched.get("estado_foco_regulatorio")) not in {"", "apagado", "sin foco"}
    )
    base_priority = float(enriched.get("score_prioridad") or 0)
    score_base = float(enriched.get("score_prioridad_base") or base_priority)
    activated_priority = enriched.get("score_prioridad_activada") or enriched.get("score_prioridad_ajustado")

    enriched["eventos_detonadores"] = event_details
    enriched["eventos_foco_regulatorio"] = events
    enriched["foco_regulatorio_activo"] = focus_active
    enriched["tiene_foco_regulatorio"] = focus_active
    enriched["estado_foco_regulatorio"] = enriched.get("estado_foco_regulatorio") or ("Prendido" if focus_active else "Apagado")
    enriched["nivel_foco_regulatorio"] = enriched.get("nivel_foco_regulatorio") or enriched["estado_foco_regulatorio"]
    enriched["tipo_evento_principal"] = enriched.get("tipo_evento_principal")
    enriched["subtipo_evento_principal"] = enriched.get("subtipo_evento_principal")
    enriched["motivo_foco_principal"] = enriched.get("motivo_foco_principal") or "Sin evento detonador asociado en el corte actual"
    enriched["ultimo_evento_detonador"] = enriched.get("ultimo_evento_detonador")
    enriched["color_foco_regulatorio"] = enriched.get("color_foco_regulatorio") or ("amarillo" if focus_active else "gris")
    enriched["ranking_motivo_prioridad"] = enriched.get("ranking_motivo_prioridad") or (
        "Evento detonador asociado" if focus_active else "Riesgo estructural sin detonante regulatorio reciente"
    )
    enriched["fuente_foco_regulatorio"] = enriched.get("fuente_foco_regulatorio") or ""
    enriched["score_foco_regulatorio"] = score_focus
    enriched["score_prioridad_base"] = score_base
    enriched["score_prioridad_activada"] = activated_priority or round(score_base + (score_focus * 1.25), 2)
    enriched["score_prioridad_ajustado"] = enriched["score_prioridad_activada"]
    enriched["incremento_por_foco"] = enriched.get("incremento_por_foco") or round(enriched["score_prioridad_activada"] - score_base, 2)
    enriched["eventos_detonadores_count"] = enriched.get("eventos_detonadores_count") or len(event_details)
    enriched["max_peso_total_evento"] = enriched.get("max_peso_total_evento") or score_focus
    enriched["suma_peso_total_evento"] = enriched.get("suma_peso_total_evento") or sum(
        event.get("peso_total_evento") or 0 for event in event_details if isinstance(event, dict)
    )
    enriched["accion_regulatoria_sugerida"] = enriched.get("accion_regulatoria_sugerida") or (
        "Revisar detonantes regulatorios y confirmar contenciÃ³n" if focus_active else "Sin foco regulatorio activo"
    )
    return enriched


def _normalize_regulatory_focus_rows(risks: list[dict]) -> list[dict]:
    return [_normalize_regulatory_focus(risk) for risk in risks]


def _build_bigquery_filters(filters: dict[str, str | int] | None) -> tuple[str, list[bigquery.ScalarQueryParameter]]:
    if not filters:
        return "", []

    clauses: list[str] = []
    parameters: list[bigquery.ScalarQueryParameter] = []

    for key, value in filters.items():
        if key == "anio_plp":
            clauses.append("anio_plp = @anio_plp")
            parameters.append(bigquery.ScalarQueryParameter("anio_plp", "INT64", value))
        elif key == "fecha_mes":
            clauses.append("fecha_mes = @fecha_mes")
            parameters.append(bigquery.ScalarQueryParameter("fecha_mes", "DATE", value))
        elif key == "planta":
            clauses.append(
                """
                EXISTS (
                  SELECT 1
                  FROM UNNEST(SPLIT(COALESCE(Plantas, 'Sin planta'), ',')) AS planta
                  WHERE LOWER(TRIM(planta)) = LOWER(@planta)
                )
                """
            )
            parameters.append(bigquery.ScalarQueryParameter("planta", "STRING", value))
        elif key == "nivel_de_riesgo":
            clauses.append("(LOWER(nivel_de_riesgo_norm) = LOWER(@nivel_de_riesgo) OR LOWER(nivel_de_riesgo) = LOWER(@nivel_de_riesgo))")
            parameters.append(bigquery.ScalarQueryParameter("nivel_de_riesgo", "STRING", value))
        else:
            clauses.append(f"LOWER(TRIM({key})) = LOWER(@{key})")
            parameters.append(bigquery.ScalarQueryParameter(key, "STRING", value))

    return "WHERE " + " AND ".join(clauses), parameters


def get_current_risks(limit: int = 500, filters: dict[str, str | int] | None = None):
    if settings.is_mock_mode:
        mock_data = _mock_data()
        return _normalize_regulatory_focus_rows(_apply_mock_filters(mock_data.MOCK_RISKS, filters))[:limit]

    if not settings.legacy_risk_views_configured:
        return []

    client = get_bigquery_client()
    where_sql, parameters = _build_bigquery_filters(filters)
    query = f"""
    SELECT *
    FROM {settings.view_actual_fqn}
    {where_sql}
    ORDER BY score_prioridad DESC
    LIMIT {limit}
    """
    job_config = bigquery.QueryJobConfig(query_parameters=parameters)
    rows = client.query(query, job_config=job_config).result()
    return _normalize_regulatory_focus_rows(_rows_to_dicts(rows))


def get_kpis(filters: dict[str, str | int] | None = None):
    if not settings.is_mock_mode and not settings.legacy_risk_views_configured:
        return get_executive_kpis_from_bigquery(filters=filters)

    risks = get_current_risks(limit=10000, filters=filters)

    total = len(risks)
    total_projects = sum(r.get("total_proyectos") or 0 for r in risks)
    delayed = sum(r.get("proyectos_atrasados") or 0 for r in risks)
    completed = sum(r.get("proyectos_completados") or 0 for r in risks)
    no_project = sum(r.get("proyectos_sin_proyecto") or 0 for r in risks)
    regulatory_focus = [r for r in risks if r.get("foco_regulatorio_activo")]
    critical_regulatory_focus = [r for r in regulatory_focus if r.get("nivel_de_riesgo_norm") == "CrÃ­tico"]

    critical = [r for r in risks if r.get("nivel_de_riesgo_norm") == "CrÃ­tico"]
    critical_out = [r for r in critical if (r.get("gap_vs_plan") or 0) < 0]

    progress_values = [r.get("avg_avance_real_ajustado") for r in risks if r.get("avg_avance_real_ajustado") is not None]
    gap_values = [r.get("gap_vs_plan") for r in risks if r.get("gap_vs_plan") is not None]

    return {
        "total_riesgos_visibles": total,
        "riesgos_criticos": len(critical),
        "riesgos_criticos_fuera_de_plan": len(critical_out),
        "avance_promedio": sum(progress_values) / len(progress_values) if progress_values else None,
        "gap_promedio_vs_plan": sum(gap_values) / len(gap_values) if gap_values else None,
        "total_proyectos": total_projects,
        "proyectos_atrasados": delayed,
        "proyectos_completados": completed,
        "proyectos_sin_proyecto": no_project,
        "tasa_atraso_global": delayed / total_projects if total_projects else None,
        "tasa_completado_global": completed / total_projects if total_projects else None,
        "tasa_sin_proyecto_global": no_project / total_projects if total_projects else None,
        "exposicion_residual_total": sum(r.get("exposicion_residual") or 0 for r in risks),
        "focos_regulatorios_activos": len(regulatory_focus),
        "riesgos_criticos_con_foco_regulatorio": len(critical_regulatory_focus),
        "score_foco_regulatorio_total": sum(r.get("score_foco_regulatorio") or 0 for r in risks),
    }


def get_bubble_data(filters: dict[str, str | int] | None = None):
    risks = get_current_risks(limit=10000, filters=filters)
    return [
        {
            "label": r.get("riesgo_ordenado"),
            "risk_name": r.get("riesgo"),
            "plantas": r.get("Plantas"),
            "x_severidad": r.get("peso_nivel_riesgo"),
            "y_gap_vs_plan": r.get("gap_vs_plan"),
            "bubble_size": r.get("total_proyectos"),
            "nivel": r.get("nivel_de_riesgo_norm"),
            "semaforo": r.get("semaforo_riesgo"),
            "accion_sugerida": r.get("accion_sugerida"),
            "score_prioridad": r.get("score_prioridad"),
            "score_prioridad_ajustado": r.get("score_prioridad_ajustado"),
            "foco_regulatorio_activo": r.get("foco_regulatorio_activo"),
            "nivel_foco_regulatorio": r.get("nivel_foco_regulatorio"),
            "raw": r
        }
        for r in risks
    ]


def get_priority_ranking(limit: int = 20, filters: dict[str, str | int] | None = None):
    risks = get_current_risks(limit=10000, filters=filters)
    return sorted(risks, key=lambda x: x.get("score_prioridad_ajustado") or x.get("score_prioridad") or 0, reverse=True)[:limit]


def get_by_plant(filters: dict[str, str | int] | None = None):
    if not settings.is_mock_mode and not settings.legacy_risk_views_configured:
        rows = get_executive_map(filters=filters)
        summaries = []
        max_score = 1

        for row in rows:
            score = (row.get("activeCriticalRiskCount") or 0) * 12
            score += (row.get("activeMajorRiskCount") or 0) * 6
            score += (row.get("proyectosAtrasados") or 0) * 3
            score += (row.get("proyectosSinProyecto") or 0) * 3
            score += (row.get("totalRiesgosNuevos") or 0) * 4
            score += {"red_on": 60, "red": 50, "yellow_on": 40, "yellow": 30, "green": 10, "gray": 0}.get(
                row.get("calculatedState"), 0
            )
            max_score = max(max_score, score)
            summaries.append(
                {
                    "planta": row.get("plantName"),
                    "total_riesgos": row.get("totalRiesgos") or 0,
                    "riesgos_criticos": row.get("activeCriticalRiskCount") or 0,
                    "riesgos_criticos_fuera_de_plan": 1 if row.get("calculatedState") in {"red", "red_on"} else 0,
                    "proyectos_atrasados": row.get("proyectosAtrasados") or 0,
                    "proyectos_sin_proyecto": row.get("proyectosSinProyecto") or 0,
                    "exposicion_residual_total": round(score / 100, 2),
                    "score_prioridad_total": score,
                    "focos_regulatorios_activos": 1 if row.get("focusState") == "on" else 0,
                    "riesgos_criticos_con_foco_regulatorio": 1
                    if row.get("focusState") == "on" and (row.get("activeCriticalRiskCount") or 0) > 0
                    else 0,
                    "semaforo_planta": _plant_state_to_semaphore(row.get("calculatedState")),
                }
            )

        return sorted(
            [{**item, "barPercent": (item["score_prioridad_total"] / max_score) * 100} for item in summaries],
            key=lambda item: item["score_prioridad_total"],
            reverse=True,
        )

    risks = get_current_risks(limit=10000, filters=filters)
    plant_map = {}

    for risk in risks:
        plantas_raw = risk.get("Plantas") or "Sin planta"
        plantas = [p.strip() for p in plantas_raw.split(",") if p.strip()]

        for planta in plantas:
            if planta not in plant_map:
                plant_map[planta] = {
                    "planta": planta,
                    "total_riesgos": 0,
                    "riesgos_criticos": 0,
                    "proyectos_atrasados": 0,
                    "proyectos_sin_proyecto": 0,
                    "exposicion_residual_total": 0,
                    "score_prioridad_total": 0,
                    "focos_regulatorios_activos": 0,
                    "riesgos_criticos_con_foco_regulatorio": 0,
                }

            item = plant_map[planta]
            item["total_riesgos"] += 1
            item["riesgos_criticos"] += 1 if risk.get("nivel_de_riesgo_norm") == "CrÃ­tico" else 0
            item["proyectos_atrasados"] += risk.get("proyectos_atrasados") or 0
            item["proyectos_sin_proyecto"] += risk.get("proyectos_sin_proyecto") or 0
            item["exposicion_residual_total"] += risk.get("exposicion_residual") or 0
            item["score_prioridad_total"] += risk.get("score_prioridad_ajustado") or risk.get("score_prioridad") or 0
            item["focos_regulatorios_activos"] += 1 if risk.get("foco_regulatorio_activo") else 0
            item["riesgos_criticos_con_foco_regulatorio"] += (
                1 if risk.get("foco_regulatorio_activo") and risk.get("nivel_de_riesgo_norm") == "CrÃ­tico" else 0
            )

    return sorted(plant_map.values(), key=lambda x: x["score_prioridad_total"], reverse=True)


def get_history(filters: dict[str, str | int] | None = None):
    if settings.is_mock_mode:
        mock_data = _mock_data()
        history_filters = {
            key: value
            for key, value in (filters or {}).items()
            if key in {"anio_plp", "fecha_mes"}
        }
        return _apply_mock_filters(mock_data.MOCK_HISTORY, history_filters)

    if not settings.legacy_risk_views_configured:
        return []

    client = get_bigquery_client()
    where_sql, parameters = _build_bigquery_filters(filters)
    query = f"""
    SELECT
      fecha_mes,
      mes,
      AVG(avg_avance_real_ajustado) AS avance_promedio,
      AVG(avg_plan_relativo_anio) AS plan_promedio,
      AVG(gap_vs_plan) AS gap_promedio,
      COUNTIF(nivel_de_riesgo_norm = 'CrÃ­tico' AND gap_vs_plan < 0) AS riesgos_criticos_fuera_de_plan,
      SUM(proyectos_atrasados) AS proyectos_atrasados
    FROM {settings.view_historico_fqn}
    {where_sql}
    GROUP BY fecha_mes, mes
    ORDER BY fecha_mes
    """
    job_config = bigquery.QueryJobConfig(query_parameters=parameters)
    rows = client.query(query, job_config=job_config).result()
    return _rows_to_dicts(rows)


def _build_trigger_events(input_data: dict) -> list[dict]:
    events = []
    products = input_data.get("relatedProducts") or []
    project_names = input_data.get("relatedProjects") or []

    for event_type in input_data.get("triggerEventTypes") or []:
        rule = TRIGGER_EVENT_RULES.get(event_type)
        if not rule:
            continue
        events.append(
            {
                "eventType": rule["event_type"],
                "businessLabel": rule["business_label"],
                "weight": rule["weight"],
                "severity": rule["severity"],
                "turnsFocusOn": rule["turns_focus_on"],
                "canEscalateToRed": rule["can_escalate_to_red"],
                "description": rule["description"],
                "products": products,
                "projectNames": project_names,
            }
        )
    return events


def _plant_catalog_by_id() -> dict[str, dict]:
    mock_data = _mock_data()
    return {plant["plantId"]: plant for plant in mock_data.PLANT_POSITION_CATALOG}


def _enrich_plant_state(input_data: dict, position: dict | None = None) -> dict:
    state = calculate_plant_risk_state(input_data)
    focus_on = is_focus_on(state)
    return {
        **(position or {}),
        **input_data,
        "bubbleSize": (position or {}).get("revenueSize", input_data.get("revenueSize", 40)),
        "calculatedState": state,
        "calculatedStateLabel": get_state_label(state),
        "focusState": "on" if focus_on else "off",
        "focusLabel": "Riesgo nuevo" if focus_on else "Sin riesgo nuevo",
        "triggerEvents": _build_trigger_events(input_data),
        "motivoColor": input_data.get("reasonSummary") or "Sin explicaciÃ³n disponible.",
        "accionSugerida": input_data.get("actionSuggestion") or "Monitorear.",
    }


def get_executive_map(filters: dict[str, str | int] | None = None):
    if not settings.is_mock_mode:
        return get_executive_plant_map_from_bigquery(filters=filters)

    mock_data = _mock_data()
    catalog = _plant_catalog_by_id()
    rows = [_enrich_plant_state(item, catalog.get(item["plantId"])) for item in mock_data.MOCK_PLANT_RISK_INPUTS]

    if filters and filters.get("planta"):
        expected = _norm(filters["planta"])
        rows = [row for row in rows if _norm(row.get("plantName")) == expected]

    return sorted(rows, key=lambda row: row.get("displayOrder") or 999)


def get_operational_map(filters: dict[str, str | int] | None = None):
    return get_bubble_data(filters=filters)


def _history_reason(state: str, plant_name: str, month_name: str, previous_state: str | None = None) -> str:
    base = {
        "green": f"{plant_name} se mantiene sin riesgos mayores o crÃ­ticos vigentes en {month_name}.",
        "yellow": f"{plant_name} presenta riesgo mayor vigente en {month_name}, sin riesgo nuevo del corte.",
        "red": f"{plant_name} presenta riesgo critico vigente en {month_name}, sin riesgo nuevo activo.",
        "yellow_on": f"{plant_name} entra en atenciÃ³n en {month_name} por riesgo nuevo posterior al 31/01/2026.",
        "red_on": f"{plant_name} entra en atenciÃ³n roja en {month_name} por riesgo nuevo critico o color base rojo con riesgo nuevo.",
        "gray": f"{plant_name} no tiene informaciÃ³n suficiente para clasificar el corte de {month_name}.",
    }.get(state, f"{plant_name} no tiene informaciÃ³n suficiente para clasificar el corte de {month_name}.")

    if previous_state and previous_state != state:
        return f"{base} CambiÃ³ desde {get_state_label(previous_state)} en el mes anterior."
    if previous_state:
        return f"{base} Se mantiene respecto al mes anterior."
    return base


def get_plant_history(filters: dict[str, str | int] | None = None):
    if not settings.is_mock_mode:
        return []

    mock_data = _mock_data()
    current_by_id = {item["plantId"]: item for item in mock_data.MOCK_PLANT_RISK_INPUTS}
    months = [
        {"month": "Marzo", "monthKey": "2026-03"},
        {"month": "Abril", "monthKey": "2026-04"},
        {"month": "Mayo", "monthKey": "2026-05"},
        {"month": "Junio", "monthKey": "2026-06"},
    ]
    rows = []

    for plant in mock_data.PLANT_POSITION_CATALOG:
        if filters and filters.get("planta") and _norm(filters["planta"]) != _norm(plant["plantName"]):
            continue

        scenario = mock_data.PLANT_HISTORY_SCENARIOS.get(plant["plantId"], ["gray", "gray", "gray", "gray"])
        current_input = current_by_id.get(plant["plantId"], {})
        cells = []

        for index, month in enumerate(months):
            state = scenario[index]
            previous_state = scenario[index - 1] if index > 0 else None
            focus_on = is_focus_on(state)
            is_current_month = index == len(months) - 1
            cells.append(
                {
                    "plantId": plant["plantId"],
                    "plantName": plant["plantName"],
                    "month": month["month"],
                    "monthKey": month["monthKey"],
                    "year": 2026,
                    "calculatedState": state,
                    "calculatedStateLabel": get_state_label(state),
                    "focusState": "on" if focus_on else "off",
                    "focusLabel": "Riesgo nuevo" if focus_on else "Sin riesgo nuevo",
                    "motivoColor": current_input.get("reasonSummary", "Sin datos suficientes.")
                    if is_current_month
                    else _history_reason(state, plant["plantName"], month["month"], previous_state),
                    "triggerEvents": _build_trigger_events(current_input) if focus_on else [],
                    "relatedProducts": current_input.get("relatedProducts") or [],
                    "relatedProjects": current_input.get("relatedProjects") or [],
                }
            )

        rows.append(
            {
                "plantId": plant["plantId"],
                "plantName": plant["plantName"],
                "marcoSanitario": plant["marcoSanitario"],
                "displayOrder": plant["displayOrder"],
                "cells": cells,
            }
        )

    return sorted(rows, key=lambda row: row["displayOrder"])


def get_plant_detail(plant_id: str):
    for row in get_executive_map():
        if row.get("plantId") == plant_id:
            return row
    return None


def _plant_state_to_semaphore(state: str | None) -> str:
    if state in {"red", "red_on"}:
        return "Rojo"
    if state in {"yellow", "yellow_on"}:
        return "Amarillo"
    if state == "green":
        return "Verde"
    return "Gris"


def get_plant_priority_ranking(filters: dict[str, str | int] | None = None):
    if not settings.is_mock_mode:
        return get_plant_priority_ranking_from_bigquery(filters=filters)
    return build_plant_priority_ranking(get_executive_map(filters=filters))


def get_state_distribution(filters: dict[str, str | int] | None = None):
    if not settings.is_mock_mode:
        return get_state_distribution_from_bigquery(filters=filters)
    return build_state_distribution(get_executive_map(filters=filters))


def get_dashboard_summary(filters: dict[str, str | int] | None = None):
    if not settings.is_mock_mode:
        return get_dashboard_summary_from_bigquery(filters=filters)

    assert_mock_allowed("dashboard summary")
    rows = get_executive_map(filters=filters)
    return {
        "kpis": build_executive_kpis(rows, source="mock"),
        "executiveMap": rows,
        "ranking": build_plant_priority_ranking(rows),
        "stateDistribution": build_state_distribution(rows),
        "plantsWithoutData": [row for row in rows if not row.get("hasData")],
        "source": "mock",
        "view": None,
    }


def get_filter_options(filters: dict[str, str | int] | None = None):
    if not settings.is_mock_mode:
        return get_filter_options_from_bigquery(filters=filters)

    rows = get_executive_map(filters=filters)
    return {
        "unidadesNegocio": sorted({row.get("unidadNegocio") for row in rows if row.get("unidadNegocio")}),
        "licenciasEstablecimientos": sorted({row.get("licenciaEstablecimiento") for row in rows if row.get("licenciaEstablecimiento")}),
        "unidadesOperativas": sorted({row.get("unidadOperativa") for row in rows if row.get("unidadOperativa")}),
        "clasificaciones": sorted({
            category.get("classification")
            for row in rows
            for category in (row.get("riskCategories") or [])
            if category.get("classification")
        }),
        "estados": [
            {"value": "green", "label": get_state_label("green")},
            {"value": "yellow", "label": get_state_label("yellow")},
            {"value": "red", "label": get_state_label("red")},
            {"value": "yellow_on", "label": get_state_label("yellow_on")},
            {"value": "red_on", "label": get_state_label("red_on")},
            {"value": "gray", "label": get_state_label("gray")},
        ],
        "entidadesOperativas": [
            {
                "value": row.get("entidadOperativaId") or row.get("plantId"),
                "label": row.get("entidadOperativaNombre") or row.get("plantName"),
                "unidadOperativa": row.get("unidadOperativa"),
                "unidadNegocio": row.get("unidadNegocio"),
            }
            for row in rows
        ],
    }

def get_n2_proyectos(filters: dict[str, str | int] | None = None):
    client = get_bigquery_client()
    try:
        where_sql, parameters = _build_bigquery_filters(filters)
        query = f'''
        WITH dim_dedup AS (
            SELECT 
                LOWER(TRIM(entidad_operativa_nombre_norm)) AS norm_name,
                ANY_VALUE(unidad_operativa) AS unidad_operativa,
                ANY_VALUE(unidad_negocio) AS unidad_negocio
            FROM `psa-intreg-aad.riesgos_plantas_bronze.dim_entidad_operativa`
            GROUP BY 1
        ),
        base_data AS (
            SELECT 
              n2.planta,
              n2.planta AS Plantas,
              d.unidad_operativa,
              COALESCE(n2.unidad_negocio, d.unidad_negocio) AS unidad_negocio,
              n2.riesgo,
              CAST(n2.fecha_caducidad AS STRING) as fecha_caducidad,
              n2.ponderacion_riesgo,
              n2.impacto_financiero,
              n2.nivel_riesgo,
              n2.relacion_otro_riesgo,
              n2.detectabilidad,
              n2.impacto_regulatorio,
              n2.impacto_negocio,
              n2.impacto_paciente,
              n2.impacto_reputacion,
              n2.riesgo_de_negocio,
              n2.meta_adicional,
              n2.subsistemas,
              n2.estatus_contencion,
              n2.mes_cierre_contencion,
              n2.estatus_remediacion,
              n2.mes_cierre_remediacion
            FROM {settings.n2_projects_view_fqn} n2
            LEFT JOIN dim_dedup d
              ON LOWER(TRIM(n2.planta)) = d.norm_name
        )
        SELECT *
        FROM base_data
        {where_sql}
        '''
        job_config = bigquery.QueryJobConfig(query_parameters=parameters)
        rows = client.query(query, job_config=job_config).result()
        return _rows_to_dicts(rows)
    except Exception:
        # Fallback sin costo de cuota usando list_rows
        n2_table = client.get_table(f"{settings.bq_project_id}.{settings.bq_dataset_silver}.{settings.bq_view_n2_proyectos}")
        n2_rows = [dict(r) for r in client.list_rows(n2_table)]
        
        try:
            dim_table = client.get_table("psa-intreg-aad.riesgos_plantas_bronze.dim_entidad_operativa")
            dim_map = {
                str(r.get("entidad_operativa_nombre_norm") or "").strip().lower(): r
                for r in client.list_rows(dim_table)
            }
        except Exception:
            dim_map = {}
            
        enriched = []
        for r in n2_rows:
            p_key = str(r.get("planta") or "").strip().lower()
            dim_match = dim_map.get(p_key, {})
            row_dict = {
                "planta": r.get("planta"),
                "Plantas": r.get("planta"),
                "unidad_operativa": dim_match.get("unidad_operativa"),
                "unidad_negocio": dim_match.get("unidad_negocio"),
                "riesgo": r.get("riesgo"),
                "fecha_caducidad": str(r["fecha_caducidad"]) if r.get("fecha_caducidad") is not None else None,
                "ponderacion_riesgo": r.get("ponderacion_riesgo") or 0,
                "impacto_financiero": r.get("impacto_financiero"),
                "nivel_riesgo": r.get("nivel_riesgo"),
                "relacion_otro_riesgo": r.get("relacion_otro_riesgo"),
                "detectabilidad": r.get("detectabilidad"),
                "impacto_regulatorio": r.get("impacto_regulatorio"),
                "impacto_negocio": r.get("impacto_negocio"),
                "impacto_paciente": r.get("impacto_paciente"),
                "impacto_reputacion": r.get("impacto_reputacion"),
                "riesgo_de_negocio": r.get("riesgo_de_negocio"),
                "subsistemas": r.get("subsistemas"),
                "estatus_contencion": r.get("estatus_contencion"),
                "mes_cierre_contencion": r.get("mes_cierre_contencion"),
                "estatus_remediacion": r.get("estatus_remediacion"),
                "mes_cierre_remediacion": r.get("mes_cierre_remediacion"),
            }
            enriched.append(row_dict)
            
        if filters:
            return _apply_mock_filters(enriched, filters)
        return enriched




