import ReactECharts from "echarts-for-react";
import type { MonthlyHistoryPoint } from "../../types/risk";

interface Props {
  data: MonthlyHistoryPoint[];
}

export function MonthlyHistoryChart({ data }: Props) {
  if (!data.length) {
    return (
      <div className="responsive-chart monthly-history-chart controlled-empty-state">
        <strong>Historico mensual pendiente</strong>
        <span>La vista historica real aun no esta conectada para este corte.</span>
      </div>
    );
  }

  const option = {
    backgroundColor: "transparent",
    color: ["#46c6f8", "#8390a3", "#ffcf4a"],
    tooltip: {
      trigger: "axis",
      appendToBody: true,
      backgroundColor: "rgba(17, 24, 35, 0.96)",
      borderColor: "rgba(70, 198, 248, 0.42)",
      borderWidth: 1,
      confine: true,
      padding: 14,
      textStyle: {
        color: "#f5f7fb",
        fontFamily: "Inter, Segoe UI, Arial, sans-serif"
      },
      extraCssText: "z-index: 10020; box-shadow: 0 22px 60px rgba(0,0,0,.42); border-radius: 16px; backdrop-filter: blur(14px);",
      valueFormatter: (value: number) => `${Math.round(value * 100)}%`
    },
    legend: {
      top: 0,
      right: 0,
      data: ["Avance real", "Plan", "Dif. vs plan"],
      textStyle: {
        color: "#a9b4c6",
        fontSize: 11,
        fontWeight: 700
      },
      itemGap: 12,
      itemWidth: 12,
      itemHeight: 6
    },
    grid: {
      top: 38,
      right: 34,
      bottom: 34,
      left: 50
    },
    xAxis: {
      type: "category",
      data: data.map((point) => point.mes),
      axisLabel: {
        color: "#a9b4c6",
        fontWeight: 700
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
      }
    },
    yAxis: {
      type: "value",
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
        lineStyle: {
          color: "rgba(255,255,255,0.07)"
        }
      }
    },
    series: [
      {
        name: "Avance real",
        type: "line",
        smooth: true,
        symbolSize: 6,
        lineStyle: {
          width: 3,
          shadowBlur: 10,
          shadowColor: "rgba(70,198,248,.35)"
        },
        areaStyle: {
          opacity: 0.12,
          color: "#46c6f8"
        },
        data: data.map((point) => point.avance_promedio)
      },
      {
        name: "Plan",
        type: "line",
        smooth: true,
        symbolSize: 5,
        lineStyle: {
          width: 2,
          type: "dashed"
        },
        data: data.map((point) => point.plan_promedio)
      },
      {
        name: "Dif. vs plan",
        type: "bar",
        barWidth: 14,
        data: data.map((point) => point.gap_promedio),
        itemStyle: {
          borderRadius: [5, 5, 0, 0],
          color: "#ffb547",
          opacity: 0.62,
          shadowBlur: 6,
          shadowColor: "rgba(255,181,71,.28)"
        }
      }
    ]
  };

  return (
    <div className="responsive-chart monthly-history-chart">
      <ReactECharts option={option} style={{ height: "100%", width: "100%" }} />
    </div>
  );
}
