import type {
  BubbleRiskPoint,
  ComplexityBand,
  ExecutivePlantRiskPoint,
  HistoryPoint,
  KpiResponse,
  MarcoSanitario,
  PlantBubbleDetail,
  PlantFocusState,
  PlantPriorityItem,
  PlantRiskCategory,
  PlantRiskHistoryRow,
  PlantRiskState,
  PlantRiskStateLabel,
  PlantSummary,
  RiskRecord
} from "../types/risk";
import { assertNoMockInProd, isProdMode } from "../config/appMode";

const DEFAULT_API_BASE_URL = "http://localhost:8000";
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? import.meta.env.VITE_API_URL ?? DEFAULT_API_BASE_URL;
const EFFECTIVE_API_BASE_URL = resolveApiBaseUrl(API_BASE_URL);

type ApiEnvelope<T> = {
  data?: T;
  items?: T;
  plants?: T;
  rows?: T;
  kpis?: T;
  source?: string;
  mode?: string;
  status?: "success" | "empty" | "pending_real_source" | "error" | string;
  message?: string;
  detail?: string;
};

const STATE_LABELS: Record<PlantRiskState, PlantRiskStateLabel> = {
  green: "Verde",
  yellow: "Amarillo",
  red: "Rojo",
  yellow_on: "Amarillo prendido",
  red_on: "Rojo prendido",
  gray: "Sin datos"
};

const TEXT_REPLACEMENTS: Record<string, string> = {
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
  "validaci�n": "validación"
};

async function getJson<T>(path: string, possibleKeys = ["data", "items", "rows", "plants", "kpis"]): Promise<T> {
  const url = buildApiUrl(path);
  debugApi("request", { path, url });

  let response: Response;
  try {
    response = await fetch(url);
  } catch (error) {
    debugApi("network-error", { path, url, error });
    throw new Error(
      `No fue posible conectar con el backend en ${EFFECTIVE_API_BASE_URL}. Verifica que FastAPI esté levantado y que CORS permita el origen del frontend.`
    );
  }

  if (!response.ok) {
    const detail = await readErrorDetail(response);
    debugApi("http-error", { path, url, status: response.status, detail });
    if (isProdMode) {
      throw new Error(detail || "No fue posible cargar datos reales desde BigQuery.");
    }
    throw new Error(detail || `API error ${response.status}: ${response.statusText}`);
  }

  const payload = (await response.json()) as ApiEnvelope<T> | T;
  debugApi("response", { path, url, payload });

  if (Array.isArray(payload)) {
    return repairPayloadText(payload) as T;
  }

  if (!payload || typeof payload !== "object") {
    throw new Error("La API regresó una respuesta vacía o inválida.");
  }

  const envelope = payload as ApiEnvelope<T>;
  assertNoMockInProd(envelope.source);
  if (isProdMode && path.startsWith("/api/risks") && !envelope.source) {
    throw new Error("La API no declaró fuente de datos para una respuesta productiva.");
  }
  if (envelope.status === "error") {
    throw new Error(envelope.message || envelope.detail || "La API reportó un error al cargar datos.");
  }

  return repairPayloadText(extractPayloadValue<T>(envelope, possibleKeys));
}

async function getArrayJson<T>(path: string, possibleKeys = ["data", "items", "rows", "plants"]): Promise<T[]> {
  const payload = await getJson<unknown>(path, possibleKeys);
  return Array.isArray(payload) ? (payload as T[]) : [];
}

