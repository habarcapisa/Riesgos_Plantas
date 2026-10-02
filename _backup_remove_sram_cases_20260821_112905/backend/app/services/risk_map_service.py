import logging
import re
import unicodedata
from datetime import UTC, date, datetime
from decimal import Decimal
from typing import Any

from google.cloud import bigquery
from google.cloud.exceptions import Forbidden, NotFound

from app.core.settings import settings
from app.db.bigquery_client import get_bigquery_client
from app.domain.risk_rules import TRIGGER_EVENT_RULES, get_state_label, is_focus_on
from app.domain.plant_layout import PLANT_LAYOUT_CATALOG


logger = logging.getLogger(__name__)

VALID_STATES = {"green", "yellow", "red", "yellow_on", "red_on", "gray"}
VALID_EVENT_COLORS = {"yellow_on", "red_on"}
VALID_MARCOS = {"nacional": "Nacional", "internacional": "Internacional"}
VALID_COMPLEXITY = {"baja": "Baja", "media": "Media", "alta": "Alta"}

DEFAULT_BUBBLE_SIZE = 28
DEFAULT_YEAR = 2026

TEXT_REPLACEMENTS = {
    "acci??n": "acción",
    "atenci??n": "atención",
    "calificaci??n": "calificación",
    "categor??a": "categoría",
    "clasificaci??n": "clasificación",
    "conexi??n": "conexión",
    "contenci??n": "contención",
    "cr??tica": "crítica",
    "cr??tico": "crítico",
    "desviaci??n": "desviación",
    "evaluaci??n": "evaluación",
    "inspecci??n": "inspección",
    "l??nea": "línea",
    "l??quidos": "líquidos",
    "mitigaci??n": "mitigación",
    "operaci??n": "operación",
    "par??metros": "parámetros",
    "part??culas": "partículas",
    "recuperaci??n": "recuperación",
    "remediaci??n": "remediación",
    "revisi??n": "revisión",
    "tecnolog??a": "tecnología",
    "tuber??a": "tubería",
    "validaci??n": "validación",
    "visualizaci??n": "visualización",
    "??reas": "áreas",
    "cefalospor�nicos": "cefalosporínicos",
    "cr�tica": "crítica",
    "m�nima": "mínima",
    "penicil�nicos": "penicilínicos",
    "validaci�n": "validación",
}


FIELD_CANDIDATES: dict[str, tuple[str, ...]] = {
    "plant_id": ("plant_id", "plantId", "id_planta", "planta_id"),
    "planta": ("planta", "plant_name", "plantName", "nombre_planta"),
    "plant_id_homologado": ("plant_id_homologado", "plantIdHomologado"),
    "planta_homologada": ("planta_homologada", "plantaHomologada"),
    "fecha_mes": ("fecha_mes", "fechaMes", "month_date"),
    "unidad_negocio": ("unidad_negocio", "unidadNegocio", "business_unit"),
    "licencia_sanitaria": ("licencia_sanitaria", "licenciaSanitaria"),
    "establecimiento": ("establecimiento", "establecimientoNombre"),
    "licencia_establecimiento": ("licencia_establecimiento", "licenciaEstablecimiento"),
    "unidad_operativa": ("unidad_operativa", "unidadOperativa"),
    "entidad_operativa_id": ("entidad_operativa_id", "entidadOperativaId"),
    "entidad_operativa_nombre": ("entidad_operativa_nombre", "entidadOperativaNombre"),
    "tipo_entidad_operativa": ("tipo_entidad_operativa", "tipoEntidadOperativa"),
    "sin_posicion_mapa": ("sin_posicion_mapa", "sinPosicionMapa"),
    "categorias_riesgo": ("categorias_riesgo", "categoriasRiesgo", "riskCategories"),
    "marco_sanitario": ("marco_sanitario", "marcoSanitario", "marco"),
    "complexity_band": ("complexity_band", "complexityBand", "complejidad_operativa", "complejidad"),
    "x": ("x", "x_position", "posicion_x", "map_x"),
    "y": ("y", "y_position", "posicion_y", "map_y"),
    "bubble_size": ("bubble_size", "bubbleSize", "tamano_burbuja"),
    "revenue_size": ("revenue_size", "revenueSize", "tamano_ingreso", "tamano_margen"),
    "margen_bruto_pct": ("margen_bruto_pct", "mgn_bruto_pct", "margenBrutoPct", "margen_pct"),
    "margen_mensual": ("margen_mensual", "mgn_mensual_mxn", "margenMensual", "monthly_margin", "margen_bruto_mensual"),
    "base_color": ("base_color", "baseColor", "color_base"),
    "foco_prendido": ("foco_prendido", "focus_on", "focusOn", "foco"),
    "evento_color": ("evento_color", "event_color", "eventColor"),
    "estado_final": ("estado_final", "state", "calculated_state", "estado"),
    "total_sram": ("total_sram", "totalSram"),
    "total_sram_validas": ("total_sram_validas", "totalSramValidas", "sram_atribuidas"),
    "total_riesgos_nuevos": ("total_riesgos_nuevos", "totalRiesgosNuevos", "new_risk_count"),
    "total_riesgos_nuevos_criticos": ("total_riesgos_nuevos_criticos", "totalRiesgosNuevosCriticos", "new_critical_risk_count"),
    "total_riesgos_nuevos_mayores": ("total_riesgos_nuevos_mayores", "totalRiesgosNuevosMayores", "new_major_risk_count"),
    "total_riesgos_nuevos_menores": ("total_riesgos_nuevos_menores", "totalRiesgosNuevosMenores", "new_minor_risk_count"),
    "total_riesgos_nuevos_sin_nivel": (
        "total_riesgos_nuevos_sin_nivel",
        "totalRiesgosNuevosSinNivel",
        "new_unleveled_risk_count",
    ),
    "fecha_ultimo_riesgo_nuevo": ("fecha_ultimo_riesgo_nuevo", "fechaUltimoRiesgoNuevo", "latest_new_risk_date"),
    "nivel_riesgo_nuevo_dominante": ("nivel_riesgo_nuevo_dominante", "nivelRiesgoNuevoDominante"),
    "riesgos_nuevos_relevantes": ("riesgos_nuevos_relevantes", "riesgosNuevosRelevantes", "newRisks"),
    "total_riesgos": ("total_riesgos", "totalRiesgos"),
    "total_proyectos": ("total_proyectos", "totalProjects"),
    "riesgos_criticos": ("riesgos_criticos", "riesgosCriticos", "active_critical_risks"),
    "riesgos_mayores": ("riesgos_mayores", "riesgosMayores", "active_major_risks"),
    "riesgos_sin_nivel": ("riesgos_sin_nivel", "riesgosSinNivel", "unleveled_risks"),
    "nivel_riesgo_dominante": ("nivel_riesgo_dominante", "nivelRiesgoDominante"),
    "proyectos_atrasados": ("proyectos_atrasados", "proyectosAtrasados", "overdue_projects"),
    "proyectos_completados": ("proyectos_completados", "completed_projects"),
    "proyectos_sin_proyecto": ("proyectos_sin_proyecto", "proyectosSinProyecto", "risks_without_plan"),
    "proyectos_en_tiempo": ("proyectos_en_tiempo", "in_time_projects"),
    "avance_real": ("avance_real", "avance_real_promedio", "avanceReal", "avg_avance_real_ajustado"),
    "avance_plan": ("avance_plan", "plan_promedio", "avancePlan", "avg_plan_relativo_anio"),
    "diferencia_vs_plan": ("diferencia_vs_plan", "gap_promedio", "diferenciaVsPlan", "gap_vs_plan"),
    "motivo_evento": ("motivo_evento", "motivoEvento", "motivo_foco", "motivo_foco_principal"),
    "motivo_color_final": ("motivo_color_final", "motivoColorFinal", "motivo_color", "reasonSummary"),
    "accion_sugerida": ("accion_sugerida", "accionSugerida", "actionSuggestion"),
    "has_data": ("has_data", "hasData", "tiene_datos"),
    "display_order": ("display_order", "displayOrder", "orden_mapa"),
    "riesgos_relevantes": ("riesgos_relevantes", "explaining_risks"),
    "proyectos_detalle": ("proyectos_detalle", "project_details"),
    "producto_principal": ("producto_principal", "producto", "nombre_producto", "Nombre_del_Producto__c"),
    "productos": ("productos", "productos_asociados", "relatedProducts"),
    "proyecto_principal": ("proyecto_principal", "proyecto", "projectName"),
    "proyectos": ("proyectos", "proyectos_asociados", "relatedProjects"),
    "riesgo_principal": ("riesgo_principal", "riesgo", "main_risk_name"),
    "riesgo_codigo": ("riesgo_codigo", "riesgo_ordenado", "main_risk_code"),
}


