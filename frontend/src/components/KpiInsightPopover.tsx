import { useEffect, useRef } from "react";
import type { KpiCardConfig, RiskRecord } from "../types/risk";
import { getFocusLabel, getRiskLevelLabel, getRiskTrafficLightLabel } from "../utils/riskVisuals";

interface Props {
  card: KpiCardConfig | null;
  risks: RiskRecord[];
  onClose: () => void;
  onSelectRisk: (risk: RiskRecord) => void;
}

export function KpiInsightPopover({ card, risks, onClose, onSelectRisk }: Props) {
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!card) return;

    function handlePointerDown(event: MouseEvent) {
      const target = event.target as Element | null;
      if (target?.closest(".kpi-card")) return;
      if (popoverRef.current && target && !popoverRef.current.contains(target)) {
        onClose();
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [card, onClose]);

  if (!card) return null;

  const visibleRisks = risks.slice(0, 6);

  return (
    <div className={`kpi-insight-popover ${card.tone}`} ref={popoverRef} role="dialog" aria-label={card.title}>
      <div className="kpi-insight-header">
        <div>
          <span className="popover-eyebrow">Factores que explican el indicador</span>
          <h2>Riesgos relacionados con este indicador</h2>
          <p>Estos registros explican el valor mostrado en la tarjeta seleccionada.</p>
        </div>
        <button aria-label="Cerrar indicador" className="icon-button" onClick={onClose} type="button">
          ×
        </button>
      </div>

      <div className="kpi-insight-signal">
        <div>
          <span>{card.title}</span>
          <strong>{card.value}</strong>
        </div>
        <p>{card.subtitle}</p>
      </div>

      <div className="kpi-insight-list">
        {visibleRisks.length === 0 ? (
          <div className="empty-state">No hay riesgos que expliquen este indicador con el contexto actual.</div>
        ) : (
          visibleRisks.map((risk) => (
            <button
              className="kpi-insight-row"
              key={risk.riesgo_ordenado}
              onClick={() => {
                onSelectRisk(risk);
                onClose();
              }}
              type="button"
            >
              <div className="kpi-insight-title">
                <span className="risk-code">{risk.riesgo_ordenado}</span>
                <strong>{risk.riesgo}</strong>
                <span>{risk.Plantas}</span>
              </div>
              <div className="kpi-insight-metrics">
                <span>Nivel {getRiskLevelLabel(risk.nivel_de_riesgo_norm)}</span>
                <span>Estado actual {getRiskTrafficLightLabel(risk)}</span>
                <span>Avance real {formatPercent(risk.avg_avance_real_ajustado)}</span>
                <span>Plan {formatPercent(risk.avg_plan_relativo_anio)}</span>
                <span>Dif. vs plan {formatPercent(risk.gap_vs_plan)}</span>
                <span>Proyectos atrasados {risk.proyectos_atrasados}</span>
                <span>Sin asignar {risk.proyectos_sin_proyecto}</span>
                <span>{getFocusLabel(risk)}</span>
              </div>
              <em>{risk.accion_sugerida}</em>
            </button>
          ))
        )}
      </div>

      <div className="kpi-insight-footer">
        <span>{risks.length > visibleRisks.length ? `${risks.length - visibleRisks.length} registros adicionales` : "Corte actual visible"}</span>
        <button className="secondary-button" type="button">
          Ver todos
        </button>
      </div>
    </div>
  );
}

function formatPercent(value?: number | null) {
  if (value === null || value === undefined) return "N/D";
  return `${Math.round(value * 100)}%`;
}
