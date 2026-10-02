import ReactECharts from "echarts-for-react";
import type { BubbleRiskPoint, RiskRecord } from "../../types/risk";
import { formatCompactList, getRiskProducts, getRiskProjectNames } from "../../utils/riskContext";
import {
  getFocusLabel,
  getFocusState,
  getRiskLevelLabel,
  getRiskTrafficLightColor,
  getRiskTrafficLightLabel,
  getRiskTrafficLightState,
  RISK_COLORS
} from "../../utils/riskVisuals";

interface Props {
  data: BubbleRiskPoint[];
  selectedRisk?: RiskRecord | null;
  onSelectRisk?: (risk: RiskRecord) => void;
}

export function BubbleRiskChart({ data, selectedRisk, onSelectRisk }: Props) {
  const visualData = buildVisualData(data);
  const offHaloData = buildFocusHaloData(visualData, "off");
  const onHaloData = buildFocusHaloData(visualData, "on");
  const topPriorityLabels = new Set(
    [...data]
      .sort((a, b) => getAdjustedPriority(b.raw) - getAdjustedPriority(a.raw))
      .slice(0, 4)
      .map((item) => item.label)
  );

  const option = {
    backgroundColor: "transparent",
    grid: {
      top: 28,
      right: 58,
      bottom: 118,
      left: 66
    },
    tooltip: {
      trigger: "item",
      appendToBody: true,
      backgroundColor: "rgba(17, 24, 35, 0.96)",
      borderColor: "rgba(70, 198, 248, 0.42)",
      borderWidth: 1,
      confine: true,
      padding: 14,
      textStyle: {
        color: "#f5f7fb",
        fontFamily: "Inter, Segoe UI, Arial, sans-serif",
        fontSize: 12
      },
      extraCssText: "z-index: 10020; max-width: min(380px, calc(100vw - 32px)); white-space: normal; overflow-wrap: anywhere; word-break: break-word; line-height: 1.42; box-shadow: 0 22px 60px rgba(0,0,0,.42); border-radius: 16px; backdrop-filter: blur(14px);",
      formatter: (params: any) => {
        const item = params.data.raw;
        const hasFocus = getFocusState(item) === "on";
        const products = getRiskProducts(item);
        const projects = getRiskProjectNames(item);
        return `
          <div style="width: min(350px, calc(100vw - 44px)); white-space: normal; overflow-wrap: anywhere; word-break: break-word; line-height: 1.42;">
            <strong style="display:block;color:#f5f7fb;margin-bottom:6px;">Riesgo: ${item.riesgo_ordenado} · ${item.riesgo}</strong>
            <span style="display:block;">Criterio visual: derecha = mayor criticidad; abajo = atraso contra plan.</span>
            <span style="display:block;">Nivel de riesgo original: ${getRiskLevelLabel(item.nivel_de_riesgo_norm)}</span>
            <span style="display:block;">Estado actual del riesgo: ${getRiskTrafficLightLabel(item)}</span>
            <span style="display:block;">Riesgo nuevo: ${getFocusShortLabel(item)}</span>
            <span style="display:block;">Señal asociada: ${hasFocus ? "Riesgo nuevo" : "Sin señal adicional"}</span>
            ${products.length ? `<span style="display:block;">Producto: ${formatCompactList(products, 2)}</span>` : ""}
            ${projects.length ? `<span style="display:block;">Proyectos incluidos: ${formatCompactList(projects, 2)}</span>` : ""}
            <span style="display:block;">Lectura: ${hasFocus ? cleanOperationalText(item.motivo_foco_principal ?? "Riesgo nuevo que requiere atención") : "Sin señal adicional"}</span>
            <span style="display:block;">Avance real: ${formatPercent(item.avg_avance_real_ajustado)}</span>
            <span style="display:block;">Plan: ${formatPercent(item.avg_plan_relativo_anio)}</span>
            <span style="display:block;">Dif. vs plan: ${formatPercent(item.gap_vs_plan)}</span>
            <span style="display:block;">Prioridad operativa: ${round(getBasePriority(item))}</span>
            <span style="display:block;">Nivel de atención: ${round(getAdjustedPriority(item))}</span>
            <span style="display:block;">Ajuste de prioridad: +${round(item.incremento_por_foco ?? 0)}</span>
          </div>
        `;
      }
    },
    xAxis: {
      name: "Nivel de riesgo original",
      nameLocation: "middle",
      nameGap: 42,
      min: 0.5,
      max: 5.6,
      interval: 1,
      nameTextStyle: {
        color: "#a9b4c6",
        fontWeight: 800
      },
      axisLabel: {
        color: "#a9b4c6",
        fontWeight: 700,
        formatter: (value: number) => {
          if (value === 1) return "Menor";
          if (value === 3) return "Mayor";
          if (value === 5) return "Crítico";
          return "";
        }
      },
      axisLine: {
        lineStyle: {
          color: "rgba(255,255,255,0.16)"
        }
      },
      axisTick: {
        lineStyle: {
          color: "rgba(255,255,255,0.16)"
        }
      },
      splitLine: {
        show: true,
        lineStyle: {
          color: "rgba(255,255,255,0.07)"
        }
      }
    },
    yAxis: {
      name: "Diferencia vs plan",
      nameTextStyle: {
        color: "#a9b4c6",
        fontWeight: 800
      },
      axisLabel: {
        color: "#a9b4c6",
        fontWeight: 700,
        formatter: (value: number) => `${Math.round(value * 100)}%`
      },
      axisLine: {
        lineStyle: {
          color: "rgba(255,255,255,0.16)"
        }
      },
      splitLine: {
        show: true,
        lineStyle: {
          color: "rgba(255,255,255,0.07)"
        }
      }
    },
    dataZoom: [
      {
        type: "inside",
        xAxisIndex: 0,
        filterMode: "none",
        zoomOnMouseWheel: true,
        moveOnMouseMove: true
      },
      {
        type: "inside",
        yAxisIndex: 0,
        filterMode: "none",
        zoomOnMouseWheel: true,
        moveOnMouseMove: true
      },
      {
        type: "slider",
        xAxisIndex: 0,
        filterMode: "none",
        height: 18,
        bottom: 22,
        borderColor: "rgba(255,255,255,0.08)",
        backgroundColor: "rgba(255,255,255,0.04)",
        fillerColor: "rgba(70,198,248,0.18)",
        handleStyle: {
          color: "#46c6f8",
          borderColor: "rgba(255,255,255,0.5)"
        },
        textStyle: {
          color: "#a9b4c6"
        },
        dataBackground: {
          lineStyle: { color: "rgba(70,198,248,0.35)" },
          areaStyle: { color: "rgba(70,198,248,0.08)" }
        }
      },
      {
        type: "slider",
        yAxisIndex: 0,
        filterMode: "none",
        width: 16,
        right: 14,
        top: 42,
        bottom: 118,
        borderColor: "rgba(255,255,255,0.08)",
        backgroundColor: "rgba(255,255,255,0.04)",
        fillerColor: "rgba(131,144,163,0.2)",
        handleStyle: {
          color: "#8390a3",
          borderColor: "rgba(255,255,255,0.5)"
        },
        textStyle: {
          color: "#a9b4c6"
        }
      }
    ],
    graphic: [
      {
        type: "text",
        left: 82,
        top: 58,
        style: {
          text: "En línea con plan",
          fill: "rgba(61,220,132,0.62)",
          font: "700 12px Inter, Segoe UI, Arial"
        }
      },
      {
        type: "text",
        left: 82,
        bottom: 146,
        style: {
          text: "Requiere revisión",
          fill: "rgba(255,77,90,0.68)",
          font: "700 12px Inter, Segoe UI, Arial"
        }
      }
    ],
    series: [
      makeStaticHaloSeries("Sin riesgo nuevo", offHaloData, 8.2, 26, 72, 1),
      makeStaticHaloSeries("Riesgo nuevo", onHaloData, 9.4, 32, 90, 2),
      makeRippleSeries("Onda por riesgo nuevo", onHaloData, 10.8, 42, 112),
      {
        type: "scatter",
        symbolSize: (value: any) => {
          const size = value[2] ?? 1;
          return Math.max(16, Math.min(62, size * 7));
        },
        label: {
          show: false,
          formatter: (params: any) => params.data.displayLabel,
          position: "top",
          color: "#f5f7fb",
          fontWeight: 900,
          textShadowBlur: 10,
          textShadowColor: "rgba(0,0,0,.72)"
        },
        emphasis: {
          focus: "series",
          label: {
            show: true,
            formatter: (params: any) => params.data.displayLabel,
            color: "#ffffff",
            fontWeight: 900
          }
        },
        labelLayout: {
          hideOverlap: true
        },
        z: 4,
        data: visualData.map((item) => {
          const riskColor = getRiskTrafficLightColor(item.raw);
          const focusOn = getFocusState(item.raw) === "on";
          const isSelected = selectedRisk?.riesgo_ordenado === item.raw.riesgo_ordenado;

          return {
            value: [item.x_visual, item.y_visual, item.bubble_size],
            displayLabel: item.label,
            raw: item.raw,
            labelLine: { show: false },
            label: {
              show: topPriorityLabels.has(item.label),
              formatter: item.label,
              position: "top",
              color: "#f5f7fb",
              fontWeight: 900,
              textShadowBlur: 10,
              textShadowColor: "rgba(0,0,0,.72)"
            },
            itemStyle: {
              color: riskColor,
              opacity: isSelected || focusOn ? 1 : 0.8,
              borderColor: isSelected ? "#f5f7fb" : focusOn ? riskColor : rgbaFromHex(riskColor, 0.42),
              borderWidth: isSelected ? 4 : focusOn ? 3 : 1.4,
              shadowBlur: isSelected ? 32 : focusOn ? 22 : 0,
              shadowColor: isSelected || focusOn ? rgbaFromHex(riskColor, 0.72) : "transparent"
            }
          };
        }),
        markLine: {
          silent: true,
          symbol: "none",
          lineStyle: {
            color: "rgba(70, 198, 248, 0.72)",
            type: "dashed",
            width: 1.5
          },
          label: {
            formatter: "Dif. vs plan 0%",
            color: "#46c6f8",
            fontWeight: 900,
            position: "middle"
          },
          data: [{ yAxis: 0 }]
        }
      }
    ]
  };

  const onEvents = {
    click: (params: any) => {
      if (params?.data?.raw) {
        onSelectRisk?.(params.data.raw);
      }
    }
  };

  return (
    <div className="responsive-chart operational-risk-chart">
      <ReactECharts option={option} onEvents={onEvents} style={{ height: "100%", width: "100%" }} />
    </div>
  );
}

