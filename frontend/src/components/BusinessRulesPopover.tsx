import React, { useState, useRef, useEffect } from "react";
import { BookOpen, X, Target, Compass, Sparkles, Filter, CheckCircle2, XCircle } from "lucide-react";

interface BusinessRulesPopoverProps {
  buttonText?: string;
  className?: string;
}

export const BusinessRulesPopover: React.FC<BusinessRulesPopoverProps> = ({
  buttonText = "Reglas de negocio",
  className = "secondary-button",
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const timeoutRef = useRef<number | null>(null);

  const handleMouseEnter = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setIsOpen(true);
  };

  const handleMouseLeave = () => {
    timeoutRef.current = window.setTimeout(() => {
      setIsOpen(false);
    }, 220);
  };

  const toggleOpen = () => {
    setIsOpen((prev) => !prev);
  };

  // Cierre al hacer clic fuera
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const filterRows = [
    {
      fuente: "Proyectos Estratégicos",
      descripcion: (
        <p style={{ margin: 0, color: "#334155" }}>
          Se consideran todos los riesgos y registros disponibles en el seguimiento de proyectos estratégicos, sin filtros adicionales.
        </p>
      ),
    },
    {
      fuente: "Casos Crisis",
      descripcion: (
        <p style={{ margin: 0, color: "#334155" }}>
          Se incluyen los casos de crisis que aún no tienen el estatus de <strong>Concluido</strong>.
        </p>
      ),
    },
    {
      fuente: "Regulatorio",
      descripcion: (
        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          <p style={{ margin: 0, color: "#334155" }}>
            <strong>Fuente:</strong> Plataforma de Trámites Regulatorios. Se consideran únicamente los trámites que cumplen los siguientes criterios:
          </p>
          <div
            style={{
              backgroundColor: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: "6px",
              padding: "8px 10px",
              display: "flex",
              flexDirection: "column",
              gap: "6px",
              fontSize: "11px",
            }}
          >
            <div style={{ display: "flex", alignItems: "flex-start", gap: "6px" }}>
              <CheckCircle2 size={14} color="#16a34a" style={{ flexShrink: 0, marginTop: "1px" }} />
              <div>
                <strong style={{ color: "#166534" }}>¿Qué trámites se incluyen? </strong>
                <span style={{ color: "#334155" }}>
                  Aquellos identificados con al menos una de estas condiciones: <em>Riesgo</em>, <em>Prevención</em> o <em>Ambos</em>.
                </span>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "flex-start", gap: "6px" }}>
              <XCircle size={14} color="#dc2626" style={{ flexShrink: 0, marginTop: "1px" }} />
              <div>
                <strong style={{ color: "#991b1b" }}>¿Qué estatus se excluyen? </strong>
                <span style={{ color: "#475569" }}>
                  Autorizado, Autorizado (en trámite relacionado), Cancelado, Entregado al cliente, Enviado por correo, Enviado por correo sin recibir, Desistimiento.
                </span>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "flex-start", gap: "6px" }}>
              <XCircle size={14} color="#dc2626" style={{ flexShrink: 0, marginTop: "1px" }} />
              <div>
                <strong style={{ color: "#991b1b" }}>¿Qué tipos de trámite se excluyen? </strong>
                <span style={{ color: "#475569" }}>
                  Escrito Libre, Corrección Interna, Cita ante el CMN, Autorización de protocolo clínico, Prórroga subsecuente, MCR Menor, MCR Moderada, Nuevo Registro.
                </span>
              </div>
            </div>
          </div>
        </div>
      ),
    },
    {
      fuente: "GMP Regulatorio",
      descripcion: (
        <p style={{ margin: 0, color: "#334155" }}>
          Se integra la información de las matrices de riesgos de plantas, centros de mezclas, unidades de hemodiálisis, laboratorios y almacenes.
        </p>
      ),
    },
    {
      fuente: "Riesgos MARA",
      descripcion: (
        <p style={{ margin: 0, color: "#334155" }}>
          Se incorporan los registros de la matriz CVP correspondientes a la clasificación <strong>2 - Alto - Mft Activa</strong>.
        </p>
      ),
    },
  ];

  return (
    <div
      ref={containerRef}
      style={{ position: "relative", display: "inline-block" }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <button
        type="button"
        className={className}
        onClick={toggleOpen}
        title="Ver criterios, objetivo, alcance y resumen de filtros"
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "6px",
          cursor: "pointer",
        }}
      >
        <BookOpen size={16} />
        {buttonText}
      </button>

      {isOpen && (
        <div
          style={{
            position: "absolute",
            top: "calc(100% + 8px)",
            right: 0,
            width: "660px",
            maxWidth: "94vw",
            backgroundColor: "#ffffff",
            borderRadius: "12px",
            boxShadow: "0 14px 35px -4px rgba(15, 23, 42, 0.22), 0 0 0 1px rgba(15, 23, 42, 0.08)",
            padding: "18px 20px",
            zIndex: 9999,
            textAlign: "left",
            color: "#1e293b",
            fontSize: "13px",
            lineHeight: "1.5",
            animation: "fadeIn 0.18s ease-out",
          }}
        >
          {/* Header */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              borderBottom: "1px solid #e2e8f0",
              paddingBottom: "10px",
              marginBottom: "14px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <div
                style={{
                  backgroundColor: "#eff6ff",
                  color: "#1e40af",
                  borderRadius: "6px",
                  padding: "4px",
                  display: "flex",
                }}
              >
                <BookOpen size={18} />
              </div>
              <h3
                style={{
                  margin: 0,
                  fontSize: "15px",
                  fontWeight: 700,
                  color: "#0f2d59",
                  letterSpacing: "-0.2px",
                }}
              >
                Marco Metodológico y Reglas del Negocio
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              style={{
                background: "transparent",
                border: "none",
                cursor: "pointer",
                color: "#94a3b8",
                padding: "2px",
                display: "flex",
                alignItems: "center",
                borderRadius: "4px",
              }}
              title="Cerrar"
            >
              <X size={18} />
            </button>
          </div>

          <div
            style={{
              maxHeight: "75vh",
              overflowY: "auto",
              paddingRight: "6px",
            }}
          >
            {/* Objetivo */}
            <div style={{ marginBottom: "12px" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  color: "#0f2d59",
                  fontWeight: 700,
                  fontSize: "12px",
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                  marginBottom: "4px",
                }}
              >
                <Target size={14} color="#1e40af" />
                <span>Objetivo</span>
              </div>
              <p style={{ margin: 0, color: "#334155", fontSize: "12.5px" }}>
                Fortalecer la toma de decisiones mediante una visión integral de los riesgos de las plantas,
                facilitando su identificación, priorización y atención oportuna para anticipar potenciales
                impactos al negocio.
              </p>
            </div>

            {/* Alcance */}
            <div style={{ marginBottom: "14px" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  color: "#0f2d59",
                  fontWeight: 700,
                  fontSize: "12px",
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                  marginBottom: "4px",
                }}
              >
                <Compass size={14} color="#1e40af" />
                <span>Alcance</span>
              </div>
              <p style={{ margin: 0, color: "#334155", fontSize: "12.5px" }}>
                Consolidar y evaluar los riesgos provenientes de proyectos estratégicos, asuntos
                regulatorios, casos crisis y MARA, proporcionando visibilidad sobre la exposición al
                riesgo de cada planta y el avance de sus acciones de contención y remediación.
              </p>
            </div>

            {/* Principal Diferenciador */}
            <div
              style={{
                backgroundColor: "#f0f7ff",
                borderLeft: "4px solid #1e40af",
                borderRadius: "0 8px 8px 0",
                padding: "10px 12px",
                marginBottom: "16px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "5px",
                  color: "#1e40af",
                  fontWeight: 700,
                  fontSize: "11.5px",
                  textTransform: "uppercase",
                  letterSpacing: "0.4px",
                  marginBottom: "3px",
                }}
              >
                <Sparkles size={13} />
                <span>Principal Diferenciador</span>
              </div>
              <p
                style={{
                  margin: 0,
                  color: "#1e3a8a",
                  fontSize: "12.5px",
                  fontStyle: "italic",
                  lineHeight: "1.45",
                }}
              >
                "El principal diferenciador de este desarrollo es que no busca únicamente informar dónde
                existen riesgos, sino identificar dónde concentrar los esfuerzos y recursos para
                anticipar impactos al negocio."
              </p>
            </div>

            {/* Resumen de Filtros */}
            <div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  color: "#0f2d59",
                  fontWeight: 700,
                  fontSize: "12px",
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                  marginBottom: "8px",
                }}
              >
                <Filter size={14} color="#1e40af" />
                <span>Resumen de Filtros</span>
              </div>

              <div
                style={{
                  border: "1px solid #e2e8f0",
                  borderRadius: "8px",
                  overflow: "hidden",
                }}
              >
                <table
                  style={{
                    width: "100%",
                    borderCollapse: "collapse",
                    fontSize: "11.5px",
                    textAlign: "left",
                  }}
                >
                  <thead>
                    <tr style={{ backgroundColor: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>
                      <th style={{ padding: "8px 12px", fontWeight: 700, color: "#334155", width: "26%" }}>
                        Fuente
                      </th>
                      <th style={{ padding: "8px 12px", fontWeight: 700, color: "#334155", width: "74%" }}>
                        Criterio de selección y alcance
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filterRows.map((row, idx) => (
                      <tr
                        key={row.fuente}
                        style={{
                          backgroundColor: idx % 2 === 0 ? "#ffffff" : "#fbfcfe",
                          borderBottom: idx === filterRows.length - 1 ? "none" : "1px solid #f1f5f9",
                        }}
                      >
                        <td
                          style={{
                            padding: "10px 12px",
                            fontWeight: 600,
                            color: "#0f2d59",
                            verticalAlign: "top",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {row.fuente}
                        </td>
                        <td
                          style={{
                            padding: "10px 12px",
                            color: "#334155",
                            verticalAlign: "top",
                            lineHeight: "1.45",
                          }}
                        >
                          {row.descripcion}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