def get_executive_plant_map_from_bigquery(
    filters: dict[str, str | int] | None = None,
) -> list[dict[str, Any]]:
    client = get_bigquery_client()
    available_columns = _get_available_columns(client)
    select_sql = _build_select_sql(available_columns)
    where_sql, parameters = _build_map_filters(filters)
    query = f"""
    WITH source AS (
      SELECT
        {select_sql}
      FROM {settings.executive_map_view_fqn}
    )
    SELECT *
    FROM source
    {where_sql}
    ORDER BY marco_sanitario, complexity_band, planta
    """

    try:
        rows = client.query(
            query,
            job_config=bigquery.QueryJobConfig(query_parameters=parameters),
        ).result()
    except NotFound as exc:
        raise RuntimeError(f"No existe la vista BigQuery {settings.executive_map_view_ref}.") from exc
    except Forbidden as exc:
        if "vw_case" in str(exc) or "sram" in str(exc).lower() or "regulatorio" in str(exc).lower():
            logger.warning(f"Fallback activado: omitiendo fuente Regulatoria/SRAM por permisos ({exc}).")
            from app.services.fallback_queries import FALLBACK_SQL_09, FALLBACK_SQL_10
            
            fallback_query = f"""
            WITH vw_estado_final_planta_mes_fallback AS (
                {FALLBACK_SQL_09}
            ),
            source AS (
                {FALLBACK_SQL_10}
            )
            SELECT {select_sql}
            FROM source
            {where_sql}
            ORDER BY marco_sanitario, complexity_band, planta
            """
            
            rows = client.query(
                fallback_query,
                job_config=bigquery.QueryJobConfig(query_parameters=parameters),
            ).result()
        else:
            raise RuntimeError(f"Sin permisos para consultar {settings.executive_map_view_ref}.") from exc

    mapped_rows = [_map_bigquery_row(dict(row), index) for index, row in enumerate(rows)]
    mapped_rows = _apply_mapped_filters(mapped_rows, filters)
    visible_rows = _filter_visible_executive_plants(mapped_rows)
    return sorted(visible_rows, key=lambda row: row.get("displayOrder") or 9999)


def _filter_visible_executive_plants(rows: list[dict[str, Any]]) -> list[dict[str, Any]]:
    visible_rows = [row for row in rows if row.get("marcoSanitario") != "Sin clasificar"]
    by_plant_id: dict[str, dict[str, Any]] = {}
    for row in visible_rows:
        key = _to_string(row.get("plantId") or row.get("entidadOperativaId") or row.get("plantName"))
        current = by_plant_id.get(key)
        if current is None or _row_business_priority(row) > _row_business_priority(current):
            by_plant_id[key] = row
    return list(by_plant_id.values())


def _row_business_priority(row: dict[str, Any]) -> tuple[int, int, int, int]:
    state_weight = {
        "red_on": 6,
        "red": 5,
        "yellow_on": 4,
        "yellow": 3,
        "green": 2,
        "gray": 1,
    }.get(_normalize_state(row.get("state")), 0)
    category_data = sum(
        int(_to_number(category.get("totalRisks"), 0) or 0)
        for category in (row.get("riskCategories") or [])
        if not category.get("pendingSource")
    )
    return (
        state_weight,
        int(_to_number(row.get("nivelAtencionFinal"), 0) or 0),
        category_data,
        int(_to_number(row.get("totalRiesgos"), 0) or 0),
    )


def get_executive_plant_map_diagnostics() -> dict[str, Any]:
    client = get_bigquery_client()
    available_columns = _get_available_columns(client)
    rows = get_executive_plant_map_from_bigquery()
    state_counts = _count_by(rows, "state")
    focus_counts = _count_by(rows, "focusOn")

    return {
        "view": settings.executive_map_view_ref,
        "totalRows": len(rows),
        "columnsDetected": sorted(available_columns.values()),
        "stateCounts": state_counts,
        "focusCounts": focus_counts,
        "plantsWithoutData": sum(1 for row in rows if not row.get("hasData")),
        "totalSram": sum(_to_number(row.get("totalSram"), 0) for row in rows),
        "totalSramValidas": sum(_to_number(row.get("totalSramValidas"), 0) for row in rows),
        "sample": rows[:10],
        "queriedAt": _utc_timestamp(),
    }


def get_executive_kpis_from_bigquery(filters: dict[str, str | int] | None = None) -> dict[str, Any]:
    rows = get_executive_plant_map_from_bigquery(filters=filters)
    return build_executive_kpis(rows, source="bigquery", view=settings.executive_map_view_ref)


def get_plant_priority_ranking_from_bigquery(filters: dict[str, str | int] | None = None) -> list[dict[str, Any]]:
    rows = get_executive_plant_map_from_bigquery(filters=filters)
    return build_plant_priority_ranking(rows)


def get_state_distribution_from_bigquery(filters: dict[str, str | int] | None = None) -> list[dict[str, Any]]:
    rows = get_executive_plant_map_from_bigquery(filters=filters)
    return build_state_distribution(rows)


def get_sram_focus_summary_from_bigquery(filters: dict[str, str | int] | None = None) -> list[dict[str, Any]]:
    rows = get_executive_plant_map_from_bigquery(filters=filters)
    return build_sram_focus_summary(rows)


def get_dashboard_summary_from_bigquery(filters: dict[str, str | int] | None = None) -> dict[str, Any]:
    rows = get_executive_plant_map_from_bigquery(filters=filters)
    return {
        "kpis": build_executive_kpis(rows, source="bigquery", view=settings.executive_map_view_ref),
        "executiveMap": rows,
        "ranking": build_plant_priority_ranking(rows),
        "stateDistribution": build_state_distribution(rows),
        "sramFocusSummary": build_sram_focus_summary(rows),
        "plantsWithoutData": [row for row in rows if not row.get("hasData")],
        "source": "bigquery",
        "view": settings.executive_map_view_ref,
        "lastUpdated": _utc_timestamp(),
    }


def get_filter_options_from_bigquery(filters: dict[str, str | int] | None = None) -> dict[str, Any]:
    rows = get_executive_plant_map_from_bigquery(filters=filters)
    return {
        "unidadesNegocio": _sorted_unique(row.get("unidadNegocio") for row in rows),
        "licenciasEstablecimientos": _sorted_unique(row.get("licenciaEstablecimiento") for row in rows),
        "unidadesOperativas": _sorted_unique(row.get("unidadOperativa") for row in rows),
        "clasificaciones": _sorted_unique(
            category.get("classification")
            for row in rows
            for category in (row.get("riskCategories") or [])
            if category.get("classification")
        ),
        "estados": [
            {"value": "green", "label": get_state_label("green")},
            {"value": "yellow", "label": get_state_label("yellow")},
            {"value": "red", "label": get_state_label("red")},
            {"value": "yellow_on", "label": get_state_label("yellow_on")},
            {"value": "red_on", "label": get_state_label("red_on")},
            {"value": "gray", "label": get_state_label("gray")},
        ],
        "entidadesOperativas": sorted(
            [
                {
                    "value": row.get("entidadOperativaId") or row.get("plantId"),
                    "label": row.get("entidadOperativaNombre") or row.get("plantName"),
                    "unidadOperativa": row.get("unidadOperativa"),
                    "unidadNegocio": row.get("unidadNegocio"),
                }
                for row in rows
                if row.get("entidadOperativaId") or row.get("plantId")
            ],
            key=lambda item: (_to_string(item.get("unidadOperativa")), _to_string(item.get("label"))),
        ),
        "source": "bigquery",
        "view": settings.executive_map_view_ref,
        "lastUpdated": _utc_timestamp(),
    }


