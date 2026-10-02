import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from "react";
import { createPortal } from "react-dom";
import { getPlantRiskClass } from "../domain/riskRules";
import { formatCompactList, getHistoryProducts, getHistoryProjectNames } from "../utils/riskContext";
import type {
  ExecutivePlantRiskPoint,
  PlantRiskHistoryCell,
  PlantRiskHistoryRow,
  PlantRiskState,
} from "../types/risk";

type PlantRiskHistoryViewProps = {
  data: PlantRiskHistoryRow[];
  executivePlants?: ExecutivePlantRiskPoint[];
  selectedPlantId?: string;
  onSelectPlant?: (plant: ExecutivePlantRiskPoint) => void;
};

type PointStyle = CSSProperties & {
  "--x": string;
  "--y": string;
};

type MonthGridStyle = CSSProperties & {
  "--month-count": number;
};

export function PlantRiskHistoryView({
  data,
  executivePlants = [],
  selectedPlantId,
  onSelectPlant,
}: PlantRiskHistoryViewProps) {
  const [activePointKey, setActivePointKey] = useState<string | null>(null);

  const plantById = useMemo(
    () => new Map(executivePlants.map((plant) => [plant.plantId, plant])),
    [executivePlants],
  );

  if (!data.length) {
    return <div className="empty-state">No hay histórico disponible para los filtros seleccionados.</div>;
  }

  return (
    <div className="plant-trend-list">
      {data.map((row) => {
        const executivePlant = plantById.get(row.plantId);

        return (
          <PlantTrendRow
            key={row.plantId}
            row={row}
            executivePlant={executivePlant}
            activePointKey={activePointKey}
            selected={selectedPlantId === row.plantId}
            onOpenPoint={setActivePointKey}
            onSelectPlant={onSelectPlant}
          />
        );
      })}
    </div>
  );
}

type PlantTrendRowProps = {
  row: PlantRiskHistoryRow;
  executivePlant?: ExecutivePlantRiskPoint;
  activePointKey: string | null;
  selected: boolean;
  onOpenPoint: (key: string | null) => void;
  onSelectPlant?: (plant: ExecutivePlantRiskPoint) => void;
};

function PlantTrendRow({
  row,
  executivePlant,
  activePointKey,
  selected,
  onOpenPoint,
  onSelectPlant,
}: PlantTrendRowProps) {
  const lastCell = row.cells[row.cells.length - 1];
  const currentState = executivePlant?.calculatedState ?? lastCell?.calculatedState ?? "gray";
  const currentLabel = executivePlant?.calculatedStateLabel ?? lastCell?.calculatedStateLabel ?? "Sin datos";
  const attentionLevel = getAttentionLevel(currentState);
  const lastChange = getLastChange(row.cells);
  const currentEvents = lastCell?.triggerEvents.length ?? 0;
  const actionSuggestion = executivePlant?.accionSugerida ?? executivePlant?.actionSuggestion;
  const scoreMovement = getScoreMovement(lastCell, row.cells[row.cells.length - 2]);

  return (
    <article className={`plant-trend-row ${selected ? "active" : ""}`}>
      <div className="plant-trend-identity">
        <button
          className="plant-trend-title"
          type="button"
          onClick={() => executivePlant && onSelectPlant?.(executivePlant)}
          disabled={!executivePlant}
        >
          <span>{row.plantName}</span>
          <small>{row.marcoSanitario}</small>
        </button>
        <div className="plant-trend-badges">
          <span className={`plant-state-pill ${getPlantRiskClass(currentState)}`}>{currentLabel}</span>
          <span className={`attention-pill attention-${attentionLevel.key}`}>{attentionLevel.label}</span>
        </div>
      </div>

      <MonthlyTrendLine
        cells={row.cells}
        activePointKey={activePointKey}
        actionSuggestion={actionSuggestion}
        onOpenPoint={onOpenPoint}
        onSelectPoint={() => executivePlant && onSelectPlant?.(executivePlant)}
      />

      <div className="plant-trend-summary">
        <span className="summary-kicker">Último cambio relevante</span>
        <strong>{lastChange.label}</strong>
        <small>{lastChange.detail}</small>
        <span className="summary-events">
          {currentEvents > 0 ? `${currentEvents} evento(s) detonador(es) activos` : "Sin detonador activo en el corte"}
        </span>
        <div className={`trend-score-chip trend-score-${scoreMovement.tone}`}>
          <span>Score criticidad</span>
          <strong>{scoreMovement.currentScore}%</strong>
          <em>{scoreMovement.deltaLabel}</em>
        </div>
      </div>
    </article>
  );
}

