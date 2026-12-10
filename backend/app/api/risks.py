from fastapi import APIRouter, Query

from typing import Annotated

import logging

from fastapi import Depends, HTTPException

from app.core.data_policy import assert_source_allowed, current_data_source
from app.core.settings import settings

from app.services.risk_service import (
    get_current_risks,
    get_kpis,
    get_bubble_data,
    get_executive_map,
    get_operational_map,
    get_plant_detail,
    get_plant_history,
    get_plant_priority_ranking,
    get_priority_ranking,
    get_state_distribution,
    get_by_plant,
    get_dashboard_summary,
    get_filter_options,
    get_history,
    get_n2_proyectos,
)
from app.services.risk_plant_detail_service import get_plant_bubble_detail
from app.services.n1_general_service import get_n1_general_map_from_bigquery
from app.services.costo_calidad_service import get_costo_calidad

router = APIRouter()
logger = logging.getLogger(__name__)

FilterQuery = Annotated[str | None, Query(min_length=1, max_length=200)]


def build_filters(
    anio_plp: Annotated[int | None, Query(ge=2000, le=2100)] = None,
    fecha_mes: FilterQuery = None,
    planta: FilterQuery = None,
    nivel_de_riesgo: FilterQuery = None,
    tipo_de_proyecto: FilterQuery = None,
    clasificacion: FilterQuery = None,
    clasificacion_de_proyecto: FilterQuery = None,
    indicador_calidad: FilterQuery = None,
    unidad_negocio: FilterQuery = None,
    unidadNegocio: FilterQuery = None,
    licencia_establecimiento: FilterQuery = None,
    licenciaEstablecimiento: FilterQuery = None,
    unidad_operativa: FilterQuery = None,
    unidadOperativa: FilterQuery = None,
    entidad_operativa_id: FilterQuery = None,
    entidadOperativaId: FilterQuery = None,
    estado_actual: FilterQuery = None,
    foco_regulatorio: FilterQuery = None,
    marco_sanitario: FilterQuery = None,
) -> dict[str, str | int]:
    raw = {
        "anio_plp": anio_plp,
        "fecha_mes": fecha_mes,
        "planta": planta,
        "nivel_de_riesgo": nivel_de_riesgo,
        "tipo_de_proyecto": tipo_de_proyecto,
        "clasificacion": clasificacion,
        "clasificacion_de_proyecto": clasificacion_de_proyecto,
        "indicador_calidad": indicador_calidad,
        "unidad_negocio": unidad_negocio or unidadNegocio,
        "licencia_establecimiento": licencia_establecimiento or licenciaEstablecimiento,
        "unidad_operativa": unidad_operativa or unidadOperativa,
        "entidad_operativa_id": entidad_operativa_id or entidadOperativaId,
        "estado_actual": estado_actual,
        "foco_regulatorio": foco_regulatorio,
        "marco_sanitario": marco_sanitario,
    }
    return {key: value for key, value in raw.items() if value not in (None, "")}


def data_response(data, *, status: str = "success", message: str | None = None, **extra):
    source = current_data_source()
    try:
        assert_source_allowed(source, "api response")
    except RuntimeError as exc:
        logger.exception("Fuente de datos no permitida.")
        raise HTTPException(status_code=500, detail=str(exc)) from exc

    payload = {"data": data, "source": source, "mode": settings.app_mode, "status": status, **extra}
    if message:
        payload["message"] = message
    return payload


def safe_call(action, *, empty_message: str | None = None, pending_real_source: bool = False):
    try:
        data = action()
    except HTTPException:
        raise
    except Exception as exc:
        logger.exception("Error al cargar datos reales desde BigQuery.")
        if settings.is_mock_mode:
            raise HTTPException(status_code=500, detail="No fue posible cargar datos mock de desarrollo.") from exc
        raise HTTPException(status_code=502, detail="No fue posible cargar datos reales desde BigQuery.") from exc

    status = "success"
    message = None
    if pending_real_source:
        status = "pending_real_source"
        message = "Este visual aun no tiene una fuente real configurada."
    elif isinstance(data, list) and not data:
        status = "empty"
        message = empty_message or "Sin datos reales disponibles para el corte actual."

    return data_response(data, status=status, message=message)


@router.get("/current")
def current_risks(
    filters: Annotated[dict[str, str | int], Depends(build_filters)],
    limit: int = Query(default=500, ge=1, le=5000),
):
    return safe_call(
        lambda: get_current_risks(limit=limit, filters=filters),
        empty_message="Sin informacion real de riesgos individuales para el corte actual.",
        pending_real_source=not settings.is_mock_mode and not settings.legacy_risk_views_configured,
    )


@router.get("/filters")
def filters(filters: Annotated[dict[str, str | int], Depends(build_filters)]):
    return safe_call(lambda: get_filter_options(filters=filters))


@router.get("/kpis")
def kpis(filters: Annotated[dict[str, str | int], Depends(build_filters)]):
    return safe_call(lambda: get_kpis(filters=filters))


