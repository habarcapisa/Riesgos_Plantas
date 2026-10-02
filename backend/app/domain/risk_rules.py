from typing import Literal, TypedDict


PlantRiskState = Literal["green", "yellow", "red", "yellow_on", "red_on", "gray"]
TriggerSeverity = Literal["low", "medium", "high"]


class TriggerEventRule(TypedDict):
    event_type: str
    business_label: str
    weight: float
    severity: TriggerSeverity
    turns_focus_on: bool
    can_escalate_to_red: bool
    description: str


TRIGGER_EVENT_RULES: dict[str, TriggerEventRule] = {
    "RIESGO_NUEVO": {
        "event_type": "RIESGO_NUEVO",
        "business_label": "Riesgo nuevo",
        "weight": 1.0,
        "severity": "high",
        "turns_focus_on": True,
        "can_escalate_to_red": True,
        "description": "Riesgo con fecha de inicio posterior al 31/01/2026 que activa la senal visual de la planta.",
    },
    "RAM": {
        "event_type": "RAM",
        "business_label": "RAM",
        "weight": 1.2,
        "severity": "high",
        "turns_focus_on": True,
        "can_escalate_to_red": True,
        "description": "Reporte de farmacovigilancia que puede requerir revisión de impacto calidad-paciente.",
    },
    "SRAM": {
        "event_type": "SRAM",
        "business_label": "SRAM",
        "weight": 1.7,
        "severity": "high",
        "turns_focus_on": True,
        "can_escalate_to_red": True,
        "description": "Señal severa de farmacovigilancia que requiere revisión ejecutiva y evidencia robusta.",
    },
    "FALSIFICADO": {
        "event_type": "FALSIFICADO",
        "business_label": "Falsificado",
        "weight": 1.6,
        "severity": "high",
        "turns_focus_on": True,
        "can_escalate_to_red": True,
        "description": "Evento de alta sensibilidad regulatoria y reputacional.",
    },
    "CCILE": {
        "event_type": "CCILE",
        "business_label": "CCILE",
        "weight": 0.8,
        "severity": "medium",
        "turns_focus_on": True,
        "can_escalate_to_red": False,
        "description": "Señal institucional que requiere seguimiento y trazabilidad documental.",
    },
    "QUEJA_CRITICA_CALIDAD": {
        "event_type": "QUEJA_CRITICA_CALIDAD",
        "business_label": "Queja crítica de calidad",
        "weight": 1.0,
        "severity": "high",
        "turns_focus_on": True,
        "can_escalate_to_red": True,
        "description": "Queja con potencial impacto GMP/BPF, producto, lote o cumplimiento.",
    },
    "CASO_CRISIS": {
        "event_type": "CASO_CRISIS",
        "business_label": "Caso de crisis",
        "weight": 1.1,
        "severity": "high",
        "turns_focus_on": True,
        "can_escalate_to_red": True,
        "description": "Caso activo que eleva la necesidad de coordinación y evidencia.",
    },
    "DESVIACION_RECURRENTE": {
        "event_type": "DESVIACION_RECURRENTE",
        "business_label": "Desviación recurrente",
        "weight": 0.9,
        "severity": "medium",
        "turns_focus_on": True,
        "can_escalate_to_red": False,
        "description": "Recurrencia que puede indicar mitigación no efectiva.",
    },
    "CIERRE_RID_FUERA_TIEMPO": {
        "event_type": "CIERRE_RID_FUERA_TIEMPO",
        "business_label": "Cierre RID fuera de tiempo",
        "weight": 0.7,
        "severity": "medium",
        "turns_focus_on": True,
        "can_escalate_to_red": False,
        "description": "Seguimiento vencido que requiere cierre documental y plan de recuperación.",
    },
    "EVENTO_BAJA_PONDERACION": {
        "event_type": "EVENTO_BAJA_PONDERACION",
        "business_label": "Evento de baja ponderación",
        "weight": 0.3,
        "severity": "low",
        "turns_focus_on": True,
        "can_escalate_to_red": False,
        "description": "Observación activa de menor peso que debe monitorearse.",
    },
    "NINGUNO": {
        "event_type": "NINGUNO",
        "business_label": "Sin evento detonador",
        "weight": 0,
        "severity": "low",
        "turns_focus_on": False,
        "can_escalate_to_red": False,
        "description": "No hay evento detonador activo en el corte.",
    },
}


STATE_LABELS: dict[PlantRiskState, str] = {
    "green": "Verde",
    "yellow": "Amarillo",
    "red": "Rojo",
    "yellow_on": "Amarillo prendido",
    "red_on": "Rojo prendido",
    "gray": "Sin datos",
}


def calculate_plant_risk_state(input_data: dict) -> PlantRiskState:
    if not input_data.get("hasData", True):
        return "gray"

    has_major = bool(input_data.get("hasActiveMajorContainmentOrRemediationRisk"))
    has_critical = bool(input_data.get("hasActiveCriticalContainmentOrRemediationRisk"))
    base_color = str(input_data.get("baseColor") or "").strip().lower()
    total_new_risks = int(input_data.get("totalRiesgosNuevos") or input_data.get("totalNewRisks") or 0)
    total_new_critical_risks = int(
        input_data.get("totalRiesgosNuevosCriticos") or input_data.get("totalNewCriticalRisks") or 0
    )
    has_new_risk = bool(input_data.get("hasNewRisk") or total_new_risks > 0)
    has_new_critical_risk = bool(input_data.get("hasNewCriticalRisk") or total_new_critical_risks > 0)

    if has_new_risk:
        if base_color == "red" or has_critical or has_new_critical_risk:
            return "red_on"
        return "yellow_on"

    if base_color in {"green", "yellow", "red", "gray"}:
        return base_color

    if not has_major and not has_critical:
        return "green"
    if has_critical:
        return "red"
    if has_major:
        return "yellow"

    return "gray"


def get_state_label(state: PlantRiskState) -> str:
    return STATE_LABELS[state]


def is_focus_on(state: PlantRiskState) -> bool:
    return state in {"yellow_on", "red_on"}
