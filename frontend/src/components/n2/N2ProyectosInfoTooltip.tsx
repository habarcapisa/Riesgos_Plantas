import React, { useState } from "react";

export const N2ProyectosInfoTooltip: React.FC = () => {
  const [showInfo, setShowInfo] = useState(false);
  const [buttonRect, setButtonRect] = useState<{ top: number; left: number; right: number; bottom: number } | null>(null);

  return (
    <>
      <div
        onMouseEnter={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          setButtonRect({ top: rect.top, left: rect.left, right: rect.right, bottom: rect.bottom });
          setShowInfo(true);
        }}
        onMouseLeave={() => setShowInfo(false)}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "8px",
          padding: "8px 16px",
          borderRadius: "8px",
          background: showInfo ? "#dbeafe" : "#f0f9ff",
          border: `1.5px solid ${showInfo ? "#38bdf8" : "#bae6fd"}`,
          color: showInfo ? "#0284c7" : "#0369a1",
          fontSize: "13px",
          fontWeight: 700,
          cursor: "help",
          boxShadow: showInfo ? "0 4px 12px rgba(14, 165, 233, 0.15)" : "0 1px 3px rgba(0, 0, 0, 0.05)",
          transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
          userSelect: "none"
        }}
        aria-label="Guía de Interpretación del Monitor de Proyectos Estratégicos N2"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
          <circle cx="12" cy="12" r="10" />
          <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
        <span>Interpretación de Proyectos (N2)</span>
      </div>

      {showInfo && buttonRect && (() => {
        const popoverWidth = 520;
        const popoverHeight = 560;
        const spaceBelow = window.innerHeight - buttonRect.bottom;
        const spaceAbove = buttonRect.top;
        const fitsBelow = spaceBelow >= 450 || spaceBelow >= spaceAbove;

        const topPos = fitsBelow
          ? Math.min(buttonRect.bottom + 8, window.innerHeight - Math.min(popoverHeight, window.innerHeight - 20))
          : Math.max(10, buttonRect.top - popoverHeight - 8);

        const leftPos = Math.max(16, Math.min(buttonRect.left - popoverWidth + 200, window.innerWidth - popoverWidth - 24));

        return (
          <div
            onMouseEnter={() => setShowInfo(true)}
            onMouseLeave={() => setShowInfo(false)}
            className="custom-scrollbar"
            style={{
              position: "fixed",
              top: `${Math.max(10, topPos)}px`,
              left: `${leftPos}px`,
              width: `${popoverWidth}px`,
              maxWidth: "calc(100vw - 32px)",
              maxHeight: "min(600px, calc(100vh - 24px))",
              overflowY: "auto",
              backgroundColor: "white",
              padding: "22px 24px",
              borderRadius: "14px",
              boxShadow: "0 25px 50px -12px rgba(15, 23, 42, 0.25), 0 0 0 1px rgba(15, 23, 42, 0.08)",
              zIndex: 99999,
              border: "1px solid #cbd5e1",
              fontSize: "13px",
              color: "#334155",
              lineHeight: "1.55",
              pointerEvents: "auto",
              textAlign: "left",
              animation: "fadeIn 0.15s ease-out"
            }}
          >
            {/* Header */}
            <div style={{ display: "flex", alignItems: "center", gap: "12px", borderBottom: "1.5px solid #e2e8f0", paddingBottom: "12px", marginBottom: "14px" }}>
              <div style={{ width: "36px", height: "36px", borderRadius: "10px", background: "#e0f2fe", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "20px", flexShrink: 0 }}>
                🧭
              </div>
              <div>
                <div style={{ fontWeight: "800", fontSize: "16px", color: "#0f172a", letterSpacing: "-0.01em" }}>
                  Monitor de Proyectos Estratégicos (N2)
                </div>
                <div style={{ fontSize: "12px", color: "#64748b", marginTop: "1px" }}>
                  Horizonte temporal, severidad y seguimiento de riesgos en plantas
                </div>
              </div>
            </div>

            {/* Propósito */}
            <p style={{ margin: "0 0 14px 0", color: "#334155", fontSize: "12.5px" }}>
              Proporciona una vista operativa y de seguimiento sobre el horizonte de vencimiento, impacto financiero y planes de remediación de los proyectos estratégicos.
            </p>

            {/* Ejes de Dispersión */}
            <div style={{ backgroundColor: "#f8fafc", padding: "12px 14px", borderRadius: "10px", border: "1px solid #e2e8f0", marginBottom: "14px" }}>
              <div style={{ fontWeight: "700", color: "#0f172a", marginBottom: "6px", fontSize: "12.5px", display: "flex", alignItems: "center", gap: "6px" }}>
                <span>📊</span> Ejes del Gráfico
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "12px" }}>
                <div>• <strong>Eje Horizontal (Tiempo):</strong> Fecha compromiso de remediación / caducidad (identifica proyectos <em>Vencidos</em> vs <em>En Tiempo</em>).</div>
                <div>• <strong>Eje Vertical (Severidad):</strong> Nivel de criticidad del riesgo.</div>
              </div>
            </div>

            {/* Simbología y Formas */}
            <div style={{ fontWeight: "800", color: "#0f172a", marginBottom: "8px", fontSize: "13px", display: "flex", alignItems: "center", gap: "6px" }}>
              <span>🔷</span> Simbología y Formas de Figuras
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "14px" }}>
              <div style={{ background: "#f1f5f9", padding: "10px 12px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                <div style={{ fontWeight: "700", color: "#0f172a", fontSize: "12px", display: "flex", alignItems: "center", gap: "6px", marginBottom: "3px" }}>
                  <span style={{ fontSize: "14px" }}>🔵</span> Círculos (Burbujas)
                </div>
                <div style={{ fontSize: "11.5px", color: "#475569" }}>
                  Proyectos con <strong>Impacto Financiero cuantificado</strong>. El tamaño es proporcional al monto en \$.
                </div>
              </div>

              <div style={{ background: "#f1f5f9", padding: "10px 12px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                <div style={{ fontWeight: "700", color: "#0f172a", fontSize: "12px", display: "flex", alignItems: "center", gap: "6px", marginBottom: "3px" }}>
                  <span style={{ fontSize: "14px" }}>🔷</span> Rombos
                </div>
                <div style={{ fontSize: "11.5px", color: "#475569" }}>
                  Proyectos con <strong>Impacto Operativo / Regulatorio</strong> sin impacto financiero directo cuantificado.
                </div>
              </div>
            </div>

            {/* Semáforo de Riesgo */}
            <div style={{ fontWeight: "800", color: "#0f172a", marginBottom: "8px", fontSize: "13px", display: "flex", alignItems: "center", gap: "6px" }}>
              <span>🎨</span> Niveles de Riesgo
            </div>

            <div style={{ display: "flex", gap: "8px", marginBottom: "14px" }}>
              <div style={{ flex: 1, borderLeft: "3px solid #ef4444", background: "#fef2f2", padding: "8px 10px", borderRadius: "0 6px 6px 0" }}>
                <div style={{ fontWeight: "700", color: "#991b1b", fontSize: "11.5px" }}>🔴 Crítico</div>
                <div style={{ fontSize: "11px", color: "#7f1d1d" }}>Máxima urgencia e impacto severo.</div>
              </div>
              <div style={{ flex: 1, borderLeft: "3px solid #f97316", background: "#fff7ed", padding: "8px 10px", borderRadius: "0 6px 6px 0" }}>
                <div style={{ fontWeight: "700", color: "#9a3412", fontSize: "11.5px" }}>🟠 Mayor</div>
                <div style={{ fontSize: "11px", color: "#7c2d12" }}>Impacto relevante en seguimiento.</div>
              </div>
              <div style={{ flex: 1, borderLeft: "3px solid #22c55e", background: "#f0fdf4", padding: "8px 10px", borderRadius: "0 6px 6px 0" }}>
                <div style={{ fontWeight: "700", color: "#166534", fontSize: "11.5px" }}>🟢 Menor</div>
                <div style={{ fontSize: "11px", color: "#14532d" }}>Riesgo bajo o controlado.</div>
              </div>
            </div>

            {/* Atajos interactivos */}
            <div style={{ borderTop: "1.5px dashed #cbd5e1", paddingTop: "12px", fontSize: "12px", color: "#475569", display: "flex", flexDirection: "column", gap: "6px", background: "#f8fafc", padding: "10px 12px", borderRadius: "8px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "6px", fontWeight: "700", color: "#0f172a" }}>
                <span>💡</span> Interactividad y Filtros Rápidos
              </div>
              <div>• <strong>Tarjetas KPI Superiores:</strong> Haz clic en <em>Total, Crítico, Mayor o Menor</em> para filtrar la vista instantáneamente.</div>
              <div>• <strong>Botón Máxima Prioridad:</strong> Filtra proyectos con 4 o más impactos confirmados simultáneamente.</div>
              <div>• <strong>Pestaña Gráfico / Tabla:</strong> Alterna entre la vista visual y la matriz detallada con acciones de remediación.</div>
            </div>
          </div>
        );
      })()}
    </>
  );
};
