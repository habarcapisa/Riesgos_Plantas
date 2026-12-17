import React, { useState } from "react";

export const MatrizExposicionInfoTooltip: React.FC = () => {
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
        aria-label="Guía de Interpretación de la Matriz de Exposición"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
          <circle cx="12" cy="12" r="10" />
          <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
        <span>Interpretación de Matriz</span>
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

        const leftPos = Math.max(16, Math.min(buttonRect.left - popoverWidth + 180, window.innerWidth - popoverWidth - 24));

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
                  Matriz de Exposición de Plantas
                </div>
                <div style={{ fontSize: "12px", color: "#64748b", marginTop: "1px" }}>
                  Segmentación ejecutiva por nivel de severidad e intensidad de frentes
                </div>
              </div>
            </div>

            {/* Propósito */}
            <p style={{ margin: "0 0 14px 0", color: "#334155", fontSize: "12.5px" }}>
              Cruza el <strong>% de Riesgo Ponderado</strong> de cada planta contra el <strong>Volumen Total de Frentes Abiertos</strong> para focalizar la toma de decisiones directiva y priorización de recursos.
            </p>

            {/* Ejes */}
            <div style={{ backgroundColor: "#f8fafc", padding: "12px 14px", borderRadius: "10px", border: "1px solid #e2e8f0", marginBottom: "16px" }}>
              <div style={{ fontWeight: "700", color: "#0f172a", marginBottom: "6px", fontSize: "12.5px", display: "flex", alignItems: "center", gap: "6px" }}>
                <span>📊</span> Ejes de Clasificación
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "12px" }}>
                <div>• <strong>Eje Vertical (Exposición / Riesgo):</strong> % de Riesgo Ponderado de la planta.</div>
                <div>• <strong>Eje Horizontal (Volumen de Frentes):</strong> Sumatoria de frentes activos (Crisis + Regulatorio + MARA + Proyectos + GMP).</div>
              </div>
            </div>

            {/* Los 4 Cuadrantes */}
            <div style={{ fontWeight: "800", color: "#0f172a", marginBottom: "10px", fontSize: "13px", display: "flex", alignItems: "center", gap: "6px" }}>
              <span>🎯</span> Los 4 Cuadrantes de Decisión Estratégica
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginBottom: "16px" }}>
              {/* Q1: Atención Prioritaria */}
              <div style={{ borderLeft: "4px solid #ef4444", background: "#fef2f2", padding: "10px 14px", borderRadius: "0 8px 8px 0" }}>
                <div style={{ fontWeight: "800", color: "#991b1b", fontSize: "13px", marginBottom: "3px" }}>
                  🔴 Atención Prioritaria (Alta Exposición + Alto Volumen)
                </div>
                <div style={{ fontSize: "12px", color: "#7f1d1d" }}>
                  <strong>Máxima urgencia.</strong> Plantas con múltiples frentes abiertos de severidad crítica. Requieren intervención corporativa inmediata, comités de seguimiento y reasignación de recursos.
                </div>
              </div>

              {/* Q2: Vigilancia Especial */}
              <div style={{ borderLeft: "4px solid #f97316", background: "#fff7ed", padding: "10px 14px", borderRadius: "0 8px 8px 0" }}>
                <div style={{ fontWeight: "800", color: "#9a3412", fontSize: "13px", marginBottom: "3px" }}>
                  🟠 Vigilancia Especial (Alta Exposición + Bajo Volumen)
                </div>
                <div style={{ fontSize: "12px", color: "#7c2d12" }}>
                  <strong>Casos aislados de alto impacto.</strong> Plantas con pocos frentes pero con muy alta criticidad regulatoria o de calidad. Exigen contención focalizada antes de que escalen.
                </div>
              </div>

              {/* Q3: Control de Acumulación */}
              <div style={{ borderLeft: "4px solid #eab308", background: "#fefce8", padding: "10px 14px", borderRadius: "0 8px 8px 0" }}>
                <div style={{ fontWeight: "800", color: "#854d0e", fontSize: "13px", marginBottom: "3px" }}>
                  🟡 Control de Acumulación (Baja Exposición + Alto Volumen)
                </div>
                <div style={{ fontSize: "12px", color: "#713f12" }}>
                  <strong>Saturación de frentes.</strong> Severidad individual moderada o baja pero con alta carga de trabajo operativo. Se debe priorizar el cierre ágil y desahogo de pendientes.
                </div>
              </div>

              {/* Q4: Seguimiento Regular */}
              <div style={{ borderLeft: "4px solid #22c55e", background: "#f0fdf4", padding: "10px 14px", borderRadius: "0 8px 8px 0" }}>
                <div style={{ fontWeight: "800", color: "#166534", fontSize: "13px", marginBottom: "3px" }}>
                  🟢 Seguimiento Regular (Baja Exposición + Bajo Volumen)
                </div>
                <div style={{ fontSize: "12px", color: "#14532d" }}>
                  <strong>Operación controlada y estable.</strong> Baja severidad y baja carga de frentes. Monitoreo preventivo rutinario en parámetros estándar de calidad.
                </div>
              </div>
            </div>

            {/* Tip interactivo */}
            <div style={{ borderTop: "1.5px dashed #cbd5e1", paddingTop: "12px", fontSize: "12px", color: "#475569", display: "flex", alignItems: "flex-start", gap: "8px", background: "#f8fafc", padding: "10px 12px", borderRadius: "8px" }}>
              <span style={{ fontSize: "16px", lineHeight: "1" }}>💡</span>
              <span><strong>Interactividad:</strong> Haz clic sobre cualquier planta dentro de los cuadrantes para desplegar de forma instantánea su radiografía y detalle completo en el panel inferior.</span>
            </div>
          </div>
        );
      })()}
    </>
  );
};
