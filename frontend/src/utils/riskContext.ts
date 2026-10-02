import type {
  ExecutivePlantRiskPoint,
  PlantRiskHistoryCell,
  RegulatoryTriggerEvent,
  RiskProjectSummary,
  RiskRecord,
} from "../types/risk";

export function getRiskProducts(risk: RiskRecord) {
  return uniqueStrings([
    ...(risk.productos_asociados || []),
    risk.producto_asociado || "",
    ...getTriggerProducts(risk.eventos_detonadores || []),
  ]);
}

export function getRiskProjectNames(risk: RiskRecord) {
  return uniqueStrings((risk.proyectos_asociados || []).map((project) => project.projectName));
}

export function getPlantProducts(plant: ExecutivePlantRiskPoint) {
  return uniqueStrings([
    ...(plant.relatedProducts || []),
    ...plant.explainingRisks.map((risk) => risk.productName || ""),
    ...plant.triggerEvents.flatMap((event) => event.products || []),
  ]);
}

export function getPlantProjectNames(plant: ExecutivePlantRiskPoint) {
  return uniqueStrings([
    ...(plant.relatedProjects || []),
    ...plant.explainingRisks.flatMap((risk) => risk.projectNames || []),
    ...plant.triggerEvents.flatMap((event) => event.projectNames || []),
  ]);
}

export function getHistoryProducts(cell: PlantRiskHistoryCell) {
  return uniqueStrings([
    ...(cell.relatedProducts || []),
    ...cell.triggerEvents.flatMap((event) => event.products || []),
  ]);
}

export function getHistoryProjectNames(cell: PlantRiskHistoryCell) {
  return uniqueStrings([
    ...(cell.relatedProjects || []),
    ...cell.triggerEvents.flatMap((event) => event.projectNames || []),
  ]);
}

export function getEventProducts(event: RegulatoryTriggerEvent, fallbackProducts: string[] = []) {
  return uniqueStrings([...(event.productos_asociados || []), event.producto_asociado || "", ...fallbackProducts]);
}

function getTriggerProducts(events: RegulatoryTriggerEvent[]) {
  return uniqueStrings(events.flatMap((event) => [event.producto_asociado || "", ...(event.productos_asociados || [])]));
}

export function formatCompactList(values: string[], limit = 2) {
  const normalized = uniqueStrings(values);
  if (!normalized.length) return "";
  if (normalized.length <= limit) return normalized.join(", ");
  return `${normalized.slice(0, limit).join(", ")} +${normalized.length - limit}`;
}

export function formatProjectProgress(project: RiskProjectSummary) {
  const pieces = [project.projectType, project.status].filter(Boolean);
  if (typeof project.progress === "number") pieces.push(`avance ${Math.round(project.progress * 100)}%`);
  if (typeof project.plan === "number") pieces.push(`plan ${Math.round(project.plan * 100)}%`);
  return pieces.join(" · ");
}

export function uniqueStrings(values: Array<string | null | undefined>) {
  const seen = new Set<string>();
  const uniqueValues: string[] = [];

  values.forEach((value) => {
    const normalized = String(value || "").trim();
    if (!normalized || seen.has(normalized)) return;
    seen.add(normalized);
    uniqueValues.push(normalized);
  });

  return uniqueValues;
}
