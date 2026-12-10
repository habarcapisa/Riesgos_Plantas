import ReactECharts from "echarts-for-react";
import {
  PLANT_RISK_COLORS,
  categoryHaloState,
  categoryHasAttentionHalo,
  categoryVisualState,
  isPlantFocusOn,
  isRiskAttentionDriver,
  riskLevelClass
} from "../../domain/riskRules";
import type { ExecutivePlantRiskPoint, PlantBubbleDetail, PlantRiskCategory, PlantRiskState } from "../../types/risk";
import { formatCompactList, getPlantProducts, getPlantProjectNames } from "../../utils/riskContext";

const X_MIN = 0.55;
const X_MAX = 4.05;
const Y_MIN = 0.42;
const Y_MAX = 2.48;
const LOW_MAX = 1.65;
const MEDIUM_MAX = 2.85;
const ROW_SEPARATOR = 1.5;
const CATEGORY_ORDER = ["establecimiento", "producto", "regulatorio"] as const;

interface Props {
  data: ExecutivePlantRiskPoint[];
  selectedPlantId?: string | null;
  plantDetails?: Record<string, PlantBubbleDetail | undefined>;
  loadingDetailByPlantId?: Record<string, boolean | undefined>;
  onSelectPlant?: (plant: ExecutivePlantRiskPoint) => void;
  onHoverPlant?: (plant: ExecutivePlantRiskPoint) => void;
}

export function ExecutivePlantBubbleMap({
  data,
  selectedPlantId,
  plantDetails = {},
  loadingDetailByPlantId = {},
  onSelectPlant,
  onHoverPlant
}: Props) {
  const activePlants = data.filter((plant) => plant.focusOn || isPlantFocusOn(plant.calculatedState));
  const categoryPoints = buildCategoryLayerPoints(data);
  const activeCategoryPoints = categoryPoints.filter((point) => categoryHasAttentionHalo(point.category));

  const option = {
    backgroundColor: "transparent",
    grid: {
      top: 34,
      right: 28,
      bottom: 74,
      left: 86
    },
    tooltip: {
      show: false, // Deshabilitado a petición del usuario
      /* trigger: "item",
      appendToBody: true,
      renderMode: "html",
      backgroundColor: "rgba(8, 13, 20, 0.97)",
      borderColor: "rgba(70,198,248,0.34)",
      borderWidth: 1,
      confine: false,
      enterable: true,
      padding: 12,
      textStyle: {
        color: "#f5f7fb",
        fontFamily: "Inter, Segoe UI, Arial, sans-serif",
        fontSize: 12
      },
      extraCssText:
        "z-index: 13000; max-width: min(390px, calc(100vw - 32px)); white-space: normal; overflow-wrap: anywhere; word-break: normal; line-height: 1.42; border-radius: 14px; box-shadow: 0 16px 42px rgba(0,0,0,.42);",
      formatter: (params: any) => {
        const plant = params.data.raw as ExecutivePlantRiskPoint;
        const category = params.data.category as PlantRiskCategory | undefined;
        if (category) return formatCategoryTooltip(plant, category);
        return formatPlantTooltip(plant, plantDetails[plant.plantId], Boolean(loadingDetailByPlantId[plant.plantId]));
      } */
    },
    xAxis: {
      min: X_MIN,
      max: X_MAX,
      axisLabel: { show: false },
      axisLine: { lineStyle: { color: "rgba(255,255,255,0.15)" } },
      axisTick: { show: false },
      splitLine: { show: false }
    },
    yAxis: {
      min: Y_MIN,
      max: Y_MAX,
      interval: 0.5,
      axisLabel: { show: false },
      axisLine: { lineStyle: { color: "rgba(255,255,255,0.15)" } },
      axisTick: { show: false },
      splitLine: { show: false }
    },
    series: [
      makeRowBandSeries(),
      makeComplexityBandSeries(),
      makeGuideLineSeries(),
      makeAttentionGlowSeries("Riesgo nuevo", activePlants),
      makeCategoryRipple("Riesgo nuevo por capa", activeCategoryPoints),
      makeOrbitalRingSeries("Regulatorio", categoryPoints.filter((point) => point.layer === "regulatorio"), selectedPlantId),
      makeOrbitalRingSeries("Producto", categoryPoints.filter((point) => point.layer === "producto"), selectedPlantId),
      makeEstablishmentCoreSeries(data, selectedPlantId)
    ]
  };

  const onEvents = {
    click: (params: any) => {
      if (params?.data?.raw) onSelectPlant?.(params.data.raw);
    },
    mouseover: (params: any) => {
      if (params?.data?.raw) onHoverPlant?.(params.data.raw);
    }
  };

  return (
    <div className="responsive-chart executive-plant-map-chart">
      <div className="map-orbital-note">
        <span>Centro: Establecimiento</span>
        <span>Anillo 1: Producto</span>
        <span>Anillo 2: Regulatorio</span>
      </div>
      
      <div className="map-external-axes">
        <div className="axis-y-labels">
          <span className="label-y label-intl">Internacional</span>
          <span className="label-y label-nat">Nacional</span>
        </div>
        <div className="axis-x-labels">
          <span className="label-x">Baja</span>
          <span className="label-x">Media</span>
          <span className="label-x">Alta</span>
        </div>
      </div>
      <ReactECharts option={option} onEvents={onEvents} style={{ height: "100%", width: "100%" }} />
    </div>
  );
}

