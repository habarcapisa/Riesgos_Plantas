import type { RiskRecord } from "../types/risk";

import {
  getFocusLabel,
  getFocusState,
  getFocusStateClass,
  getRiskTrafficLightClass,
  getRiskTrafficLightLabel,
  getRiskTrafficLightState
} from "../utils/riskVisuals";
import { formatCompactList, getRiskProducts, getRiskProjectNames } from "../utils/riskContext";

interface Props {
  data: RiskRecord[];
  onSelectRisk?: (risk: RiskRecord) => void;
}

export function PriorityRiskTable({ data, onSelectRisk }: Props) {
  return (
    <div className="priority-list">
      {data.map((risk, index) => {
        const trafficState = getRiskTrafficLightState(risk);
        const products = getRiskProducts(risk);
        const projectNames = getRiskProjectNames(risk);

        return (
        <button
          className={`priority-item ${getRiskTrafficLightClass(trafficState)} ${hasRegulatoryFocus(risk) ? "focus-on" : ""}`}
          key={`${risk.riesgo_ordenado}-${index}`}
          onClick={() => onSelectRisk?.(risk)}
          title={`Ordenado por nivel de atención descendente. Acción: ${risk.accion_sugerida}. Dif. vs plan: ${formatPercent(risk.gap_vs_plan)}. Atrasados: ${risk.proyectos_atrasados}. Sin proyecto: ${risk.proyectos_sin_proyecto}.`}
          type="button"
        >
          <div className="priority-rank">{index + 1}</div>
          <div className="priority-content">
            <div className="priority-title-row">
              <span className="risk-code">{risk.riesgo_ordenado}</span>
              <strong>{risk.riesgo}</strong>
            </div>
            <span>{risk.Plantas}</span>
            <div className="priority-meta">
              <span className={`badge state-badge ${getRiskTrafficLightClass(trafficState)}`}>
                {getRiskTrafficLightLabel(trafficState)}
              </span>
              <span className={`badge focus-badge focus-${getFocusStateClass(risk)} ${getRiskTrafficLightClass(trafficState)}`}>
                {getFocusLabel(risk)}
              </span>
              <span title="Evento detonador">{risk.tipo_evento_principal || "Sin evento"}</span>
              {products.length > 0 && <span title="Producto asociado">Prod {formatCompactList(products, 1)}</span>}
              {projectNames.length > 0 && <span title={projectNames.join(", ")}>Proy {projectNames.length}</span>}
            </div>
            <div className="priority-metrics">
              <span title="Diferencia contra plan">Δ {formatPercent(risk.gap_vs_plan)}</span>
              <span title="Proyectos atrasados">Atr {risk.proyectos_atrasados}</span>
              <span title="Nivel de atención">Score {round(getAdjustedPriority(risk))}</span>
            </div>
          </div>
        </button>
        );
      })}
    </div>
  );
}

function formatPercent(value?: number | null) {
  if (value === null || value === undefined) return "N/D";
  return `${Math.round(value * 100)}%`;
}

function round(value?: number | null) {
  if (value === null || value === undefined) return "N/D";
  return Math.round(value * 100) / 100;
}

function hasRegulatoryFocus(risk: RiskRecord) {
  return getFocusState(risk) === "on";
}

function getAdjustedPriority(risk: RiskRecord) {
  return risk.score_prioridad_activada ?? risk.score_prioridad_ajustado ?? risk.score_prioridad + ((risk.score_foco_regulatorio || 0) * 1.25);
}
