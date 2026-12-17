import { useState, useEffect, useMemo } from "react";
import { N2BubbleChart } from "./N2BubbleChart";
import { N2PlantImpactBarChart } from "./N2PlantImpactBarChart";
import { N2ProyectosInfoTooltip } from "./N2ProyectosInfoTooltip";
import { getN2Proyectos } from "../../api/risks";
import { N2RiskData } from "../../types/n2";
import type { DashboardFilters } from "../../types/risk";
import type { N1GeneralData } from "../../types/n1";

interface N2DashboardViewProps {
  filters: DashboardFilters;
  n1Data?: N1GeneralData[];
}

export function N2DashboardView({ filters, n1Data }: N2DashboardViewProps) {
  const [data, setData] = useState<N2RiskData[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFiltering, setIsFiltering] = useState(false);
  const [showTopPriority, setShowTopPriority] = useState(false);
  const [selectedUnidadNegocio, setSelectedUnidadNegocio] = useState<string>("all");
  const [selectedRiskLevel, setSelectedRiskLevel] = useState<"all" | "critico" | "mayor" | "menor">("all");

  useEffect(() => {
    setLoading(true);
    console.log("Fetching ALL N2 projects...");
    getN2Proyectos({}).then((res) => {
      console.log("ALL N2 projects response:", res);
      setData((res || []) as N2RiskData[]);
      setLoading(false);
    }).catch(err => {
      console.error("N2 projects error:", err);
      setLoading(false);
    });
  }, []);

  const availableUnidadesNegocio = useMemo(() => {
    const set = new Set<string>();
    data.forEach((d) => {
      if (d.unidad_negocio && typeof d.unidad_negocio === "string" && d.unidad_negocio.trim() !== "") {
        set.add(d.unidad_negocio.trim());
      }
    });
    return Array.from(set).sort();
  }, [data]);

  const isSi = (val?: string) => {
    if (!val) return false;
    const norm = val.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    return norm === "si" || norm === "true" || norm === "1";
  };

  const activeUnidadNegocio = filters.unidad_negocio || selectedUnidadNegocio;

  const baseFilteredData = useMemo(() => {
    let result = data;
    if (activeUnidadNegocio && activeUnidadNegocio !== "all") {
      result = result.filter(d => (d.unidad_negocio || "").trim().toLowerCase() === activeUnidadNegocio.trim().toLowerCase());
    }
    if (filters.unidad_operativa) {
      result = result.filter(d => (d as any).unidad_operativa === filters.unidad_operativa);
    }
    if (filters.director_planta && n1Data && n1Data.length > 0) {
      const targetDir = filters.director_planta.trim().toLowerCase();
      const plantsOfDirector = new Set(
        n1Data
          .filter(d => (d.director_planta || "").trim().toLowerCase() === targetDir)
          .map(d => d.planta.trim().toLowerCase())
      );
      result = result.filter(d => plantsOfDirector.has((d.planta || "").trim().toLowerCase()));
    }
    if (filters.planta) {
      result = result.filter(d => d.planta === filters.planta);
    } else if (filters.entidad_operativa_id) {
      result = result.filter(d => d.planta === filters.entidad_operativa_id || (d as any).entidad_operativa_id === filters.entidad_operativa_id);
    }
    if (showTopPriority) {
      result = result.filter(item => {
        let count = 0;
        if (isSi(item.detectabilidad)) count++;
        if (isSi(item.impacto_regulatorio)) count++;
        if (isSi(item.impacto_negocio)) count++;
        if (isSi(item.impacto_paciente)) count++;
        if (isSi(item.impacto_reputacion)) count++;
        return count >= 4;
      });
    }
    return result;
  }, [data, showTopPriority, activeUnidadNegocio, filters.unidad_operativa, filters.director_planta, filters.entidad_operativa_id, filters.planta, n1Data]);

  const riskCounts = useMemo(() => {
    const totalRows = baseFilteredData.length;
    let criticoRows = 0;
    let mayorRows = 0;
    let menorRows = 0;

    const criticoSet = new Set<string>();
    const mayorSet = new Set<string>();
    const menorSet = new Set<string>();

    baseFilteredData.forEach((item) => {
      const norm = (item.nivel_riesgo || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
      const negocioKey = (item.riesgo_de_negocio || item.riesgo || "").trim().toLowerCase();
      const metaKey = (item.meta_adicional || "").trim().toLowerCase();
      const uniqueKey = `${metaKey}::${negocioKey}`;

      if (norm === "critico" || norm === "rojo") {
        criticoRows++;
        criticoSet.add(uniqueKey);
      } else if (norm === "mayor" || norm === "alto" || norm === "naranja") {
        mayorRows++;
        mayorSet.add(uniqueKey);
      } else if (norm === "menor" || norm === "bajo" || norm === "verde" || norm === "moderado" || norm === "amarillo") {
        menorRows++;
        menorSet.add(uniqueKey);
      }
    });

    const criticoUnique = criticoSet.size;
    const mayorUnique = mayorSet.size;
    const menorUnique = menorSet.size;
    const totalUnique = criticoUnique + mayorUnique + menorUnique;

    const getPct = (val: number) => (totalUnique > 0 ? Math.round((val / totalUnique) * 100) : 0);

    return {
      totalUnique,
      totalRows,
      criticoUnique,
      criticoRows,
      mayorUnique,
      mayorRows,
      menorUnique,
      menorRows,
      criticoPct: getPct(criticoUnique),
      mayorPct: getPct(mayorUnique),
      menorPct: getPct(menorUnique)
    };
  }, [baseFilteredData]);

  const filteredData = useMemo(() => {
    if (selectedRiskLevel === "all") return baseFilteredData;
    return baseFilteredData.filter((item) => {
      const norm = (item.nivel_riesgo || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
      if (selectedRiskLevel === "critico") return norm === "critico" || norm === "rojo";
      if (selectedRiskLevel === "mayor") return norm === "mayor" || norm === "alto" || norm === "naranja";
      if (selectedRiskLevel === "menor") return norm === "menor" || norm === "bajo" || norm === "verde" || norm === "moderado" || norm === "amarillo";
      return true;
    });
  }, [baseFilteredData, selectedRiskLevel]);

  useEffect(() => {
    if (!loading) {
      setIsFiltering(true);
      const t = setTimeout(() => setIsFiltering(false), 300);
      return () => clearTimeout(t);
    }
  }, [filters, showTopPriority, selectedUnidadNegocio, selectedRiskLevel]);

  return (
    <main className="main dashboard-main" style={{ padding: "24px" }}>
      <header className="page-header executive-header" style={{ padding: "20px 24px", minHeight: "auto", borderRadius: "12px", alignItems: "center", marginBottom: "24px" }}>
        <div>
          <p className="eyebrow" style={{ marginBottom: "4px", fontSize: "11px" }}>MONITOR OPERATIVO</p>
          <h1 style={{ margin: 0, fontSize: "24px" }}>Proyectos Estratégicos (N2)</h1>
        </div>
        <div className="header-actions" style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
          {availableUnidadesNegocio.length > 0 && (
            <div style={{
              display: "flex",
              alignItems: "center",
              gap: "4px",
              background: "#f1f5f9",
              padding: "3px 4px",
              borderRadius: "20px",
              border: "1px solid #e2e8f0"
            }}>
              <span style={{ fontSize: "11px", fontWeight: "600", color: "#64748b", paddingLeft: "8px", paddingRight: "4px" }}>
                Unidad de Negocio:
              </span>
              <button
                onClick={() => setSelectedUnidadNegocio("all")}
                style={{
                  background: selectedUnidadNegocio === "all" ? "#ffffff" : "transparent",
                  color: selectedUnidadNegocio === "all" ? "#0f172a" : "#64748b",
                  boxShadow: selectedUnidadNegocio === "all" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
                  border: "none",
                  fontSize: "12px",
                  fontWeight: selectedUnidadNegocio === "all" ? "700" : "500",
                  padding: "4px 10px",
                  borderRadius: "14px",
                  cursor: "pointer",
                  transition: "all 0.2s"
                }}
              >
                Todas
              </button>
              {availableUnidadesNegocio.map((un) => {
                const isSelected = selectedUnidadNegocio.toLowerCase() === un.toLowerCase();
                return (
                  <button
                    key={un}
                    onClick={() => setSelectedUnidadNegocio(un)}
                    style={{
                      background: isSelected ? "#ffffff" : "transparent",
                      color: isSelected ? "#1e40af" : "#64748b",
                      boxShadow: isSelected ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
                      border: "none",
                      fontSize: "12px",
                      fontWeight: isSelected ? "700" : "500",
                      padding: "4px 10px",
                      borderRadius: "14px",
                      cursor: "pointer",
                      transition: "all 0.2s"
                    }}
                  >
                    {un}
                  </button>
                );
              })}
            </div>
          )}

          <button
            onClick={() => setShowTopPriority(!showTopPriority)}
            style={{
              background: showTopPriority ? "#fee2e2" : "transparent",
              border: `1px solid ${showTopPriority ? "#ef4444" : "#cbd5e1"}`,
              color: showTopPriority ? "#b91c1c" : "var(--d4ia-gris-texto)",
              fontSize: "12px",
              fontWeight: "600",
              padding: "6px 12px",
              borderRadius: "20px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              transition: "all 0.2s"
            }}
            title="Filtra proyectos con más de 4 impactos confirmados (Sí)"
          >
            {showTopPriority && <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#ef4444" }}></span>}
            Máxima Prioridad
          </button>
        </div>
      </header>
      {loading ? (
        <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "50vh" }}>
          <div className="spinner"></div><span style={{ marginLeft: "10px" }}>Cargando proyectos (N2)...</span>
        </div>
      ) : (
        <div style={{ position: "relative", width: "100%" }}>
          {isFiltering && (
            <div style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: 10, display: "flex", justifyContent: "center", alignItems: "center", background: "rgba(255, 255, 255, 0.6)", backdropFilter: "blur(2px)", borderRadius: "12px", minHeight: "400px" }}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", background: "white", padding: "16px 24px", borderRadius: "8px", boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }}>
                <div className="spinner" style={{ marginBottom: "12px" }}></div>
                <span style={{ fontWeight: "600", color: "var(--d4ia-gris-texto)" }}>Actualizando datos...</span>
              </div>
            </div>
          )}
          <div style={{ display: "flex", flexDirection: "column", gap: "24px", width: "100%", opacity: isFiltering ? 0.6 : 1, transition: "opacity 0.3s ease", pointerEvents: isFiltering ? "none" : "auto", minHeight: "400px" }}>
            
            {/* KPI Summary Cards */}
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: "16px",
              width: "100%"
            }}>
              {/* Card Total */}
              <div
                onClick={() => setSelectedRiskLevel("all")}
                style={{
                  background: "white",
                  borderRadius: "12px",
                  border: `2px solid ${selectedRiskLevel === "all" ? "#3b82f6" : "var(--border-soft, #e2e8f0)"}`,
                  padding: "16px 20px",
                  boxShadow: selectedRiskLevel === "all" ? "0 4px 12px rgba(59, 130, 246, 0.12)" : "0 2px 6px rgba(0,0,0,0.03)",
                  display: "flex",
                  flexDirection: "column",
                  gap: "6px",
                  cursor: "pointer",
                  transition: "all 0.2s ease"
                }}
                title="Mostrar todos los niveles de riesgo"
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: "11px", fontWeight: "700", color: "#64748b", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                    Total Proyectos
                  </span>
                  <span style={{ background: "#f1f5f9", color: "#334155", fontSize: "11px", fontWeight: "600", padding: "2px 8px", borderRadius: "10px" }}>
                    100%
                  </span>
                </div>
                <div style={{ fontSize: "28px", fontWeight: "800", color: "#0f172a", lineHeight: "1.1" }}>
                  {riskCounts.totalUnique}
                </div>
                <div style={{ fontSize: "12px", color: "#64748b", fontWeight: "500" }}>
                  {riskCounts.totalRows} {riskCounts.totalRows === 1 ? "proyecto en plantas" : "proyectos en plantas"}
                </div>
              </div>

              {/* Card Crítico */}
              <div
                onClick={() => setSelectedRiskLevel(selectedRiskLevel === "critico" ? "all" : "critico")}
                style={{
                  background: "white",
                  borderRadius: "12px",
                  border: `2px solid ${selectedRiskLevel === "critico" ? "#ef4444" : "var(--border-soft, #e2e8f0)"}`,
                  padding: "16px 20px",
                  boxShadow: selectedRiskLevel === "critico" ? "0 4px 12px rgba(239, 68, 68, 0.12)" : "0 2px 6px rgba(0,0,0,0.03)",
                  display: "flex",
                  flexDirection: "column",
                  gap: "6px",
                  cursor: "pointer",
                  transition: "all 0.2s ease"
                }}
                title="Filtrar solo proyectos con Riesgo Crítico"
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#ef4444", display: "inline-block" }} />
                    <span style={{ fontSize: "11px", fontWeight: "700", color: "#b91c1c", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                      Riesgo Crítico
                    </span>
                  </div>
                  <span style={{ background: "#fee2e2", color: "#b91c1c", fontSize: "11px", fontWeight: "700", padding: "2px 8px", borderRadius: "10px" }}>
                    {riskCounts.criticoPct}%
                  </span>
                </div>
                <div style={{ fontSize: "28px", fontWeight: "800", color: "#b91c1c", lineHeight: "1.1" }}>
                  {riskCounts.criticoUnique}
                </div>
                <div style={{ fontSize: "12px", color: "#64748b", fontWeight: "500" }}>
                  {riskCounts.criticoRows} {riskCounts.criticoRows === 1 ? "proyecto en plantas" : "proyectos en plantas"}
                </div>
              </div>

              {/* Card Mayor */}
              <div
                onClick={() => setSelectedRiskLevel(selectedRiskLevel === "mayor" ? "all" : "mayor")}
                style={{
                  background: "white",
                  borderRadius: "12px",
                  border: `2px solid ${selectedRiskLevel === "mayor" ? "#f97316" : "var(--border-soft, #e2e8f0)"}`,
                  padding: "16px 20px",
                  boxShadow: selectedRiskLevel === "mayor" ? "0 4px 12px rgba(249, 115, 22, 0.12)" : "0 2px 6px rgba(0,0,0,0.03)",
                  display: "flex",
                  flexDirection: "column",
                  gap: "6px",
                  cursor: "pointer",
                  transition: "all 0.2s ease"
                }}
                title="Filtrar solo proyectos con Riesgo Mayor"
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#f97316", display: "inline-block" }} />
                    <span style={{ fontSize: "11px", fontWeight: "700", color: "#c2410c", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                      Riesgo Mayor
                    </span>
                  </div>
                  <span style={{ background: "#ffedd5", color: "#c2410c", fontSize: "11px", fontWeight: "700", padding: "2px 8px", borderRadius: "10px" }}>
                    {riskCounts.mayorPct}%
                  </span>
                </div>
                <div style={{ fontSize: "28px", fontWeight: "800", color: "#c2410c", lineHeight: "1.1" }}>
                  {riskCounts.mayorUnique}
                </div>
                <div style={{ fontSize: "12px", color: "#64748b", fontWeight: "500" }}>
                  {riskCounts.mayorRows} {riskCounts.mayorRows === 1 ? "proyecto en plantas" : "proyectos en plantas"}
                </div>
              </div>

              {/* Card Menor */}
              <div
                onClick={() => setSelectedRiskLevel(selectedRiskLevel === "menor" ? "all" : "menor")}
                style={{
                  background: "white",
                  borderRadius: "12px",
                  border: `2px solid ${selectedRiskLevel === "menor" ? "#22c55e" : "var(--border-soft, #e2e8f0)"}`,
                  padding: "16px 20px",
                  boxShadow: selectedRiskLevel === "menor" ? "0 4px 12px rgba(34, 197, 94, 0.12)" : "0 2px 6px rgba(0,0,0,0.03)",
                  display: "flex",
                  flexDirection: "column",
                  gap: "6px",
                  cursor: "pointer",
                  transition: "all 0.2s ease"
                }}
                title="Filtrar solo proyectos con Riesgo Menor"
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#22c55e", display: "inline-block" }} />
                    <span style={{ fontSize: "11px", fontWeight: "700", color: "#15803d", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                      Riesgo Menor
                    </span>
                  </div>
                  <span style={{ background: "#dcfce7", color: "#15803d", fontSize: "11px", fontWeight: "700", padding: "2px 8px", borderRadius: "10px" }}>
                    {riskCounts.menorPct}%
                  </span>
                </div>
                <div style={{ fontSize: "28px", fontWeight: "800", color: "#15803d", lineHeight: "1.1" }}>
                  {riskCounts.menorUnique}
                </div>
                <div style={{ fontSize: "12px", color: "#64748b", fontWeight: "500" }}>
                  {riskCounts.menorRows} {riskCounts.menorRows === 1 ? "proyecto en plantas" : "proyectos en plantas"}
                </div>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", marginTop: "2px", marginBottom: "-8px" }}>
              <N2ProyectosInfoTooltip />
            </div>

            <N2BubbleChart data={filteredData} />
            <N2PlantImpactBarChart data={filteredData} />
          </div>
        </div>
      )}
    </main>
  );
}
