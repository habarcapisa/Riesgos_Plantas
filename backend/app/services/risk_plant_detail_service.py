import re
import unicodedata
from concurrent.futures import TimeoutError as FuturesTimeoutError
from datetime import date, datetime
from decimal import Decimal
from typing import Any

from google.cloud import bigquery
from google.cloud.exceptions import Forbidden, NotFound

from app.core.settings import settings
from app.db.bigquery_client import get_bigquery_client
from app.services.risk_map_service import get_executive_plant_map_from_bigquery


PROJECT_LIMIT = 50
PROJECT_QUERY_TIMEOUT_SECONDS = 35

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


def get_plant_bubble_detail(plant_id: str, filters: dict[str, str | int] | None = None) -> dict[str, Any] | None:
    plant = _find_plant(plant_id, filters=filters)
    if not plant:
        return None

    projects = _get_plant_projects(plant)
    legacy_events: list[dict[str, Any]] = []
    regulatory_category = _find_category(plant.get("riskCategories") or [], "Regulatorio")
    regulatory_pending = bool(regulatory_category.get("pendingSource")) if regulatory_category else True

    return {
        "plantId": plant.get("plantId"),
        "plantName": plant.get("plantName"),
        "unidadNegocio": plant.get("unidadNegocio"),
        "licenciaSanitaria": plant.get("licenciaSanitaria"),
        "establecimiento": plant.get("establecimiento"),
        "licenciaEstablecimiento": plant.get("licenciaEstablecimiento"),
        "unidadOperativa": plant.get("unidadOperativa"),
        "entidadOperativaId": plant.get("entidadOperativaId"),
        "entidadOperativaNombre": plant.get("entidadOperativaNombre"),
        "tipoEntidadOperativa": plant.get("tipoEntidadOperativa"),
        "plantIdHomologado": plant.get("plantIdHomologado"),
        "plantaHomologada": plant.get("plantaHomologada"),
        "sinPosicionMapa": plant.get("sinPosicionMapa"),
        "fechaMes": plant.get("fechaMes"),
        "marcoSanitario": plant.get("marcoSanitario"),
        "complexityBand": plant.get("complexityBand"),
        "state": plant.get("state") or plant.get("calculatedState"),
        "stateLabel": plant.get("stateLabel") or plant.get("calculatedStateLabel"),
        "baseColor": plant.get("baseColor"),
        "focusOn": bool(plant.get("focusOn")),
        "eventColor": plant.get("eventColor"),
        "motivoColorFinal": plant.get("motivoColorFinal") or plant.get("motivoColor"),
        "motivoEvento": plant.get("motivoEvento"),
        "margenMensual": plant.get("margenMensual") or plant.get("monthlyMargin"),
        "margenBrutoPct": plant.get("margenBrutoPct"),
        "bubbleSize": plant.get("bubbleSize"),
        "projectsSummary": _build_projects_summary(plant),
        "projects": projects,
        "riskCategories": plant.get("riskCategories") or [],
        "establishmentRisks": [project for project in projects if _normalize_key(project.get("classification")) == "ESTABLECIMIENTO"],
        "productRisks": [project for project in projects if _normalize_key(project.get("classification")) == "PRODUCTO"],
        "regulatoryRisksPending": regulatory_pending,
        "regulatoryRisksMessage": (
            regulatory_category.get("pendingMessage")
            or regulatory_category.get("reasonSummary")
            or "Sin riesgos regulatorios relevantes."
        ) if regulatory_category else "Pendiente de conexión a fuente regulatoria.",
        "newRiskSummary": _build_new_risk_summary(plant),
        "newRisks": plant.get("riesgosNuevosRelevantes") or [],
        "sramSummary": _empty_legacy_source_summary(),
        "sramEvents": legacy_events,
        "dataNotes": _build_data_notes(projects, plant),
    }


