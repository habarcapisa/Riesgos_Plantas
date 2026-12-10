import React, { useState } from "react";
import type { N1GeneralData } from "../../types/n1";
import ReactECharts from "echarts-for-react";

interface Props {
  data: N1GeneralData[];
  onRowClick?: (plant: N1GeneralData) => void;
}

export function N1RankingTable({ data, onRowClick }: Props) {
  const [hoveredPlant, setHoveredPlant] = useState<N1GeneralData | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [hoveredTendencia, setHoveredTendencia] = useState<N1GeneralData | null>(null);
  const [showRiesgoInfo, setShowRiesgoInfo] = useState(false);
  const [riesgoButtonRect, setRiesgoButtonRect] = useState<{ top: number; left: number; right: number; bottom: number } | null>(null);
  // Sort data descending by 'riesgo'
  const sortedData = [...data].sort((a, b) => (b.riesgo || 0) - (a.riesgo || 0));

  return (
    <>
      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: #f1f5f9; border-radius: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
      `}} />
      <div style={{ background: "white", borderRadius: "12px", padding: "20px", boxShadow: "0 1px 3px rgba(0,0,0,0.1)", border: "1px solid #e2e8f0", height: "100%", display: "flex", flexDirection: "column" }}>
        <h2 style={{ fontSize: "16px", fontWeight: "600", color: "#1e293b", margin: "0 0 16px 0", flexShrink: 0 }}>Ranking de Criticidad</h2>
        
        <div className="custom-scrollbar" style={{ overflowX: "auto", overflowY: "auto", flex: 1, minHeight: 0, paddingRight: "8px" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "12px" }}>
            <thead>
              <tr style={{ borderBottom: "2px solid #e2e8f0", color: "#64748b" }}>
                <th style={{ padding: "8px 6px", fontWeight: "600" }}>#</th>
                <th style={{ padding: "8px 6px", fontWeight: "600" }}>Planta</th>
                <th style={{ padding: "8px 6px", fontWeight: "600" }}>Nivel</th>
                <th style={{ padding: "8px 6px", fontWeight: "600" }}>
                  <div style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
                    <span>Riesgo Actual</span>
                    <button
                      type="button"
                      onMouseEnter={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        setRiesgoButtonRect({ top: rect.top, left: rect.left, right: rect.right, bottom: rect.bottom });
                        setShowRiesgoInfo(true);
                      }}
                      onMouseLeave={() => setShowRiesgoInfo(false)}
                      onClick={(e) => {
                        e.stopPropagation();
                        const rect = e.currentTarget.getBoundingClientRect();
                        setRiesgoButtonRect({ top: rect.top, left: rect.left, right: rect.right, bottom: rect.bottom });
                        setShowRiesgoInfo(!showRiesgoInfo);
                      }}
                      aria-label="Metodología de Riesgo Actual"
                      style={{
                        background: showRiesgoInfo ? "#e0f2fe" : "#f1f5f9",
                        border: "1px solid " + (showRiesgoInfo ? "#bae6fd" : "#cbd5e1"),
                        color: showRiesgoInfo ? "#0284c7" : "#64748b",
                        width: "17px",
                        height: "17px",
                        borderRadius: "50%",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        cursor: "pointer",
                        padding: 0,
                        fontSize: "10.5px",
                        fontWeight: 700,
                        transition: "all 0.15s ease",
                        boxShadow: "0 1px 2px rgba(0,0,0,0.04)"
                      }}
                    >
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="10"/>
                        <line x1="12" y1="16" x2="12" y2="12"/>
                        <line x1="12" y1="8" x2="12.01" y2="8"/>
                      </svg>
                    </button>
                  </div>
                </th>
                <th style={{ padding: "8px 6px", fontWeight: "600", textAlign: "center" }}>Tendencia</th>
                <th style={{ padding: "8px 6px", fontWeight: "600", textAlign: "right" }}>Riesgos Abiertos</th>
              </tr>
            </thead>
            <tbody>
              {sortedData.map((item, index) => {
                const criticidad = (item.criticidad_final || "").toLowerCase();
                let color = "#4CAF50";
                if (criticidad.includes("crítico") || criticidad.includes("critico") || criticidad.includes("crtico") || criticidad.includes("cr?tico")) color = "#ef4444";
                else if (criticidad.includes("mayor")) color = "#f97316";
                else if (criticidad.includes("moderada")) color = "#eab308";

                const totalFrentes = (item.cantidad_casos_crisis || 0) + (item.cantidad_regulatorio || 0) + (item.cantidad_proyectos_estrategicos || 0) + (item.cantidad_riesgos_mara || 0) + (item.cantidad_gmp_regulatorio || 0);
                const tendencia = item.tendencia || 0;

                return (
                  <tr 
                      key={item.planta} 
                      onClick={() => onRowClick?.(item)}
                      style={{ 
                        borderBottom: "1px solid #f1f5f9", 
                        cursor: onRowClick ? "pointer" : "default",
                        transition: "background-color 0.2s"
                      }}
                      onMouseEnter={(e) => {
                        if (onRowClick) e.currentTarget.style.backgroundColor = "#f8fafc";
                        setHoveredPlant(item);
                      }}
                      onMouseMove={(e) => {
                        setMousePos({ x: e.clientX, y: e.clientY });
                      }}
                      onMouseLeave={(e) => {
                        if (onRowClick) e.currentTarget.style.backgroundColor = "transparent";
                        setHoveredPlant(null);
                      }}
                    >
                    <td style={{ padding: "8px 6px", fontWeight: "bold", color: "#94a3b8" }}>{index + 1}</td>
                    <td style={{ padding: "8px 6px", fontWeight: "600", color: "#334155", display: "flex", alignItems: "center", gap: "8px" }}>
                      {item.planta}
                    </td>
                    <td style={{ padding: "8px 6px" }}>
                      <span style={{ 
                        backgroundColor: `${color}20`, 
                        color: color, 
                        padding: "4px 8px", 
                        borderRadius: "4px", 
                        fontWeight: "600",
                        fontSize: "11px" 
                      }}>
                        {item.criticidad_final}
                      </span>
                    </td>
                    <td style={{ padding: "8px 6px", fontWeight: "bold", color: "#1e293b" }}>{item.riesgo}%</td>
                    <td 
                        style={{ padding: "8px 6px", textAlign: "center", position: "relative" }}
                        onMouseEnter={(e) => {
                          e.stopPropagation();
                          setHoveredTendencia(item);
                          setHoveredPlant(null); // Hide the other tooltip
                        }}
                        onMouseLeave={(e) => {
                          e.stopPropagation();
                          setHoveredTendencia(null);
                          setHoveredPlant(item); // Restore row tooltip
                        }}
                      >
                      {tendencia > 0 ? (
                        <div style={{ color: "#ef4444", display: "flex", alignItems: "center", justifyContent: "center", gap: "4px", fontWeight: "bold" }}>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m18 15-6-6-6 6"/></svg>
                          +{tendencia.toFixed(1)}%
                        </div>
                      ) : tendencia < 0 ? (
                        <div style={{ color: "#4CAF50", display: "flex", alignItems: "center", justifyContent: "center", gap: "4px", fontWeight: "bold" }}>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
                          {tendencia.toFixed(1)}%
                        </div>
                      ) : (
                        <div style={{ color: "#94a3b8", fontWeight: "bold" }}>-</div>
                      )}
                    </td>
                    <td style={{ padding: "8px 6px", textAlign: "right", color: "#475569" }}>{totalFrentes}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      {hoveredTendencia && hoveredTendencia.historia && hoveredTendencia.historia.length > 0 && (() => {
        const chartWidth = 280;
        const chartHeight = 180;
        const topPos = (mousePos.y + chartHeight + 20 > window.innerHeight)
          ? Math.max(10, mousePos.y - chartHeight - 10)
          : mousePos.y + 15;
        const leftPos = (mousePos.x + chartWidth + 20 > window.innerWidth)
          ? Math.max(10, mousePos.x - chartWidth - 10)
          : mousePos.x + 15;

        return (
          <div style={{
            position: 'fixed',
            top: `${topPos}px`,
            left: `${leftPos}px`,
            backgroundColor: 'white',
            padding: '12px',
            borderRadius: '8px',
            boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
            zIndex: 10000,
            border: '1px solid #e2e8f0',
            pointerEvents: 'none',
            width: `${chartWidth}px`,
            height: `${chartHeight}px`
          }}>
            <div style={{ fontSize: '12px', fontWeight: 'bold', color: '#1e293b', marginBottom: '8px', textAlign: 'center' }}>
              Evolución de Riesgo: {hoveredTendencia.planta}
            </div>
            <ReactECharts
              option={{
                grid: { top: 10, bottom: 20, left: 30, right: 10 },
                xAxis: {
                  type: 'category',
                  data: hoveredTendencia.historia.map(h => {
                    const d = new Date(h.fecha);
                    return `${d.getDate()}/${d.getMonth()+1}`;
                  }),
                  axisLabel: { fontSize: 9, color: '#64748b' },
                  axisLine: { lineStyle: { color: '#cbd5e1' } }
                },
                yAxis: {
                  type: 'value',
                  min: 0,
                  max: 100,
                  axisLabel: { formatter: '{value}%', fontSize: 9, color: '#64748b' },
                  splitLine: { lineStyle: { type: 'dashed', color: '#f1f5f9' } }
                },
                series: [{
                  data: hoveredTendencia.historia.map(h => h.riesgo),
                  type: 'line',
                  smooth: true,
                  symbol: 'circle',
                  symbolSize: 6,
                  itemStyle: { color: '#3b82f6' },
                  lineStyle: { width: 3, color: '#3b82f6' },
                  areaStyle: {
                    color: {
                      type: 'linear',
                      x: 0, y: 0, x2: 0, y2: 1,
                      colorStops: [
                        { offset: 0, color: 'rgba(59, 130, 246, 0.4)' },
                        { offset: 1, color: 'rgba(59, 130, 246, 0.05)' }
                      ]
                    }
                  }
                }],
                tooltip: { show: false } // We are already inside a tooltip
              }}
              style={{ height: '140px', width: '100%' }}
            />
          </div>
        );
      })()}
      {showRiesgoInfo && riesgoButtonRect && (() => {
        const popoverWidth = 360;
        const popoverHeight = 390;
        const spaceBelow = window.innerHeight - riesgoButtonRect.bottom;
        const spaceAbove = riesgoButtonRect.top;
        const fitsBelow = spaceBelow >= 300 || spaceBelow >= spaceAbove;
        
        const topPos = fitsBelow
          ? Math.min(riesgoButtonRect.bottom + 6, window.innerHeight - Math.min(popoverHeight, window.innerHeight - 30))
          : Math.max(10, riesgoButtonRect.top - popoverHeight - 6);
        
        const leftPos = Math.max(12, Math.min(riesgoButtonRect.left - 16, window.innerWidth - popoverWidth - 16));

        return (
          <div
            onMouseEnter={() => setShowRiesgoInfo(true)}
            onMouseLeave={() => setShowRiesgoInfo(false)}
            className="custom-scrollbar"
            style={{
              position: 'fixed',
              top: `${Math.max(10, topPos)}px`,
              left: `${leftPos}px`,
              width: `${popoverWidth}px`,
              maxWidth: 'calc(100vw - 24px)',
              maxHeight: 'min(420px, calc(100vh - 24px))',
              overflowY: 'auto',
              backgroundColor: 'white',
              padding: '14px 16px',
              borderRadius: '10px',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.15), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
              zIndex: 99999,
              border: '1px solid #cbd5e1',
              fontSize: '11.5px',
              color: '#334155',
              lineHeight: '1.45',
              pointerEvents: 'auto',
            }}
          >
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', borderBottom: '1px solid #e2e8f0', paddingBottom: '6px', marginBottom: '8px' }}>
              <span style={{ fontSize: '14px' }}>ℹ️</span>
              <span style={{ fontWeight: '700', fontSize: '12.5px', color: '#1e293b' }}>
                Índice de Riesgo Actual (0% a 100%)
              </span>
            </div>

            {/* Propósito */}
            <p style={{ margin: '0 0 8px 0', color: '#475569', fontSize: '10.5px' }}>
              Mide el nivel de exposición de la planta combinando la <strong>gravedad de los riesgos abiertos</strong> y el <strong>peso estratégico de cada fuente</strong>.
            </p>

            {/* 1. Distribución de Pesos */}
            <div style={{ backgroundColor: '#f8fafc', padding: '8px 10px', borderRadius: '6px', border: '1px solid #e2e8f0', marginBottom: '8px' }}>
              <div style={{ fontWeight: '700', color: '#0f172a', marginBottom: '4px', fontSize: '10.5px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                📊 1. Distribución de Pesos (Escenario Normal)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '3px 10px', fontSize: '10px' }}>
                <div>• <strong>Proy. Estratégicos:</strong> 50%</div>
                <div>• <strong>GMP Regulatorio:</strong> 15%</div>
                <div>• <strong>Riesgos MARA:</strong> 15%</div>
                <div>• <strong>Regulatorio:</strong> 10%</div>
                <div>• <strong>Casos Crisis:</strong> 10%</div>
              </div>
              <div style={{ fontSize: '9px', color: '#64748b', fontStyle: 'italic', marginTop: '4px', borderTop: '1px dashed #cbd5e1', paddingTop: '3px' }}>
                * Cada riesgo recibe una puntuación de gravedad. Su contribución real depende del peso asignado a su fuente.
              </div>
            </div>

            {/* 2. Regla de Impacto Crítico */}
            <div style={{ backgroundColor: '#fffbeb', padding: '8px 10px', borderRadius: '6px', border: '1px solid #fef3c7', marginBottom: '8px' }}>
              <div style={{ fontWeight: '700', color: '#92400e', marginBottom: '3px', fontSize: '10.5px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                ⚡ 2. Regla de Impacto Crítico (Escenario Extraordinario)
              </div>
              <p style={{ margin: 0, fontSize: '10px', color: '#78350f' }}>
                Si una planta registra un riesgo Crítico en <strong>GMP Regulatorio</strong> o en <strong>Proyectos Estratégicos</strong>, dicha fuente absorbe automáticamente hasta el <strong>90% del peso</strong> por su impacto directo en la continuidad operativa.
              </p>
            </div>

            {/* 3. Nivel de Criticidad Final */}
            <div style={{ backgroundColor: '#f1f5f9', padding: '8px 10px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
              <div style={{ fontWeight: '700', color: '#0f172a', marginBottom: '4px', fontSize: '10.5px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                🚦 3. Nivel de Criticidad Final
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', fontSize: '10px' }}>
                <div>🟢 <strong>Menor:</strong> 0% a 24%</div>
                <div>🟡 <strong>Mayor:</strong> 25% a 79%</div>
                <div>🔴 <strong>Crítico:</strong> 80% a 100% <span style={{ color: '#64748b', fontSize: '9px' }}>(o si registra al menos 1 riesgo crítico en GMP Regulatorio o Proy. Estratégicos)</span></div>
              </div>
            </div>
          </div>
        );
      })()}
      {hoveredPlant && (() => {
        const plantWidth = 290;
        const plantHeight = 220;
        const topPos = (mousePos.y + plantHeight + 20 > window.innerHeight)
          ? Math.max(10, mousePos.y - plantHeight - 10)
          : mousePos.y + 15;
        const leftPos = (mousePos.x + plantWidth + 20 > window.innerWidth)
          ? Math.max(10, mousePos.x - plantWidth - 10)
          : mousePos.x + 15;

        return (
          <div style={{
            position: 'fixed',
            top: `${topPos}px`,
            left: `${leftPos}px`,
            backgroundColor: 'white',
            padding: '12px',
            borderRadius: '8px',
            boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
            zIndex: 9999,
            border: '1px solid #e2e8f0',
            pointerEvents: 'none',
            minWidth: '280px',
            maxWidth: 'calc(100vw - 20px)'
          }}>
            {(() => {
              const d = hoveredPlant;
              const total = (d.cantidad_casos_crisis || 0) + (d.cantidad_regulatorio || 0) + (d.cantidad_proyectos_estrategicos || 0) + (d.cantidad_riesgos_mara || 0) + (d.cantidad_gmp_regulatorio || 0);
              return (
                <>
                  <div style={{ fontWeight: 'bold', fontSize: '13px', color: '#1e293b', borderBottom: '1px solid #e2e8f0', paddingBottom: '4px', marginBottom: '8px' }}>
                    {d.planta}
                  </div>
    
                  <div style={{ fontSize: '11px', color: '#334155', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div>
                      <div style={{ fontSize: '10px', fontWeight: 'bold', color: '#64748b', borderBottom: '1px dashed #cbd5e1', marginBottom: '4px', paddingBottom: '2px' }}>ESTABLECIMIENTO</div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                        <div>Proy. Estratégicos: {d.cantidad_proyectos_estrategicos || 0}</div>
                        <div>Casos Crisis: {d.cantidad_casos_crisis || 0}</div>
                      </div>
                    </div>
                    
                    <div>
                      <div style={{ fontSize: '10px', fontWeight: 'bold', color: '#64748b', borderBottom: '1px dashed #cbd5e1', marginBottom: '4px', paddingBottom: '2px' }}>PRODUCTO</div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                        <div>Riesgos MARA: {d.cantidad_riesgos_mara || 0}</div>
                      </div>
                    </div>
    
                    <div>
                      <div style={{ fontSize: '10px', fontWeight: 'bold', color: '#64748b', borderBottom: '1px dashed #cbd5e1', marginBottom: '4px', paddingBottom: '2px' }}>REGULATORIO</div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                        <div>GMP Regulatorio: {d.cantidad_gmp_regulatorio || 0}</div>
                        <div>Regulatorios: {d.cantidad_regulatorio || 0}</div>
                      </div>
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        );
      })()}
    </>
  );
}