function buildVisualData(data: BubbleRiskPoint[]) {
  const groups = new Map<string, BubbleRiskPoint[]>();

  data.forEach((item) => {
    const key = `${Math.round(item.x_severidad * 10) / 10}|${Math.round(item.y_gap_vs_plan / 0.12)}`;
    groups.set(key, [...(groups.get(key) ?? []), item]);
  });

  return data.map((item, index) => {
    const key = `${Math.round(item.x_severidad * 10) / 10}|${Math.round(item.y_gap_vs_plan / 0.12)}`;
    const group = groups.get(key) ?? [];
    if (group.length < 2) {
      return {
        ...item,
        x_visual: item.x_severidad,
        y_visual: item.y_gap_vs_plan
      };
    }

    const groupIndex = group.findIndex((risk) => risk.label === item.label);
    const seed = item.raw.num_riesgo || index + 1;
    const angle = ((seed % 13) / 13) * Math.PI * 2 + groupIndex * 0.92;
    const radius = 0.55 + Math.min(group.length, 6) * 0.08;

    return {
      ...item,
      x_visual: item.x_severidad + Math.cos(angle) * 0.18 * radius,
      y_visual: item.y_gap_vs_plan + Math.sin(angle) * 0.025 * radius
    };
  });
}

function formatPercent(value?: number | null) {
  if (value === null || value === undefined) return "N/D";
  return `${Math.round(value * 100)}%`;
}