def build_executive_kpis(rows: list[dict[str, Any]], source: str, view: str | None = None) -> dict[str, Any]:
    with_data = [row for row in rows if row.get("hasData")]
    without_data = [row for row in rows if not row.get("hasData")]
    red_rows = [row for row in with_data if row.get("state") in {"red", "red_on"}]
    red_on_rows = [row for row in with_data if row.get("state") == "red_on"]
    focus_rows = [row for row in with_data if row.get("focusState") == "on" or row.get("focusOn")]
    progress_values = [_to_number(row.get("avanceReal"), None) for row in with_data]
    gap_values = [_to_number(row.get("diferenciaVsPlan"), None) for row in with_data]
    valid_progress = [value for value in progress_values if value is not None]
    valid_gap = [value for value in gap_values if value is not None]
    total_sram = sum(int(_to_number(row.get("totalSram"), 0) or 0) for row in with_data)
    total_sram_validas = sum(int(_to_number(row.get("totalSramValidas"), 0) or 0) for row in with_data)
    total_new_risks = sum(int(_to_number(row.get("totalRiesgosNuevos"), 0) or 0) for row in with_data)
    total_new_critical_risks = sum(int(_to_number(row.get("totalRiesgosNuevosCriticos"), 0) or 0) for row in with_data)
    total_new_major_risks = sum(int(_to_number(row.get("totalRiesgosNuevosMayores"), 0) or 0) for row in with_data)
    total_new_minor_risks = sum(int(_to_number(row.get("totalRiesgosNuevosMenores"), 0) or 0) for row in with_data)
    total_new_unleveled_risks = sum(int(_to_number(row.get("totalRiesgosNuevosSinNivel"), 0) or 0) for row in with_data)
    margin_values = [_to_number(row.get("monthlyMargin"), None) for row in with_data]
    valid_margins = [value for value in margin_values if value is not None]

    payload = {
        "total_riesgos_visibles": len(with_data),
        "riesgos_criticos": len(red_rows),
        "riesgos_criticos_fuera_de_plan": len(red_on_rows),
        "avance_promedio": sum(valid_progress) / len(valid_progress) if valid_progress else None,
        "gap_promedio_vs_plan": sum(valid_gap) / len(valid_gap) if valid_gap else None,
        "total_proyectos": sum(int(_to_number(row.get("totalRiesgos"), 0) or 0) for row in with_data),
        "proyectos_atrasados": sum(int(_to_number(row.get("proyectosAtrasados"), 0) or 0) for row in with_data),
        "proyectos_completados": 0,
        "proyectos_sin_proyecto": sum(int(_to_number(row.get("proyectosSinProyecto"), 0) or 0) for row in with_data),
        "tasa_atraso_global": None,
        "tasa_completado_global": None,
        "tasa_sin_proyecto_global": None,
        "exposicion_residual_total": len(without_data),
        "focos_regulatorios_activos": len(focus_rows),
        "riesgos_criticos_con_foco_regulatorio": len([row for row in focus_rows if row.get("state") == "red_on"]),
        "score_foco_regulatorio_total": total_new_risks,
        "plantas_con_datos": len(with_data),
        "plantas_sin_datos": len(without_data),
        "plantas_en_rojo": len(red_rows),
        "plantas_rojo_prendido": len(red_on_rows),
        "total_sram": total_sram,
        "total_sram_validas": total_sram_validas,
        "total_riesgos_nuevos": total_new_risks,
        "total_riesgos_nuevos_criticos": total_new_critical_risks,
        "total_riesgos_nuevos_mayores": total_new_major_risks,
        "total_riesgos_nuevos_menores": total_new_minor_risks,
        "total_riesgos_nuevos_sin_nivel": total_new_unleveled_risks,
        "margen_mensual_total": sum(valid_margins) if valid_margins else None,
        "source": source,
        "view": view,
        "lastUpdated": _utc_timestamp(),
    }
    payload["items"] = _build_executive_kpi_items(payload)
    return payload


def build_plant_priority_ranking(rows: list[dict[str, Any]]) -> list[dict[str, Any]]:
    ranked = sorted(rows, key=_plant_attention_sort_key)
    return [
        {
            "plantId": row.get("plantId"),
            "plantName": row.get("plantName"),
            "unidadNegocio": row.get("unidadNegocio"),
            "licenciaSanitaria": row.get("licenciaSanitaria"),
            "establecimiento": row.get("establecimiento"),
            "licenciaEstablecimiento": row.get("licenciaEstablecimiento"),
            "unidadOperativa": row.get("unidadOperativa"),
            "entidadOperativaId": row.get("entidadOperativaId"),
            "entidadOperativaNombre": row.get("entidadOperativaNombre"),
            "tipoEntidadOperativa": row.get("tipoEntidadOperativa"),
            "plantIdHomologado": row.get("plantIdHomologado"),
            "plantaHomologada": row.get("plantaHomologada"),
            "sinPosicionMapa": row.get("sinPosicionMapa"),
            "marcoSanitario": row.get("marcoSanitario"),
            "complexityBand": row.get("complexityBand"),
            "state": row.get("state"),
            "stateLabel": row.get("stateLabel"),
            "focusOn": bool(row.get("focusOn")),
            "totalSram": row.get("totalSram"),
            "totalSramValidas": row.get("totalSramValidas"),
            "totalRiesgosNuevos": row.get("totalRiesgosNuevos"),
            "totalRiesgosNuevosCriticos": row.get("totalRiesgosNuevosCriticos"),
            "totalRiesgosNuevosMayores": row.get("totalRiesgosNuevosMayores"),
            "totalRiesgosNuevosMenores": row.get("totalRiesgosNuevosMenores"),
            "totalRiesgosNuevosSinNivel": row.get("totalRiesgosNuevosSinNivel"),
            "nivelRiesgoNuevoDominante": row.get("nivelRiesgoNuevoDominante"),
            "fechaUltimoRiesgoNuevo": row.get("fechaUltimoRiesgoNuevo"),
            "riesgosNuevosRelevantes": row.get("riesgosNuevosRelevantes"),
            "riskCategories": row.get("riskCategories") or [],
            "establishmentState": row.get("establishmentState"),
            "productState": row.get("productState"),
            "regulatoryState": row.get("regulatoryState"),
            "riesgosCriticos": row.get("riesgosCriticos"),
            "riesgosMayores": row.get("riesgosMayores"),
            "riesgosSinNivel": row.get("riesgosSinNivel"),
            "nivelRiesgoDominante": row.get("nivelRiesgoDominante"),
            "proyectosAtrasados": row.get("proyectosAtrasados"),
            "proyectosSinProyecto": row.get("proyectosSinProyecto"),
            "margenMensual": row.get("monthlyMargin"),
            "motivoEvento": row.get("motivoEvento"),
            "motivoColorFinal": row.get("motivoColorFinal"),
            "accionSugerida": row.get("accionSugerida"),
            "hasData": row.get("hasData"),
            "attentionScore": _plant_attention_score(row),
        }
        for row in ranked
    ]


def build_state_distribution(rows: list[dict[str, Any]]) -> list[dict[str, Any]]:
    distribution: dict[str, dict[str, Any]] = {}
    for row in rows:
        state = row.get("state") or "gray"
        item = distribution.setdefault(
            state,
            {
                "state": state,
                "stateLabel": row.get("stateLabel") or get_state_label(_normalize_state(state)),
                "count": 0,
                "marginTotal": 0,
                "marginAvailable": False,
            },
        )
        item["count"] += 1
        margin = _to_number(row.get("monthlyMargin"), None)
        if margin is not None:
            item["marginTotal"] += margin
            item["marginAvailable"] = True

    return sorted(distribution.values(), key=lambda item: _state_sort_weight(item["state"]), reverse=True)


def build_sram_focus_summary(rows: list[dict[str, Any]]) -> list[dict[str, Any]]:
    return [
        {
            "plantId": row.get("plantId"),
            "plantName": row.get("plantName"),
            "state": row.get("state"),
            "stateLabel": row.get("stateLabel"),
            "totalSram": row.get("totalSram"),
            "totalSramValidas": row.get("totalSramValidas"),
            "motivoEvento": row.get("motivoEvento"),
            "motivoColorFinal": row.get("motivoColorFinal"),
            "accionSugerida": row.get("accionSugerida"),
        }
        for row in sorted(rows, key=lambda row: int(_to_number(row.get("totalSramValidas"), 0) or 0), reverse=True)
        if int(_to_number(row.get("totalSramValidas"), 0) or 0) > 0
    ]