type CategoryLayer = (typeof CATEGORY_ORDER)[number];

type CategoryPoint = {
  plant: ExecutivePlantRiskPoint;
  category: PlantRiskCategory;
  layer: CategoryLayer;
};

function buildCategoryLayerPoints(data: ExecutivePlantRiskPoint[]): CategoryPoint[] {
  return data.flatMap((plant) =>
    CATEGORY_ORDER.map((layer) => ({
      plant,
      category: getCategoryByLayer(plant, layer),
      layer
    }))
  );
}

function makeEstablishmentCoreSeries(data: ExecutivePlantRiskPoint[], selectedPlantId?: string | null) {
  return {
    name: "Establecimiento",
    type: "scatter",
    z: 8,
    symbolSize: (value: any) => coreSizeFromRevenue(value[2]),
    label: {
      show: true,
      formatter: (params: any) => params.data.raw.plantName,
      position: "bottom",
      color: "#f5f7fb",
      fontWeight: 850,
      fontSize: 11,
      textShadowBlur: 8,
      textShadowColor: "rgba(0,0,0,.72)"
    },
    labelLayout: { hideOverlap: true },
    emphasis: {
      focus: "self",
      label: { show: true, fontSize: 12 }
    },
    data: data.map((plant) => {
      const category = getCategoryByLayer(plant, "establecimiento");
      const color = PLANT_RISK_COLORS[category.state];
      const isSelected = plant.plantId === selectedPlantId;
      const attention = isPlantFocusOn(plant.calculatedState);
      return {
        value: [plant.x, plant.y, plant.revenueSize],
        raw: plant,
        itemStyle: {
          color,
          opacity: category.state === "gray" ? 0.62 : 0.94,
          borderColor: isSelected ? "#ffffff" : rgbaFromHex(color, attention ? 0.96 : 0.58),
          borderWidth: isSelected ? 3.8 : attention ? 3.1 : 1.4,
          shadowBlur: isSelected ? 28 : attention ? 24 : 5,
          shadowColor: isSelected || attention ? rgbaFromHex(color, 0.66) : "rgba(0,0,0,.22)"
        }
      };
    })
  };
}

