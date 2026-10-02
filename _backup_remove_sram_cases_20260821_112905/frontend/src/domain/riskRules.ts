import type { PlantRiskInput, PlantRiskState, TriggerEventRule, TriggerEventType } from "../types/risk";

export const PLANT_RISK_COLORS: Record<PlantRiskState, string> = {
  green: "#3ddc84",
  yellow: "#ffcf4a",
  red: "#ff4d5a",
  yellow_on: "#ffcf4a",
  red_on: "#ff4d5a",
  gray: "#8390a3"
};

export const PLANT_RISK_LABELS: Record<PlantRiskState, string> = {
  green: "Verde",
  yellow: "Amarillo",
  red: "Rojo",
  yellow_on: "Amarillo prendido",
  red_on: "Rojo prendido",
  gray: "Sin datos"
};

export const TRIGGER_EVENT_RULES: Record<TriggerEventType, TriggerEventRule> = {
  RIESGO_NUEVO: {
    eventType: "RIESGO_NUEVO",
    businessLabel: "Riesgo nuevo",
    weight: 1,
    severity: "high",
    turnsFocusOn: true,
    canEscalateToRed: true,
    description: "Riesgo nuevo que requiere atencion en la lectura ejecutiva de la planta."
  },
  RAM: {
    eventType: "RAM",
    businessLabel: "RAM",
    weight: 1.2,
    severity: "high",
    turnsFocusOn: true,
    canEscalateToRed: true,
    description: "Reporte de farmacovigilancia que puede requerir revisión de impacto calidad-paciente."
  },
  SRAM: {
    eventType: "SRAM",
    businessLabel: "SRAM",
    weight: 1.7,
    severity: "high",
    turnsFocusOn: true,
    canEscalateToRed: true,
    description: "Señal severa de farmacovigilancia que requiere revisión ejecutiva y evidencia robusta."
  },
  FALSIFICADO: {
    eventType: "FALSIFICADO",
    businessLabel: "Falsificado",
    weight: 1.6,
    severity: "high",
    turnsFocusOn: true,
    canEscalateToRed: true,
    description: "Evento de alta sensibilidad regulatoria y reputacional."
  },
  CCILE: {
    eventType: "CCILE",
    businessLabel: "CCILE",
    weight: 0.8,
    severity: "medium",
    turnsFocusOn: true,
    canEscalateToRed: false,
    description: "Señal institucional que requiere seguimiento y trazabilidad documental."
  },
  QUEJA_CRITICA_CALIDAD: {
    eventType: "QUEJA_CRITICA_CALIDAD",
    businessLabel: "Queja crítica de calidad",
    weight: 1,
    severity: "high",
    turnsFocusOn: true,
    canEscalateToRed: true,
    description: "Queja con potencial impacto GMP/BPF, producto, lote o cumplimiento."
  },
  CASO_CRISIS: {
    eventType: "CASO_CRISIS",
    businessLabel: "Caso de crisis",
    weight: 1.1,
    severity: "high",
    turnsFocusOn: true,
    canEscalateToRed: true,
    description: "Caso activo que eleva la necesidad de coordinación y evidencia."
  },
  DESVIACION_RECURRENTE: {
    eventType: "DESVIACION_RECURRENTE",
    businessLabel: "Desviación recurrente",
    weight: 0.9,
    severity: "medium",
    turnsFocusOn: true,
    canEscalateToRed: false,
    description: "Recurrencia que puede indicar mitigación no efectiva."
  },
  CIERRE_RID_FUERA_TIEMPO: {
    eventType: "CIERRE_RID_FUERA_TIEMPO",
    businessLabel: "Cierre RID fuera de tiempo",
    weight: 0.7,
    severity: "medium",
    turnsFocusOn: true,
    canEscalateToRed: false,
    description: "Seguimiento vencido que requiere cierre documental y plan de recuperación."
  },
  EVENTO_BAJA_PONDERACION: {
    eventType: "EVENTO_BAJA_PONDERACION",
    businessLabel: "Evento de baja ponderación",
    weight: 0.3,
    severity: "low",
    turnsFocusOn: true,
    canEscalateToRed: false,
    description: "Observación activa de menor peso que debe monitorearse."
  },
  NINGUNO: {
    eventType: "NINGUNO",
    businessLabel: "Sin evento detonador",
    weight: 0,
    severity: "low",
    turnsFocusOn: false,
    canEscalateToRed: false,
    description: "No hay evento detonador activo en el corte."
  }
};

export function calculatePlantRiskState(input: PlantRiskInput): PlantRiskState {
  if (!input.hasData) return "gray";

  const hasMajor = input.hasActiveMajorContainmentOrRemediationRisk;
  const hasCritical = input.hasActiveCriticalContainmentOrRemediationRisk;
  const hasNewRisk = Boolean(input.hasNewRisk || (input.totalRiesgosNuevos ?? 0) > 0);
  const hasNewCriticalRisk = Boolean(input.hasNewCriticalRisk || (input.totalRiesgosNuevosCriticos ?? 0) > 0);
  const baseColor = input.baseColor;

  if (hasNewRisk) {
    if (baseColor === "red" || hasCritical || hasNewCriticalRisk) return "red_on";
    return "yellow_on";
  }

  if (baseColor === "green" || baseColor === "yellow" || baseColor === "red" || baseColor === "gray") {
    return baseColor;
  }

  if (!hasMajor && !hasCritical) return "green";
  if (hasCritical) return "red";
  if (hasMajor) return "yellow";

  return "gray";
}

export function isPlantFocusOn(state: PlantRiskState) {
  return state === "yellow_on" || state === "red_on";
}

export function getPlantRiskClass(state: PlantRiskState) {
  return `plant-state-${state.replace("_", "-")}`;
}
