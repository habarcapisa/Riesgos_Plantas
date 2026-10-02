from fastapi import APIRouter

from app.core.settings import settings
from app.core.data_policy import current_data_source
from app.services.risk_map_service import get_dashboard_summary_from_bigquery, get_executive_plant_map_diagnostics


router = APIRouter()


@router.get("/bigquery/executive-map-sample")
def executive_map_sample():
    if settings.is_mock_mode:
        return {
            "data": {
                "mode": settings.app_mode,
                "source": current_data_source(),
                "message": "El diagnostico BigQuery solo consulta la vista real cuando APP_MODE=prod.",
            }
        }

    return {"data": get_executive_plant_map_diagnostics(), "source": current_data_source(), "mode": settings.app_mode}


@router.get("/bigquery/dashboard-data-sample")
def dashboard_data_sample():
    if settings.is_mock_mode:
        return {
            "data": {
                "mode": settings.app_mode,
                "source": current_data_source(),
                "message": "El diagnostico BigQuery solo consulta la vista real cuando APP_MODE=prod.",
            }
        }

    summary = get_dashboard_summary_from_bigquery()
    return {
        "data": {
            "mode": settings.app_mode,
            "view": summary.get("view"),
            "kpis": summary.get("kpis", {}).get("items", []),
            "stateDistribution": summary.get("stateDistribution", []),
            "rankingSample": summary.get("ranking", [])[:3],
            "attentionSample": [
                {
                    "plantId": row.get("plantId"),
                    "plantName": row.get("plantName"),
                    "state": row.get("state"),
                    "totalRiesgosNuevos": row.get("totalRiesgosNuevos"),
                }
                for row in summary.get("executiveMap", [])[:3]
            ],
            "plantsWithoutDataSample": summary.get("plantsWithoutData", [])[:3],
            "lastUpdated": summary.get("lastUpdated"),
        },
        "source": current_data_source(),
        "mode": settings.app_mode,
    }
