import { useState } from "react";
import ReactECharts from "echarts-for-react";
import { N2RiskData } from "../../types/n2";
import { ChevronRight, ChevronLeft, Check, Minus, Flag, Info, CheckCircle2, AlertTriangle, Clock } from "lucide-react";

interface N2BubbleChartProps {
  data: N2RiskData[];
}

export function N2BubbleChart({ data }: N2BubbleChartProps) {
  const [activePanel, setActivePanel] = useState<"chart" | "table">("chart");

  const getRiskColor = (nivel: string) => {
    if (!nivel) return "#999";
    const norm = nivel.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    if (norm === "critico" || norm === "rojo") return "#F44336";
    if (norm === "mayor" || norm === "alto" || norm === "naranja") return "#FF9800";
    if (norm === "moderado" || norm === "amarillo") return "#FFC107";
    if (norm === "menor" || norm === "bajo" || norm === "verde") return "#4CAF50";
    return "#999";
  };

  const dataSafe = data || [];

  // Separación de riesgos: Remediados vs Activos/Contenidos
  const remediatedData = dataSafe.filter(item => {
    if (!item) return false;
    const normRem = (item.estatus_remediacion || '').normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
    return normRem === 'cerrado' || normRem === 'cerrada';
  });

  const activeData = dataSafe.filter(item => {
    if (!item) return false;
    const normRem = (item.estatus_remediacion || '').normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
    return normRem !== 'cerrado' && normRem !== 'cerrada';
  });

  // En el gráfico solo van los activos/contenidos con fecha
  const dataWithDates = activeData.filter(item => item && item.fecha_caducidad);

  const maxImpact = Math.max(
    0,
    ...dataWithDates.map(item => item.impacto_financiero || 0)
  );

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Proyectos caducados vs en tiempo (con fecha de caducidad)
  const expiredProjects = dataWithDates.filter(item => {
    const itemDate = new Date(item.fecha_caducidad!);
    return itemDate.getTime() < today.getTime();
  }).sort((a, b) => new Date(a.fecha_caducidad!).getTime() - new Date(b.fecha_caducidad!).getTime());

  const onTimeProjects = dataWithDates.filter(item => {
    const itemDate = new Date(item.fecha_caducidad!);
    return itemDate.getTime() >= today.getTime();
  }).sort((a, b) => new Date(a.fecha_caducidad!).getTime() - new Date(b.fecha_caducidad!).getTime());

  const normalData: any[] = [];
  const alarmingData: any[] = [];

  dataWithDates.forEach(item => {
    const hasImpact = item.impacto_financiero != null && item.impacto_financiero > 0;
    
    // Tamaño base optimizado: 24px para rombos (sin impacto) para que no se pierdan visualmente
    let size = 24;
    if (hasImpact && maxImpact > 0) {
      const ratio = Math.sqrt(item.impacto_financiero) / Math.sqrt(maxImpact);
      size = 18 + (ratio * 42);
    }

    const itemDate = new Date(item.fecha_caducidad!);
    const diffTime = itemDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 3600 * 24));

    // Normalización de estatus de Contención
    const normContencion = (item.estatus_contencion || '').normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
    const isContencionCerrada = normContencion === 'cerrado' || normContencion === 'cerrada';

    // Si está contenido, no genera alarma de radar ni onda expansiva
    const isAlarming = diffDays <= 30 && !isContencionCerrada;
    const hasBlueRing = isContencionCerrada;

    const dataPoint = {
      name: item.planta || "Sin Planta",
      value: [
        itemDate.getTime(),
        item.ponderacion_riesgo || 0,
        item.impacto_financiero,
        size
      ],
      symbol: hasImpact ? "circle" : "diamond",
      itemStyle: {
        color: getRiskColor(item.nivel_riesgo || ''),
        borderColor: hasBlueRing ? '#2563EB' : '#ffffff',
        borderWidth: hasBlueRing ? 3.5 : 1.5,
        borderType: 'solid',
        opacity: 0.95
      },
      raw: item
    };

    if (isAlarming) {
      alarmingData.push(dataPoint);
    } else {
      normalData.push(dataPoint);
    }
  });

  const todayStr = today.toISOString().split('T')[0];

  const option = {
    grid: {
      top: 40,
      right: 40,
      bottom: 85,
      left: 60
    },
    tooltip: {
      trigger: "item",
      enterable: true,
      confine: true,
      backgroundColor: "rgba(255, 255, 255, 0.98)",
      borderColor: "#e2e8f0",
      borderWidth: 1,
      padding: [10, 12],
      extraCssText: "box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.15), 0 8px 10px -6px rgba(0, 0, 0, 0.1); border-radius: 8px; z-index: 100; pointer-events: auto;",
      formatter: (params: any) => {
        if (params.componentType === 'markLine') return `<b>Día de hoy</b><br/>${todayStr}`;
        if (!params.data || !params.data.raw) return params.name || '';
        const d = params.data.raw as N2RiskData;
        const impacto = d.impacto_financiero != null ? "$" + d.impacto_financiero.toLocaleString() : "N/D";
        
        const iDate = new Date(d.fecha_caducidad!);
        const diffTime = iDate.getTime() - today.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 3600 * 24));
        const nCont = (d.estatus_contencion || '').normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
        const isContCerrada = nCont === 'cerrado' || nCont === 'cerrada';
        
        let statusHtml = "";
        if (isContCerrada) {
            const contLabel = d.mes_cierre_contencion ? `Contención: Cerrado (${d.mes_cierre_contencion})` : `Contención: Cerrado`;
            statusHtml = `<div style="color: #2563eb; font-weight: 700; margin-top: 10px; padding-top: 8px; border-top: 1px dashed #cbd5e1; font-size: 13px; display: flex; align-items: center; gap: 6px;"><span>🛡️</span> <span>${contLabel}</span></div>`;
        } else if (diffDays < 0) {
            statusHtml = `<div style="color: #dc2626; font-weight: 700; margin-top: 10px; padding-top: 8px; border-top: 1px dashed #cbd5e1; font-size: 13px; display: flex; align-items: center; gap: 6px;">⚠️ <span>Caducado hace ${Math.abs(diffDays)} días</span></div>`;
        } else if (diffDays <= 30) {
            statusHtml = `<div style="color: #ea580c; font-weight: 700; margin-top: 10px; padding-top: 8px; border-top: 1px dashed #cbd5e1; font-size: 13px; display: flex; align-items: center; gap: 6px;">⚠️ <span>Caduca en ${diffDays} días</span></div>`;
        } else {
            statusHtml = `<div style="color: #16a34a; font-weight: 700; margin-top: 10px; padding-top: 8px; border-top: 1px dashed #cbd5e1; font-size: 13px; display: flex; align-items: center; gap: 6px;">✅ <span>Caduca en ${diffDays} días</span></div>`;
        }

        const badge = getRiskBadgeColor(d.nivel_riesgo || '');
        
        return `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; width: 320px; max-width: 340px; max-height: 420px; overflow-y: auto; white-space: normal; word-break: break-word; line-height: 1.45;">
            <div style="font-weight: 700; font-size: 14px; color: #0f172a; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; margin-bottom: 8px;">
              ${d.planta || "Sin Planta"}
            </div>
            
            <div style="display: flex; flex-direction: column; gap: 5px; font-size: 12px;">
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <span style="color: #64748b; font-weight: 500;">Fecha Caducidad:</span>
                <span style="color: #1e293b; font-weight: 600;">${d.fecha_caducidad || 'N/D'}</span>
              </div>
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <span style="color: #64748b; font-weight: 500;">Nivel de Riesgo:</span>
                <span style="background: ${badge.bg}; color: ${badge.color}; padding: 2px 8px; border-radius: 6px; font-weight: 700; font-size: 11px;">
                  ${d.nivel_riesgo || 'N/A'}
                </span>
              </div>
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <span style="color: #64748b; font-weight: 500;">Impacto Financiero:</span>
                <span style="color: #1e293b; font-weight: 600;">${impacto}</span>
              </div>

              <div style="border-top: 1px solid #f1f5f9; padding-top: 6px; margin-top: 2px;">
                <div style="color: #64748b; font-weight: 500; font-size: 11.5px; margin-bottom: 2px;">Riesgo:</div>
                <div style="color: #1e293b; font-weight: 600; font-size: 12px;">${d.riesgo || 'N/D'}</div>
              </div>

              <div style="border-top: 1px solid #f1f5f9; padding-top: 4px;">
                <div style="color: #64748b; font-weight: 500; font-size: 11.5px; margin-bottom: 2px;">Riesgo de Negocio:</div>
                <div style="color: #1e293b; font-weight: 600; font-size: 12px;">${d.riesgo_de_negocio || 'N/D'}</div>
              </div>

              ${d.subsistemas ? `
              <div style="border-top: 1px solid #f1f5f9; padding-top: 4px;">
                <div style="color: #64748b; font-weight: 500; font-size: 11.5px; margin-bottom: 2px;">Subsistema:</div>
                <div style="color: #1e293b; font-weight: 600; font-size: 12px;">${d.subsistemas}</div>
              </div>` : ''}
            </div>

            ${statusHtml}
          </div>
        `;
      }
    },
    dataZoom: [
      {
        type: "slider",
        show: true,
        xAxisIndex: [0],
        start: 0,
        end: 100,
        bottom: 40,
        height: 20
      },
      {
        type: "inside",
        xAxisIndex: [0],
        start: 0,
        end: 100
      }
    ],
    xAxis: {
      type: "time",
      name: "Fecha de Caducidad",
      nameLocation: "middle",
      nameGap: 65,
      axisLabel: {
        hideOverlap: true,
        formatter: (value: number) => {
          const date = new Date(value);
          const monthNames = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
          return `${monthNames[date.getMonth()]} ${date.getFullYear()}`;
        }
      },
      splitLine: {
        show: true,
        lineStyle: {
          color: "#eee",
          type: "dashed"
        }
      }
    },
    yAxis: {
      type: "value",
      name: "",
      nameLocation: "middle",
      nameGap: 40,
      min: 0,
      max: 100,
      splitLine: {
        show: true,
        lineStyle: {
          color: "#eee"
        }
      }
    },
    series: [
      {
        name: "Plantas Seguras",
        type: "scatter",
        z: 2,
        symbolSize: (val: any) => val[3],
        label: {
          show: true,
          formatter: "{b}",
          position: "top",
          color: "inherit",
          fontSize: 11
        },
        markLine: {
          symbol: ['none', 'none'],
          label: {
            show: true,
            formatter: () => {
              const mNames = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"];
              return `HOY (${today.getDate().toString().padStart(2, '0')}-${mNames[today.getMonth()]})`;
            },
            position: 'end',
            color: '#3b82f6',
            fontSize: 11,
            fontWeight: 'bold',
            padding: [0, 0, 2, 0]
          },
          lineStyle: {
            color: '#3b82f6',
            type: 'dashed',
            width: 2,
            opacity: 0.8
          },
          data: [
            { xAxis: today.getTime() }
          ]
        },
        data: normalData
      },
      {
        name: "Plantas Críticas (Alarma)",
        type: "effectScatter",
        z: 3,
        showEffectOn: 'render',
        rippleEffect: {
          brushType: 'stroke',
          scale: 3.5,
          period: 3
        },
        symbolSize: (val: any) => val[3],
        label: {
          show: true,
          formatter: "{b}",
          position: "top",
          color: "inherit",
          fontSize: 12,
          fontWeight: 'bold'
        },
        data: alarmingData
      }
    ]
  };

  const getRiskWeight = (nivel?: string) => {
    const norm = (nivel || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
    if (norm === "critico" || norm === "rojo") return 3;
    if (norm === "mayor" || norm === "alto" || norm === "naranja") return 2;
    if (norm === "menor" || norm === "bajo" || norm === "verde" || norm === "moderado" || norm === "amarillo") return 1;
    return 0;
  };

  const tableData = [...dataSafe].sort((a, b) => {
    // 1. Fecha de Caducidad (cronológico ascendente; con fecha primero, sin fecha al final)
    const hasDateA = Boolean(a.fecha_caducidad && a.fecha_caducidad.trim() !== "");
    const hasDateB = Boolean(b.fecha_caducidad && b.fecha_caducidad.trim() !== "");
    if (hasDateA !== hasDateB) {
      return hasDateA ? -1 : 1;
    }
    if (hasDateA && hasDateB) {
      const timeA = new Date(a.fecha_caducidad!).getTime();
      const timeB = new Date(b.fecha_caducidad!).getTime();
      if (!isNaN(timeA) && !isNaN(timeB) && timeA !== timeB) {
        return timeA - timeB;
      }
    }

    // 2. Impacto Financiero (descendente: mayor a menor)
    const impA = typeof a.impacto_financiero === "number" && !isNaN(a.impacto_financiero) ? a.impacto_financiero : 0;
    const impB = typeof b.impacto_financiero === "number" && !isNaN(b.impacto_financiero) ? b.impacto_financiero : 0;
    if (impA !== impB) {
      return impB - impA;
    }

    // 3. Nivel de Riesgo (Crítico > Mayor > Menor)
    const weightA = getRiskWeight(a.nivel_riesgo);
    const weightB = getRiskWeight(b.nivel_riesgo);
    if (weightA !== weightB) {
      return weightB - weightA;
    }

    // 4. Orden alfabético por Planta (A-Z)
    const plantaA = (a.planta || "").trim();
    const plantaB = (b.planta || "").trim();
    return plantaA.localeCompare(plantaB, "es", { sensitivity: "base" });
  });

  const renderCheck = (value?: string) => {
    const norm = value?.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    if (norm === "si" || norm === "true" || norm === "1") {
      return <Check size={20} color="#10b981" style={{ margin: "auto" }} strokeWidth={3} />;
    }
    return <Minus size={20} color="#cbd5e1" style={{ margin: "auto" }} />;
  };

  const getRiskBadgeColor = (nivel: string) => {
    if (!nivel) return { bg: '#f1f5f9', color: '#64748b' };
    const norm = nivel.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    switch (norm) {
      case 'rojo':
      case 'critico':
        return { bg: '#fee2e2', color: '#b91c1c' };
      case 'naranja':
      case 'mayor':
      case 'alto':
        return { bg: '#ffedd5', color: '#c2410c' };
      case 'amarillo':
      case 'moderado':
        return { bg: '#fef9c3', color: '#b45309' };
      case 'verde':
      case 'menor':
      case 'bajo':
        return { bg: '#dcfce7', color: '#15803d' };
      default:
        return { bg: '#f1f5f9', color: '#64748b' };
    }
  };

  const noDateGroups: Record<string, { items: N2RiskData[], color: string }> = {
    Crítico: { items: [], color: '#F44336' },
    Mayor: { items: [], color: '#FF9800' },
    Menor: { items: [], color: '#4CAF50' },
  };

  // Solo riesgos activos/contenidos sin fecha van a las banderas
  const dataWithoutDates = activeData.filter(item => item && !item.fecha_caducidad);
  dataWithoutDates.forEach(item => {
    const norm = (item.nivel_riesgo || '').normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    if (norm === 'critico' || norm === 'rojo') noDateGroups['Crítico'].items.push(item);
    else if (norm === 'mayor' || norm === 'alto' || norm === 'naranja' || norm === 'moderado' || norm === 'amarillo') noDateGroups['Mayor'].items.push(item);
    else if (norm === 'menor' || norm === 'bajo' || norm === 'verde') noDateGroups['Menor'].items.push(item);
    else {
      noDateGroups['Menor'].items.push(item);
    }
  });

  Object.values(noDateGroups).forEach(group => {
    group.items.sort((a, b) => {
      const aImpact = typeof a.impacto_financiero === 'number' && !isNaN(a.impacto_financiero) && a.impacto_financiero > 0 ? a.impacto_financiero : 0;
      const bImpact = typeof b.impacto_financiero === 'number' && !isNaN(b.impacto_financiero) && b.impacto_financiero > 0 ? b.impacto_financiero : 0;
      
      const aHasImpact = aImpact > 0 ? 1 : 0;
      const bHasImpact = bImpact > 0 ? 1 : 0;
      
      // 1. Los elementos con impacto financiero van primero
      if (aHasImpact !== bHasImpact) {
        return bHasImpact - aHasImpact;
      }
      
      // 2. Si ambos tienen impacto financiero, de mayor a menor monto
      if (aHasImpact === 1 && bHasImpact === 1) {
        const diff = bImpact - aImpact;
        if (diff !== 0) return diff;
      }

      // 3. Si no tienen impacto financiero (o es igual), orden alfabético por Planta (A-Z)
      const plantaA = (a.planta || 'Sin definir').trim();
      const plantaB = (b.planta || 'Sin definir').trim();
      const cmpPlanta = plantaA.localeCompare(plantaB, 'es', { sensitivity: 'base' });
      if (cmpPlanta !== 0) return cmpPlanta;

      // 4. Por último, orden alfabético por Riesgo (A-Z)
      const riesgoA = (a.riesgo || '').trim();
      const riesgoB = (b.riesgo || '').trim();
      return riesgoA.localeCompare(riesgoB, 'es', { sensitivity: 'base' });
    });
  });

  // Ordenar remediados: con impacto financiero de mayor a menor, luego alfabético
  const sortedRemediated = [...remediatedData].sort((a, b) => {
    const aImpact = typeof a.impacto_financiero === 'number' && !isNaN(a.impacto_financiero) && a.impacto_financiero > 0 ? a.impacto_financiero : 0;
    const bImpact = typeof b.impacto_financiero === 'number' && !isNaN(b.impacto_financiero) && b.impacto_financiero > 0 ? b.impacto_financiero : 0;
    
    const aHasImpact = aImpact > 0 ? 1 : 0;
    const bHasImpact = bImpact > 0 ? 1 : 0;
    
    if (aHasImpact !== bHasImpact) {
      return bHasImpact - aHasImpact;
    }
    if (aHasImpact === 1 && bHasImpact === 1) {
      const diff = bImpact - aImpact;
      if (diff !== 0) return diff;
    }
    const cmpPlanta = (a.planta || 'Sin definir').trim().localeCompare((b.planta || 'Sin definir').trim(), 'es', { sensitivity: 'base' });
    if (cmpPlanta !== 0) return cmpPlanta;
    return (a.riesgo || '').trim().localeCompare((b.riesgo || '').trim(), 'es', { sensitivity: 'base' });
  });

  return (
    <div style={{ background: "white", padding: "20px", borderRadius: "12px", border: "1px solid var(--border-soft)", boxShadow: "0 2px 8px rgba(0,0,0,0.04)", overflow: "hidden" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "16px", flexWrap: "wrap", gap: "12px" }}>
        <h3 style={{ margin: 0, fontSize: "16px", color: "#475569", paddingTop: "4px" }}>
          {activePanel === "chart" ? "Distribución temporal de proyectos estratégicos" : "Detalles de Impacto (Proyectos activos)"}
        </h3>
        
        <div style={{ display: "flex", alignItems: "center", gap: "24px" }}>
          {activePanel === "chart" ? (
            <>
              {/* Contenedor de Leyendas */}
              <div style={{ display: "flex", flexDirection: "column", gap: "8px", alignItems: "flex-end" }}>
                {/* Leyenda de Colores de Riesgo */}
                <div style={{ display: "flex", gap: "12px", fontSize: "12px", color: "var(--d4ia-gris-texto)", alignItems: "center" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                    <div style={{ width: "10px", height: "10px", borderRadius: "50%", background: "#F44336" }}></div>
                    <span>Crítico</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                    <div style={{ width: "10px", height: "10px", borderRadius: "50%", background: "#FF9800" }}></div>
                    <span>Mayor</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                    <div style={{ width: "10px", height: "10px", borderRadius: "50%", background: "#4CAF50" }}></div>
                    <span>Menor</span>
                  </div>
                </div>
                
                {/* Leyenda de Formas e Indicadores */}
                <div style={{ display: "flex", gap: "16px", fontSize: "12px", color: "var(--d4ia-gris-texto)", alignItems: "center", flexWrap: "wrap" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <div style={{ width: "12px", height: "12px", borderRadius: "50%", border: "1px solid #94a3b8" }}></div>
                    <span>Con impacto</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <div style={{ width: "10px", height: "10px", transform: "rotate(45deg)", border: "1px solid #94a3b8", marginLeft: "2px" }}></div>
                    <span>Sin impacto</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <div style={{ width: "12px", height: "12px", borderRadius: "50%", border: "2.5px solid #2563EB" }}></div>
                    <span>Contenido (1 anillo)</span>
                  </div>
                </div>
              </div>
              <button 
                onClick={() => setActivePanel("table")}
                style={{ 
                  display: "flex", alignItems: "center", gap: "6px", 
                  background: "var(--bg-surface)", border: "1px solid var(--border-soft)", 
                  padding: "8px 16px", borderRadius: "8px", cursor: "pointer", 
                  color: "var(--d4ia-azul-click)", fontWeight: 600, transition: "background 0.2s" 
                }}
              >
                Ver detalle de impacto <ChevronRight size={16} />
              </button>
            </>
          ) : (
            <button 
              onClick={() => setActivePanel("chart")}
              style={{ 
                display: "flex", alignItems: "center", gap: "6px", 
                background: "var(--bg-surface)", border: "1px solid var(--border-soft)", 
                padding: "8px 16px", borderRadius: "8px", cursor: "pointer", 
                color: "var(--d4ia-azul-click)", fontWeight: 600, transition: "background 0.2s" 
              }}
            >
              <ChevronLeft size={16} /> Volver al gráfico
            </button>
          )}
        </div>
      </div>

      <style>{`
        @keyframes flag-pulse-Crítico { 0% { box-shadow: 0 0 0 0 rgba(244, 67, 54, 0.6); } 70% { box-shadow: 0 0 0 10px rgba(244, 67, 54, 0); } 100% { box-shadow: 0 0 0 0 rgba(244, 67, 54, 0); } }
        @keyframes flag-pulse-Mayor { 0% { box-shadow: 0 0 0 0 rgba(255, 152, 0, 0.6); } 70% { box-shadow: 0 0 0 10px rgba(255, 152, 0, 0); } 100% { box-shadow: 0 0 0 0 rgba(255, 152, 0, 0); } }
        @keyframes flag-pulse-Menor { 0% { box-shadow: 0 0 0 0 rgba(76, 175, 80, 0.6); } 70% { box-shadow: 0 0 0 10px rgba(76, 175, 80, 0); } 100% { box-shadow: 0 0 0 0 rgba(76, 175, 80, 0); } }
        @keyframes flag-pulse-Alto { 0% { box-shadow: 0 0 0 0 rgba(255, 152, 0, 0.6); } 70% { box-shadow: 0 0 0 10px rgba(255, 152, 0, 0); } 100% { box-shadow: 0 0 0 0 rgba(255, 152, 0, 0); } }
        @keyframes flag-pulse-Moderado { 0% { box-shadow: 0 0 0 0 rgba(255, 193, 7, 0.6); } 70% { box-shadow: 0 0 0 10px rgba(255, 193, 7, 0); } 100% { box-shadow: 0 0 0 0 rgba(255, 193, 7, 0); } }
        @keyframes flag-pulse-Bajo { 0% { box-shadow: 0 0 0 0 rgba(76, 175, 80, 0.6); } 70% { box-shadow: 0 0 0 10px rgba(76, 175, 80, 0); } 100% { box-shadow: 0 0 0 0 rgba(76, 175, 80, 0); } }

        @keyframes flag-pulse-urgent-Crítico { 0%, 100% { transform: scale(1) rotate(0deg); box-shadow: 0 0 0 0 rgba(244, 67, 54, 0.9); } 25% { transform: scale(1.08) rotate(-4deg); box-shadow: 0 0 0 12px rgba(244, 67, 54, 0.4); } 50% { transform: scale(1.08) rotate(4deg); box-shadow: 0 0 0 20px rgba(244, 67, 54, 0); } 75% { transform: scale(1.08) rotate(-4deg); } }
        @keyframes flag-pulse-urgent-Mayor { 0%, 100% { transform: scale(1) rotate(0deg); box-shadow: 0 0 0 0 rgba(255, 152, 0, 0.9); } 25% { transform: scale(1.08) rotate(-4deg); box-shadow: 0 0 0 12px rgba(255, 152, 0, 0.4); } 50% { transform: scale(1.08) rotate(4deg); box-shadow: 0 0 0 20px rgba(255, 152, 0, 0); } 75% { transform: scale(1.08) rotate(-4deg); } }
        @keyframes flag-pulse-urgent-Menor { 0%, 100% { transform: scale(1) rotate(0deg); box-shadow: 0 0 0 0 rgba(76, 175, 80, 0.9); } 25% { transform: scale(1.08) rotate(-4deg); box-shadow: 0 0 0 12px rgba(76, 175, 80, 0.4); } 50% { transform: scale(1.08) rotate(4deg); box-shadow: 0 0 0 20px rgba(76, 175, 80, 0); } 75% { transform: scale(1.08) rotate(-4deg); } }
        @keyframes flag-pulse-urgent-Alto { 0%, 100% { transform: scale(1) rotate(0deg); box-shadow: 0 0 0 0 rgba(255, 152, 0, 0.9); } 25% { transform: scale(1.08) rotate(-4deg); box-shadow: 0 0 0 12px rgba(255, 152, 0, 0.4); } 50% { transform: scale(1.08) rotate(4deg); box-shadow: 0 0 0 20px rgba(255, 152, 0, 0); } 75% { transform: scale(1.08) rotate(-4deg); } }
        @keyframes flag-pulse-urgent-Moderado { 0%, 100% { transform: scale(1) rotate(0deg); box-shadow: 0 0 0 0 rgba(255, 193, 7, 0.9); } 25% { transform: scale(1.08) rotate(-4deg); box-shadow: 0 0 0 12px rgba(255, 193, 7, 0.4); } 50% { transform: scale(1.08) rotate(4deg); box-shadow: 0 0 0 20px rgba(255, 193, 7, 0); } 75% { transform: scale(1.08) rotate(-4deg); } }
        @keyframes flag-pulse-urgent-Bajo { 0%, 100% { transform: scale(1) rotate(0deg); box-shadow: 0 0 0 0 rgba(76, 175, 80, 0.9); } 25% { transform: scale(1.08) rotate(-4deg); box-shadow: 0 0 0 12px rgba(76, 175, 80, 0.4); } 50% { transform: scale(1.08) rotate(4deg); box-shadow: 0 0 0 20px rgba(76, 175, 80, 0); } 75% { transform: scale(1.08) rotate(-4deg); } }

        .custom-scrollbar::-webkit-scrollbar { width: 5px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: #f1f5f9; border-radius: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #94a3b8; }

        .status-pill-tooltip {
          visibility: hidden;
          opacity: 0;
          transition: visibility 0s 0.15s, opacity 0.15s linear;
        }
        .status-pill-container:hover .status-pill-tooltip {
          visibility: visible;
          opacity: 1;
          transition: opacity 0.15s linear;
        }

        .flag-tooltip {
          visibility: hidden;
          opacity: 0;
          transition: visibility 0s 0.2s, opacity 0.2s linear;
        }
        .flag-container:hover .flag-tooltip {
          visibility: visible;
          opacity: 1;
          transition: opacity 0.2s linear;
        }
        .flag-container:hover .flag-icon-bg {
          animation: none !important;
        }

        .y-axis-container {
          position: absolute;
          left: 6px;
          top: 50%;
          transform: translateY(-50%);
          display: flex;
          align-items: center;
          gap: 6px;
          z-index: 10;
        }

        .y-axis-label {
          writing-mode: vertical-rl;
          transform: rotate(180deg);
          font-size: 12px;
          font-weight: 600;
          color: #464646;
          font-family: sans-serif;
        }

        .y-axis-info-icon {
          color: #94a3b8;
          cursor: help;
          transition: color 0.2s;
        }
        
        .y-axis-container:hover .y-axis-info-icon {
          color: #3b82f6;
        }

        .y-axis-tooltip {
          visibility: hidden;
          opacity: 0;
          position: absolute;
          left: 32px;
          top: 50%;
          transform: translateY(-50%);
          width: 260px;
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          box-shadow: 0 10px 25px rgba(0,0,0,0.15);
          padding: 12px;
          text-align: left;
          transition: visibility 0s 0.2s, opacity 0.2s linear;
          z-index: 50;
        }
        
        .y-axis-container:hover .y-axis-tooltip {
          visibility: visible;
          opacity: 1;
          transition: opacity 0.2s linear;
        }
      `}</style>

      <div style={{ display: "flex", gap: "16px", width: "100%", height: "450px" }}>
        {/* Gráfico Temporal o Tabla de Detalle */}
        <div style={{ position: "relative", flex: 1, height: "100%", minWidth: 0 }}>
          {/* Panel del Gráfico */}
          <div style={{ 
            position: "absolute", top: 0, left: 0, width: "100%", height: "100%", 
            transform: activePanel === "chart" ? "translateX(0)" : "translateX(-100%)",
            opacity: activePanel === "chart" ? 1 : 0,
            pointerEvents: activePanel === "chart" ? "auto" : "none",
            transition: "transform 0.4s ease-in-out, opacity 0.4s ease-in-out"
          }}>
            {/* Custom Y-Axis Label con Tooltip */}
            <div className="y-axis-container">
              <div className="y-axis-label">Ponderación de Riesgo</div>
              <Info size={16} className="y-axis-info-icon" />
              <div className="y-axis-tooltip">
                <h4 style={{ margin: '0 0 10px 0', fontSize: '13px', color: '#0f172a', borderBottom: '1px solid #f1f5f9', paddingBottom: '6px' }}>
                  Cálculo de Ponderación (100%)
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12px', color: '#475569' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>🧑‍⚕️ Paciente</span> <b>30%</b></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>📜 Vigencia/Expiración</span> <b>25%</b></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>💰 Negocio $</span> <b>20%</b></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>🔍 Detectabilidad</span> <b>10%</b></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>🔗 Relación otro riesgo</span> <b>10%</b></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>🏢 Reputación</span> <b>5%</b></div>
                </div>
              </div>
            </div>

            {/* Badges Flotantes de Estado Temporal (Caducados vs En Tiempo) */}
            <div style={{
              position: "absolute",
              bottom: "8px",
              left: "65px",
              right: "20px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              zIndex: 20,
              pointerEvents: "none"
            }}>
              {/* Card Izquierdo: Caducados */}
              <div className="status-pill-container" style={{ position: "relative", pointerEvents: "auto" }}>
                <div style={{
                  background: expiredProjects.length > 0 ? "#fef2f2" : "#f8fafc",
                  border: `1.5px solid ${expiredProjects.length > 0 ? "#fca5a5" : "#e2e8f0"}`,
                  borderRadius: "20px",
                  padding: "4px 12px",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  fontSize: "12px",
                  fontWeight: 700,
                  color: expiredProjects.length > 0 ? "#b91c1c" : "#64748b",
                  boxShadow: "0 2px 6px rgba(0,0,0,0.06)",
                  cursor: expiredProjects.length > 0 ? "pointer" : "default",
                  transition: "all 0.2s ease"
                }}>
                  <AlertTriangle size={14} color={expiredProjects.length > 0 ? "#dc2626" : "#94a3b8"} />
                  <span>{expiredProjects.length} {expiredProjects.length === 1 ? "Caducado" : "Caducados"}</span>
                </div>

                {expiredProjects.length > 0 && (
                  <div className="status-pill-tooltip custom-scrollbar" style={{
                    position: "absolute",
                    bottom: "34px",
                    left: "0",
                    width: "320px",
                    maxHeight: "260px",
                    overflowY: "auto",
                    background: "white",
                    border: "1px solid #e2e8f0",
                    borderRadius: "10px",
                    boxShadow: "0 10px 25px -5px rgba(0,0,0,0.15)",
                    padding: "12px",
                    zIndex: 100
                  }}>
                    <div style={{ borderBottom: "1px solid #fee2e2", paddingBottom: "6px", marginBottom: "8px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontSize: "12px", fontWeight: 700, color: "#991b1b" }}>Proyectos Caducados / Vencidos</span>
                      <span style={{ fontSize: "11px", fontWeight: 700, background: "#fee2e2", color: "#b91c1c", padding: "1px 6px", borderRadius: "8px" }}>{expiredProjects.length}</span>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                      {expiredProjects.map((p, idx) => {
                        const iDate = new Date(p.fecha_caducidad!);
                        const diffTime = today.getTime() - iDate.getTime();
                        const daysAgo = Math.ceil(diffTime / (1000 * 3600 * 24));
                        const bStyle = getRiskBadgeColor(p.nivel_riesgo || "");
                        return (
                          <div key={idx} style={{ padding: "6px 8px", background: "#fff5f5", borderRadius: "6px", border: "1px solid #fed7d7", fontSize: "11px" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2px" }}>
                              <span style={{ fontWeight: 700, color: "#1e293b" }}>{p.planta || "Sin definir"}</span>
                              <span style={{ background: bStyle.bg, color: bStyle.color, padding: "1px 6px", borderRadius: "8px", fontWeight: 700, fontSize: "10px" }}>{p.nivel_riesgo}</span>
                            </div>
                            <div style={{ color: "#475569", marginBottom: "3px", lineHeight: "1.3" }}>{p.riesgo}</div>
                            <div style={{ color: "#dc2626", fontWeight: 600, fontSize: "10px" }}>
                              ⚠️ Venció el {p.fecha_caducidad} ({daysAgo} {daysAgo === 1 ? "día" : "días"} de retraso)
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Card Derecho: En Tiempo */}
              <div className="status-pill-container" style={{ position: "relative", pointerEvents: "auto" }}>
                <div style={{
                  background: onTimeProjects.length > 0 ? "#f0fdf4" : "#f8fafc",
                  border: `1.5px solid ${onTimeProjects.length > 0 ? "#bbf7d0" : "#e2e8f0"}`,
                  borderRadius: "20px",
                  padding: "4px 12px",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  fontSize: "12px",
                  fontWeight: 700,
                  color: onTimeProjects.length > 0 ? "#15803d" : "#64748b",
                  boxShadow: "0 2px 6px rgba(0,0,0,0.06)",
                  cursor: onTimeProjects.length > 0 ? "pointer" : "default",
                  transition: "all 0.2s ease"
                }}>
                  <Clock size={14} color={onTimeProjects.length > 0 ? "#16a34a" : "#94a3b8"} />
                  <span>{onTimeProjects.length} {onTimeProjects.length === 1 ? "En Tiempo" : "En Tiempo"}</span>
                </div>

                {onTimeProjects.length > 0 && (
                  <div className="status-pill-tooltip custom-scrollbar" style={{
                    position: "absolute",
                    bottom: "34px",
                    right: "0",
                    width: "320px",
                    maxHeight: "260px",
                    overflowY: "auto",
                    background: "white",
                    border: "1px solid #e2e8f0",
                    borderRadius: "10px",
                    boxShadow: "0 10px 25px -5px rgba(0,0,0,0.15)",
                    padding: "12px",
                    zIndex: 100
                  }}>
                    <div style={{ borderBottom: "1px solid #dcfce7", paddingBottom: "6px", marginBottom: "8px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontSize: "12px", fontWeight: 700, color: "#166534" }}>Proyectos En Tiempo / Vigentes</span>
                      <span style={{ fontSize: "11px", fontWeight: 700, background: "#dcfce7", color: "#15803d", padding: "1px 6px", borderRadius: "8px" }}>{onTimeProjects.length}</span>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                      {onTimeProjects.map((p, idx) => {
                        const iDate = new Date(p.fecha_caducidad!);
                        const diffTime = iDate.getTime() - today.getTime();
                        const daysLeft = Math.ceil(diffTime / (1000 * 3600 * 24));
                        const bStyle = getRiskBadgeColor(p.nivel_riesgo || "");
                        return (
                          <div key={idx} style={{ padding: "6px 8px", background: "#f0fdf4", borderRadius: "6px", border: "1px solid #bbf7d0", fontSize: "11px" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2px" }}>
                              <span style={{ fontWeight: 700, color: "#1e293b" }}>{p.planta || "Sin definir"}</span>
                              <span style={{ background: bStyle.bg, color: bStyle.color, padding: "1px 6px", borderRadius: "8px", fontWeight: 700, fontSize: "10px" }}>{p.nivel_riesgo}</span>
                            </div>
                            <div style={{ color: "#475569", marginBottom: "3px", lineHeight: "1.3" }}>{p.riesgo}</div>
                            <div style={{ color: "#15803d", fontWeight: 600, fontSize: "10px" }}>
                              ⏱️ Vence el {p.fecha_caducidad} (en {daysLeft} {daysLeft === 1 ? "día" : "días"})
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <ReactECharts option={option} notMerge={true} style={{ height: "450px", width: "100%" }} />
          </div>
          
          {/* Panel de la Tabla */}
          <div style={{ 
            position: "absolute", top: 0, left: 0, width: "100%", height: "100%", 
            transform: activePanel === "table" ? "translateX(0)" : "translateX(100%)",
            opacity: activePanel === "table" ? 1 : 0,
            pointerEvents: activePanel === "table" ? "auto" : "none",
            transition: "transform 0.4s ease-in-out, opacity 0.4s ease-in-out",
            overflowY: "auto",
            paddingRight: "8px"
          }}>
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "center" }}>
              <thead style={{ position: "sticky", top: 0, background: "var(--bg-deep)", zIndex: 1 }}>
                <tr style={{ color: "var(--d4ia-gris-texto)", fontSize: "11px", textTransform: "uppercase" }}>
                  <th style={{ padding: "12px 10px", fontWeight: "600", textAlign: "left", borderBottom: "2px solid var(--border-soft)" }}>Planta</th>
                  <th style={{ padding: "12px 10px", fontWeight: "600", textAlign: "center", borderBottom: "2px solid var(--border-soft)" }}>Nivel de Riesgo</th>
                  <th style={{ padding: "12px 10px", fontWeight: "600", textAlign: "center", borderBottom: "2px solid var(--border-soft)" }}>Contención</th>
                  <th style={{ padding: "12px 10px", fontWeight: "600", textAlign: "center", borderBottom: "2px solid var(--border-soft)" }}>Remediación</th>
                  <th style={{ padding: "12px 10px", fontWeight: "600", textAlign: "left", borderBottom: "2px solid var(--border-soft)" }}>Riesgo</th>
                  <th style={{ padding: "12px 10px", fontWeight: "600", textAlign: "left", borderBottom: "2px solid var(--border-soft)" }}>Riesgo de Negocio</th>
                  <th style={{ padding: "12px 10px", fontWeight: "600", textAlign: "left", borderBottom: "2px solid var(--border-soft)" }}>Subsistemas</th>
                  <th style={{ padding: "12px 10px", fontWeight: "600", borderBottom: "2px solid var(--border-soft)" }}>F. Caducidad</th>
                  <th style={{ padding: "12px 10px", fontWeight: "600", borderBottom: "2px solid var(--border-soft)" }}>Imp. Financiero</th>
                  <th style={{ padding: "12px 10px", fontWeight: "600", borderBottom: "2px solid var(--border-soft)" }}>Rel. Otro Riesgo</th>
                  <th style={{ padding: "12px 10px", fontWeight: "600", borderBottom: "2px solid var(--border-soft)" }}>Detectabilidad</th>
                  <th style={{ padding: "12px 10px", fontWeight: "600", borderBottom: "2px solid var(--border-soft)" }}>Imp. Regulatorio</th>
                  <th style={{ padding: "12px 10px", fontWeight: "600", borderBottom: "2px solid var(--border-soft)" }}>Imp. Negocio</th>
                  <th style={{ padding: "12px 10px", fontWeight: "600", borderBottom: "2px solid var(--border-soft)" }}>Imp. Paciente</th>
                  <th style={{ padding: "12px 10px", fontWeight: "600", borderBottom: "2px solid var(--border-soft)" }}>Imp. Reputación</th>
                </tr>
              </thead>
              <tbody>
                {tableData.map((item, idx) => {
                  const badgeStyle = getRiskBadgeColor(item.nivel_riesgo || '');
                  const impactoFinanciero = item.impacto_financiero != null ? `$${item.impacto_financiero.toLocaleString()}` : "N/D";
                  return (
                  <tr key={`${item.id}-${idx}`} style={{ borderBottom: "1px solid var(--border-soft)", background: idx % 2 === 0 ? "white" : "var(--bg-surface-2)" }}>
                    <td style={{ padding: "12px 10px", textAlign: "left", fontWeight: 500, color: "#475569" }}>{item.planta}</td>
                    <td style={{ padding: "12px 10px", textAlign: "center" }}>
                      <span style={{ 
                        background: badgeStyle.bg, 
                        color: badgeStyle.color, 
                        padding: "4px 10px", 
                        borderRadius: "12px", 
                        fontSize: "11px", 
                        fontWeight: "700" 
                      }}>
                        {item.nivel_riesgo || "N/A"}
                      </span>
                    </td>
                    <td style={{ padding: "12px 10px", textAlign: "center" }}>
                      {(item.estatus_contencion || '').normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase() === 'cerrado' ? (
                        <span style={{ 
                          background: "#dbeafe", 
                          color: "#1d4ed8", 
                          padding: "4px 8px", 
                          borderRadius: "12px", 
                          fontSize: "11px", 
                          fontWeight: "700",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "4px",
                          whiteSpace: "nowrap"
                        }}>
                          🛡️ Cerrado {item.mes_cierre_contencion ? `(${item.mes_cierre_contencion})` : ''}
                        </span>
                      ) : (
                        <span style={{ color: "#94a3b8", fontSize: "12px" }}>-</span>
                      )}
                    </td>
                    <td style={{ padding: "12px 10px", textAlign: "center" }}>
                      {(item.estatus_remediacion || '').normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase() === 'cerrado' ? (
                        <span style={{ 
                          background: "#ede9fe", 
                          color: "#4338ca", 
                          padding: "4px 8px", 
                          borderRadius: "12px", 
                          fontSize: "11px", 
                          fontWeight: "700",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "4px",
                          whiteSpace: "nowrap"
                        }}>
                          🔧 Cerrado {item.mes_cierre_remediacion ? `(${item.mes_cierre_remediacion})` : ''}
                        </span>
                      ) : (
                        <span style={{ color: "#94a3b8", fontSize: "12px" }}>-</span>
                      )}
                    </td>
                    <td style={{ padding: "12px 10px", textAlign: "left", color: "#475569" }}>{item.riesgo}</td>
                    <td style={{ padding: "12px 10px", textAlign: "left", color: "#475569" }}>{item.riesgo_de_negocio || "N/D"}</td>
                    <td style={{ padding: "12px 10px", textAlign: "left", color: "#475569" }}>{item.subsistemas || "N/D"}</td>
                    <td style={{ padding: "12px 10px", color: "#475569", fontWeight: 500, whiteSpace: "nowrap" }}>{item.fecha_caducidad || "-"}</td>
                    <td style={{ padding: "12px 10px", color: "#475569", fontWeight: 500 }}>{impactoFinanciero}</td>
                    <td style={{ padding: "12px 10px" }}>{renderCheck(item.relacion_otro_riesgo)}</td>
                    <td style={{ padding: "12px 10px" }}>{renderCheck(item.detectabilidad)}</td>
                    <td style={{ padding: "12px 10px" }}>{renderCheck(item.impacto_regulatorio)}</td>
                    <td style={{ padding: "12px 10px" }}>{renderCheck(item.impacto_negocio)}</td>
                    <td style={{ padding: "12px 10px" }}>{renderCheck(item.impacto_paciente)}</td>
                    <td style={{ padding: "12px 10px" }}>{renderCheck(item.impacto_reputacion)}</td>
                  </tr>
                )})}
              </tbody>
            </table>
          </div>
        </div>

        {/* Panel Lateral de Banderas (Proyectos sin fecha) */}
        {dataWithoutDates.length > 0 && (
          <div style={{ width: '85px', display: 'flex', flexDirection: 'column', gap: '16px', justifyContent: 'center', alignItems: 'center', borderLeft: '1px dashed var(--border-soft)', paddingLeft: '10px' }}>
            <div style={{ 
              fontSize: '11px', 
              fontWeight: 'bold', 
              color: 'var(--text-muted)', 
              textAlign: 'center', 
              lineHeight: '1.2',
              textTransform: 'uppercase'
            }}>
              Riesgos<br/>sin fecha<br/>de caducidad
            </div>
            {Object.entries(noDateGroups).map(([title, group]) => {
              if (group.items.length === 0) return null;
              
              const hasFinancialImpact = group.items.some((it: N2RiskData) => it.impacto_financiero != null && it.impacto_financiero > 0);
              const animationName = hasFinancialImpact ? `flag-pulse-urgent-${title} 1.2s infinite` : `flag-pulse-${title} 2s infinite`;

              return (
                <div key={title} className="flag-container" style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <div className="flag-icon-bg" style={{
                    background: group.color,
                    color: 'white',
                    borderRadius: '8px',
                    padding: '8px 12px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '4px',
                    cursor: 'pointer',
                    animation: animationName,
                    boxShadow: `0 2px 4px rgba(0,0,0,0.1)`
                  }}>
                    <Flag size={18} />
                    <span style={{ fontWeight: 'bold', fontSize: '13px' }}>{group.items.length}</span>
                  </div>

                  <div className="flag-tooltip custom-scrollbar" style={{
                    position: 'absolute',
                    right: '100%',
                    marginRight: '16px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    width: '320px',
                    maxHeight: '350px',
                    overflowY: 'auto',
                    background: 'white',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
                    zIndex: 50,
                    padding: '12px',
                    textAlign: 'left'
                  }}>
                    <h4 style={{ margin: '0 0 12px 0', fontSize: '14px', borderBottom: '1px solid #f1f5f9', paddingBottom: '8px', color: group.color }}>
                      {title} sin fecha ({group.items.length})
                    </h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {group.items.map((it: N2RiskData, idx: number) => {
                        const hasImpact = it.impacto_financiero != null && it.impacto_financiero > 0;
                        const normC = (it.estatus_contencion || '').normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
                        const isC = normC === 'cerrado' || normC === 'cerrada';

                        return (
                          <div key={idx} style={{ fontSize: '12px', lineHeight: '1.4' }}>
                            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                              <div style={{ 
                                 marginTop: '4px',
                                 width: '12px', 
                                 height: '12px', 
                                 borderRadius: hasImpact ? '50%' : '2px', 
                                 transform: hasImpact ? 'none' : 'rotate(45deg)',
                                 backgroundColor: group.color,
                                 border: isC ? '2.5px solid #2563EB' : 'none',
                                 boxShadow: isC ? '0 0 4px rgba(37, 99, 235, 0.6)' : 'none',
                                 flexShrink: 0
                               }} />
                               <div style={{ flex: 1 }}>
                                 <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '6px', flexWrap: 'wrap' }}>
                                   <div style={{ fontWeight: '700', color: '#0f172a', fontSize: '13px' }}>{it.planta || 'Sin Planta'}</div>
                                   {isC && (
                                     <span style={{ background: '#dbeafe', color: '#1d4ed8', padding: '1px 6px', borderRadius: '4px', fontSize: '10px', fontWeight: 'bold', whiteSpace: 'nowrap' }}>
                                       🛡️ Contenido {it.mes_cierre_contencion ? `(${it.mes_cierre_contencion})` : ''}
                                     </span>
                                   )}
                                 </div>
                                 <div style={{ color: '#1e293b', fontWeight: '600', marginTop: '2px', fontSize: '12px' }}>{it.riesgo || 'N/D'}</div>
                                 {it.riesgo_de_negocio && (
                                   <div style={{ color: '#475569', fontSize: '11.5px', marginTop: '2px' }}>
                                     <span style={{ color: '#64748b', fontWeight: '500' }}>Negocio: </span>{it.riesgo_de_negocio}
                                   </div>
                                 )}
                                 {it.subsistemas && (
                                   <div style={{ color: '#475569', fontSize: '11.5px', marginTop: '2px' }}>
                                     <span style={{ color: '#64748b', fontWeight: '500' }}>Subsistema: </span>{it.subsistemas}
                                   </div>
                                 )}
                                 {hasImpact && (
                                   <div style={{ color: '#0f172a', fontWeight: '600', marginTop: '4px', fontSize: '11.5px' }}>
                                     <span style={{ color: '#64748b', fontWeight: '500' }}>Imp. Financiero: </span>${it.impacto_financiero!.toLocaleString()}
                                   </div>
                                 )}
                               </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Panel Lateral Dedicado: Riesgos Remediados (Opción 2) */}
        <div style={{
          width: '300px',
          display: 'flex',
          flexDirection: 'column',
          borderLeft: '1px solid var(--border-soft)',
          paddingLeft: '14px',
          height: '100%',
          background: 'var(--bg-surface-2, #f8fafc)',
          borderRadius: '8px',
          padding: '12px 14px'
        }}>
          {/* Header del Panel */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', borderBottom: '1px solid #e2e8f0', paddingBottom: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <CheckCircle2 size={16} color="#16a34a" />
              <span style={{ fontSize: '13px', fontWeight: '700', color: '#0f172a' }}>
                Riesgos Remediados
              </span>
            </div>
            <span style={{ 
              background: '#dcfce7', 
              color: '#15803d', 
              fontSize: '11px', 
              fontWeight: '700', 
              padding: '2px 8px', 
              borderRadius: '12px',
              border: '1px solid #bbf7d0'
            }}>
              {sortedRemediated.length}
            </span>
          </div>

          {/* Lista scrolleable de plantas remediadas */}
          <div className="custom-scrollbar" style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px', paddingRight: '4px' }}>
            {sortedRemediated.length === 0 ? (
              <div style={{ fontSize: '12px', color: '#94a3b8', textAlign: 'center', marginTop: '40px' }}>
                No hay riesgos remediados en esta selección.
              </div>
            ) : (
              sortedRemediated.map((it, idx) => {
                const badge = getRiskBadgeColor(it.nivel_riesgo || '');
                const hasImpact = it.impacto_financiero != null && it.impacto_financiero > 0;
                return (
                  <div 
                    key={idx}
                    style={{
                      background: 'white',
                      border: '1px solid #e2e8f0',
                      borderRadius: '6px',
                      padding: '8px 10px',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                      transition: 'border-color 0.2s, box-shadow 0.2s',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '6px' }}>
                      <span style={{ fontWeight: '700', color: '#0f172a', fontSize: '12.5px', lineHeight: '1.2' }}>
                        {it.planta || 'Sin Planta'}
                      </span>
                      <span style={{
                        background: badge.bg,
                        color: badge.color,
                        padding: '1px 6px',
                        borderRadius: '4px',
                        fontSize: '10px',
                        fontWeight: '700',
                        whiteSpace: 'nowrap'
                      }}>
                        {it.nivel_riesgo || 'N/A'}
                      </span>
                    </div>

                    <div style={{ color: '#334155', fontSize: '11.5px', marginTop: '4px', fontWeight: '500', lineHeight: '1.3' }}>
                      {it.riesgo || 'N/D'}
                    </div>

                    {it.riesgo_de_negocio && (
                      <div style={{ color: '#64748b', fontSize: '11px', marginTop: '2px', lineHeight: '1.2' }}>
                        <span style={{ fontWeight: '500' }}>Negocio: </span>{it.riesgo_de_negocio}
                      </div>
                    )}
                    {it.subsistemas && (
                      <div style={{ color: '#64748b', fontSize: '11px', marginTop: '2px', lineHeight: '1.2' }}>
                        <span style={{ fontWeight: '500' }}>Subsistema: </span>{it.subsistemas}
                      </div>
                    )}

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px', paddingTop: '4px', borderTop: '1px dashed #f1f5f9' }}>
                      <span style={{ 
                        background: '#ede9fe', 
                        color: '#4338ca', 
                        padding: '2px 6px', 
                        borderRadius: '4px', 
                        fontSize: '10px', 
                        fontWeight: '700',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '3px'
                      }}>
                        🔧 Remediado {it.mes_cierre_remediacion ? `(${it.mes_cierre_remediacion})` : ''}
                      </span>

                      {hasImpact && (
                        <span style={{ fontSize: '11px', fontWeight: '700', color: '#0f172a' }}>
                          ${it.impacto_financiero!.toLocaleString()}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