def _build_executive_kpi_items(payload: dict[str, Any]) -> list[dict[str, Any]]:
    kpi_defs = [
        {
            "id": "plantsWithData",
            "title": "Plantas con datos",
            "value": payload.get("plantas_con_datos"),
            "description": "Plantas con informacion disponible en el corte actual.",
            "state": "neutral",
            "filterPatch": {},
        },
        {
            "id": "redPlants",
            "title": "Plantas en rojo",
            "value": payload.get("plantas_en_rojo"),
            "description": "Plantas con estado rojo o rojo prendido.",
            "state": "red",
            "filterPatch": {"estado_actual": "red"},
        },
        {
            "id": "redOnPlants",
            "title": "Rojo prendido",
            "value": payload.get("plantas_rojo_prendido"),
            "description": "Plantas con estado rojo prendido por riesgo nuevo critico o color base rojo con riesgo nuevo.",
            "state": "red_on",
            "filterPatch": {"estado_actual": "red_on"},
        },
        {
            "id": "focusOn",
            "title": "Focos prendidos",
            "value": payload.get("focos_regulatorios_activos"),
            "description": "Plantas con al menos un riesgo nuevo posterior al 31/01/2026.",
            "state": "yellow_on",
            "filterPatch": {"foco_regulatorio": "on"},
        },
        {
            "id": "newRisks",
            "title": "Riesgos nuevos",
            "value": payload.get("total_riesgos_nuevos"),
            "description": "Riesgos con fecha de inicio posterior al 31/01/2026.",
            "state": "yellow_on",
            "filterPatch": {"foco_regulatorio": "on"},
        },
        {
            "id": "newCriticalRisks",
            "title": "Nuevos críticos",
            "value": payload.get("total_riesgos_nuevos_criticos"),
            "description": "Riesgos nuevos críticos que pueden encender rojo prendido.",
            "state": "red_on",
            "filterPatch": {"estado_actual": "red_on"},
        },
        {
            "id": "totalSram",
            "title": "Total SRAM",
            "value": payload.get("total_sram"),
            "description": "SRAM detectadas como contexto del corte; no prenden el foco principal.",
            "state": "neutral",
            "filterPatch": {},
        },
        {
            "id": "validSram",
            "title": "SRAM válidas",
            "value": payload.get("total_sram_validas"),
            "description": "SRAM vigentes, homologadas y atribuibles a planta como contexto.",
            "state": "yellow_on",
            "filterPatch": {},
        },
        {
            "id": "plantsWithoutData",
            "title": "Plantas sin datos",
            "value": payload.get("plantas_sin_datos"),
            "description": "Plantas del mapa fijo sin datos del corte actual.",
            "state": "gray",
            "filterPatch": {"estado_actual": "gray"},
        },
        {
            "id": "criticalRisks",
            "title": "Riesgos críticos",
            "value": payload.get("riesgos_criticos"),
            "description": "Conteo de riesgos críticos informados por planta.",
            "state": "red",
            "filterPatch": {"nivel_de_riesgo": "Crítico"},
        },
        {
            "id": "delayedProjects",
            "title": "Proyectos atrasados",
            "value": payload.get("proyectos_atrasados"),
            "description": "Proyectos fuera de tiempo asociados a las plantas.",
            "state": "yellow",
            "filterPatch": {"quickFilters": ["delayed"]},
        },
        {
            "id": "risksWithoutPlan",
            "title": "Riesgos sin proyecto",
            "value": payload.get("proyectos_sin_proyecto"),
            "description": "Riesgos sin ruta clara de contención o remediación.",
            "state": "red",
            "filterPatch": {"quickFilters": ["noProject"]},
        },
        {
            "id": "monthlyMarginTotal",
            "title": "Margen mensual",
            "value": payload.get("margen_mensual_total"),
            "description": "Suma de margen mensual disponible para plantas con datos.",
            "state": "neutral",
            "filterPatch": {},
        },
        {
            "id": "averageProgress",
            "title": "Avance real promedio",
            "value": payload.get("avance_promedio"),
            "suffix": "%",
            "description": "Promedio de avance real de mitigación disponible.",
            "state": "green",
            "filterPatch": {"quickFilters": ["progress"]},
        },
        {
            "id": "averageGap",
            "title": "Diferencia vs plan",
            "value": payload.get("gap_promedio_vs_plan"),
            "suffix": "%",
            "description": "Promedio de avance real menos avance planeado.",
            "state": "yellow",
            "filterPatch": {"quickFilters": ["gap"]},
        },
    ]

    return [
        {
            **item,
            "available": item.get("value") is not None,
        }
        for item in kpi_defs
    ]


def _utc_timestamp() -> str:
    return datetime.now(UTC).isoformat(timespec="seconds").replace("+00:00", "Z")


def _plant_attention_sort_key(row: dict[str, Any]) -> tuple[Any, ...]:
    return (
        -_state_sort_weight(row.get("state")),
        -int(_to_number(row.get("totalRiesgosNuevosCriticos"), 0) or 0),
        -int(_to_number(row.get("totalRiesgosNuevos"), 0) or 0),
        -int(_to_number(row.get("riesgosCriticos"), 0) or 0),
        -int(_to_number(row.get("proyectosAtrasados"), 0) or 0),
        -float(_to_number(row.get("monthlyMargin"), 0) or 0),
        _to_string(row.get("plantName")).lower(),
    )


def _plant_attention_score(row: dict[str, Any]) -> float:
    state_score = _state_sort_weight(row.get("state")) * 10
    new_risk_score = int(_to_number(row.get("totalRiesgosNuevos"), 0) or 0) * 2
    new_critical_score = int(_to_number(row.get("totalRiesgosNuevosCriticos"), 0) or 0) * 4
    critical_score = int(_to_number(row.get("riesgosCriticos"), 0) or 0) * 2
    delayed_score = int(_to_number(row.get("proyectosAtrasados"), 0) or 0)
    no_project_score = int(_to_number(row.get("proyectosSinProyecto"), 0) or 0)
    return round(state_score + new_risk_score + new_critical_score + critical_score + delayed_score + no_project_score, 2)


def _state_sort_weight(value: Any) -> int:
    weights = {
        "red_on": 6,
        "red": 5,
        "yellow_on": 4,
        "yellow": 3,
        "green": 2,
        "gray": 1,
    }
    return weights.get(_normalize_state(value), 0)


def _get_available_columns(client: bigquery.Client) -> dict[str, str]:
    try:
        table = client.get_table(settings.executive_map_view_ref)
    except NotFound as exc:
        raise RuntimeError(f"No existe la vista BigQuery {settings.executive_map_view_ref}.") from exc
    except Forbidden as exc:
        raise RuntimeError(f"Sin permisos para inspeccionar {settings.executive_map_view_ref}.") from exc

    return {field.name.lower(): field.name for field in table.schema}


def _build_select_sql(available_columns: dict[str, str]) -> str:
    expressions = []
    for output_name, candidates in FIELD_CANDIDATES.items():
        source_name = _find_source_column(available_columns, candidates)
        if source_name:
            expressions.append(f"`{source_name}` AS {output_name}")
        else:
            expressions.append(f"NULL AS {output_name}")
    return ",\n        ".join(expressions)


def _find_source_column(available_columns: dict[str, str], candidates: tuple[str, ...]) -> str | None:
    for candidate in candidates:
        source_name = available_columns.get(candidate.lower())
        if source_name:
            return source_name
    return None


