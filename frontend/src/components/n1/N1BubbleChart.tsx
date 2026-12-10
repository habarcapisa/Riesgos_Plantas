import ReactECharts from "echarts-for-react";
import type { N1GeneralData } from "../../types/n1";

interface Props {
  data: N1GeneralData[];
  onBubbleClick?: (plant: N1GeneralData) => void;
}

export function N1BubbleChart({ data, onBubbleClick }: Props) {
  const normalData: any[] = [];
  const effectData: any[] = [];

  data.forEach(item => {
    const x = (item.cantidad_casos_crisis || 0) + (item.cantidad_regulatorio || 0) + (item.cantidad_proyectos_estrategicos || 0) + (item.cantidad_riesgos_mara || 0) + (item.cantidad_gmp_regulatorio || 0);
    const y = item.riesgo || 0;
    
    let color = "#4CAF50"; // Default Bajo
    const criticidad = (item.criticidad_final || "").toLowerCase();
    if (criticidad.includes("crítico") || criticidad.includes("critico") || criticidad.includes("crtico") || criticidad.includes("cr?tico")) color = "#ef4444";
    else if (criticidad.includes("mayor")) color = "#f97316";
    else if (criticidad.includes("moderada")) color = "#eab308";
    else if (criticidad.includes("bajo")) color = "#4CAF50";

    const point = {
      name: item.planta,
      value: [x, y],
      itemStyle: { color },
      label: { color: color }, // Heredar el color de la burbuja
      raw: item
    };

    if ((item.cantidad_proyectos_estrategicos || 0) > 0) {
      effectData.push(point);
    } else {
      normalData.push(point);
    }
  });

  const option = {
    backgroundColor: "transparent",
    grid: { top: 60, right: 40, bottom: 85, left: 60 },
    dataZoom: [
      {
        type: "slider",
        show: true,
        xAxisIndex: [0],
        start: 0,
        end: 100,
        bottom: 40,
        height: 20,
        borderColor: "transparent",
        backgroundColor: "#f1f5f9",
        fillerColor: "#e2e8f0",
        handleStyle: { color: "#94a3b8", borderColor: "#64748b" }
      },
      {
        type: "inside",
        xAxisIndex: [0],
        start: 0,
        end: 100
      }
    ],
    tooltip: {
      trigger: "item",
      enterable: true,
      formatter: (params: any) => {
        const d = params.data.raw as N1GeneralData;
        const total = (d.cantidad_casos_crisis || 0) + (d.cantidad_regulatorio || 0) + (d.cantidad_proyectos_estrategicos || 0) + (d.cantidad_riesgos_mara || 0) + (d.cantidad_gmp_regulatorio || 0);
        

        return `
            <div style="max-width: 400px; white-space: normal;">
              <div style="font-weight: bold; font-size: 14px; margin-bottom: 8px; border-bottom: 1px solid #ccc; padding-bottom: 4px;">
                ${d.planta} <span style="font-weight: normal; color: #666; font-size: 12px;">(${d.criticidad_final})</span>
              </div>
              
              <div style="display: flex; flex-direction: column; gap: 4px; font-size: 12px; margin-bottom: 12px; padding-bottom: 8px; border-bottom: 1px solid #eee;">
                  <div><b>Ponderación Riesgo (Y):</b> ${d.riesgo}%</div>
                  <div><b>Riesgos Abiertos (X):</b> </div>
                </div>

              <div style="font-size: 11px; color: #334155; margin-bottom: 12px; display: flex; flex-direction: column; gap: 8px;">
                <div>
                  <div style="font-size: 10px; font-weight: bold; color: #64748b; border-bottom: 1px dashed #cbd5e1; margin-bottom: 4px; padding-bottom: 2px;">ESTABLECIMIENTO</div>
                  <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
                    <div>Proy. Estratégicos: ${d.cantidad_proyectos_estrategicos || 0}</div>
                    <div>Casos Crisis: ${d.cantidad_casos_crisis || 0}</div>
                  </div>
                </div>
                
                <div>
                  <div style="font-size: 10px; font-weight: bold; color: #64748b; border-bottom: 1px dashed #cbd5e1; margin-bottom: 4px; padding-bottom: 2px;">PRODUCTO</div>
                  <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
                    <div>Riesgos MARA: ${d.cantidad_riesgos_mara || 0}</div>
                  </div>
                </div>

                <div>
                  <div style="font-size: 10px; font-weight: bold; color: #64748b; border-bottom: 1px dashed #cbd5e1; margin-bottom: 4px; padding-bottom: 2px;">REGULATORIO</div>
                  <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
                    <div>GMP Regulatorio: ${d.cantidad_gmp_regulatorio || 0}</div>
                    <div>Regulatorios: ${d.cantidad_regulatorio || 0}</div>
                  </div>
                </div>
              </div>

              
            </div>
          `;
      }
    },
    xAxis: {
      type: "value",
      name: "Volumen de Riesgos Abiertos",
      nameLocation: "middle",
      nameGap: 65,
      nameTextStyle: { fontWeight: "bold", fontSize: 13, color: "#334155" },
      splitLine: { show: true, lineStyle: { type: "dashed", color: "#e2e8f0" } },
      axisLabel: { color: "#64748b" }
    },
    yAxis: {
      type: "value",
      name: "Ponderación de Riesgo (%)",
      nameLocation: "middle",
      nameGap: 40,
      min: 0,
      max: 100,
      nameTextStyle: { fontWeight: "bold", fontSize: 13, color: "#334155" },
      splitLine: { show: true, lineStyle: { type: "dashed", color: "#e2e8f0" } },
      axisLabel: { color: "#64748b" }
    },
    series: [
      {
        type: "scatter",
        symbolSize: (data: any) => {
          return 35;
        },
        data: normalData,
        label: { show: true, formatter: "{b}", position: "top", fontSize: 12, fontWeight: "bold" }, cursor: "pointer",
        itemStyle: {
          shadowBlur: 10,
          shadowColor: "rgba(0, 0, 0, 0.1)",
          shadowOffsetY: 5
        }
      },
      {
        type: "effectScatter",
        symbolSize: (data: any) => {
          return 35;
        },
        data: effectData,
        showEffectOn: "render",
        rippleEffect: {
          brushType: "stroke",
          scale: 3.5
        },
        label: { show: true, formatter: "{b}", position: "top", fontSize: 12, fontWeight: "bold" }, cursor: "pointer",
        itemStyle: {
          shadowBlur: 10,
          shadowColor: "rgba(0, 0, 0, 0.1)",
          shadowOffsetY: 5
        }
      }
    ]
  };

  const onEvents = {
    'click': (params: any) => {
      if (params.data && params.data.raw) {
        onBubbleClick?.(params.data.raw);
      }
    }
  };

  return (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "white", borderRadius: "12px", padding: "20px", boxShadow: "0 1px 3px rgba(0,0,0,0.1)", border: "1px solid #e2e8f0" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <h2 style={{ fontSize: "16px", fontWeight: "600", color: "#1e293b", margin: 0 }}>Mapa de Criticidad General</h2>
        <div style={{ display: "flex", gap: "16px", fontSize: "13px", color: "#64748b", alignItems: "center", fontWeight: "500" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <div style={{ width: "12px", height: "12px", borderRadius: "50%", background: "#ef4444", boxShadow: "0 2px 4px rgba(239, 68, 68, 0.3)" }}></div>
            <span>Crítico</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <div style={{ width: "12px", height: "12px", borderRadius: "50%", background: "#f97316", boxShadow: "0 2px 4px rgba(249, 115, 22, 0.3)" }}></div>
            <span>Mayor</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <div style={{ width: "12px", height: "12px", borderRadius: "50%", background: "#eab308", boxShadow: "0 2px 4px rgba(234, 179, 8, 0.3)" }}></div>
            <span>Moderada</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <div style={{ width: "12px", height: "12px", borderRadius: "50%", background: "#4CAF50", boxShadow: "0 2px 4px rgba(76, 175, 80, 0.3)" }}></div>
            <span>Bajo</span>
          </div>
        </div>
      </div>
      <div style={{ flex: 1, minHeight: 0 }}>
        <ReactECharts option={option} onEvents={onEvents} style={{ height: "100%", width: "100%" }} opts={{ renderer: "canvas" }} />
      </div>
    </div>
  );

  return (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "white", borderRadius: "12px", padding: "20px", boxShadow: "0 1px 3px rgba(0,0,0,0.1)", border: "1px solid #e2e8f0" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <h2 style={{ fontSize: "16px", fontWeight: "600", color: "#1e293b", margin: 0 }}>Mapa de Criticidad General</h2>
        <div style={{ display: "flex", gap: "16px", fontSize: "13px", color: "#64748b", alignItems: "center", fontWeight: "500" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <div style={{ width: "12px", height: "12px", borderRadius: "50%", background: "#ef4444", boxShadow: "0 2px 4px rgba(239, 68, 68, 0.3)" }}></div>
            <span>Crítico</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <div style={{ width: "12px", height: "12px", borderRadius: "50%", background: "#f97316", boxShadow: "0 2px 4px rgba(249, 115, 22, 0.3)" }}></div>
            <span>Mayor</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <div style={{ width: "12px", height: "12px", borderRadius: "50%", background: "#eab308", boxShadow: "0 2px 4px rgba(234, 179, 8, 0.3)" }}></div>
            <span>Moderada</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <div style={{ width: "12px", height: "12px", borderRadius: "50%", background: "#4CAF50", boxShadow: "0 2px 4px rgba(76, 175, 80, 0.3)" }}></div>
            <span>Bajo</span>
          </div>
        </div>
      </div>
      <div style={{ flex: 1, minHeight: 0 }}>
        <ReactECharts option={option} style={{ height: "100%", width: "100%" }} opts={{ renderer: "canvas" }} />
      </div>
    </div>
  );
}