function round(value?: number | null) {
  if (value === null || value === undefined) return "N/D";
  return Math.round(value * 100) / 100;
}

function buildFocusHaloData(
  visualData: ReturnType<typeof buildVisualData>,
  state: "off" | "on"
) {
  return visualData
    .filter((item) => getFocusState(item.raw) === state)
    .map((item) => {
      const riskColor = getRiskTrafficLightColor(item.raw);
      const riskState = getRiskTrafficLightState(item.raw);
      const focusOn = state === "on";

      return {
        value: [item.x_visual, item.y_visual, item.bubble_size],
        raw: item.raw,
        itemStyle: {
          color: focusOn ? rgbaFromHex(riskColor, 0.08) : rgbaFromHex(RISK_COLORS.gray, 0.03),
          borderColor: focusOn ? rgbaFromHex(riskColor, riskState === "red" ? 0.88 : 0.72) : rgbaFromHex(RISK_COLORS.gray, 0.34),
          borderWidth: focusOn ? (riskState === "red" ? 3.2 : 2.2) : 1.3,
          opacity: focusOn ? 0.84 : 0.52,
          shadowBlur: focusOn ? (riskState === "red" ? 28 : 18) : 0,
          shadowColor: focusOn ? rgbaFromHex(riskColor, riskState === "red" ? 0.52 : 0.36) : "transparent"
        }
      };
    });
}