def _build_map_filters(
    filters: dict[str, str | int] | None,
) -> tuple[str, list[bigquery.ScalarQueryParameter]]:
    if not filters:
        return "", []

    clauses: list[str] = []
    parameters: list[bigquery.ScalarQueryParameter] = []

    if filters.get("planta"):
        clauses.append("LOWER(TRIM(planta)) = LOWER(@planta)")
        parameters.append(bigquery.ScalarQueryParameter("planta", "STRING", filters["planta"]))

    if filters.get("fecha_mes"):
        clauses.append("CAST(fecha_mes AS STRING) = @fecha_mes")
        parameters.append(bigquery.ScalarQueryParameter("fecha_mes", "STRING", filters["fecha_mes"]))

    if filters.get("unidad_negocio"):
        clauses.append("LOWER(TRIM(unidad_negocio)) = LOWER(@unidad_negocio)")
        parameters.append(bigquery.ScalarQueryParameter("unidad_negocio", "STRING", filters["unidad_negocio"]))

    if filters.get("licencia_establecimiento"):
        clauses.append("LOWER(TRIM(licencia_establecimiento)) = LOWER(@licencia_establecimiento)")
        parameters.append(bigquery.ScalarQueryParameter("licencia_establecimiento", "STRING", filters["licencia_establecimiento"]))

    if filters.get("unidad_operativa"):
        clauses.append("LOWER(TRIM(unidad_operativa)) = LOWER(@unidad_operativa)")
        parameters.append(bigquery.ScalarQueryParameter("unidad_operativa", "STRING", filters["unidad_operativa"]))

    if filters.get("entidad_operativa_id"):
        clauses.append("LOWER(TRIM(entidad_operativa_id)) = LOWER(@entidad_operativa_id)")
        parameters.append(bigquery.ScalarQueryParameter("entidad_operativa_id", "STRING", filters["entidad_operativa_id"]))

    if not clauses:
        return "", []

    return "WHERE " + " AND ".join(clauses), parameters


def _apply_mapped_filters(rows: list[dict[str, Any]], filters: dict[str, str | int] | None) -> list[dict[str, Any]]:
    if not filters:
        return rows

    filtered_rows = []
    for row in rows:
        if filters.get("clasificacion"):
            expected = _normalize_key(filters["clasificacion"])
            categories = row.get("riskCategories") or []
            if not any(_normalize_key(category.get("classification")) == expected for category in categories):
                continue

        if filters.get("estado_actual") and _normalize_state(row.get("state")) != _normalize_state(filters["estado_actual"]):
            continue

        if filters.get("marco_sanitario") and _normalize_key(row.get("marcoSanitario")) != _normalize_key(filters["marco_sanitario"]):
            continue

        if filters.get("foco_regulatorio"):
            expected_focus = _normalize_key(filters["foco_regulatorio"])
            actual_focus = "on" if row.get("focusOn") else "off"
            if expected_focus != actual_focus:
                continue

        filtered_rows.append(row)
    return filtered_rows


def _map_bigquery_row(row: dict[str, Any], index: int) -> dict[str, Any]:
    plant_name = _to_string(row.get("planta"), "Sin planta")
    plant_id = _to_string(row.get("plant_id")) or _slugify(plant_name)
    catalog = _catalog_for(plant_id, plant_name)
    state = _normalize_state(row.get("estado_final"))
    base_color = _normalize_base_color(row.get("base_color"))
    event_color = _normalize_event_color(row.get("evento_color"))
    focus_on = _to_bool(row.get("foco_prendido"), False)
    has_data = _resolve_has_data(row.get("has_data"), row.get("fecha_mes"), state, base_color)
    if focus_on:
        has_data = True

    if not has_data and state == "gray":
        focus_on = False

    if focus_on and (event_color == "red_on" or state in {"red", "red_on"}):
        state = "red_on"
    elif focus_on:
        state = "yellow_on"

    if state == "gray":
        base_color = base_color if base_color in {"green", "yellow", "red"} else None

    fallback_x, fallback_y = _fallback_coordinates(catalog, row)
    x = _to_number(row.get("x"), fallback_x)
    y = _to_number(row.get("y"), fallback_y)
    if row.get("x") is None or row.get("y") is None:
        logger.warning("Mapa ejecutivo con coordenadas incompletas para planta %s; se uso fallback estable.", plant_name)

    margin = _to_number(row.get("margen_mensual"), None)
    revenue_size = _to_number(row.get("revenue_size"), _to_number(row.get("bubble_size"), DEFAULT_BUBBLE_SIZE))
    bubble_size = _to_number(row.get("bubble_size"), revenue_size or DEFAULT_BUBBLE_SIZE)
    monthly_margin_source = None
    products = _split_context_values(row.get("productos")) or _split_context_values(row.get("producto_principal"))
    projects = _split_context_values(row.get("proyectos")) or _split_context_values(row.get("proyecto_principal"))
    total_sram = int(_to_number(row.get("total_sram"), 0) or 0)
    total_sram_validas = int(_to_number(row.get("total_sram_validas"), 0) or 0)
    total_new_risks = int(_to_number(row.get("total_riesgos_nuevos"), 0) or 0)
    total_new_critical_risks = int(_to_number(row.get("total_riesgos_nuevos_criticos"), 0) or 0)
    total_new_major_risks = int(_to_number(row.get("total_riesgos_nuevos_mayores"), 0) or 0)
    total_new_minor_risks = int(_to_number(row.get("total_riesgos_nuevos_menores"), 0) or 0)
    total_new_unleveled_risks = int(_to_number(row.get("total_riesgos_nuevos_sin_nivel"), 0) or 0)
    new_risks = _map_new_risk_rows(row.get("riesgos_nuevos_relevantes"))
    risk_categories = _map_risk_categories(row.get("categorias_riesgo"))
    category_by_key = {_normalize_key(category.get("classification")): category for category in risk_categories}
    establishment = category_by_key.get("establecimiento") or _empty_category("Establecimiento")
    product = category_by_key.get("producto") or _empty_category("Producto")
    regulatory = category_by_key.get("regulatorio") or _empty_category("Regulatorio", pending=True)
    attention_active = focus_on or is_focus_on(state)
    trigger_events = _build_new_risk_trigger_events(
        focus_on,
        total_new_risks,
        total_new_critical_risks,
        total_new_major_risks,
        total_new_minor_risks,
        total_new_unleveled_risks,
        new_risks,
    )
    active_critical = int(_to_number(row.get("riesgos_criticos"), 0) or 0)
    active_major = int(_to_number(row.get("riesgos_mayores"), 0) or 0)
    active_unleveled = int(_to_number(row.get("riesgos_sin_nivel"), 0) or 0)
    total_risks = int(_to_number(row.get("total_riesgos"), active_critical + active_major) or 0)
    total_projects = int(_to_number(row.get("total_proyectos"), total_risks) or 0)
    explaining_risks = _build_explaining_risks(row, total_risks, active_critical, active_major, products, projects)

    return {
        "plantId": plant_id,
        "plantName": plant_name,
        "unidadNegocio": _to_string(row.get("unidad_negocio")) or None,
        "unidad_negocio": _to_string(row.get("unidad_negocio")) or None,
        "licenciaSanitaria": _to_string(row.get("licencia_sanitaria")) or None,
        "establecimiento": _to_string(row.get("establecimiento")) or None,
        "licenciaEstablecimiento": _to_string(row.get("licencia_establecimiento")) or None,
        "unidadOperativa": _to_string(row.get("unidad_operativa")) or None,
        "entidadOperativaId": _to_string(row.get("entidad_operativa_id")) or plant_id,
        "entidadOperativaNombre": _to_string(row.get("entidad_operativa_nombre")) or plant_name,
        "tipoEntidadOperativa": _to_string(row.get("tipo_entidad_operativa")) or None,
        "plantIdHomologado": _to_string(row.get("plant_id_homologado")) or plant_id,
        "plantaHomologada": _to_string(row.get("planta_homologada")) or plant_name,
        "sinPosicionMapa": _to_bool(row.get("sin_posicion_mapa"), False),
        "fechaMes": _serialize_value(row.get("fecha_mes")),
        "month": _month_name(row.get("fecha_mes")) or "Sin corte",
        "year": _year(row.get("fecha_mes")) or DEFAULT_YEAR,
        "marcoSanitario": _normalize_marco(row.get("marco_sanitario")),
        "complexityBand": _normalize_complexity(row.get("complexity_band")),
        "x": x,
        "y": y,
        "bubbleSize": bubble_size or DEFAULT_BUBBLE_SIZE,
        "revenueSize": revenue_size or bubble_size or DEFAULT_BUBBLE_SIZE,
        "margenBrutoPct": _to_number(row.get("margen_bruto_pct"), None),
        "margenMensual": margin,
        "monthlyMargin": margin,
        "monthlyMarginSourceName": monthly_margin_source,
        "monthlyMarginScaleLabel": "Escala por margen mensual de la vista gold",
        "baseColor": base_color,
        "focusOn": focus_on,
        "eventColor": event_color,
        "state": state,
        "stateLabel": get_state_label(state),
        "calculatedState": state,
        "calculatedStateLabel": get_state_label(state),
        "focusState": "on" if attention_active else "off",
        "focusLabel": "Atención prioritaria" if attention_active else "Sin atención prioritaria",
        "totalSram": total_sram,
        "totalSramValidas": total_sram_validas,
        "totalRiesgosNuevos": total_new_risks,
        "totalRiesgosNuevosCriticos": total_new_critical_risks,
        "totalRiesgosNuevosMayores": total_new_major_risks,
        "totalRiesgosNuevosMenores": total_new_minor_risks,
        "totalRiesgosNuevosSinNivel": total_new_unleveled_risks,
        "nivelRiesgoNuevoDominante": _to_string(row.get("nivel_riesgo_nuevo_dominante")) or None,
        "fechaUltimoRiesgoNuevo": _serialize_value(row.get("fecha_ultimo_riesgo_nuevo")),
        "riesgosNuevosRelevantes": new_risks,
        "riskCategories": risk_categories,
        "categoriasRiesgo": risk_categories,
        "establishmentState": establishment.get("state"),
        "productState": product.get("state"),
        "regulatoryState": regulatory.get("state"),
        "establishmentRisks": establishment.get("relevantRisks") or [],
        "productRisks": product.get("relevantRisks") or [],
        "regulatoryRisksPending": bool(regulatory.get("pendingSource")),
        "totalRiesgos": total_risks,
        "totalProjects": total_projects,
        "riesgosCriticos": active_critical,
        "riesgosMayores": active_major,
        "riesgosSinNivel": active_unleveled,
        "nivelRiesgoDominante": _to_string(row.get("nivel_riesgo_dominante")) or None,
        "proyectosAtrasados": int(_to_number(row.get("proyectos_atrasados"), 0) or 0),
        "proyectosCompletados": int(_to_number(row.get("proyectos_completados"), 0) or 0),
        "proyectosSinProyecto": int(_to_number(row.get("proyectos_sin_proyecto"), 0) or 0),
        "proyectosEnTiempo": int(_to_number(row.get("proyectos_en_tiempo"), 0) or 0),
        "avanceReal": _to_number(row.get("avance_real"), None),
        "avancePlan": _to_number(row.get("avance_plan"), None),
        "diferenciaVsPlan": _to_number(row.get("diferencia_vs_plan"), None),
        "motivoEvento": _to_string(row.get("motivo_evento"), "Sin riesgos nuevos detectados en el corte actual."),
        "motivoColorFinal": _to_string(row.get("motivo_color_final"), "Sin explicación disponible."),
        "motivoColor": _to_string(row.get("motivo_color_final"), "Sin explicación disponible."),
        "accionSugerida": _to_string(row.get("accion_sugerida"), "Sin acción sugerida disponible en la fuente real."),
        "hasData": has_data,
        "hasActiveMajorContainmentOrRemediationRisk": active_major > 0,
        "hasActiveCriticalContainmentOrRemediationRisk": active_critical > 0,
        "activeMajorRiskCount": active_major,
        "activeCriticalRiskCount": active_critical,
        "containmentRiskCount": 0,
        "remediationRiskCount": 0,
        "hasActiveCrisisCase": False,
        "hasHighCrisisCase": False,
        "activeCrisisCaseCount": 0,
        "hasActiveComplaint": False,
        "hasSRAM": total_sram_validas > 0,
        "hasRAM": False,
        "hasFalsificado": False,
        "hasCCILE": False,
        "hasActiveTriggerEvent": focus_on,
        "maxTriggerWeight": 1.7 if focus_on and total_new_critical_risks > 0 else 1.2 if focus_on and total_new_major_risks > 0 else 0.8 if focus_on else 0,
        "triggerEventCount": total_new_risks,
        "triggerEventTypes": ["RIESGO_NUEVO"] if focus_on and total_new_risks > 0 else [],
        "triggerEvents": trigger_events,
        "relatedProducts": products,
        "relatedProjects": projects,
        "reasonSummary": _to_string(row.get("motivo_color_final"), "Sin explicación disponible."),
        "actionSuggestion": _to_string(row.get("accion_sugerida"), "Sin acción sugerida disponible en la fuente real."),
        "explainingRisks": explaining_risks,
        "displayOrder": int(_to_number(row.get("display_order"), catalog.get("displayOrder", index + 1)) or index + 1),
        "isActive": bool(catalog.get("isActive", True)),
    }