type MonthlyTrendLineProps = {
  cells: PlantRiskHistoryCell[];
  activePointKey: string | null;
  actionSuggestion?: string;
  onOpenPoint: (key: string | null) => void;
  onSelectPoint: () => void;
};

function MonthlyTrendLine({
  cells,
  activePointKey,
  actionSuggestion,
  onOpenPoint,
  onSelectPoint,
}: MonthlyTrendLineProps) {
  const points = getTrendPoints(cells);
  const path = points.map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`).join(" ");
  const monthStyle = { "--month-count": Math.max(cells.length, 1) } as MonthGridStyle;

  return (
    <div className="monthly-trend-shell" aria-label="Tendencia mensual por planta">
      <svg className="monthly-trend-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path className="monthly-trend-baseline" d="M 0 78 L 100 78" />
        {path && <path className="monthly-trend-path" d={path} />}
      </svg>

      {points.map((point, index) => {
        const key = `${point.cell.plantId}-${point.cell.monthKey}`;
        const isActive = activePointKey === key;
        const pointStyle = { "--x": `${point.x}%`, "--y": `${point.y}%` } as PointStyle;
        const alignClass =
          index === 0 ? "align-start" : index >= points.length - 2 ? "align-end" : "align-center";

        return (
          <MonthlyTrendPoint
            key={key}
            actionSuggestion={actionSuggestion}
            alignClass={alignClass}
            isActive={isActive}
            onOpenPoint={onOpenPoint}
            onSelectPoint={onSelectPoint}
            point={point}
            pointKey={key}
            pointStyle={pointStyle}
          />
        );
      })}

      <div className="monthly-trend-months" style={monthStyle}>
        {cells.map((cell) => (
          <span key={cell.monthKey}>{getShortMonth(cell.month)}</span>
        ))}
      </div>
    </div>
  );
}

type MonthlyTrendPointProps = {
  actionSuggestion?: string;
  alignClass: string;
  isActive: boolean;
  onOpenPoint: (key: string | null) => void;
  onSelectPoint: () => void;
  point: TrendPoint;
  pointKey: string;
  pointStyle: PointStyle;
};

function MonthlyTrendPoint({
  actionSuggestion,
  alignClass,
  isActive,
  onOpenPoint,
  onSelectPoint,
  point,
  pointKey,
  pointStyle,
}: MonthlyTrendPointProps) {
  const pointRef = useRef<HTMLButtonElement>(null);

  return (
    <button
      className={`monthly-trend-point ${getPlantRiskClass(point.cell.calculatedState)} ${
        point.cell.focusState === "on" ? "focus-on" : ""
      } ${isActive ? "tooltip-open" : ""} ${alignClass}`}
      style={pointStyle}
      type="button"
      aria-label={`${point.cell.plantName}, ${point.cell.month} ${point.cell.year}: ${point.cell.calculatedStateLabel}`}
      onMouseEnter={() => onOpenPoint(pointKey)}
      onMouseLeave={() => onOpenPoint(null)}
      onFocus={() => onOpenPoint(pointKey)}
      onBlur={() => onOpenPoint(null)}
      onClick={() => {
        onOpenPoint(isActive ? null : pointKey);
        onSelectPoint();
      }}
      ref={pointRef}
    >
      <span className="sr-only">{point.cell.calculatedStateLabel}</span>
      {isActive && (
        <FloatingPointTooltip
          actionSuggestion={actionSuggestion}
          cell={point.cell}
          previousCell={point.previousCell}
          triggerRef={pointRef}
        />
      )}
    </button>
  );
}

function FloatingPointTooltip({
  actionSuggestion,
  cell,
  previousCell,
  triggerRef,
}: {
  actionSuggestion?: string;
  cell: PlantRiskHistoryCell;
  previousCell?: PlantRiskHistoryCell;
  triggerRef: RefObject<HTMLElement | null>;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [coordinates, setCoordinates] = useState<{ left: number; top: number; placement: "top" | "bottom" } | null>(null);

  function updatePosition() {
    const trigger = triggerRef.current;
    const panel = panelRef.current;
    if (!trigger || !panel || typeof window === "undefined") return;

    const gap = 14;
    const padding = 12;
    const triggerRect = trigger.getBoundingClientRect();
    const panelWidth = panel.offsetWidth || 285;
    const panelHeight = panel.offsetHeight || 160;
    let placement: "top" | "bottom" = "bottom";
    let left = triggerRect.left + triggerRect.width / 2 - panelWidth / 2;
    let top = triggerRect.bottom + gap;

    if (top + panelHeight > window.innerHeight - padding) {
      placement = "top";
      top = triggerRect.top - panelHeight - gap;
    }

    left = Math.max(padding, Math.min(left, window.innerWidth - panelWidth - padding));
    top = Math.max(padding, Math.min(top, window.innerHeight - panelHeight - padding));

    setCoordinates({ left, top, placement });
  }

  useLayoutEffect(() => {
    updatePosition();
    const frame = window.requestAnimationFrame(updatePosition);
    return () => window.cancelAnimationFrame(frame);
  }, [actionSuggestion, cell, previousCell]);

  useEffect(() => {
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, []);

  if (typeof document === "undefined") return null;

  return createPortal(
    <PointTooltip
      actionSuggestion={actionSuggestion}
      cell={cell}
      className={`monthly-point-tooltip-floating placement-${coordinates?.placement ?? "bottom"}`}
      panelRef={panelRef}
      previousCell={previousCell}
      style={{
        left: coordinates?.left ?? -9999,
        top: coordinates?.top ?? -9999,
      }}
    />,
    document.body
  );
}

type TrendPoint = {
  x: number;
  y: number;
  cell: PlantRiskHistoryCell;
  previousCell?: PlantRiskHistoryCell;
};

function getTrendPoints(cells: PlantRiskHistoryCell[]): TrendPoint[] {
  const count = Math.max(cells.length - 1, 1);
  const leftPadding = cells.length === 1 ? 50 : 7;
  const availableWidth = cells.length === 1 ? 0 : 86;

  return cells.map((cell, index) => ({
    x: leftPadding + (index / count) * availableWidth,
    y: getPointY(cell.calculatedState),
    cell,
    previousCell: index > 0 ? cells[index - 1] : undefined,
  }));
}

function PointTooltip({
  cell,
  previousCell,
  actionSuggestion,
  className = "",
  panelRef,
  style,
}: {
  cell: PlantRiskHistoryCell;
  previousCell?: PlantRiskHistoryCell;
  actionSuggestion?: string;
  className?: string;
  panelRef?: RefObject<HTMLDivElement | null>;
  style?: CSSProperties;
}) {
  const products = getHistoryProducts(cell);
  const projectNames = getHistoryProjectNames(cell);
  const scoreMovement = getScoreMovement(cell, previousCell);

  return (
    <div className={`monthly-point-tooltip ${className}`} ref={panelRef} role="tooltip" style={style}>
      <div className="tooltip-heading">
        <strong>
          {cell.month} {cell.year}
        </strong>
        <span className={getPlantRiskClass(cell.calculatedState)}>{cell.calculatedStateLabel}</span>
      </div>
      <p>{cell.motivoColor}</p>
      <div className={`tooltip-score trend-score-${scoreMovement.tone}`}>
        <span>Score criticidad</span>
        <strong>{scoreMovement.currentScore}%</strong>
        <em>{scoreMovement.deltaLabel}</em>
      </div>
      {products.length > 0 && <small>Producto: {formatCompactList(products, 2)}</small>}
      {projectNames.length > 0 && <small title={projectNames.join(", ")}>Proyectos: {formatCompactList(projectNames, 2)}</small>}
      {cell.triggerEvents.length > 0 ? (
        <ul>
          {cell.triggerEvents.map((event) => (
            <li key={`${event.eventType}-${event.businessLabel}`}>
              <strong>{event.businessLabel}:</strong> {event.description}
            </li>
          ))}
        </ul>
      ) : (
        <small>Sin riesgo nuevo en este mes.</small>
      )}
      {actionSuggestion && (
        <div className="tooltip-action">
          <span>Acción sugerida</span>
          <strong>{actionSuggestion}</strong>
        </div>
      )}
    </div>
  );
}

function getPointY(state: PlantRiskState): number {
  return 78 - getStateValue(state) * 18;
}

function getStateValue(state: PlantRiskState): number {
  if (state === "red" || state === "red_on") return 3;
  if (state === "yellow" || state === "yellow_on") return 2;
  if (state === "green") return 1;
  return 0;
}

function getCriticalityScore(state: PlantRiskState): number {
  if (state === "red_on") return 100;
  if (state === "red") return 82;
  if (state === "yellow_on") return 65;
  if (state === "yellow") return 50;
  if (state === "green") return 18;
  return 0;
}

function getScoreMovement(cell?: PlantRiskHistoryCell, previousCell?: PlantRiskHistoryCell) {
  const currentScore = getCriticalityScore(cell?.calculatedState ?? "gray");
  if (!previousCell) {
    return {
      currentScore,
      delta: 0,
      deltaLabel: "sin comparativo",
      tone: "neutral" as const,
    };
  }

  const previousScore = getCriticalityScore(previousCell.calculatedState);
  const delta = currentScore - previousScore;
  const absoluteDelta = Math.abs(delta);

  if (delta > 0) {
    return {
      currentScore,
      delta,
      deltaLabel: `+${absoluteDelta}% vs mes anterior`,
      tone: "up" as const,
    };
  }

  if (delta < 0) {
    return {
      currentScore,
      delta,
      deltaLabel: `-${absoluteDelta}% vs mes anterior`,
      tone: "down" as const,
    };
  }

  return {
    currentScore,
    delta,
    deltaLabel: "sin cambio vs mes anterior",
    tone: "neutral" as const,
  };
}

function getAttentionLevel(state: PlantRiskState) {
  if (state === "red" || state === "red_on") return { key: "high", label: "Atención alta" };
  if (state === "yellow" || state === "yellow_on") return { key: "medium", label: "Atención media" };
  if (state === "green") return { key: "low", label: "Atención baja" };
  return { key: "unknown", label: "Sin datos" };
}

function getLastChange(cells: PlantRiskHistoryCell[]) {
  if (cells.length < 2) {
    return { label: "Sin histórico comparable", detail: "Se requiere al menos otro mes para leer tendencia." };
  }

  for (let index = cells.length - 1; index > 0; index -= 1) {
    const current = cells[index];
    const previous = cells[index - 1];
    const movement = getMovement(previous.calculatedState, current.calculatedState);

    if (movement.key !== "stable") {
      return {
        label: `${current.month}: ${movement.label}`,
        detail: `${previous.calculatedStateLabel} → ${current.calculatedStateLabel}`,
      };
    }
  }

  const lastCell = cells[cells.length - 1];
  return {
    label: "Estable",
    detail: `Se mantiene en ${lastCell.calculatedStateLabel.toLowerCase()} durante el periodo visible.`,
  };
}

function getMovement(previous: PlantRiskState, current: PlantRiskState) {
  const previousValue = getStateValue(previous);
  const currentValue = getStateValue(current);

  if (currentValue > previousValue) return { key: "up", label: "subió atención" };
  if (currentValue < previousValue) return { key: "down", label: "bajó atención" };
  return { key: "stable", label: "estable" };
}

function getShortMonth(month: string) {
  return month.length > 5 ? month.slice(0, 3) : month;
}