function makeStaticHaloSeries(
  name: string,
  data: Array<Record<string, unknown>>,
  multiplier: number,
  minSize: number,
  maxSize: number,
  z: number
) {
  return {
    name,
    type: "scatter",
    silent: true,
    z,
    symbolSize: (value: any) => {
      const size = value[2] ?? 1;
      return Math.max(minSize, Math.min(maxSize, size * multiplier));
    },
    data
  };
}

function makeRippleSeries(name: string, data: Array<Record<string, unknown>>, multiplier: number, minSize: number, maxSize: number) {
  return {
    name,
    type: "effectScatter",
    silent: true,
    z: 3,
    rippleEffect: {
      brushType: "stroke",
      number: 4,
      period: 3,
      scale: 2.7
    },
    symbolSize: (value: any) => {
      const size = value[2] ?? 1;
      return Math.max(minSize, Math.min(maxSize, size * multiplier));
    },
    data
  };
}

function getAdjustedPriority(risk: RiskRecord) {
  return risk.score_prioridad_activada ?? risk.score_prioridad_ajustado ?? risk.score_prioridad + ((risk.score_foco_regulatorio || 0) * 1.25);
}

function getBasePriority(risk: RiskRecord) {
  return risk.score_prioridad_base ?? risk.score_prioridad;
}

function getFocusShortLabel(risk: RiskRecord) {
  return getFocusLabel(risk);
}

function cleanOperationalText(value?: string | null) {
  if (!value) return "Riesgo nuevo que requiere atención";
  return value
    .replace(/Foco apagado:\s*/gi, "")
    .replace(/Foco prendido por\s*/gi, "")
    .replace(/posterior(?:es)? al 31\/01\/2026\.?/gi, "nuevo")
    .replace(/fecha de inicio\s*/gi, "registro ")
    .trim();
}

function rgbaFromHex(hex: string, alpha: number) {
  if (!hex.startsWith("#") || hex.length !== 7) return hex;
  const red = Number.parseInt(hex.slice(1, 3), 16);
  const green = Number.parseInt(hex.slice(3, 5), 16);
  const blue = Number.parseInt(hex.slice(5, 7), 16);
  return `rgba(${red},${green},${blue},${alpha})`;
}