@router.get("/bubble")
def bubble(filters: Annotated[dict[str, str | int], Depends(build_filters)]):
    return safe_call(
        lambda: get_bubble_data(filters=filters),
        empty_message="Este visual aun no tiene una fuente real configurada.",
        pending_real_source=not settings.is_mock_mode and not settings.legacy_risk_views_configured,
    )


@router.get("/executive-map")
def executive_map(filters: Annotated[dict[str, str | int], Depends(build_filters)]):
    return safe_call(lambda: get_executive_map(filters=filters))


@router.get("/executive-plant-map")
def executive_plant_map(filters: Annotated[dict[str, str | int], Depends(build_filters)]):
    return safe_call(lambda: get_executive_map(filters=filters))


@router.get("/operational-map")
def operational_map(filters: Annotated[dict[str, str | int], Depends(build_filters)]):
    return safe_call(
        lambda: get_operational_map(filters=filters),
        empty_message="Este visual aun no tiene una fuente real configurada.",
        pending_real_source=not settings.is_mock_mode and not settings.legacy_risk_views_configured,
    )


@router.get("/plant-history")
def plant_history(filters: Annotated[dict[str, str | int], Depends(build_filters)]):
    return safe_call(
        lambda: get_plant_history(filters=filters),
        empty_message="HistÃ³rico mensual pendiente de conexiÃ³n a vista real.",
        pending_real_source=not settings.is_mock_mode,
    )


@router.get("/plant-priority-ranking")
def plant_priority_ranking(filters: Annotated[dict[str, str | int], Depends(build_filters)]):
    return safe_call(lambda: get_plant_priority_ranking(filters=filters))


@router.get("/state-distribution")
def state_distribution(filters: Annotated[dict[str, str | int], Depends(build_filters)]):
    return safe_call(lambda: get_state_distribution(filters=filters))


# @router.get("/dashboard-summary")
# def dashboard_summary(filters: Annotated[dict[str, str | int], Depends(build_filters)]):
#     return safe_call(lambda: get_dashboard_summary(filters=filters))


@router.get("/plant-detail/{plant_id}")
def plant_detail(plant_id: str):
    return safe_call(lambda: get_plant_detail(plant_id))


@router.get("/plants/{plant_id}/detail")
def plant_bubble_detail(plant_id: str, filters: Annotated[dict[str, str | int], Depends(build_filters)]):
    try:
        detail = get_plant_bubble_detail(plant_id, filters=filters)
    except HTTPException:
        raise
    except Exception as exc:
        logger.exception("Error al cargar detalle real de planta desde BigQuery.")
        raise HTTPException(status_code=502, detail="No fue posible cargar detalle real de planta desde BigQuery.") from exc

    if not detail:
        return data_response(None, status="empty", message="Planta no encontrada en la fuente real.", plant=None)
    return data_response(detail, plant=detail)


@router.get("/priority")
def priority(
    filters: Annotated[dict[str, str | int], Depends(build_filters)],
    limit: int = Query(default=20, ge=1, le=100),
):
    return safe_call(
        lambda: get_priority_ranking(limit=limit, filters=filters),
        empty_message="Sin informacion real de ranking por riesgo individual para el corte actual.",
        pending_real_source=not settings.is_mock_mode and not settings.legacy_risk_views_configured,
    )


@router.get("/by-plant")
def by_plant(filters: Annotated[dict[str, str | int], Depends(build_filters)]):
    return safe_call(lambda: get_by_plant(filters=filters))


@router.get("/history")
def history(filters: Annotated[dict[str, str | int], Depends(build_filters)]):
    return safe_call(
        lambda: get_history(filters=filters),
        empty_message="HistÃ³rico mensual pendiente de conexiÃ³n a vista real.",
        pending_real_source=not settings.is_mock_mode and not settings.legacy_risk_views_configured,
    )


@router.get("/n2-proyectos")
def n2_proyectos(filters: Annotated[dict[str, str | int], Depends(build_filters)]):
    return safe_call(lambda: get_n2_proyectos(filters=filters), empty_message="Sin informacion real de proyectos N2 para el corte actual.", pending_real_source=False)

@router.get('/n1-general-map')
def n1_general_map(filters: Annotated[dict[str, str | int], Depends(build_filters)]):
    return safe_call(lambda: get_n1_general_map_from_bigquery(filters=filters))

@router.get('/costo-calidad')
def costo_calidad(planta: str = None):
    return safe_call(lambda: get_costo_calidad(planta=planta))

@router.get('/{risk_id}')
def risk_detail(risk_id: str):
    def find_risk():
        risks = get_current_risks(limit=10000)
        for risk in risks:
            if str(risk.get('num_riesgo')) == risk_id or str(risk.get('riesgo_ordenado')) == risk_id:
                return risk
        return None

    return safe_call(find_risk, empty_message='Riesgo no encontrado.')
