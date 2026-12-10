import { useState, useMemo } from "react";
import ReactECharts from "echarts-for-react";
import { N2RiskData } from "../../types/n2";
import { BarChart3, TrendingUp, Building2, ArrowUpDown } from "lucide-react";

interface N2PlantImpactBarChartProps {
  data: N2RiskData[];
}

type SortOption = "impacto" | "caducidad" | "proyectos" | "critico" | "alfabetico";

export function N2PlantImpactBarChart({ data }: N2PlantImpactBarChartProps) {
  const [sortBy, setSortBy] = useState<SortOption>("impacto");

  const dataSafe = data || [];

  // Agrupación de datos por Planta
  const plantStats = useMemo(() => {
    const map = new Map<string, {
      planta: string;
      critico: number;
      mayor: number;
      menor: number;
      totalProyectos: number;
      impactosSet: Set<number>;
      impactoTotal: number;
      minDateTimestamp: number | null;
      minDateStr: string | null;
    }>();

    dataSafe.forEach((item) => {
      const planta = (item.planta || "Sin definir").trim();
      if (!map.has(planta)) {
        map.set(planta, {
          planta,
          critico: 0,
          mayor: 0,
          menor: 0,
          totalProyectos: 0,
          impactosSet: new Set<number>(),
          impactoTotal: 0,
          minDateTimestamp: null,
          minDateStr: null
        });
      }

      const entry = map.get(planta)!;
      entry.totalProyectos += 1;

      const norm = (item.nivel_riesgo || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
      if (norm === "critico" || norm === "rojo") {
        entry.critico += 1;
      } else if (norm === "mayor" || norm === "alto" || norm === "naranja") {
        entry.mayor += 1;
      } else {
        entry.menor += 1;
      }

      // Regla de deduplicación de Impacto Financiero por Planta
      if (typeof item.impacto_financiero === "number" && !isNaN(item.impacto_financiero) && item.impacto_financiero > 0) {
        entry.impactosSet.add(item.impacto_financiero);
      }

      // Capturar la fecha de caducidad más próxima de la planta
      if (item.fecha_caducidad && item.fecha_caducidad.trim() !== "") {
        const dTime = new Date(item.fecha_caducidad).getTime();
        if (!isNaN(dTime)) {
          if (entry.minDateTimestamp === null || dTime < entry.minDateTimestamp) {
            entry.minDateTimestamp = dTime;
            entry.minDateStr = item.fecha_caducidad;
          }
        }
      }
    });

    // Calcular la suma consolidada de montos únicos por planta
    const list = Array.from(map.values()).map((p) => {
      const totalImp = Array.from(p.impactosSet).reduce((acc, val) => acc + val, 0);
      return {
        ...p,
        impactoTotal: totalImp
      };
    });

    return list;
  }, [dataSafe]);

  // Ordenamiento de las plantas
  const sortedPlants = useMemo(() => {
    return [...plantStats].sort((a, b) => {
      if (sortBy === "impacto") {
        if (b.impactoTotal !== a.impactoTotal) return b.impactoTotal - a.impactoTotal;
        if (b.critico !== a.critico) return b.critico - a.critico;
        return b.totalProyectos - a.totalProyectos;
      }
      if (sortBy === "caducidad") {
        const hasDateA = a.minDateTimestamp !== null;
        const hasDateB = b.minDateTimestamp !== null;
        if (hasDateA !== hasDateB) {
          return hasDateA ? -1 : 1;
        }
        if (hasDateA && hasDateB && a.minDateTimestamp !== b.minDateTimestamp) {
          return a.minDateTimestamp! - b.minDateTimestamp!;
        }
        if (b.impactoTotal !== a.impactoTotal) return b.impactoTotal - a.impactoTotal;
        return b.totalProyectos - a.totalProyectos;
      }
      if (sortBy === "proyectos") {
        if (b.totalProyectos !== a.totalProyectos) return b.totalProyectos - a.totalProyectos;
        if (b.impactoTotal !== a.impactoTotal) return b.impactoTotal - a.impactoTotal;
        return b.critico - a.critico;
      }
      if (sortBy === "critico") {
        if (b.critico !== a.critico) return b.critico - a.critico;
        if (b.impactoTotal !== a.impactoTotal) return b.impactoTotal - a.impactoTotal;
        return b.totalProyectos - a.totalProyectos;
      }
      // Alfabético A-Z
      return a.planta.localeCompare(b.planta, "es", { sensitivity: "base" });
    });
  }, [plantStats, sortBy]);

  // Resumen global para KPIs del header
  const totals = useMemo(() => {
    const totalPlantas = sortedPlants.length;
    const totalProyectos = sortedPlants.reduce((acc, p) => acc + p.totalProyectos, 0);
    const totalImpacto = sortedPlants.reduce((acc, p) => acc + p.impactoTotal, 0);
    const plantasConImpacto = sortedPlants.filter((p) => p.impactoTotal > 0).length;

    return { totalPlantas, totalProyectos, totalImpacto, plantasConImpacto };
  }, [sortedPlants]);

  // Formateador de moneda abreviado
  const formatCurrencyShort = (val: number) => {
    if (val >= 1_000_000_000) return `$${(val / 1_000_000_000).toFixed(1)}B`;
    if (val >= 1_000_000) return `$${(val / 1_000_000).toFixed(1)}M`;
    if (val >= 1_000) return `$${(val / 1_000).toFixed(0)}k`;
    return `$${val.toLocaleString()}`;
  };

  const plantNames = sortedPlants.map((p) => p.planta);
  const criticoData = sortedPlants.map((p) => p.critico);
  const mayorData = sortedPlants.map((p) => p.mayor);
  const menorData = sortedPlants.map((p) => p.menor);
  const impactoData = sortedPlants.map((p) => p.impactoTotal);

  const maxProjects = Math.max(...sortedPlants.map((p) => p.totalProyectos), 5);
  const maxImpact = Math.max(...impactoData, 1);

  const option = {
    tooltip: {
      trigger: "axis",
      axisPointer: {
        type: "shadow",
        shadowStyle: {
          color: "rgba(241, 245, 249, 0.6)"
        }
      },
      backgroundColor: "rgba(255, 255, 255, 0.98)",
      borderColor: "#e2e8f0",
      borderWidth: 1,
      padding: [12, 16],
      extraCssText: "box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.12), 0 8px 10px -6px rgba(0, 0, 0, 0.08); border-radius: 10px; z-index: 100;",
      formatter: (params: any[]) => {
        if (!params || params.length === 0) return "";
        const dataIndex = params[0].dataIndex;
        const p = sortedPlants[dataIndex];
        if (!p) return "";

        const impactoFormatted = p.impactoTotal > 0 ? `$${p.impactoTotal.toLocaleString("es-MX")} MXN` : "Sin impacto registrado";

        return `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; min-width: 240px; line-height: 1.5;">
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; border-bottom: 1px solid #f1f5f9; padding-bottom: 8px; margin-bottom: 8px;">
              <span style="font-weight: 700; font-size: 14px; color: #0f172a;">${p.planta}</span>
              <span style="background: #f1f5f9; color: #475569; font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 10px;">
                ${p.totalProyectos} ${p.totalProyectos === 1 ? "proyecto" : "proyectos"}
              </span>
            </div>
            
            <div style="display: flex; flex-direction: column; gap: 4px; font-size: 12px; margin-bottom: 10px;">
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <span style="display: flex; align-items: center; gap: 6px; color: #b91c1c; font-weight: 600;">
                  <span style="width: 8px; height: 8px; border-radius: 50%; background: #F44336; display: inline-block;"></span> Riesgo Crítico:
                </span>
                <span style="font-weight: 700; color: #b91c1c;">${p.critico}</span>
              </div>
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <span style="display: flex; align-items: center; gap: 6px; color: #c2410c; font-weight: 600;">
                  <span style="width: 8px; height: 8px; border-radius: 50%; background: #FF9800; display: inline-block;"></span> Riesgo Mayor:
                </span>
                <span style="font-weight: 700; color: #c2410c;">${p.mayor}</span>
              </div>
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <span style="display: flex; align-items: center; gap: 6px; color: #15803d; font-weight: 600;">
                  <span style="width: 8px; height: 8px; border-radius: 50%; background: #4CAF50; display: inline-block;"></span> Riesgo Menor:
                </span>
                <span style="font-weight: 700; color: #15803d;">${p.menor}</span>
              </div>
            </div>

            <div style="border-top: 1px dashed #e2e8f0; padding-top: 8px; display: flex; flex-direction: column; gap: 4px; font-size: 12px;">
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <span style="display: flex; align-items: center; gap: 6px; color: #1e40af; font-weight: 600;">
                  💰 Impacto Financiero:
                </span>
                <span style="font-weight: 800; color: #1e40af;">${impactoFormatted}</span>
              </div>
              ${p.minDateStr ? `
              <div style="display: flex; justify-content: space-between; align-items: center; font-size: 11px; color: #64748b; margin-top: 2px;">
                <span>📅 Próx. Caducidad:</span>
                <span style="font-weight: 600; color: #0f172a;">${p.minDateStr}</span>
              </div>
              ` : `
              <div style="display: flex; justify-content: space-between; align-items: center; font-size: 11px; color: #94a3b8; margin-top: 2px;">
                <span>📅 Próx. Caducidad:</span>
                <span>Sin fecha</span>
              </div>
              `}
            </div>
          </div>
        `;
      }
    },
    legend: {
      top: 10,
      right: 20,
      itemGap: 16,
      textStyle: {
        fontSize: 12,
        color: "#64748b",
        fontWeight: 500
      },
      data: ["Crítico", "Mayor", "Menor", "Impacto Financiero ($)"]
    },
    grid: {
      left: "4%",
      right: "5%",
      bottom: sortedPlants.length > 15 ? "28%" : "20%",
      top: 60,
      containLabel: true
    },
    xAxis: {
      type: "category",
      data: plantNames,
      axisLabel: {
        interval: 0,
        rotate: 35,
        color: "#475569",
        fontSize: 11,
        fontWeight: 500,
        margin: 12,
        formatter: (value: string) => {
          if (value.length > 20) return value.slice(0, 18) + "...";
          return value;
        }
      },
      axisLine: {
        lineStyle: {
          color: "#cbd5e1"
        }
      },
      axisTick: {
        alignWithLabel: true,
        lineStyle: { color: "#cbd5e1" }
      }
    },
    yAxis: [
      {
        type: "value",
        name: "Proyectos por Planta",
        nameTextStyle: {
          color: "#64748b",
          fontSize: 12,
          fontWeight: 600,
          padding: [0, 0, 6, 0]
        },
        min: 0,
        max: Math.ceil(maxProjects * 1.15),
        minInterval: 1,
        axisLabel: {
          color: "#64748b",
          fontSize: 11
        },
        splitLine: {
          lineStyle: {
            type: "dashed",
            color: "#f1f5f9"
          }
        }
      },
      {
        type: "value",
        name: "Impacto Financiero ($)",
        nameTextStyle: {
          color: "#2563eb",
          fontSize: 12,
          fontWeight: 600,
          padding: [0, 0, 6, 0]
        },
        min: 0,
        max: maxImpact > 0 ? maxImpact * 1.15 : 100,
        axisLabel: {
          color: "#2563eb",
          fontSize: 11,
          fontWeight: 600,
          formatter: (value: number) => formatCurrencyShort(value)
        },
        splitLine: {
          show: false
        }
      }
    ],
    dataZoom: [
      {
        type: "slider",
        show: sortedPlants.length > 12,
        start: 0,
        end: sortedPlants.length > 18 ? Math.min(100, Math.round((14 / sortedPlants.length) * 100)) : 100,
        bottom: 5,
        height: 20,
        borderColor: "#e2e8f0",
        fillerColor: "rgba(37, 99, 235, 0.12)",
        handleStyle: {
          color: "#2563eb",
          borderColor: "#1d4ed8"
        },
        textStyle: {
          color: "#64748b",
          fontSize: 10
        }
      },
      {
        type: "inside"
      }
    ],
    series: [
      {
        name: "Crítico",
        type: "bar",
        stack: "riesgos",
        barMaxWidth: 38,
        itemStyle: {
          color: "#F44336"
        },
        data: criticoData
      },
      {
        name: "Mayor",
        type: "bar",
        stack: "riesgos",
        barMaxWidth: 38,
        itemStyle: {
          color: "#FF9800"
        },
        data: mayorData
      },
      {
        name: "Menor",
        type: "bar",
        stack: "riesgos",
        barMaxWidth: 38,
        itemStyle: {
          color: "#4CAF50",
          borderRadius: [4, 4, 0, 0]
        },
        data: menorData
      },
      {
        name: "Impacto Financiero ($)",
        type: "line",
        yAxisIndex: 1,
        smooth: true,
        symbol: "circle",
        symbolSize: 8,
        itemStyle: {
          color: "#2563EB",
          borderColor: "#ffffff",
          borderWidth: 2
        },
        lineStyle: {
          width: 3,
          color: "#2563EB",
          shadowColor: "rgba(37, 99, 235, 0.3)",
          shadowBlur: 8
        },
        data: impactoData
      }
    ]
  };

  return (
    <div style={{ background: "white", borderRadius: "12px", border: "1px solid var(--border-soft)", boxShadow: "0 2px 8px rgba(0,0,0,0.04)", overflow: "hidden", marginTop: "24px" }}>
      {/* Header del Componente */}
      <div style={{ 
        padding: "16px 20px", 
        borderBottom: "1px solid var(--border-soft)", 
        background: "var(--bg-surface)",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        gap: "12px"
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div style={{ 
            background: "#eff6ff", 
            color: "#2563eb", 
            width: "36px", 
            height: "36px", 
            borderRadius: "8px", 
            display: "flex", 
            alignItems: "center", 
            justifyContent: "center" 
          }}>
            <BarChart3 size={20} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: "16px", color: "var(--text-main)", fontWeight: 700 }}>
              Riesgos e Impacto Financiero por Planta
            </h3>
            <p style={{ margin: 0, fontSize: "12px", color: "var(--d4ia-gris-texto)" }}>
              Distribución de criticidad de proyectos y valor de impacto financiero consolidado
            </p>
          </div>
        </div>

        {/* Controles de ordenamiento y métricas rápidas */}
        <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
          {/* Quick Metrics */}
          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <span style={{ 
              background: "white", 
              border: "1px solid var(--border-soft)", 
              padding: "4px 10px", 
              borderRadius: "8px", 
              fontSize: "12px", 
              color: "#475569",
              display: "flex",
              alignItems: "center",
              gap: "4px"
            }}>
              <Building2 size={14} color="#64748b" /> <b>{totals.totalPlantas}</b> plantas
            </span>
            {totals.totalImpacto > 0 && (
              <span style={{ 
                background: "#eff6ff", 
                border: "1px solid #bfdbfe", 
                padding: "4px 10px", 
                borderRadius: "8px", 
                fontSize: "12px", 
                color: "#1e40af",
                display: "flex",
                alignItems: "center",
                gap: "4px",
                fontWeight: 700
              }}>
                <TrendingUp size={14} color="#2563eb" /> Impacto Total: {formatCurrencyShort(totals.totalImpacto)}
              </span>
            )}
          </div>

          {/* Selector de Orden */}
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <ArrowUpDown size={14} color="#64748b" />
            <span style={{ fontSize: "12px", color: "#64748b", fontWeight: 600 }}>Ordenar por:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              style={{
                fontSize: "12px",
                fontWeight: 600,
                color: "#1e293b",
                background: "white",
                border: "1px solid var(--border-soft)",
                borderRadius: "6px",
                padding: "5px 10px",
                cursor: "pointer",
                outline: "none"
              }}
            >
              <option value="impacto">Mayor Impacto Financiero</option>
              <option value="caducidad">Fecha de Caducidad (Más próxima)</option>
              <option value="proyectos">Mayor Cantidad de Proyectos</option>
              <option value="critico">Mayor Riesgo Crítico</option>
              <option value="alfabetico">Nombre de Planta (A-Z)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Contenedor del Gráfico */}
      <div style={{ padding: "16px 20px 20px 20px" }}>
        {sortedPlants.length === 0 ? (
          <div style={{ padding: "60px 20px", textAlign: "center", color: "var(--d4ia-gris-texto)" }}>
            No hay proyectos ni plantas disponibles para los filtros seleccionados.
          </div>
        ) : (
          <ReactECharts 
            option={option} 
            notMerge={true} 
            style={{ height: "460px", width: "100%" }} 
          />
        )}
      </div>
    </div>
  );
}