def _map_risk_categories(value: Any) -> list[dict[str, Any]]:
    rows = _as_dict_list(value)
    mapped: list[dict[str, Any]] = []
    for row in rows:
        classification = _to_string(row.get("clasificacion"), "Sin clasificacion")
        state = _normalize_state(row.get("estado_final"))
        base_color = _normalize_base_color(row.get("base_color"))
        event_color = _normalize_event_color(row.get("evento_color"))
        focus_on = _to_bool(row.get("foco_prendido"), False)
        total_risks = int(_to_number(row.get("total_riesgos"), 0) or 0)
        critical_risks = int(_to_number(row.get("riesgos_criticos"), 0) or 0)
        major_risks = int(_to_number(row.get("riesgos_mayores"), 0) or 0)
        minor_risks = int(_to_number(row.get("riesgos_menores"), 0) or 0)
        unleveled_risks = int(_to_number(row.get("riesgos_sin_nivel"), 0) or 0)
        if focus_on and (event_color == "red_on" or state in {"red", "red_on"}):
            state = "red_on"
        elif focus_on:
            state = "yellow_on"

        relevant_risks = _map_relevant_risk_rows(row.get("riesgos_relevantes"))
        new_risks = _map_new_risk_rows(row.get("riesgos_nuevos_relevantes"))
        projects = _map_project_detail_rows(row.get("proyectos_detalle"))
        pending = _is_pending_category(classification, row, total_risks)

        mapped.append(
            {
                "classification": classification,
                "clasificacion": classification,
                "state": state,
                "stateLabel": get_state_label(state),
                "baseColor": base_color,
                "focusOn": focus_on,
                "eventColor": event_color,
                "totalRisks": total_risks,
                "criticalRisks": critical_risks,
                "majorRisks": major_risks,
                "minorRisks": minor_risks,
                "unleveledRisks": unleveled_risks,
                "dominantRiskLevel": _to_string(row.get("nivel_riesgo_dominante")) or None,
                "totalProjects": int(_to_number(row.get("total_proyectos"), 0) or 0),
                "overdueProjects": int(_to_number(row.get("proyectos_atrasados"), 0) or 0),
                "projectsWithoutPlan": int(_to_number(row.get("proyectos_sin_proyecto"), 0) or 0),
                "realProgress": _to_number(row.get("avance_real"), None),
                "expectedProgress": _to_number(row.get("avance_plan"), None),
                "planDifference": _to_number(row.get("diferencia_vs_plan"), None),
                "totalNewRisks": int(_to_number(row.get("total_riesgos_nuevos"), 0) or 0),
                "criticalNewRisks": int(_to_number(row.get("total_riesgos_nuevos_criticos"), 0) or 0),
                "majorNewRisks": int(_to_number(row.get("total_riesgos_nuevos_mayores"), 0) or 0),
                "minorNewRisks": int(_to_number(row.get("total_riesgos_nuevos_menores"), 0) or 0),
                "unleveledNewRisks": int(_to_number(row.get("total_riesgos_nuevos_sin_nivel"), 0) or 0),
                "dominantNewRiskLevel": _to_string(row.get("nivel_riesgo_nuevo_dominante")) or None,
                "latestNewRiskDate": _serialize_value(row.get("fecha_ultimo_riesgo_nuevo")),
                "eventReason": _to_string(row.get("motivo_evento"), "Sin riesgos nuevos detectados en la categoria."),
                "reasonSummary": _to_string(row.get("motivo_color_final"), "Sin explicación disponible."),
                "actionSuggestion": _to_string(row.get("accion_sugerida"), "Monitorear."),
                "relevantRisks": relevant_risks,
                "newRisks": new_risks,
                "projects": projects,
                "pendingSource": pending,
                "pendingMessage": "Pendiente de conexión a fuente regulatoria." if pending else None,
            }
        )

    if not any(_normalize_key(category.get("classification")) == "regulatorio" for category in mapped):
        mapped.append(_empty_category("Regulatorio", pending=True))

    return sorted(mapped, key=lambda category: {"establecimiento": 1, "producto": 2, "regulatorio": 3}.get(_normalize_key(category.get("classification")), 99))