function makeOrbitalRingSeries(name: string, points: CategoryPoint[], selectedPlantId?: string | null) {
  return {
    name,
    type: "scatter",
    z: name === "Regulatorio" ? 4 : 5,
    symbol: "circle",
    symbolSize: (value: any) => layerSizeFromRevenue(value[2], normalizeCategoryKey(name)),
    label: { show: false },
    emphasis: {
      focus: "self",
      scale: 1.06
    },
    data: points.map((point) => {
      const visualState = categoryVisualState(point.category);
      const hasHalo = categoryHasAttentionHalo(point.category);
      const color = PLANT_RISK_COLORS[visualState];
      const isSelected = point.plant.plantId === selectedPlantId;
      const isOuter = point.layer === "regulatorio";
      return {
        value: [point.plant.x, point.plant.y, point.plant.revenueSize],
        raw: point.plant,
        category: point.category,
        itemStyle: {
          color: rgbaFromHex(color, point.category.pendingSource ? 0.035 : 0.055),
          opacity: point.category.pendingSource ? 0.84 : 0.96,
          borderColor: isSelected && isOuter ? "#ffffff" : rgbaFromHex(color, hasHalo ? 0.98 : 0.78),
          borderWidth: isSelected && isOuter ? 4 : hasHalo ? 3.8 : 2.6,
          shadowBlur: hasHalo ? 24 : isOuter ? 7 : 5,
          shadowColor: hasHalo ? rgbaFromHex(color, 0.66) : rgbaFromHex(color, 0.18)
        }
      };
    })
  };
}

function formatPlantTooltip(plant: ExecutivePlantRiskPoint, detail?: PlantBubbleDetail, loading = false) {
  const categorySource = detail?.riskCategories?.length ? detail.riskCategories : plant.riskCategories ?? [];
  const establishment = getCategoryByLayer({ ...plant, riskCategories: categorySource }, "establecimiento");
  const product = getCategoryByLayer({ ...plant, riskCategories: categorySource }, "producto");
  const regulatory = getCategoryByLayer({ ...plant, riskCategories: categorySource }, "regulatorio");
  const products = getPlantProducts(plant);
  const projects = getPlantProjectNames(plant);
  const projectSummary = detail?.projectsSummary;
  const newRiskSummary = detail?.newRiskSummary;
  const totalNewRisks = newRiskSummary?.totalNewRisks ?? plant.totalRiesgosNuevos ?? 0;
  const criticalNewRisks = newRiskSummary?.criticalNewRisks ?? plant.totalRiesgosNuevosCriticos ?? 0;
  const latestNewRiskDate = newRiskSummary?.latestNewRiskDate ?? plant.fechaUltimoRiesgoNuevo;
  const totalProjects = projectSummary?.totalProjects ?? plant.totalProjects ?? plant.totalRiesgos ?? 0;
  const overdueProjects = projectSummary?.overdueProjects ?? plant.proyectosAtrasados ?? 0;

  return `
    <div class="map-tooltip executive-tooltip">
      <div class="tooltip-heading">
        <div>
          <span>${escapeHtml(plant.unidadOperativa && plant.unidadOperativa !== "PLANTAS" ? "Entidad operativa" : "Planta")}</span>
          <strong>${escapeHtml(plant.plantName)}</strong>
        </div>
        <em>${escapeHtml(attentionLabel(plant.calculatedState))}</em>
      </div>

      <div class="tooltip-metrics">
        <span>Unidad operativa: <b>${escapeHtml(plant.unidadOperativa ?? "No informada")}</b></span>
          <span>Estado: <b>${escapeHtml(plant.calculatedStateLabel)}</b></span>
        <span>Marco: <b>${escapeHtml(plant.marcoSanitario)}</b></span>
        <span>Complejidad: <b>${escapeHtml(plant.complexityBand)}</b></span>
        <span>Margen: <b>${formatMonthlyMargin(detail?.margenMensual ?? plant.monthlyMargin)}</b></span>
      </div>
      ${
        plant.sinPosicionMapa
          ? '<div class="tooltip-note">Sin posicion de mapa configurada; ubicacion visual temporal para lectura del corte.</div>'
          : ""
      }

      ${formatLayerTooltipBlock("Establecimiento", establishment)}
      ${formatLayerTooltipBlock("Producto", product)}
      ${formatLayerTooltipBlock("Regulatorio", regulatory)}

      ${
        products.length
          ? `<div class="tooltip-section"><b>Producto</b><span>Productos asociados: <strong>${escapeHtml(
              formatCompactList(products, 2)
            )}</strong></span></div>`
          : ""
      }

      <div class="tooltip-section compact">
        <span>Riesgos nuevos: <strong>${totalNewRisks}</strong></span>
        <span>Nuevos criticos: <strong>${criticalNewRisks}</strong></span>
        <span>Más reciente: <strong>${escapeHtml(formatDate(latestNewRiskDate))}</strong></span>
        <span>Proyectos atrasados: <strong>${overdueProjects}</strong></span>
        <span>Proyectos totales: <strong>${totalProjects}</strong></span>
      </div>

      <div class="tooltip-section">
        <b>Lectura del estado</b>
        <span>${escapeHtml(cleanExecutiveText(detail?.motivoColorFinal || plant.motivoColor || plant.reasonSummary))}</span>
      </div>

      ${!detail && loading ? `<div class="tooltip-loading">Cargando detalle real...</div>` : ""}
      ${!detail && projects.length ? `<div class="tooltip-muted">Proyectos: ${escapeHtml(formatCompactList(projects, 2))}</div>` : ""}
    </div>
  `;
}