def _find_plant(plant_id: str, filters: dict[str, str | int] | None = None) -> dict[str, Any] | None:
    requested = _normalize_key(plant_id)
    matches = []
    for plant in get_executive_plant_map_from_bigquery(filters=filters):
        if filters and filters.get("entidad_operativa_id"):
            expected_entity = _normalize_key(filters["entidad_operativa_id"])
            if _normalize_key(plant.get("entidadOperativaId")) == expected_entity:
                return plant

        candidates = {
            _normalize_key(plant.get("plantId")),
            _normalize_key(plant.get("plantName")),
            _normalize_key(plant.get("entidadOperativaId")),
            _normalize_key(plant.get("entidadOperativaNombre")),
            _normalize_key(plant.get("plantIdHomologado")),
            _normalize_key(plant.get("plantaHomologada")),
        }
        if requested in candidates:
            matches.append(plant)

    if not matches:
        return None

    if filters and filters.get("unidad_negocio"):
        expected_unit = _normalize_key(filters["unidad_negocio"])
        for plant in matches:
            if _normalize_key(plant.get("unidadNegocio")) == expected_unit:
                return plant

    if filters and filters.get("unidad_operativa"):
        expected_operating_unit = _normalize_key(filters["unidad_operativa"])
        for plant in matches:
            if _normalize_key(plant.get("unidadOperativa")) == expected_operating_unit:
                return plant

    for plant in matches:
        if _normalize_key(plant.get("unidadNegocio")) == "farma" and plant.get("hasData"):
            return plant

    for plant in matches:
        if plant.get("hasData"):
            return plant

    return matches[0]


def _find_category(categories: list[dict[str, Any]], classification: str) -> dict[str, Any] | None:
    expected = _normalize_key(classification)
    for category in categories:
        if _normalize_key(category.get("classification") or category.get("clasificacion")) == expected:
            return category
    return None


