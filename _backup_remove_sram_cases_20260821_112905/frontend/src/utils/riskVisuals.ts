import type { RiskRecord } from "../types/risk";

export type RiskTone = "red" | "yellow" | "green" | "gray";
export type RiskTrafficLightState = RiskTone;
export type FocusState = "off" | "on";
export type FocusVisualState = "apagado" | "prendido";

export const RISK_COLORS: Record<RiskTone, string> = {
  red: "#ff4d5a",
  yellow: "#ffcf4a",
  green: "#3ddc84",
  gray: "#8390a3"
};

export function getRiskToneFromLevel(level?: string | null): RiskTone {
  const normalized = normalizeText(level);
  if (normalized === "critico") return "red";
  if (normalized === "mayor") return "yellow";
  if (normalized === "menor") return "green";
  return "gray";
}

export function getRiskColor(level?: string | null) {
  return RISK_COLORS[getRiskToneFromLevel(level)];
}

export function getRiskTrafficLightState(risk: RiskRecord): RiskTrafficLightState {
  const gap = getGapVsPlan(risk);

  if (gap === null) return "gray";

  if (getFocusState(risk) === "off") {
    if (gap >= 0) return "green";
    if (gap > -0.15) return "yellow";
    return "red";
  }

  if (isHighImpactEvent(risk)) return "red";
  if (gap <= -0.15) return "red";
  return "yellow";
}

export function getRiskTrafficLightLabel(stateOrRisk: RiskTrafficLightState | RiskRecord) {
  const state = typeof stateOrRisk === "string" ? stateOrRisk : getRiskTrafficLightState(stateOrRisk);
  if (state === "red") return "Rojo";
  if (state === "yellow") return "Amarillo";
  if (state === "green") return "Verde";
  return "Gris";
}

export function getRiskTrafficLightColor(stateOrRisk: RiskTrafficLightState | RiskRecord) {
  const state = typeof stateOrRisk === "string" ? stateOrRisk : getRiskTrafficLightState(stateOrRisk);
  return RISK_COLORS[state];
}

export function getRiskTrafficLightClass(stateOrRisk: RiskTrafficLightState | RiskRecord) {
  const state = typeof stateOrRisk === "string" ? stateOrRisk : getRiskTrafficLightState(stateOrRisk);
  return getRiskToneClass(state);
}

export function getRiskLevelLabel(level?: string | null) {
  const normalized = normalizeText(level);
  if (normalized === "critico") return "Crítico";
  if (normalized === "mayor") return "Mayor";
  if (normalized === "menor") return "Menor";
  return "Sin clasificar";
}

export function getSemaphoreTone(value?: string | null): RiskTone {
  const normalized = normalizeText(value);
  if (normalized === "rojo") return "red";
  if (normalized === "ambar" || normalized === "amarillo") return "yellow";
  if (normalized === "verde") return "green";
  return "gray";
}

export function getSemaphoreLabel(value?: string | null) {
  const normalized = normalizeText(value);
  if (normalized === "rojo") return "Rojo";
  if (normalized === "ambar" || normalized === "amarillo") return "Amarillo";
  if (normalized === "verde") return "Verde";
  return "Gris";
}

export function getSemaphoreClass(value?: string | null) {
  return getSemaphoreLabel(value).toLowerCase();
}

export function getFocusRawState(risk: RiskRecord) {
  return risk.estado_foco_regulatorio || (risk.foco_regulatorio_activo ? "Prendido" : "Apagado");
}

export function getFocusState(risk: RiskRecord): FocusState {
  if (risk.tiene_foco_regulatorio === true || risk.foco_regulatorio_activo === true) return "on";
  if ((risk.eventos_detonadores_count ?? 0) > 0) return "on";
  if ((risk.eventos_detonadores ?? []).length > 0) return "on";
  if (risk.tipo_evento_principal) return "on";

  const normalized = normalizeText(getFocusRawState(risk));
  if (["encendido", "intermitente", "critico", "prendido", "activo"].includes(normalized)) return "on";

  return "off";
}

export function getFocusVisualState(risk: RiskRecord): FocusVisualState {
  return getFocusState(risk) === "on" ? "prendido" : "apagado";
}

export function getFocusLabel(stateOrRisk: FocusState | RiskRecord) {
  const state = typeof stateOrRisk === "string" ? stateOrRisk : getFocusState(stateOrRisk);
  return state === "on" ? "Riesgo nuevo" : "Sin riesgo nuevo";
}

export function getFocusStateLabel(risk: RiskRecord) {
  return getFocusLabel(risk);
}

export function getFocusStateClass(risk: RiskRecord) {
  return getFocusState(risk);
}

export function getRiskToneClass(tone: RiskTone) {
  return `risk-${tone}`;
}

export function normalizeText(value?: string | null) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

function getGapVsPlan(risk: RiskRecord) {
  const gap = Number(risk.gap_vs_plan);
  return Number.isFinite(gap) ? gap : null;
}

function getEventWeight(risk: RiskRecord) {
  const weight = Number(risk.max_peso_total_evento ?? risk.score_foco_regulatorio ?? 0);
  return Number.isFinite(weight) ? weight : 0;
}

function isHighImpactEvent(risk: RiskRecord) {
  const eventType = normalizeText(risk.tipo_evento_principal);
  return eventType === "ram" || eventType === "sram" || getEventWeight(risk) >= 1;
}