def _is_pending_category(classification: str, row: dict[str, Any], total_risks: int) -> bool:
    explicit_pending = _to_bool(row.get("pending_source") or row.get("pendingSource"), False)
    if explicit_pending:
        return True
    if _normalize_key(classification) != "regulatorio":
        return False

    text = _normalize_key(
        " ".join(
            _to_string(row.get(field))
            for field in (
                "motivo_evento",
                "motivo_color_final",
                "accion_sugerida",
                "pending_message",
                "pendingMessage",
            )
        )
    )
    return total_risks == 0 and ("pendiente" in text or "temporalmente" in text)


def _empty_category(classification: str, *, pending: bool = False) -> dict[str, Any]:
    message = "Pendiente de conexión a fuente regulatoria." if pending else "Sin datos visibles para la categoría."
    return {
        "classification": classification,
        "clasificacion": classification,
        "state": "gray",
        "stateLabel": get_state_label("gray"),
        "baseColor": "gray",
        "focusOn": False,
        "eventColor": None,
        "totalRisks": 0,
        "criticalRisks": 0,
        "majorRisks": 0,
        "minorRisks": 0,
        "unleveledRisks": 0,
        "dominantRiskLevel": "Sin clasificar",
        "totalProjects": 0,
        "overdueProjects": 0,
        "projectsWithoutPlan": 0,
        "realProgress": None,
        "expectedProgress": None,
        "planDifference": None,
        "totalNewRisks": 0,
        "criticalNewRisks": 0,
        "majorNewRisks": 0,
        "minorNewRisks": 0,
        "unleveledNewRisks": 0,
        "dominantNewRiskLevel": None,
        "latestNewRiskDate": None,
        "eventReason": message,
        "reasonSummary": message,
        "actionSuggestion": message if pending else "Validar disponibilidad de datos.",
        "relevantRisks": [],
        "newRisks": [],
        "projects": [],
        "pendingSource": pending,
        "pendingMessage": message if pending else None,
    }


