import type { PlantRiskCategory, PlantRiskInput, PlantRiskState, TriggerEventRule, TriggerEventType } from "../types/risk";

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

export type RiskLevelTone = "green" | "yellow" | "red" | "red-strong" | "gray";

export function riskLevelWeight(value?: string | null) {
  const normalized = normalizeRiskText(value);
  if (!normalized) return 0;
  if (normalized.includes("critico")) return 4;
  if (normalized.includes("alto")) return 3;
  if (normalized.includes("moderado") || normalized.includes("mayor")) return 2;
  if (normalized.includes("bajo") || normalized.includes("menor")) return 1;
  return 0;
}

export function riskLevelTone(value?: string | null): RiskLevelTone {
  const weight = riskLevelWeight(value);
  if (weight >= 4) return "red-strong";
  if (weight === 3) return "red";
  if (weight === 2) return "yellow";
  if (weight === 1) return "green";
  return "gray";
}

export function riskLevelClass(value?: string | null) {
  return `risk-level-${riskLevelTone(value)}`;
}

export function categoryDominantRiskWeight(category?: PlantRiskCategory | null) {
  if (!category) return 0;
  const riskWeights = [...(category.relevantRisks ?? []), ...(category.newRisks ?? [])].map((risk) =>
    riskLevelWeight(risk.riskLevel)
  );
  return Math.max(
    riskLevelWeight(category.dominantRiskLevel),
    riskLevelWeight(category.dominantNewRiskLevel),
    category.criticalRisks > 0 ? 4 : 0,
    category.majorRisks > 0 ? 2 : 0,
    ...riskWeights,
    0
  );
}

export function categoryVisualState(category: PlantRiskCategory): PlantRiskState {
  const dominantWeight = categoryDominantRiskWeight(category);
  const currentState = category.state;

  if (dominantWeight >= 4) return "red_on";
  if (dominantWeight === 3) return currentState === "red_on" ? "red_on" : "red";
  if (dominantWeight === 2 && isPlantFocusOn(currentState)) return "yellow_on";
  if (currentState === "red_on" || currentState === "red" || currentState === "yellow_on" || currentState === "yellow") {
    return currentState;
  }
  if (dominantWeight === 1 && currentState === "gray") return "green";
  return currentState;
}

export function categoryHasAttentionHalo(category: PlantRiskCategory) {
  const visualState = categoryVisualState(category);
  const dominantWeight = categoryDominantRiskWeight(category);
  if (dominantWeight >= 4) return true;
  if (dominantWeight === 3 && (visualState === "red" || visualState === "red_on")) return true;
  if (visualState === "yellow_on" || visualState === "red_on") return true;
  return false;
}

export function categoryHaloState(category: PlantRiskCategory): PlantRiskState {
  const visualState = categoryVisualState(category);
  if (visualState === "red_on" || visualState === "red") return "red_on";
  if (visualState === "yellow_on" || visualState === "yellow") return "yellow_on";
  return "gray";
}

export function isRiskAttentionDriver(riskLevel: string | null | undefined, category?: PlantRiskCategory | null) {
  const weight = riskLevelWeight(riskLevel);
  if (weight >= 3) return true;
  if (!category) return false;
  return categoryHasAttentionHalo(category) && weight > 0 && weight === categoryDominantRiskWeight(category);
}

function normalizeRiskText(value?: string | null) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}
