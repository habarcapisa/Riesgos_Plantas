import { getPlantRiskClass } from "../domain/riskRules";
import type { PlantRiskState } from "../types/risk";

const STATE_ITEMS: Array<{ state: PlantRiskState; label: string; shortLabel: string; description: string }> = [
  { state: "green", label: "Verde", shortLabel: "V", description: "Sin riesgo relevante vigente" },
  { state: "yellow", label: "Amarillo", shortLabel: "A", description: "Riesgo mayor bajo seguimiento" },
  { state: "red", label: "Rojo", shortLabel: "R", description: "Riesgo crítico vigente" },
  {
    state: "yellow_on",
    label: "Amarillo prendido",
    shortLabel: "A+",
    description: "Riesgo nuevo con atención de seguimiento",
  },
  {
    state: "red_on",
    label: "Rojo prendido",
    shortLabel: "R+",
    description: "Riesgo nuevo crítico o planta ya en rojo",
  },
  { state: "gray", label: "Sin datos", shortLabel: "S/D", description: "Sin datos o pendiente de fuente" },
];

interface RiskLegendProps {
  activeFocus?: string;
  activeState?: string;
  onSelectFocus?: (focus: "on" | "off") => void;
  onSelectState?: (state: PlantRiskState) => void;
}

export function RiskLegend({ activeFocus, activeState, onSelectFocus, onSelectState }: RiskLegendProps) {
  return (
    <div className="official-risk-legend compact">
      {/* 
      <div className="orbital-legend-block" aria-label="Estructura del marcador">
        <span className="legend-block-title">Estructura</span>
        <div className="orbital-marker-demo" aria-hidden="true">
          <i className="orbital-ring ring-regulatory" />
          <i className="orbital-ring ring-product" />
          <i className="orbital-core" />
        </div>
        <div className="orbital-layer-labels">
          <span>Centro: Establecimiento</span>
          <span>Anillo 1: Producto</span>
          <span>Anillo 2: Regulatorio</span>
        </div>
      </div>
      */}

      <div className="legend-section">
        <span className="legend-block-title">Color del riesgo</span>
        <div className="legend-state-grid">
          {STATE_ITEMS.map((item) => (
            <button
              aria-pressed={activeState === item.state}
              className={`official-legend-item ${activeState === item.state ? "active" : ""}`}
              key={item.state}
              onClick={() => onSelectState?.(item.state)}
              title={`${item.label}: ${item.description}`}
              type="button"
            >
              <i className={getPlantRiskClass(item.state)} />
              <b>{item.shortLabel}</b>
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 
      <div className="legend-section">
        <span className="legend-block-title">Halo / Foco</span>
        <div className="focus-rule">
          <span className="halo-note">Halo: riesgo nuevo que requiere atencion</span>
          <button
            aria-pressed={activeFocus === "off"}
            className={activeFocus === "off" ? "active" : ""}
            onClick={() => onSelectFocus?.("off")}
            title="Filtrar plantas sin riesgo nuevo"
            type="button"
          >
            Sin riesgo nuevo
          </button>
          <button
            aria-pressed={activeFocus === "on"}
            className={activeFocus === "on" ? "active" : ""}
            onClick={() => onSelectFocus?.("on")}
            title="Filtrar plantas con riesgo nuevo"
            type="button"
          >
            Riesgo nuevo
          </button>
        </div>
      </div>
      */}
    </div>
  );
}