function buildApiUrl(path: string) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${EFFECTIVE_API_BASE_URL}${normalizedPath}`;
}

function resolveApiBaseUrl(configuredUrl: string) {
  const rawUrl = configuredUrl.trim() || DEFAULT_API_BASE_URL;

  try {
    const url = new URL(rawUrl);
    const browserHost = typeof window !== "undefined" ? window.location.hostname : "";
    const configuredLocalhost = isLocalhost(url.hostname);
    const browserIsNetworkHost = browserHost !== "" && !isLocalhost(browserHost);

    if (configuredLocalhost && browserIsNetworkHost) {
      url.hostname = browserHost;
    } else if (url.hostname === "localhost" && url.port === "8000") {
      url.hostname = "127.0.0.1";
    }

    return url.toString().replace(/\/$/, "");
  } catch {
    return rawUrl.replace(/\/$/, "");
  }
}

function isLocalhost(hostname: string) {
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1" || hostname === "[::1]";
}

async function readErrorDetail(response: Response) {
  try {
    const payload = (await response.json()) as ApiEnvelope<unknown>;
    return payload.detail || payload.message || `${response.status} ${response.statusText}`;
  } catch {
    return `${response.status} ${response.statusText}`;
  }
}

function extractPayloadValue<T>(payload: ApiEnvelope<T>, possibleKeys: string[]) {
  for (const key of possibleKeys) {
    if (Object.prototype.hasOwnProperty.call(payload, key)) {
      return payload[key as keyof ApiEnvelope<T>] as T;
    }
  }

  if (payload.status === "pending_real_source" || payload.status === "empty") {
    return [] as T;
  }

  throw new Error("La API no regresó el campo de datos esperado.");
}

function repairPayloadText<T>(value: T): T {
  if (typeof value === "string") return normalizeString(value) as T;
  if (Array.isArray(value)) return value.map((item) => repairPayloadText(item)) as T;
  if (!value || typeof value !== "object") return value;

  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).map(([key, nestedValue]) => [key, repairPayloadText(nestedValue)])
  ) as T;
}

function debugApi(event: string, payload: unknown) {
  if (import.meta.env.DEV) {
    console.debug(`[riskApi] ${event}`, payload);
  }
}

export function getKpis() {
  return getJson<KpiResponse>("/api/risks/kpis");
}

export function getCurrentRisks() {
  return getArrayJson<RiskRecord>("/api/risks/current?limit=5000");
}

export function getBubbleData() {
  return getArrayJson<BubbleRiskPoint>("/api/risks/bubble");
}

export function getExecutiveMap() {
  return getArrayJson<ExecutivePlantRiskPoint>("/api/risks/executive-plant-map").then((rows) =>
    rows.map(normalizeExecutivePlant).filter(isClassifiedExecutivePlant)
  );
}

export function getOperationalMap() {
  return getArrayJson<BubbleRiskPoint>("/api/risks/operational-map");
}

export function getPlantHistory() {
  return getArrayJson<PlantRiskHistoryRow>("/api/risks/plant-history");
}

export function getPlantDetail(plantId: string) {
  return getJson<ExecutivePlantRiskPoint | null>(`/api/risks/plant-detail/${plantId}`).then((plant) =>
    plant ? normalizeExecutivePlant(plant) : null
  );
}

export function getFilterOptions(query = "") {
  const suffix = query ? `?${query.replace(/^\?/, "")}` : "";
  return getJson<Record<string, unknown>>(`/api/risks/filters${suffix}`);
}

export function getPlantBubbleDetail(
  plantId: string,
  unidadNegocio?: string | null,
  unidadOperativa?: string | null,
  entidadOperativaId?: string | null
) {
  const params = new URLSearchParams();
  if (unidadNegocio) params.set("unidad_negocio", unidadNegocio);
  if (unidadOperativa) params.set("unidad_operativa", unidadOperativa);
  if (entidadOperativaId) params.set("entidad_operativa_id", entidadOperativaId);
  const query = params.toString() ? `?${params.toString()}` : "";
  return getJson<PlantBubbleDetail | null>(`/api/risks/plants/${encodeURIComponent(plantId)}/detail${query}`, ["data", "plant"]);
}

export function getPriorityRisks() {
  return getArrayJson<RiskRecord>("/api/risks/priority?limit=10");
}

export function getPlantPriorityRanking() {
  return getArrayJson<PlantPriorityItem>("/api/risks/plant-priority-ranking");
}

export function getStateDistribution() {
  return getArrayJson<{ state: PlantRiskState; stateLabel: PlantRiskStateLabel; count: number; marginTotal?: number }>(
    "/api/risks/state-distribution"
  );
}

export function getByPlant() {
  return getArrayJson<PlantSummary>("/api/risks/by-plant");
}

export function getHistory() {
  return getArrayJson<HistoryPoint>("/api/risks/history");
}

export function normalizeRiskState(value: unknown): PlantRiskState {
  const normalized = normalizeString(value).toLowerCase().replace(/\s+/g, "_").replace(/-/g, "_");
  const aliases: Record<string, PlantRiskState> = {
    verde: "green",
    amarillo: "yellow",
    rojo: "red",
    amarillo_prendido: "yellow_on",
    rojo_prendido: "red_on",
    gris: "gray",
    sin_datos: "gray",
    green: "green",
    yellow: "yellow",
    red: "red",
    yellow_on: "yellow_on",
    red_on: "red_on",
    gray: "gray"
  };

  return aliases[normalized] ?? "gray";
}

export function getStateLabel(state: PlantRiskState): PlantRiskStateLabel {
  return STATE_LABELS[state];
}

export function normalizeBoolean(value: unknown, fallback = false) {
  if (value === null || value === undefined) return fallback;
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value !== 0;
  const text = String(value).trim().toLowerCase();
  if (["true", "1", "si", "sí", "yes", "on", "prendido"].includes(text)) return true;
  if (["false", "0", "no", "off", "apagado"].includes(text)) return false;
  return fallback;
}

export function normalizeNumber(value: unknown, fallback: number | null = 0) {
  if (value === null || value === undefined || value === "") return fallback;
  const numberValue = Number(String(value).replace(/,/g, ""));
  return Number.isFinite(numberValue) ? numberValue : fallback;
}

export function normalizeString(value: unknown, fallback = "") {
  if (value === null || value === undefined) return fallback;
  const text = repairTextEncoding(String(value).trim());
  return text || fallback;
}

function repairTextEncoding(value: string) {
  let repaired = value;
  if (/[\u00c3\u00c2\u00e2\ufffd]/.test(repaired)) {
    try {
      const candidate = decodeURIComponent(
        Array.from(repaired, (char) => `%${char.charCodeAt(0).toString(16).padStart(2, "0")}`).join("")
      );
      if (encodingNoiseScore(candidate) < encodingNoiseScore(repaired)) {
        repaired = candidate;
      }
    } catch {
      // Best-effort cleanup only; keep the original text if decoding is not safe.
    }
  }

  Object.entries(TEXT_REPLACEMENTS).forEach(([bad, good]) => {
    repaired = repaired.replace(new RegExp(escapeRegExp(bad), "gi"), (match) => matchCase(good, match));
  });
  return repaired;
}

function encodingNoiseScore(value: string) {
  const markerMatches = value.match(/\u00c3|\u00c2|\u00e2|\ufffd|\?\?/g);
  return markerMatches?.length ?? 0;
}

function matchCase(replacement: string, original: string) {
  if (original === original.toUpperCase()) return replacement.toUpperCase();
  if (original[0] === original[0]?.toUpperCase()) return replacement[0].toUpperCase() + replacement.slice(1);
  return replacement;
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeText(value: unknown) {
  return normalizeString(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function normalizeExecutivePlant(raw: ExecutivePlantRiskPoint): ExecutivePlantRiskPoint {
  const state = normalizeRiskState(raw.calculatedState ?? raw.state);
  const focusOn = normalizeBoolean(
    raw.focusOn ?? raw.focusState === "on",
    state === "yellow_on" || state === "red_on"
  );
  const focusState: PlantFocusState = focusOn || state === "yellow_on" || state === "red_on" ? "on" : "off";
  const marcoSanitario = normalizeMarco(raw.marcoSanitario);
  const complexityBand = normalizeComplexity(raw.complexityBand);
  const monthlyMargin = normalizeNumber(raw.monthlyMargin ?? raw.margenMensual, null);
  const revenueSize = normalizeNumber(raw.revenueSize, normalizeNumber(raw.bubbleSize, 28)) ?? 28;
  const riskCategories = normalizeRiskCategories(raw.riskCategories ?? raw.categoriasRiesgo);
  const regulatoryCategory = riskCategories.find((category) => normalizeText(category.classification) === "regulatorio");

  return {
    ...raw,
    plantId: normalizeString(raw.plantId, slugify(raw.plantName)),
    plantName: normalizeString(raw.plantName, "Sin planta"),
    unidadNegocio: normalizeString(raw.unidadNegocio, "") || null,
    licenciaSanitaria: normalizeString(raw.licenciaSanitaria, "") || null,
    establecimiento: normalizeString(raw.establecimiento, "") || null,
    licenciaEstablecimiento: normalizeString(raw.licenciaEstablecimiento, "") || null,
    unidadOperativa: normalizeString(raw.unidadOperativa, "") || null,
    entidadOperativaId: normalizeString(raw.entidadOperativaId, raw.plantId) || raw.plantId,
    entidadOperativaNombre: normalizeString(raw.entidadOperativaNombre, raw.plantName) || raw.plantName,
    tipoEntidadOperativa: normalizeString(raw.tipoEntidadOperativa, "") || null,
    plantIdHomologado: normalizeString(raw.plantIdHomologado, raw.plantId) || raw.plantId,
    plantaHomologada: normalizeString(raw.plantaHomologada, raw.plantName) || raw.plantName,
    sinPosicionMapa: normalizeBoolean(raw.sinPosicionMapa, false),
    month: normalizeString(raw.month, "Sin corte"),
    year: normalizeNumber(raw.year, 2026) ?? 2026,
    hasData: normalizeBoolean(raw.hasData, state !== "gray"),
    marcoSanitario,
    complexityBand,
    x: normalizeNumber(raw.x, 3) ?? 3,
    y: normalizeNumber(raw.y, marcoSanitario === "Internacional" ? 2 : 1) ?? 1,
    bubbleSize: normalizeNumber(raw.bubbleSize, revenueSize) ?? revenueSize,
    revenueSize,
    margenMensual: monthlyMargin,
    monthlyMargin,
    calculatedState: state,
    calculatedStateLabel: getStateLabel(state),
    state,
    stateLabel: getStateLabel(state),
    focusOn,
    focusState,
    focusLabel: focusState === "on" ? "Atención prioritaria" : "Sin atención prioritaria",
    baseColor: raw.baseColor ? normalizeBaseColor(raw.baseColor) : null,
    eventColor: raw.eventColor === "red_on" ? "red_on" : raw.eventColor === "yellow_on" ? "yellow_on" : null,
    totalSram: 0,
    totalSramValidas: 0,
    totalRiesgosNuevos: normalizeNumber(raw.totalRiesgosNuevos, 0) ?? 0,
    totalRiesgosNuevosCriticos: normalizeNumber(raw.totalRiesgosNuevosCriticos, 0) ?? 0,
    totalRiesgosNuevosMayores: normalizeNumber(raw.totalRiesgosNuevosMayores, 0) ?? 0,
    totalRiesgosNuevosMenores: normalizeNumber(raw.totalRiesgosNuevosMenores, 0) ?? 0,
    totalRiesgosNuevosSinNivel: normalizeNumber(raw.totalRiesgosNuevosSinNivel, 0) ?? 0,
    nivelRiesgoNuevoDominante: normalizeString(raw.nivelRiesgoNuevoDominante, "") || null,
    fechaUltimoRiesgoNuevo: normalizeString(raw.fechaUltimoRiesgoNuevo, "") || null,
    riesgosNuevosRelevantes: normalizeNewRiskRows(raw.riesgosNuevosRelevantes),
    riskCategories,
    categoriasRiesgo: riskCategories,
    establishmentState: riskCategories.find((category) => normalizeText(category.classification) === "establecimiento")?.state ?? "gray",
    productState: riskCategories.find((category) => normalizeText(category.classification) === "producto")?.state ?? "gray",
    regulatoryState: riskCategories.find((category) => normalizeText(category.classification) === "regulatorio")?.state ?? "gray",
    establishmentRisks: riskCategories.find((category) => normalizeText(category.classification) === "establecimiento")?.relevantRisks ?? [],
    productRisks: riskCategories.find((category) => normalizeText(category.classification) === "producto")?.relevantRisks ?? [],
    regulatoryRisksPending: Boolean(regulatoryCategory?.pendingSource),
    totalProjects: normalizeNumber(raw.totalProjects, raw.totalRiesgos ?? 0) ?? 0,
    activeMajorRiskCount: normalizeNumber(raw.activeMajorRiskCount ?? raw.riesgosMayores, 0) ?? 0,
    activeCriticalRiskCount: normalizeNumber(raw.activeCriticalRiskCount ?? raw.riesgosCriticos, 0) ?? 0,
    containmentRiskCount: normalizeNumber(raw.containmentRiskCount, 0) ?? 0,
    remediationRiskCount: normalizeNumber(raw.remediationRiskCount, 0) ?? 0,
    hasActiveMajorContainmentOrRemediationRisk: normalizeBoolean(
      raw.hasActiveMajorContainmentOrRemediationRisk,
      (raw.activeMajorRiskCount ?? raw.riesgosMayores ?? 0) > 0
    ),
    hasActiveCriticalContainmentOrRemediationRisk: normalizeBoolean(
      raw.hasActiveCriticalContainmentOrRemediationRisk,
      (raw.activeCriticalRiskCount ?? raw.riesgosCriticos ?? 0) > 0
    ),
    hasActiveCrisisCase: normalizeBoolean(raw.hasActiveCrisisCase, false),
    hasHighCrisisCase: normalizeBoolean(raw.hasHighCrisisCase, false),
    activeCrisisCaseCount: normalizeNumber(raw.activeCrisisCaseCount, 0) ?? 0,
    hasActiveComplaint: normalizeBoolean(raw.hasActiveComplaint, false),
    hasSRAM: false,
    hasNewRisk: normalizeBoolean(raw.hasNewRisk, (raw.totalRiesgosNuevos ?? 0) > 0),
    hasNewCriticalRisk: normalizeBoolean(raw.hasNewCriticalRisk, (raw.totalRiesgosNuevosCriticos ?? 0) > 0),
    hasRAM: false,
    hasFalsificado: normalizeBoolean(raw.hasFalsificado, false),
    hasCCILE: normalizeBoolean(raw.hasCCILE, false),
    hasActiveTriggerEvent: normalizeBoolean(raw.hasActiveTriggerEvent, focusState === "on"),
    maxTriggerWeight: normalizeNumber(raw.maxTriggerWeight, focusState === "on" ? 1.7 : 0) ?? 0,
    triggerEventCount: normalizeNumber(raw.triggerEventCount ?? raw.totalRiesgosNuevos, 0) ?? 0,
    triggerEventTypes: Array.isArray(raw.triggerEventTypes) ? raw.triggerEventTypes : [],
    triggerEvents: Array.isArray(raw.triggerEvents) ? raw.triggerEvents : [],
    relatedProducts: Array.isArray(raw.relatedProducts) ? raw.relatedProducts : [],
    relatedProjects: Array.isArray(raw.relatedProjects) ? raw.relatedProjects : [],
    proyectosCompletados: normalizeNumber(raw.proyectosCompletados, 0) ?? 0,
    proyectosEnTiempo: normalizeNumber(raw.proyectosEnTiempo, 0) ?? 0,
    riesgosSinNivel: normalizeNumber(raw.riesgosSinNivel, 0) ?? 0,
    nivelRiesgoDominante: normalizeString(raw.nivelRiesgoDominante, "") || null,
    reasonSummary: normalizeString(raw.reasonSummary ?? raw.motivoColorFinal ?? raw.motivoColor, "Sin explicación disponible."),
    actionSuggestion: normalizeString(
      raw.actionSuggestion ?? raw.accionSugerida,
      "Sin acción sugerida disponible en la fuente real."
    ),
    motivoColor: normalizeString(raw.motivoColor ?? raw.motivoColorFinal ?? raw.reasonSummary, "Sin explicación disponible."),
    accionSugerida: normalizeString(
      raw.accionSugerida ?? raw.actionSuggestion,
      "Sin acción sugerida disponible en la fuente real."
    ),
    explainingRisks: Array.isArray(raw.explainingRisks) ? raw.explainingRisks : [],
    displayOrder: normalizeNumber(raw.displayOrder, 999) ?? 999,
    isActive: normalizeBoolean(raw.isActive, true)
  };
}

function normalizeNewRiskRows(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.map((item) => {
    const risk = item && typeof item === "object" ? (item as Record<string, unknown>) : {};
    return {
    riskName: normalizeString(risk?.riskName ?? risk?.riesgo, "") || null,
    riskCode: normalizeString(risk?.riskCode ?? risk?.riesgo_ordenado, "") || null,
    riskLevel: normalizeString(risk?.riskLevel ?? risk?.nivel_de_riesgo, "Sin clasificar"),
    projectType: normalizeString(risk?.projectType ?? risk?.tipo_de_proyecto, "") || null,
    projectClassification: normalizeString(risk?.projectClassification ?? risk?.clasificacion_de_proyecto, "") || null,
    projectNames: Array.isArray(risk?.projectNames)
      ? risk.projectNames.map((item) => normalizeString(item)).filter(Boolean)
      : [],
    status: normalizeString(risk?.status ?? risk?.estatus_riesgo, "") || null,
    startDate: normalizeString(risk?.startDate ?? risk?.fecha_inicio_riesgo_date, "") || null,
    realProgress: normalizeNumber(risk?.realProgress ?? risk?.avance_real, null),
    expectedProgress: normalizeNumber(risk?.expectedProgress ?? risk?.plan_esperado, null),
    overdueProjects: normalizeNumber(risk?.overdueProjects ?? risk?.proyectos_atrasados, 0),
    projectsWithoutPlan: normalizeNumber(risk?.projectsWithoutPlan ?? risk?.proyectos_sin_proyecto, 0)
    };
  });
}

function normalizeRiskCategories(value: unknown): PlantRiskCategory[] {
  const rows = Array.isArray(value) ? value : [];
  const normalized = rows.map((item) => {
    const category = item && typeof item === "object" ? (item as Record<string, unknown>) : {};
    const classification = normalizeString(category.classification ?? category.clasificacion, "Sin clasificación");
    const state = normalizeRiskState(category.state ?? category.estado_final);
    const focusOn = normalizeBoolean(category.focusOn ?? category.foco_prendido, state === "yellow_on" || state === "red_on");
    const totalRisks = normalizeNumber(category.totalRisks ?? category.total_riesgos, 0) ?? 0;
    const reasonText = normalizeText(
      `${category.pendingMessage ?? ""} ${category.eventReason ?? category.motivo_evento ?? ""} ${category.reasonSummary ?? category.motivo_color_final ?? ""} ${category.actionSuggestion ?? category.accion_sugerida ?? ""}`
    );
    const pendingSource = normalizeBoolean(
      category.pendingSource,
      normalizeText(classification) === "regulatorio" &&
        totalRisks === 0 &&
        (reasonText.includes("pendiente") || reasonText.includes("temporalmente"))
    );

    return {
      classification,
      clasificacion: classification,
      state,
      stateLabel: getStateLabel(state),
      baseColor: category.baseColor ? normalizeBaseColor(category.baseColor) : normalizeBaseColor(category.base_color),
      focusOn,
      eventColor:
        category.eventColor === "red_on" || category.evento_color === "red_on"
          ? "red_on"
          : category.eventColor === "yellow_on" || category.evento_color === "yellow_on"
            ? "yellow_on"
            : null,
      totalRisks,
      criticalRisks: normalizeNumber(category.criticalRisks ?? category.riesgos_criticos, 0) ?? 0,
      majorRisks: normalizeNumber(category.majorRisks ?? category.riesgos_mayores, 0) ?? 0,
      minorRisks: normalizeNumber(category.minorRisks ?? category.riesgos_menores, 0) ?? 0,
      unleveledRisks: normalizeNumber(category.unleveledRisks ?? category.riesgos_sin_nivel, 0) ?? 0,
      dominantRiskLevel: normalizeString(category.dominantRiskLevel ?? category.nivel_riesgo_dominante, "") || null,
      totalProjects: normalizeNumber(category.totalProjects ?? category.total_proyectos, 0) ?? 0,
      overdueProjects: normalizeNumber(category.overdueProjects ?? category.proyectos_atrasados, 0) ?? 0,
      projectsWithoutPlan: normalizeNumber(category.projectsWithoutPlan ?? category.proyectos_sin_proyecto, 0) ?? 0,
      realProgress: normalizeNumber(category.realProgress ?? category.avance_real, null),
      expectedProgress: normalizeNumber(category.expectedProgress ?? category.avance_plan, null),
      planDifference: normalizeNumber(category.planDifference ?? category.diferencia_vs_plan, null),
      totalNewRisks: normalizeNumber(category.totalNewRisks ?? category.total_riesgos_nuevos, 0) ?? 0,
      criticalNewRisks: normalizeNumber(category.criticalNewRisks ?? category.total_riesgos_nuevos_criticos, 0) ?? 0,
      majorNewRisks: normalizeNumber(category.majorNewRisks ?? category.total_riesgos_nuevos_mayores, 0) ?? 0,
      minorNewRisks: normalizeNumber(category.minorNewRisks ?? category.total_riesgos_nuevos_menores, 0) ?? 0,
      unleveledNewRisks: normalizeNumber(category.unleveledNewRisks ?? category.total_riesgos_nuevos_sin_nivel, 0) ?? 0,
      dominantNewRiskLevel: normalizeString(category.dominantNewRiskLevel ?? category.nivel_riesgo_nuevo_dominante, "") || null,
      latestNewRiskDate: normalizeString(category.latestNewRiskDate ?? category.fecha_ultimo_riesgo_nuevo, "") || null,
      eventReason: normalizeString(category.eventReason ?? category.motivo_evento, "") || null,
      reasonSummary: normalizeString(category.reasonSummary ?? category.motivo_color_final, "") || null,
      actionSuggestion: normalizeString(category.actionSuggestion ?? category.accion_sugerida, "") || null,
      relevantRisks: normalizeNewRiskRows(category.relevantRisks ?? category.riesgos_relevantes),
      newRisks: normalizeNewRiskRows(category.newRisks ?? category.riesgos_nuevos_relevantes),
      projects: [],
      pendingSource,
      pendingMessage: normalizeString(category.pendingMessage, "") || null
    } satisfies PlantRiskCategory;
  });

  const byClassification = new Map(normalized.map((category) => [normalizeText(category.classification), category]));
  return ["Establecimiento", "Producto", "Regulatorio"].map((classification) => {
    const key = normalizeText(classification);
    return byClassification.get(key) ?? buildEmptyRiskCategory(classification);
  });
}

function buildEmptyRiskCategory(classification: string): PlantRiskCategory {
  return {
    classification,
    clasificacion: classification,
    state: "gray",
    stateLabel: "Sin datos",
    baseColor: "gray",
    focusOn: false,
    eventColor: null,
    totalRisks: 0,
    criticalRisks: 0,
    majorRisks: 0,
    minorRisks: 0,
    unleveledRisks: 0,
    dominantRiskLevel: "Sin clasificar",
    totalProjects: 0,
    overdueProjects: 0,
    projectsWithoutPlan: 0,
    realProgress: null,
    expectedProgress: null,
    planDifference: null,
    totalNewRisks: 0,
    criticalNewRisks: 0,
    majorNewRisks: 0,
    minorNewRisks: 0,
    unleveledNewRisks: 0,
    dominantNewRiskLevel: null,
    latestNewRiskDate: null,
    eventReason: "Sin datos visibles para la categoría.",
    reasonSummary: "Sin datos visibles para la categoría.",
    actionSuggestion: "Validar disponibilidad de datos.",
    relevantRisks: [],
    newRisks: [],
    projects: [],
    pendingSource: false,
    pendingMessage: null
  };
}

function isClassifiedExecutivePlant(plant: ExecutivePlantRiskPoint) {
  return plant.marcoSanitario !== "Sin clasificar";
}

function normalizeMarco(value: unknown): MarcoSanitario {
  const text = normalizeString(value);
  if (text === "Nacional" || text === "Internacional") return text;
  return "Sin clasificar";
}

function normalizeComplexity(value: unknown): ComplexityBand {
  const text = normalizeString(value);
  if (text === "Baja" || text === "Media" || text === "Alta") return text;
  return "Sin clasificar";
}

function normalizeBaseColor(value: unknown): "green" | "yellow" | "red" | "gray" {
  const state = normalizeRiskState(value);
  if (state === "yellow_on") return "yellow";
  if (state === "red_on") return "red";
  return state;
}

function slugify(value: unknown) {
  return normalizeString(value, "sin-planta")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();
}


export function buildQueryString(filters: any) {
  if (!filters) return "";
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value && typeof value === 'string' && key !== 'quickFilters') {
      params.append(key, value);
    }
  }
  const str = params.toString();
  return str ? "?" + str : "";
}

export async function getN2Proyectos(filters?: any) {
  const query = buildQueryString(filters);
  return getArrayJson<any>(`/api/risks/n2-proyectos${query}`);
}

export function getCostoCalidad(planta: string) {
  return getJson<any>(`/api/risks/costo-calidad?planta=${encodeURIComponent(planta)}`);
}

export function getN1GeneralMap() {
  return getArrayJson<any>('/api/risks/n1-general-map');
}
