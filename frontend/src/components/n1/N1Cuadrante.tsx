import React, { useMemo } from "react";
import type { N1GeneralData } from "../../types/n1";

interface N1CuadranteProps {
  data: N1GeneralData[];
  onPlantClick?: (plant: N1GeneralData) => void;
}

export function N1Cuadrante({ data, onPlantClick }: N1CuadranteProps) {
  const quadrants = useMemo(() => {
    // Calcular el volumen total de cada planta
    const dataWithVolume = data.map(d => ({
      ...d,
      volume: (d.cantidad_casos_crisis || 0) + (d.cantidad_regulatorio || 0) + (d.cantidad_proyectos_estrategicos || 0) + (d.cantidad_riesgos_mara || 0) + (d.cantidad_gmp_regulatorio || 0)
    }));

    // Definir umbrales
    const averageVolume = dataWithVolume.reduce((acc, curr) => acc + curr.volume, 0) / (dataWithVolume.length || 1);
    
    // Clasificar exposición
    const averageRisk = dataWithVolume.reduce((acc, curr) => acc + curr.riesgo, 0) / (dataWithVolume.length || 1);

    const q1: typeof dataWithVolume = []; // Alta exposición, Alto volumen (Atención prioritaria)
    const q2: typeof dataWithVolume = []; // Alta exposición, Bajo volumen (Vigilancia especial)
    const q3: typeof dataWithVolume = []; // Baja exposición, Alto volumen (Control de acumulación)
    const q4: typeof dataWithVolume = []; // Baja exposición, Bajo volumen (Seguimiento regular)

    dataWithVolume.forEach(d => {
      const isHighExposure = d.riesgo >= averageRisk;
      const isHighVolume = d.volume >= Math.max(1, averageVolume); // Al menos 1 para ser alto volumen

      if (isHighExposure && isHighVolume) q1.push(d);
      else if (isHighExposure && !isHighVolume) q2.push(d);
      else if (!isHighExposure && isHighVolume) q3.push(d);
      else q4.push(d);
    });

    // Ordenar plantas por riesgo (descendente) dentro de cada cuadrante
    const sortByRisk = (a: any, b: any) => b.riesgo - a.riesgo;
    q1.sort(sortByRisk);
    q2.sort(sortByRisk);
    q3.sort(sortByRisk);
    q4.sort(sortByRisk);

    return { q1, q2, q3, q4, averageVolume, averageRisk };
  }, [data]);

  const QuadrantBox = ({ title, accentColor, pillBg, boxBg, plants, isAlert }: { title: string, accentColor: string, pillBg: string, boxBg: string, plants: any[], isAlert?: boolean }) => (
    <div style={{
      background: boxBg,
      borderTop: `4px solid ${accentColor}`,
      padding: "16px",
      display: "flex",
      flexDirection: "column",
      minHeight: 0,
      overflow: "hidden",
      position: "relative"
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
        <h3 className={isAlert ? "alert-text-pulse" : ""} style={{ margin: 0, fontSize: "16px", fontWeight: "800", color: accentColor, display: "inline-block" }}>{title}</h3>
        <div style={{
          background: pillBg,
          color: accentColor,
          padding: "4px 10px",
          borderRadius: "8px",
          fontSize: "13px",
          fontWeight: "700",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          minWidth: "28px",
          border: `1px solid ${accentColor}40`,
          boxShadow: `0 0 8px ${accentColor}20`
        }}>
          {plants.length}
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", overflowY: "auto", flexGrow: 1, paddingRight: "4px" }}>
        {plants.map((p, idx) => (
          <div 
            key={p.planta}
            onClick={() => onPlantClick?.(p)}
            style={{
              padding: "8px 10px",
              background: "transparent",
              borderBottom: idx === plants.length - 1 ? "none" : "1px solid rgba(0,0,0,0.06)",
              fontSize: "13px",
              cursor: "pointer",
              transition: "background 0.2s",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              borderRadius: "4px"
            }}
            onMouseOver={(e) => (e.currentTarget.style.background = "rgba(0,0,0,0.04)")}
            onMouseOut={(e) => (e.currentTarget.style.background = "transparent")}
          >
            <span style={{ fontWeight: "600", color: "var(--text-main)", flexGrow: 1 }}>{p.planta}</span>
            <span style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "600", background: "rgba(255,255,255,0.6)", padding: "2px 6px", borderRadius: "4px" }}>
              Vol: {p.volume}
            </span>
          </div>
        ))}
        {plants.length === 0 && (
          <div style={{ color: "var(--text-muted)", fontSize: "12px", fontStyle: "italic", padding: "16px 0", textAlign: "center" }}>
            Sin plantas
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0 }}>
      <div style={{ display: "flex", flexGrow: 1, minHeight: 0 }}>
        {/* Eje Y */}
        <div style={{ width: "40px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
           <div style={{ transform: "rotate(-90deg)", display: "flex", alignItems: "center", gap: "12px", whiteSpace: "nowrap", color: "var(--text-muted)", fontSize: "12px", fontWeight: 600 }}>
             <span>Baja</span>
             <div style={{ position: "relative", width: "100px", height: "2px", background: "var(--border-soft)" }}>
                <div style={{ position: "absolute", right: "-2px", top: "-4px", width: 0, height: 0, borderTop: "5px solid transparent", borderBottom: "5px solid transparent", borderLeft: "8px solid var(--border-soft)" }}></div>
             </div>
             <span>Alta Exposición</span>
           </div>
        </div>

        {/* Matriz 2x2 Unificada */}
        <div style={{ 
          flexGrow: 1, 
          display: "grid", 
          gridTemplateColumns: "1fr 1fr", 
          gridTemplateRows: "1fr 1fr", 
          gap: "1px", 
          background: "var(--border-soft)", 
          border: "1px solid var(--border-soft)", 
          borderRadius: "12px", 
          overflow: "hidden",
          boxShadow: "0 4px 12px rgba(0,0,0,0.05)"
        }}>
          <QuadrantBox 
            title="Vigilancia especial"
            accentColor="#f97316" // Naranja
            pillBg="#ffedd5"
            boxBg="white"
            plants={quadrants.q2} 
          />
          <QuadrantBox 
            title="Atención prioritaria"
            accentColor="#ef4444" // Rojo
            pillBg="#fee2e2"
            boxBg="white"
            plants={quadrants.q1}
            isAlert={true}
          />
          <QuadrantBox 
            title="Seguimiento regular"
            accentColor="#22c55e" // Verde
            pillBg="#dcfce7"
            boxBg="white"
            plants={quadrants.q4} 
          />
          <QuadrantBox 
            title="Control de acumulación"
            accentColor="#eab308" // Amarillo
            pillBg="#fef9c3"
            boxBg="white"
            plants={quadrants.q3} 
          />
        </div>
      </div>

      {/* Eje X */}
      <div style={{ height: "40px", display: "flex", alignItems: "center", justifyContent: "center", paddingLeft: "40px", flexShrink: 0, marginTop: "4px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px", color: "var(--text-muted)", fontSize: "12px", fontWeight: 600 }}>
           <span>Bajo</span>
           <div style={{ position: "relative", width: "150px", height: "2px", background: "var(--border-soft)" }}>
              <div style={{ position: "absolute", right: "-2px", top: "-4px", width: 0, height: 0, borderTop: "5px solid transparent", borderBottom: "5px solid transparent", borderLeft: "8px solid var(--border-soft)" }}></div>
           </div>
           <span>Alto Volumen</span>
        </div>
      </div>
    </div>
  );
}