def _build_new_risk_trigger_events(
    focus_on: bool,
    total_new_risks: int,
    total_new_critical_risks: int,
    total_new_major_risks: int,
    total_new_minor_risks: int,
    total_new_unleveled_risks: int,
    new_risks: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    if not focus_on or total_new_risks <= 0:
        return []

    rule = TRIGGER_EVENT_RULES["RIESGO_NUEVO"]
    return [
        {
            "eventType": rule["event_type"],
            "businessLabel": rule["business_label"],
            "weight": 1.7 if total_new_critical_risks > 0 else rule["weight"],
            "severity": rule["severity"] if total_new_critical_risks > 0 else "medium",
            "turnsFocusOn": rule["turns_focus_on"],
            "canEscalateToRed": total_new_critical_risks > 0,
            "description": f"{total_new_risks} riesgo(s) nuevo(s) en el corte actual.",
            "newRiskCount": total_new_risks,
            "newCriticalRiskCount": total_new_critical_risks,
            "newMajorRiskCount": total_new_major_risks,
            "newMinorRiskCount": total_new_minor_risks,
            "newUnleveledRiskCount": total_new_unleveled_risks,
            "newRisks": new_risks[:5],
        }
    ]


def _build_sram_trigger_events(
    focus_on: bool,
    total_sram_validas: int,
    products: list[str],
    projects: list[str],
) -> list[dict[str, Any]]:
    if not focus_on or total_sram_validas <= 0:
        return []

    rule = TRIGGER_EVENT_RULES["SRAM"]
    return [
        {
            "eventType": rule["event_type"],
            "businessLabel": rule["business_label"],
            "weight": rule["weight"],
            "severity": rule["severity"],
            "turnsFocusOn": rule["turns_focus_on"],
            "canEscalateToRed": rule["can_escalate_to_red"],
            "description": "SRAM vigente atribuible a planta.",
            "products": products,
            "projectNames": projects,
        }
    ]


def _map_new_risk_rows(value: Any) -> list[dict[str, Any]]:
    rows = _as_dict_list(value)
    mapped_rows: list[dict[str, Any]] = []
    for row in rows:
        mapped_rows.append(
            {
                "riskName": _to_string(row.get("riesgo")) or None,
                "riskCode": _to_string(row.get("riesgo_ordenado")) or None,
                "riskLevel": _normalize_risk_level(row.get("nivel_de_riesgo")),
                "projectType": _to_string(row.get("tipo_de_proyecto")) or None,
                "projectClassification": _to_string(row.get("clasificacion_de_proyecto")) or None,
                "status": _to_string(row.get("estatus_riesgo")) or None,
                "startDate": _serialize_value(row.get("fecha_inicio_riesgo_date") or row.get("fechaInicioRiesgoDate")),
                "realProgress": _to_number(row.get("avance_real"), None),
                "expectedProgress": _to_number(row.get("plan_esperado"), None),
                "planDifference": _to_number(row.get("gap_vs_plan"), None),
                "overdueProjects": int(_to_number(row.get("proyectos_atrasados"), 0) or 0),
                "projectsWithoutPlan": int(_to_number(row.get("proyectos_sin_proyecto"), 0) or 0),
                "projectNames": _split_context_values(row.get("nombres_proyecto")),
            }
        )
    return mapped_rows


def _map_relevant_risk_rows(value: Any) -> list[dict[str, Any]]:
    rows = _as_dict_list(value)
    mapped_rows: list[dict[str, Any]] = []
    for row in rows:
        mapped_rows.append(
            {
                "riskName": _to_string(row.get("riesgo")) or None,
                "riskCode": _to_string(row.get("riesgo_ordenado")) or None,
                "riskLevel": _normalize_risk_level(row.get("nivel_de_riesgo")),
                "projectType": _to_string(row.get("tipo_de_proyecto_final") or row.get("tipo_de_proyecto")) or None,
                "projectClassification": _to_string(row.get("clasificacion_de_proyecto")) or None,
                "status": _to_string(row.get("estatus_riesgo")) or None,
                "realProgress": _to_number(row.get("avance_real"), None),
                "expectedProgress": _to_number(row.get("plan_esperado"), None),
                "planDifference": _to_number(row.get("gap_vs_plan"), None),
                "totalProjects": int(_to_number(row.get("total_proyectos"), 0) or 0),
                "overdueProjects": int(_to_number(row.get("proyectos_atrasados"), 0) or 0),
                "projectsWithoutPlan": int(_to_number(row.get("proyectos_sin_proyecto"), 0) or 0),
                "projectNames": _split_context_values(row.get("nombres_proyecto")),
            }
        )
    return mapped_rows


def _map_project_detail_rows(value: Any) -> list[dict[str, Any]]:
    rows = _as_dict_list(value)
    mapped_rows: list[dict[str, Any]] = []
    for row in rows:
        mapped_rows.append(
            {
                "projectId": _to_string(row.get("id_proyecto")) or None,
                "projectName": _to_string(row.get("nombre_proyecto")) or None,
                "task": _to_string(row.get("tarea")) or None,
                "plantName": _to_string(row.get("planta")) or None,
                "status": _to_string(row.get("estatus")) or None,
                "realProgress": _to_number(row.get("avance_real_ajustado") or row.get("avance_real_final"), None),
                "expectedProgress": _to_number(row.get("plan_relativo_anio"), None),
                "targetDate": _serialize_value(row.get("fecha_objetivo_final")),
                "projectType": _to_string(row.get("tipo_de_proyecto")) or None,
                "classification": _to_string(row.get("clasificacion")) or None,
                "projectClassification": _to_string(row.get("clasificacion_de_proyecto")) or None,
                "riskLevel": _normalize_risk_level(row.get("nivel_de_riesgo")),
            }
        )
    return mapped_rows


def _as_dict_list(value: Any) -> list[dict[str, Any]]:
    if not value:
        return []
    if isinstance(value, dict):
        return [value]
    if not isinstance(value, (list, tuple)):
        return []

    rows: list[dict[str, Any]] = []
    for item in value:
        if isinstance(item, dict):
            rows.append(item)
            continue
        try:
            rows.append(dict(item))
        except (TypeError, ValueError):
            continue
    return rows


def _normalize_risk_level(value: Any) -> str:
    normalized = _normalize_key(value)
    if normalized == "critico":
        return "Crítico"
    if normalized == "alto":
        return "Alto"
    if normalized == "moderado":
        return "Moderado"
    if normalized == "bajo":
        return "Bajo"
    if normalized == "mayor":
        return "Mayor"
    if normalized == "menor":
        return "Menor"
    return "Sin clasificar" if _to_string(value) else "Sin clasificar"


def _build_explaining_risks(
    row: dict[str, Any],
    total_risks: int,
    active_critical: int,
    active_major: int,
    products: list[str],
    projects: list[str],
) -> list[dict[str, Any]]:
    relevant_risks = _map_relevant_risk_rows(row.get("riesgos_relevantes"))
    if relevant_risks:
        return [
            {
                "riskCode": risk.get("riskCode") or "Sin código",
                "riskName": risk.get("riskName") or "Riesgo sin nombre disponible",
                "level": risk.get("riskLevel") or "Sin clasificar",
                "projectType": risk.get("projectType") or "Sin detalle real",
                "projects": risk.get("totalProjects") or 0,
                "productName": None,
                "projectNames": risk.get("projectNames") or [],
            }
            for risk in relevant_risks[:5]
        ]

    risk_name = _to_string(row.get("riesgo_principal"))
    risk_code = _to_string(row.get("riesgo_codigo"))
    if not risk_name:
        return []

    if not risk_code:
        risk_code = "Sin código"

    level = "Crítico" if active_critical > 0 else "Mayor" if active_major > 0 else "Sin clasificar"
    return [
        {
            "riskCode": risk_code,
            "riskName": risk_name,
            "level": level,
            "projectType": "Sin detalle real",
            "projects": total_risks,
            "productName": products[0] if products else None,
            "projectNames": projects,
        }
    ]


def _catalog_for(plant_id: str, plant_name: str) -> dict[str, Any]:
    normalized_id = _normalize_key(plant_id)
    normalized_name = _normalize_key(plant_name)

    for plant in PLANT_LAYOUT_CATALOG:
        aliases = {
            _normalize_key(plant.get("plantId")),
            _normalize_key(plant.get("plantName")),
        }
        if normalized_id in aliases or normalized_name in aliases:
            return plant

    return {}


def _fallback_coordinates(catalog: dict[str, Any], row: dict[str, Any]) -> tuple[float, float]:
    if catalog.get("x") is not None and catalog.get("y") is not None:
        return float(catalog["x"]), float(catalog["y"])

    complexity = _normalize_complexity(row.get("complexity_band"))
    marco = _normalize_marco(row.get("marco_sanitario"))
    x_by_complexity = {"Baja": 1.15, "Media": 2.25, "Alta": 3.45, "Sin clasificar": 2.25}
    y_by_marco = {"Internacional": 2.0, "Nacional": 1.0, "Sin clasificar": 1.0}
    return x_by_complexity[complexity], y_by_marco[marco]


def _normalize_state(value: Any) -> str:
    normalized = _normalize_key(value).replace("-", "_")
    aliases = {
        "verde": "green",
        "amarillo": "yellow",
        "rojo": "red",
        "amarillo_prendido": "yellow_on",
        "rojo_prendido": "red_on",
        "sin_datos": "gray",
        "gris": "gray",
    }
    state = aliases.get(normalized, normalized)
    return state if state in VALID_STATES else "gray"


def _normalize_base_color(value: Any) -> str | None:
    state = _normalize_state(value)
    return state if state in {"green", "yellow", "red", "gray"} else None


def _normalize_event_color(value: Any) -> str | None:
    state = _normalize_state(value)
    return state if state in VALID_EVENT_COLORS else None


def _normalize_marco(value: Any) -> str:
    normalized = _normalize_key(value)
    if normalized in VALID_MARCOS:
        return VALID_MARCOS[normalized]
    return "Sin clasificar"


def _normalize_complexity(value: Any) -> str:
    normalized = _normalize_key(value)
    if normalized in VALID_COMPLEXITY:
        return VALID_COMPLEXITY[normalized]
    return "Sin clasificar"


def _resolve_has_data(value: Any, fecha_mes: Any, state: str, base_color: str | None) -> bool:
    if value is not None:
        return _to_bool(value, False)
    return bool(fecha_mes is not None or state != "gray" or base_color not in {None, "gray"})


def _to_bool(value: Any, default: bool = False) -> bool:
    if value is None:
        return default
    if isinstance(value, bool):
        return value
    if isinstance(value, (int, float, Decimal)):
        return bool(value)
    text = str(value).strip().lower()
    if text in {"true", "1", "si", "sí", "yes", "y", "on", "prendido"}:
        return True
    if text in {"false", "0", "no", "n", "off", "apagado"}:
        return False
    return default


def _to_number(value: Any, default: float | int | None = 0) -> float | int | None:
    if value is None:
        return default
    if isinstance(value, Decimal):
        return float(value)
    if isinstance(value, (int, float)):
        return value
    text = str(value).strip().replace(",", "")
    if not text:
        return default
    try:
        return float(text)
    except ValueError:
        return default


def _to_string(value: Any, default: str = "") -> str:
    if value is None:
        return default
    if isinstance(value, (date, datetime)):
        return value.isoformat()
    text = _repair_text_encoding(str(value).strip())
    return text if text else default


def _serialize_value(value: Any) -> Any:
    if isinstance(value, (date, datetime)):
        return value.isoformat()
    if isinstance(value, Decimal):
        return float(value)
    if isinstance(value, str):
        return _repair_text_encoding(value.strip())
    return value


def _repair_text_encoding(text: str) -> str:
    repaired = text
    if any(marker in repaired for marker in ("\u00c3", "\u00c2", "\u00e2", "\ufffd")):
        try:
            candidate = repaired.encode("latin1").decode("utf-8")
            if _encoding_noise_score(candidate) < _encoding_noise_score(repaired):
                repaired = candidate
        except UnicodeError:
            pass

    for bad, good in TEXT_REPLACEMENTS.items():
        repaired = re.sub(re.escape(bad), lambda match: _match_case(good, match.group(0)), repaired, flags=re.IGNORECASE)
    return repaired


def _encoding_noise_score(text: str) -> int:
    return sum(text.count(marker) for marker in ("\u00c3", "\u00c2", "\u00e2", "\ufffd", "??"))


def _match_case(replacement: str, original: str) -> str:
    if original.isupper():
        return replacement.upper()
    if original[:1].isupper():
        return replacement[:1].upper() + replacement[1:]
    return replacement


def _split_context_values(value: Any) -> list[str]:
    if isinstance(value, (list, tuple)):
        return [_to_string(item) for item in value if _to_string(item)]
    text = _to_string(value)
    if not text:
        return []
    return [item.strip() for item in re.split(r"\s*[|;,]\s*", text) if item.strip()]


def _month_name(value: Any) -> str | None:
    month_names = {
        1: "Enero",
        2: "Febrero",
        3: "Marzo",
        4: "Abril",
        5: "Mayo",
        6: "Junio",
        7: "Julio",
        8: "Agosto",
        9: "Septiembre",
        10: "Octubre",
        11: "Noviembre",
        12: "Diciembre",
    }
    if isinstance(value, (date, datetime)):
        return month_names[value.month]
    text = _to_string(value)
    try:
        return month_names[datetime.fromisoformat(text[:10]).month]
    except ValueError:
        return None


def _year(value: Any) -> int | None:
    if isinstance(value, (date, datetime)):
        return value.year
    text = _to_string(value)
    try:
        return datetime.fromisoformat(text[:10]).year
    except ValueError:
        return None


def _slugify(value: Any) -> str:
    normalized = unicodedata.normalize("NFKD", _to_string(value, "sin-planta"))
    ascii_text = normalized.encode("ascii", "ignore").decode("ascii")
    slug = re.sub(r"[^a-zA-Z0-9]+", "-", ascii_text).strip("-").lower()
    return slug or "sin-planta"


def _normalize_key(value: Any) -> str:
    return _slugify(value).replace("-", "_")


def _count_by(rows: list[dict[str, Any]], key: str) -> dict[str, int]:
    counts: dict[str, int] = {}
    for row in rows:
        label = str(row.get(key))
        counts[label] = counts.get(label, 0) + 1
    return counts


def _sorted_unique(values: Any) -> list[str]:
    unique = {_to_string(value) for value in values if _to_string(value)}
    return sorted(unique, key=_normalize_key)