function formatCategoryTooltip(plant: ExecutivePlantRiskPoint, category: PlantRiskCategory) {
  const risks = category.relevantRisks?.length ? category.relevantRisks : category.newRisks ?? [];
  const isRegulatory = normalizeCategoryKey(category.classification) === "regulatorio";
  const hasHalo = categoryHasAttentionHalo(category);
  return `
    <div class="map-tooltip executive-tooltip compact-tooltip">
      <div class="tooltip-heading">
        <div>
          <span>${escapeHtml(category.classification)}</span>
          <strong>${escapeHtml(plant.plantName)}</strong>
        </div>
        <em>${escapeHtml(hasHalo ? riskAttentionText(category) : categoryAttentionLabel(category))}</em>
      </div>

      ${formatLayerTooltipBlock(category.classification, category)}

      <div class="tooltip-section compact">
        <span>Riesgos: <strong>${category.totalRisks}</strong></span>
        <span>Críticos: <strong>${category.criticalRisks}</strong></span>
        <span>Mayores: <strong>${category.majorRisks}</strong></span>
        <span>Menores: <strong>${category.minorRisks ?? 0}</strong></span>
        <span>Sin nivel: <strong>${category.unleveledRisks ?? 0}</strong></span>
        <span>Nuevos: <strong>${category.totalNewRisks}</strong></span>
      </div>

      ${
        risks.length
          ? `<div class="tooltip-section"><b>${isRegulatory ? "Riesgos regulatorios relevantes" : "Riesgos relevantes"}</b>${formatTooltipRiskList(risks, category)}</div>`
          : ""
      }
    </div>
  `;
}

function formatLayerTooltipBlock(title: string, category: PlantRiskCategory) {
  const pending = Boolean(category.pendingSource);
  const reason = pending ? "Sin datos regulatorios visibles." : cleanExecutiveText(category.reasonSummary || category.eventReason);
  const isRegulatory = normalizeCategoryKey(title) === "regulatorio";
  const risks = category.relevantRisks?.length ? category.relevantRisks : category.newRisks ?? [];
  const hasHalo = categoryHasAttentionHalo(category);
  return `
    <div class="tooltip-section layer-section">
      <b>${escapeHtml(title)}</b>
      <span>Estado: <strong>${escapeHtml(hasHalo ? riskAttentionText(category) : categoryAttentionLabel(category))}</strong></span>
      <span>Nivel dominante: <strong>${escapeHtml(category.dominantRiskLevel || "Sin clasificar")}</strong></span>
      <span>Motivo: <strong>${escapeHtml(reason)}</strong></span>
      <span>${isRegulatory ? "Riesgos regulatorios" : "Riesgos nuevos"}: <strong>${isRegulatory ? category.totalRisks ?? 0 : category.totalNewRisks ?? 0}</strong></span>
      ${risks.length ? formatTooltipRiskList(risks.slice(0, 2), category) : ""}
      ${
        !isRegulatory && category.totalNewRisks
          ? `<span>Nivel nuevo dominante: <strong>${escapeHtml(category.dominantNewRiskLevel || "Sin clasificar")}</strong></span>`
          : ""
      }
    </div>
  `;
}