def _get_plant_projects(plant: dict[str, Any]) -> list[dict[str, Any]]:
    client = get_bigquery_client()
    entidad_operativa_id = _to_string(plant.get("entidadOperativaId") or plant.get("plantId"))
    plant_id_homologado = _to_string(plant.get("plantIdHomologado") or plant.get("plantId"))
    fecha_mes = _parse_date(plant.get("fechaMes"))
    unidad_negocio = _to_string(plant.get("unidadNegocio"))
    unidad_operativa = _to_string(plant.get("unidadOperativa"))

    query = f"""
    WITH project_rows AS (
      SELECT DISTINCT
        r.riesgo,
        r.num_riesgo,
        r.riesgo_ordenado,
        r.unidad_negocio,
        r.unidad_operativa,
        r.entidad_operativa_id,
        r.entidad_operativa_nombre,
        r.plant_id,
        r.planta,
        r.planta_alias,
        r.clasificacion,
        r.tipo_de_proyecto,
        r.tipo_de_proyecto_final,
        r.clasificacion_de_proyecto,
        r.nivel_de_riesgo_norm AS nivel_de_riesgo,
        r.avg_avance_real_ajustado,
        r.avg_plan_relativo_anio,
        r.gap_vs_plan AS plan_difference,
        r.total_proyectos,
        r.proyectos_completados,
        r.proyectos_atrasados,
        r.proyectos_sin_proyecto,
        r.proyectos_en_tiempo,
        r.fecha_objetivo_final,
        r.estatus_riesgo,
        ARRAY_TO_STRING(
          ARRAY(
            SELECT DISTINCT d.nombre_proyecto
            FROM UNNEST(IFNULL(r.proyectos_detalle, [])) AS d
            WHERE d.nombre_proyecto IS NOT NULL
              AND (
                LOWER(TRIM(IFNULL(r.unidad_operativa, ''))) = 'plantas'
                OR {settings.normalize_text_function_fqn}(IFNULL(d.planta, '')) IN (
                  {settings.normalize_text_function_fqn}(IFNULL(r.planta_alias, '')),
                  {settings.normalize_text_function_fqn}(IFNULL(r.entidad_operativa_nombre, '')),
                  {settings.normalize_text_function_fqn}(IFNULL(r.planta, ''))
                )
                OR STRPOS(
                  {settings.normalize_text_function_fqn}(IFNULL(d.nombre_proyecto, '')),
                  {settings.normalize_text_function_fqn}(IFNULL(r.entidad_operativa_nombre, ''))
                ) > 0
                OR STRPOS(
                  {settings.normalize_text_function_fqn}(IFNULL(d.nombre_proyecto, '')),
                  {settings.normalize_text_function_fqn}(IFNULL(r.planta_alias, ''))
                ) > 0
              )
            ORDER BY d.nombre_proyecto
            LIMIT 5
          ),
          ' | '
        ) AS nombre_proyecto
      FROM {settings.risk_plant_month_view_fqn} AS r
      WHERE (
          (
            @entidad_operativa_id IS NOT NULL
            AND LOWER(TRIM(r.entidad_operativa_id)) = LOWER(TRIM(@entidad_operativa_id))
          )
          OR (
            @entidad_operativa_id IS NULL
            AND @plant_id_homologado IS NOT NULL
            AND LOWER(TRIM(r.plant_id)) = LOWER(TRIM(@plant_id_homologado))
          )
        )
        AND COALESCE(r.mostrar_en_visuales, 0) = 1
        AND COALESCE(r.es_ultimo_mes_visible_actual, 0) = 1
        AND (@fecha_mes IS NULL OR r.fecha_mes = @fecha_mes)
        AND (@unidad_negocio IS NULL OR LOWER(TRIM(r.unidad_negocio)) = LOWER(TRIM(@unidad_negocio)))
        AND (@unidad_operativa IS NULL OR LOWER(TRIM(r.unidad_operativa)) = LOWER(TRIM(@unidad_operativa)))
    )
    SELECT *
    FROM project_rows
    ORDER BY
      CASE
        WHEN LOWER(TRIM(nivel_de_riesgo)) IN ('critico', 'crítico') THEN 1
        WHEN LOWER(TRIM(nivel_de_riesgo)) = 'mayor' THEN 2
        WHEN LOWER(TRIM(nivel_de_riesgo)) = 'menor' THEN 3
        ELSE 4
      END,
      COALESCE(proyectos_sin_proyecto, 0) DESC,
      COALESCE(proyectos_atrasados, 0) DESC,
      plan_difference ASC,
      riesgo_ordenado
    LIMIT {PROJECT_LIMIT}
    """
    params = [
        bigquery.ScalarQueryParameter("entidad_operativa_id", "STRING", entidad_operativa_id or None),
        bigquery.ScalarQueryParameter("plant_id_homologado", "STRING", plant_id_homologado),
        bigquery.ScalarQueryParameter("fecha_mes", "DATE", fecha_mes),
        bigquery.ScalarQueryParameter("unidad_negocio", "STRING", unidad_negocio or None),
        bigquery.ScalarQueryParameter("unidad_operativa", "STRING", unidad_operativa or None),
    ]

    try:
        job = client.query(query, job_config=bigquery.QueryJobConfig(query_parameters=params))
        rows = job.result(timeout=PROJECT_QUERY_TIMEOUT_SECONDS)
    except FuturesTimeoutError:
        job.cancel()
        return _build_projects_from_map_summary(plant)
    except NotFound as exc:
        raise RuntimeError(f"No existe la vista BigQuery {settings.risk_plant_month_view_ref}.") from exc
    except Forbidden as exc:
        raise RuntimeError(f"Sin permisos para consultar {settings.risk_plant_month_view_ref}.") from exc

    return [_map_project_row(dict(row)) for row in rows]


def _build_projects_from_map_summary(plant: dict[str, Any]) -> list[dict[str, Any]]:
    projects: list[dict[str, Any]] = []
    for category in plant.get("riskCategories") or []:
        classification = _to_string(category.get("classification") or category.get("clasificacion")) or "Sin clasificación"
        risks = category.get("relevantRisks") or category.get("newRisks") or []
        if not isinstance(risks, list):
            continue
        for risk in risks:
            if not isinstance(risk, dict):
                continue
            projects.append(_map_summary_risk_to_project(risk, classification, plant))

    if not projects:
        for risk in plant.get("explainingRisks") or []:
            if isinstance(risk, dict):
                projects.append(_map_summary_risk_to_project(risk, "Establecimiento", plant))

    return projects[:PROJECT_LIMIT]


