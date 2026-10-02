import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { ManagementRiskRow } from "../../types/risk";
import { SORT_RULES } from "../../domain/sortRules";

type SortKey = keyof ManagementRiskRow;

const COLUMNS: Array<{
  key: SortKey;
  label: string;
  align?: "right" | "left";
  render?: (row: ManagementRiskRow) => string | number;
}> = [
  { key: "plantName", label: "Planta" },
  { key: "stateLabel", label: "Estado" },
  { key: "focusOn", label: "Riesgo nuevo", render: (row) => (row.focusOn ? "Si" : "No") },
  { key: "mainTriggerEvent", label: "Evento principal", render: (row) => row.mainTriggerEvent || "Sin evento" },
  { key: "attentionLevel", label: "Nivel de atención", align: "right", render: (row) => round(row.attentionLevel) },
  { key: "mainRiskName", label: "Riesgo principal", render: (row) => row.mainRiskName || "Sin riesgo principal" },
  { key: "riskCriticality", label: "Criticidad", render: (row) => row.riskCriticality || "N/D" },
  { key: "riskType", label: "Tipo", render: (row) => row.riskType || "N/D" },
  { key: "activeCriticalRisks", label: "Críticos", align: "right" },
  { key: "activeMajorRisks", label: "Mayores", align: "right" },
  { key: "overdueProjects", label: "Atrasados", align: "right" },
  { key: "risksWithoutPlan", label: "Sin plan", align: "right" },
  { key: "realProgress", label: "Avance", align: "right", render: (row) => formatPercent(row.realProgress) },
  { key: "expectedProgress", label: "Plan", align: "right", render: (row) => formatPercent(row.expectedProgress) },
  { key: "planDifference", label: "Dif. vs plan", align: "right", render: (row) => formatPercent(row.planDifference) },
  { key: "productContext", label: "Producto", render: (row) => row.productContext || "N/D" },
  { key: "suggestedAction", label: "Acción sugerida" },
  { key: "month", label: "Corte", render: (row) => `${row.month} ${row.year}` },
];

export function ManagementDataTable({ rows }: { rows: ManagementRiskRow[] }) {
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("attentionLevel");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const visibleRows = useMemo(() => {
    const normalizedQuery = normalize(query);
    const searched = normalizedQuery
      ? rows.filter((row) =>
          normalize(
            [
              row.plantName,
              row.stateLabel,
              row.mainTriggerEvent,
              row.mainRiskName,
              row.riskCriticality,
              row.riskType,
              row.suggestedAction,
              row.colorReason,
              row.productContext,
            ].join(" ")
          ).includes(normalizedQuery)
        )
      : rows;

    return [...searched].sort((a, b) => compareValues(a[sortKey], b[sortKey], sortDirection));
  }, [query, rows, sortDirection, sortKey]);

  const pageCount = Math.max(1, Math.ceil(visibleRows.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pagedRows = visibleRows.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const activeColumn = COLUMNS.find((column) => column.key === sortKey);
  const sortDirectionLabel = sortDirection === "desc" ? "mayor a menor" : "menor a mayor";
  const sortStatus =
    sortKey === "attentionLevel" && sortDirection === "desc"
      ? SORT_RULES["management-table"].label
      : `Orden: ${activeColumn?.label ?? String(sortKey)} (${sortDirectionLabel})`;

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDirection((current) => (current === "asc" ? "desc" : "asc"));
      return;
    }
    setSortKey(key);
    setSortDirection(key === "plantName" ? "asc" : "desc");
  }

  return (
    <div className="management-table-shell">
      <div className="management-table-toolbar">
        <label className="management-search">
          <Search size={15} />
          <input
            placeholder="Buscar planta, riesgo, evento, producto o acción"
            value={query}
            onChange={(event) => {
              setPage(1);
              setQuery(event.target.value);
            }}
          />
        </label>
        <span>
          {visibleRows.length} de {rows.length} filas
        </span>
        <span className="management-sort-status">{sortStatus}</span>
      </div>

      <div className="management-table-scroll">
        <table className="management-data-table">
          <thead>
            <tr>
              {COLUMNS.map((column) => (
                <th key={String(column.key)} className={column.align === "right" ? "numeric" : undefined}>
                  <button type="button" onClick={() => toggleSort(column.key)}>
                    {column.label}
                    {sortKey === column.key && <span>{sortDirection === "asc" ? "↑" : "↓"}</span>}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pagedRows.length ? (
              pagedRows.map((row) => (
                <tr key={row.id}>
                  {COLUMNS.map((column) => (
                    <td key={`${row.id}-${String(column.key)}`} className={column.align === "right" ? "numeric" : undefined}>
                      {column.key === "stateLabel" ? (
                        <span className={`plant-state-pill ${plantStateClass(row.state)}`}>{row.stateLabel}</span>
                      ) : column.key === "focusOn" ? (
                        <span className={`report-focus-pill ${row.focusOn ? "on" : "off"}`}>
                          {row.focusOn ? "Si" : "No"}
                        </span>
                      ) : (
                        <span title={String(column.render ? column.render(row) : row[column.key] ?? "N/D")}>
                          {column.render ? column.render(row) : String(row[column.key] ?? "N/D")}
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={COLUMNS.length} className="empty-table-cell">
                  Sin registros para los filtros aplicados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="management-pagination">
        <button disabled={currentPage <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))} type="button">
          Anterior
        </button>
        <span>
          Página {currentPage} de {pageCount}
        </span>
        <button disabled={currentPage >= pageCount} onClick={() => setPage((current) => Math.min(pageCount, current + 1))} type="button">
          Siguiente
        </button>
      </div>
    </div>
  );
}

export function managementRowsToExport(rows: ManagementRiskRow[]) {
  return rows.map((row) => ({
    Planta: row.plantName,
    "Marco sanitario": row.marcoSanitario,
    Estado: row.stateLabel,
    "Riesgo nuevo": row.focusOn ? "Si" : "No",
    "Evento principal": row.mainTriggerEvent || "Sin evento",
    "Nivel de atención": round(row.attentionLevel),
    "Riesgo principal": row.mainRiskName || "Sin riesgo principal",
    Criticidad: row.riskCriticality || "N/D",
    Tipo: row.riskType || "N/D",
    "Críticos": row.activeCriticalRisks,
    Mayores: row.activeMajorRisks,
    Atrasados: row.overdueProjects,
    "Sin plan": row.risksWithoutPlan,
    Avance: formatPercent(row.realProgress),
    Plan: formatPercent(row.expectedProgress),
    "Dif. vs plan": formatPercent(row.planDifference),
    Producto: row.productContext || "N/D",
    "Acción sugerida": row.suggestedAction,
    Motivo: row.colorReason,
    "Último cambio": row.lastRelevantChange || "Sin cambio relevante",
    Corte: `${row.month} ${row.year}`,
    "Margen mensual": row.monthlyMargin ?? "N/D",
  }));
}

function compareValues(a: unknown, b: unknown, direction: "asc" | "desc") {
  const multiplier = direction === "asc" ? 1 : -1;
  if (typeof a === "number" || typeof b === "number") return ((Number(a) || 0) - (Number(b) || 0)) * multiplier;
  return String(a ?? "").localeCompare(String(b ?? ""), "es") * multiplier;
}

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function formatPercent(value?: number | null) {
  if (value === null || value === undefined) return "N/D";
  return `${Math.round(value * 100)}%`;
}

function round(value?: number | null) {
  if (value === null || value === undefined) return "N/D";
  return Math.round(value * 100) / 100;
}

function plantStateClass(state: string) {
  return `plant-state-${state.replace("_", "-")}`;
}