function formatTooltipRiskList(risks: NonNullable<PlantRiskCategory["relevantRisks"]>, category: PlantRiskCategory) {
  const seen = new Set<string>();
  const rows = risks
    .filter((risk) => {
      const key = `${risk.riskCode ?? ""}-${risk.riskName ?? ""}`
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 3)
    .map((risk) => {
      const level = risk.riskLevel || "Sin datos";
      const attention = isRiskAttentionDriver(level, category);
      return `
        <span class="tooltip-risk-row ${attention ? "attention-driver" : ""}">
          <i class="risk-level-pill ${riskLevelClass(level)} ${attention ? "attention-driver" : ""}">${escapeHtml(level)}</i>
          <strong>${escapeHtml(`${risk.riskCode || "S/C"} ${risk.riskName || "Sin nombre"}`)}</strong>
        </span>
      `;
    })
    .join("");

  return rows ? `<div class="tooltip-risk-list">${rows}</div>` : "";
}

function formatCategoryRiskNames(category: PlantRiskCategory, maxItems: number) {
  const seen = new Set<string>();
  return [...(category.relevantRisks ?? []), ...(category.newRisks ?? [])]
    .map((risk) => `${risk.riskCode ? `${risk.riskCode}: ` : ""}${risk.riskName || "Riesgo sin nombre"}`)
    .filter((riskName) => {
      const key = riskName
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, maxItems);
}

function makeRowBandSeries() {
  return {
    name: "Bandas operativas",
    type: "scatter",
    silent: true,
    animation: false,
    z: 0,
    data: [],
    markArea: {
      silent: true,
      label: { show: false },
      data: [
        [
          {
            xAxis: X_MIN,
            yAxis: ROW_SEPARATOR,
            itemStyle: {
              color: "rgba(70, 198, 248, 0.065)",
              borderColor: "rgba(70, 198, 248, 0.14)",
              borderWidth: 1
            }
          },
          { xAxis: X_MAX, yAxis: Y_MAX }
        ],
        [
          {
            xAxis: X_MIN,
            yAxis: Y_MIN,
            itemStyle: {
              color: "rgba(255, 255, 255, 0.032)",
              borderColor: "rgba(255, 255, 255, 0.08)",
              borderWidth: 1
            }
          },
          { xAxis: X_MAX, yAxis: ROW_SEPARATOR }
        ]
      ]
    }
  };
}

function makeComplexityBandSeries() {
  return {
    name: "Complejidad",
    type: "scatter",
    silent: true,
    animation: false,
    z: 0,
    data: [],
    markArea: {
      silent: true,
      label: { show: false },
      data: [
        [
          { xAxis: X_MIN, yAxis: Y_MIN, itemStyle: { color: "rgba(61, 220, 132, 0.018)" } },
          { xAxis: LOW_MAX, yAxis: Y_MAX }
        ],
        [
          { xAxis: LOW_MAX, yAxis: Y_MIN, itemStyle: { color: "rgba(255, 207, 74, 0.018)" } },
          { xAxis: MEDIUM_MAX, yAxis: Y_MAX }
        ],
        [
          { xAxis: MEDIUM_MAX, yAxis: Y_MIN, itemStyle: { color: "rgba(255, 77, 90, 0.018)" } },
          { xAxis: X_MAX, yAxis: Y_MAX }
        ]
      ]
    }
  };
}

function makeGuideLineSeries() {
  return {
    name: "Guías",
    type: "scatter",
    silent: true,
    animation: false,
    z: 1,
    data: [],
    markLine: {
      silent: true,
      symbol: "none",
      label: { show: false },
      lineStyle: {
        color: "rgba(255,255,255,0.13)",
        width: 1,
        type: "solid"
      },
      data: [{ xAxis: LOW_MAX }, { xAxis: MEDIUM_MAX }, { yAxis: ROW_SEPARATOR }]
    }
  };
}

function makeGuideLabelSeries() {
  const labelStyle = {
    show: true,
    color: "#dce5f4",
    fontSize: 12,
    fontWeight: 900,
    textBorderColor: "rgba(8,13,20,0.9)",
    textBorderWidth: 3
  };

  return {
    name: "Etiquetas de marco y complejidad",
    type: "scatter",
    silent: true,
    z: 6,
    symbolSize: 1,
    itemStyle: { color: "transparent" },
    tooltip: { show: false },
    data: [
      {
        value: [1.15, 0.48],
        label: { ...labelStyle, formatter: "Baja", position: "top" }
      },
      {
        value: [2.22, 0.48],
        label: { ...labelStyle, formatter: "Media", position: "top" }
      },
      {
        value: [3.42, 0.48],
        label: { ...labelStyle, formatter: "Alta", position: "top" }
      },
      {
        value: [0.68, 2],
        label: {
          ...labelStyle,
          formatter: "Internacional",
          position: "right",
          color: "#7ad8ff",
          fontSize: 11
        }
      },
      {
        value: [0.68, 1],
        label: {
          ...labelStyle,
          formatter: "Nacional",
          position: "right",
          color: "#dce5f4",
          fontSize: 11
        }
      }
    ]
  };
}

function makeAttentionGlowSeries(name: string, data: ExecutivePlantRiskPoint[]) {
  return {
    name,
    type: "effectScatter",
    silent: true,
    z: 3,
    rippleEffect: {
      brushType: "stroke",
      number: 6,
      period: 1.65,
      scale: 4.15
    },
    symbolSize: (value: any) => sizeFromRevenue(value[2]) + 32,
    data: data.map((plant) => {
      const color = PLANT_RISK_COLORS[plant.calculatedState];
      return {
        value: [plant.x, plant.y, plant.revenueSize],
        raw: plant,
        itemStyle: {
          color: rgbaFromHex(color, 0.3),
          borderColor: rgbaFromHex(color, 0.92),
          shadowBlur: 38,
          shadowColor: rgbaFromHex(color, 0.72)
        }
      };
    })
  };
}

function makeCategoryRipple(name: string, data: CategoryPoint[]) {
  return {
    name,
    type: "effectScatter",
    silent: true,
    z: 7,
    rippleEffect: {
      brushType: "stroke",
      number: 6,
      period: 1.7,
      scale: 3.45
    },
    symbolSize: (value: any, params: any) => {
      const layer = params?.data?.layer as CategoryLayer | undefined;
      return layerSizeFromRevenue(value[2], layer ?? "establecimiento") + 18;
    },
    data: data.map((point) => {
      const color = PLANT_RISK_COLORS[categoryHaloState(point.category)];
      return {
        value: [point.plant.x, point.plant.y, point.plant.revenueSize],
        raw: point.plant,
        category: point.category,
        layer: point.layer,
        itemStyle: {
          color: rgbaFromHex(color, 0.32),
          borderColor: rgbaFromHex(color, 0.94),
          shadowBlur: 34,
          shadowColor: rgbaFromHex(color, 0.74)
        }
      };
    })
  };
}

function sizeFromRevenue(value: number) {
  return Math.max(28, Math.min(86, value * 0.72));
}

function layerSizeFromRevenue(value: number, layer: CategoryLayer | string) {
  const outerSize = sizeFromRevenue(value);
  if (layer === "regulatorio") return outerSize;
  if (layer === "producto") return Math.max(24, outerSize - 12);
  return coreSizeFromRevenue(value);
}

function coreSizeFromRevenue(value: number) {
  return Math.max(18, sizeFromRevenue(value) - 26);
}

function getCategoryByLayer(plant: ExecutivePlantRiskPoint, layer: CategoryLayer): PlantRiskCategory {
  const found = (plant.riskCategories ?? []).find((category) => normalizeCategoryKey(category.classification) === layer);
  if (found) return found;

  if (layer === "establecimiento") return buildFallbackCategory("Establecimiento", plant.calculatedState);
  if (layer === "producto") return buildFallbackCategory("Producto", "gray");
  return buildFallbackCategory("Regulatorio", "gray");
}

function buildFallbackCategory(classification: string, state: PlantRiskState, pendingSource = false): PlantRiskCategory {
  return {
    classification,
    clasificacion: classification,
    state,
    stateLabel: state === "gray" ? "Sin datos" : classification,
    baseColor: state === "yellow_on" ? "yellow" : state === "red_on" ? "red" : state,
    focusOn: state === "yellow_on" || state === "red_on",
    eventColor: state === "yellow_on" || state === "red_on" ? state : null,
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
    eventReason: pendingSource ? "Pendiente de fuente regulatoria." : "Sin riesgos nuevos.",
    reasonSummary: pendingSource ? "Pendiente de fuente regulatoria." : "Sin riesgos relevantes.",
    actionSuggestion: pendingSource ? "Sin datos regulatorios visibles." : "Sin datos visibles.",
    relevantRisks: [],
    newRisks: [],
    projects: [],
    pendingSource,
    pendingMessage: pendingSource ? "Pendiente de fuente regulatoria." : null
  };
}

function attentionLabel(state: PlantRiskState) {
  if (state === "red" || state === "red_on") return "Prioridad alta";
  if (state === "yellow" || state === "yellow_on") return "Bajo seguimiento";
  if (state === "green") return "Sin atención prioritaria";
  return "Sin datos";
}

function categoryAttentionLabel(category: PlantRiskCategory) {
  if (category.pendingSource) return "Pendiente de fuente";
  const visualState = categoryVisualState(category);
  if (visualState === "red_on") return "Riesgo crítico";
  if (visualState === "red") return "Atención prioritaria";
  if (visualState === "yellow" || visualState === "yellow_on") return "Riesgo latente";
  if (visualState === "green") return "Sin atención prioritaria";
  return "Sin riesgos relevantes";
}

function riskAttentionText(category: PlantRiskCategory) {
  const visualState = categoryVisualState(category);
  if (visualState === "red_on") return "Riesgo crítico";
  if (visualState === "red") return "Atención prioritaria";
  if (visualState === "yellow_on") return "Riesgo latente";
  return categoryAttentionLabel(category);
}

function cleanExecutiveText(value?: string | null) {
  const text = String(value ?? "").trim();
  if (!text) return "Sin explicación disponible.";
  return text
    .replace(/Foco apagado:\s*/gi, "")
    .replace(/Foco prendido por\s*/gi, "")
    .replace(/sin riesgos nuevos(?: de la categoria)? posteriores al 31\/01\/2026\.?/gi, "Sin riesgos nuevos.")
    .replace(/sin riesgos nuevos(?: de la categoría)? posteriores al 31\/01\/2026\.?/gi, "Sin riesgos nuevos.")
    .replace(/riesgo nuevo posterior al 31\/01\/2026\.?/gi, "Riesgo nuevo.")
    .replace(/riesgo nuevo posterior al 31\/01\/2026\.?/gi, "Riesgo nuevo.")
    .replace(/Existe al menos un riesgo critico vigente(?: en la categoria)?\.?/gi, "Riesgo critico vigente.")
    .replace(/Existe al menos un riesgo crítico vigente(?: en la categoría)?\.?/gi, "Riesgo crítico vigente.")
    .replace(/Pendiente de conexión a fuente regulatoria\.?/gi, "Pendiente de fuente regulatoria.")
    .replace(/\s+\|\s+/g, " · ");
}

function formatMonthlyMargin(value?: number | null) {
  if (value === null || value === undefined) return "Sin dato";
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 0
  }).format(value);
}

function formatPercent(value?: number | null) {
  if (value === null || value === undefined) return "N/D";
  return `${Math.round(value * 100)}%`;
}

function formatDate(value?: string | null) {
  if (!value) return "No disponible";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("es-MX", { day: "2-digit", month: "short", year: "numeric" }).format(date);
}

function escapeHtml(value: unknown) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function normalizeCategoryKey(value: unknown) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

function rgbaFromHex(hex: string, alpha: number) {
  if (!hex.startsWith("#") || hex.length !== 7) return hex;
  const red = Number.parseInt(hex.slice(1, 3), 16);
  const green = Number.parseInt(hex.slice(3, 5), 16);
  const blue = Number.parseInt(hex.slice(5, 7), 16);
  return `rgba(${red},${green},${blue},${alpha})`;
}