def _map_summary_risk_to_project(risk: dict[str, Any], classification: str, plant: dict[str, Any]) -> dict[str, Any]:
    project_names = risk.get("projectNames") or risk.get("projects") or risk.get("projectName")
    if isinstance(project_names, list):
        project_name = " | ".join(_unique(project_names))
    else:
        project_name = _to_string(project_names) or None

    return {
        "riskId": _to_string(risk.get("riskId") or risk.get("num_riesgo")) or None,
        "riskName": _to_string(risk.get("riskName") or risk.get("risk_name") or risk.get("riesgo")) or None,
        "riskCode": _to_string(risk.get("riskCode") or risk.get("risk_code") or risk.get("riesgo_ordenado")) or None,
        "classification": classification,
        "unidadNegocio": plant.get("unidadNegocio"),
        "unidadOperativa": plant.get("unidadOperativa"),
        "entidadOperativaId": plant.get("entidadOperativaId"),
        "entidadOperativaNombre": plant.get("entidadOperativaNombre"),
        "plantIdHomologado": plant.get("plantIdHomologado"),
        "plantName": plant.get("plantName"),
        "plantaAlias": plant.get("plantaHomologada"),
        "projectType": _to_string(risk.get("projectType") or risk.get("project_type")) or "Sin Proyecto",
        "projectClassification": _to_string(risk.get("projectClassification") or risk.get("project_classification")) or None,
        "riskLevel": _normalize_risk_level(risk.get("riskLevel") or risk.get("level") or risk.get("nivel_de_riesgo")),
        "status": _to_string(risk.get("status") or risk.get("estatus_riesgo")) or None,
        "realProgress": _to_float(risk.get("realProgress") or risk.get("avance_real")),
        "expectedProgress": _to_float(risk.get("expectedProgress") or risk.get("plan_esperado")),
        "planDifference": _to_float(risk.get("planDifference") or risk.get("diferencia_vs_plan")),
        "totalProjects": _to_int(risk.get("totalProjects") or risk.get("projects")),
        "completedProjects": _to_int(risk.get("completedProjects")),
        "overdueProjects": _to_int(risk.get("overdueProjects")),
        "projectsWithoutPlan": _to_int(risk.get("projectsWithoutPlan")),
        "inTimeProjects": _to_int(risk.get("inTimeProjects")),
        "targetDate": _serialize_date(risk.get("targetDate")),
        "projectName": project_name,
        "productName": _to_string(risk.get("productName") or risk.get("producto")) or None,
    }


def _build_projects_summary(plant: dict[str, Any]) -> dict[str, Any]:
    return {
        "totalProjects": _to_int(plant.get("totalProjects") if plant.get("totalProjects") is not None else plant.get("totalRiesgos")),
        "completedProjects": _to_int(plant.get("proyectosCompletados")),
        "overdueProjects": _to_int(plant.get("proyectosAtrasados")),
        "projectsWithoutPlan": _to_int(plant.get("proyectosSinProyecto")),
        "inTimeProjects": _to_int(plant.get("proyectosEnTiempo")),
        "avgRealProgress": _to_float(plant.get("avanceReal")),
        "avgExpectedProgress": _to_float(plant.get("avancePlan")),
        "avgPlanDifference": _to_float(plant.get("diferenciaVsPlan")),
    }


def _empty_legacy_source_summary() -> dict[str, Any]:
    return {
        "totalSram": 0,
        "validSram": 0,
        "openSram": 0,
        "closedSram": 0,
        "latestReportDate": None,
        "mainProducts": [],
        "mainInstitutions": [],
    }


def _build_new_risk_summary(plant: dict[str, Any]) -> dict[str, Any]:
    return {
        "totalNewRisks": _to_int(plant.get("totalRiesgosNuevos")),
        "criticalNewRisks": _to_int(plant.get("totalRiesgosNuevosCriticos")),
        "majorNewRisks": _to_int(plant.get("totalRiesgosNuevosMayores")),
        "latestNewRiskDate": plant.get("fechaUltimoRiesgoNuevo"),
    }


def _map_project_row(row: dict[str, Any]) -> dict[str, Any]:
    project_type = _first_text(row.get("tipo_de_proyecto_final"), row.get("tipo_de_proyecto"))
    return {
        "riskId": _to_string(row.get("num_riesgo")) or None,
        "riskName": _to_string(row.get("riesgo")) or None,
        "riskCode": _to_string(row.get("riesgo_ordenado")) or None,
        "classification": _to_string(row.get("clasificacion")) or None,
        "unidadNegocio": _to_string(row.get("unidad_negocio")) or None,
        "unidadOperativa": _to_string(row.get("unidad_operativa")) or None,
        "entidadOperativaId": _to_string(row.get("entidad_operativa_id")) or None,
        "entidadOperativaNombre": _to_string(row.get("entidad_operativa_nombre")) or None,
        "plantIdHomologado": _to_string(row.get("plant_id")) or None,
        "plantName": _to_string(row.get("planta")) or None,
        "plantaAlias": _to_string(row.get("planta_alias")) or None,
        "projectType": project_type or "Sin Proyecto",
        "projectClassification": _to_string(row.get("clasificacion_de_proyecto")) or None,
        "riskLevel": _normalize_risk_level(row.get("nivel_de_riesgo")),
        "status": _to_string(row.get("estatus_riesgo")) or None,
        "realProgress": _to_float(row.get("avg_avance_real_ajustado")),
        "expectedProgress": _to_float(row.get("avg_plan_relativo_anio")),
        "planDifference": _to_float(row.get("plan_difference")),
        "totalProjects": _to_int(row.get("total_proyectos")),
        "completedProjects": _to_int(row.get("proyectos_completados")),
        "overdueProjects": _to_int(row.get("proyectos_atrasados")),
        "projectsWithoutPlan": _to_int(row.get("proyectos_sin_proyecto")),
        "inTimeProjects": _to_int(row.get("proyectos_en_tiempo")),
        "targetDate": _serialize_date(row.get("fecha_objetivo_final")),
        "projectName": _to_string(row.get("nombre_proyecto")) or None,
        "productName": None,
    }


def _build_data_notes(projects: list[dict[str, Any]], plant: dict[str, Any]) -> list[str]:
    notes: list[str] = []
    if not _to_int(plant.get("totalRiesgosNuevos")):
        notes.append("Sin riesgos nuevos posteriores al 31/01/2026.")
    if projects and not any(project.get("productName") for project in projects):
        notes.append("Producto de proyecto no disponible en la fuente actual.")
    if not projects:
        notes.append("Sin proyectos asociados en el corte actual.")
    return notes


def _normalize_risk_level(value: Any) -> str | None:
    normalized = _normalize_key(value)
    if normalized == "CRITICO":
        return "Crítico"
    if normalized == "MAYOR":
        return "Mayor"
    if normalized == "MENOR":
        return "Menor"
    return "Sin clasificar" if _to_string(value) else None


def _to_int(value: Any) -> int:
    number = _to_float(value)
    return int(number) if number is not None else 0


def _to_float(value: Any) -> float | None:
    if value is None:
        return None
    if isinstance(value, Decimal):
        return float(value)
    if isinstance(value, (int, float)):
        return float(value)
    text = str(value).strip().replace(",", "")
    if not text:
        return None
    try:
        return float(text)
    except ValueError:
        return None


def _to_string(value: Any, default: str = "") -> str:
    if value is None:
        return default
    if isinstance(value, (date, datetime)):
        return value.isoformat()
    text = _repair_text_encoding(str(value).strip())
    return text if text else default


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


def _first_value(*values: Any) -> Any:
    for value in values:
        if value not in (None, ""):
            return value
    return None


def _first_text(*values: Any) -> str | None:
    value = _first_value(*values)
    return _to_string(value) or None


def _serialize_date(value: Any) -> str | None:
    if isinstance(value, (date, datetime)):
        return value.isoformat()
    text = _to_string(value)
    return text or None


def _parse_date(value: Any) -> date | None:
    if isinstance(value, datetime):
        return value.date()
    if isinstance(value, date):
        return value
    text = _to_string(value)
    if not text:
        return None
    try:
        return datetime.fromisoformat(text[:10]).date()
    except ValueError:
        return None


def _unique(values: list[Any]) -> list[str]:
    seen = set()
    output = []
    for value in values:
        text = _to_string(value)
        key = text.lower()
        if text and key not in seen:
            seen.add(key)
            output.append(text)
    return output


def _normalize_key(value: Any) -> str:
    normalized = unicodedata.normalize("NFKD", _to_string(value, ""))
    ascii_text = normalized.encode("ascii", "ignore").decode("ascii")
    slug = re.sub(r"[^a-zA-Z0-9]+", "_", ascii_text).strip("_").upper()
    return slug
