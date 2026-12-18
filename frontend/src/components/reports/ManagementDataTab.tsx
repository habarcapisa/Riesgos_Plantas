// Codigo TypeScript/JavaScript

// Vista ejecutiva (PDF / Excel )

import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, BookOpen, Download, FileText, Sheet, X, User, Building2 } from "lucide-react";
import { jsPDF } from "jspdf";
import { getCostoCalidad } from "../../api/risks";
import type { N1GeneralData } from "../../types/n1";
import type {
  ExecutivePlantRiskPoint,
  KpiResponse,
  ManagementRiskRow,
  PlantNewRiskDetail,
  PlantProjectDetail,
  PlantRiskCategory
} from "../../types/risk";
import { DATA_MODE_LABEL } from "../../config/appMode";
import { SORT_RULES } from "../../domain/sortRules";
import { SortRuleNote } from "../SortRuleNote";
import { ManagementDataTable } from "./ManagementDataTable";
import { exportBusinessRulesPdf } from "./BusinessRulesPdf";
import { BusinessRulesPopover } from "../BusinessRulesPopover";
import { useAuth } from "../../context/AuthContext";

const REPORT_CATEGORIES = ["Establecimiento", "Producto", "Regulatorio"] as const;

export type Props = {
  rows: ManagementRiskRow[];
  plants: ExecutivePlantRiskPoint[];
  kpis: KpiResponse;
  activeFilterLabels: string[];
  n1Data?: N1GeneralData[];
};

type ExportKind = "pdf" | "excel" | "rules" | null;
type PdfRgb = [number, number, number];
type PdfBox = { left: number; right: number; top: number; bottom: number };

export interface CncKpiItem {
  planta: string;
  cnc_real: string;
  cnc_proy: string;
  alerta_75: string;
  limite_menos_10: string;
  margen?: string;
  estatus: string;
  pct_participacion: string;
  cnc_real_num?: number;
  limite_menos_10_num?: number;
  margen_num?: number;
}

type ReportRiskDriverRow = {
  plantName: string;
  marcoSanitario: string;
  complexityBand: string;
  monthlyMargin?: number | null;
  category: string;
  riskLevel: string;
  riskName: string;
  projectName: string;
  projectType: string;
  projectClassification: string;
  startDate: string;
  isNewRisk: boolean;
  stateLabel: string;
  source: string;
  productName: string;
};

const PDF_COLORS: Record<string, PdfRgb> = {
  white: [255, 255, 255],
  text: [17, 24, 39],
  secondary: [75, 85, 99],
  border: [209, 213, 219],
  soft: [249, 250, 251],
  blue: [11, 46, 95],
  green: [34, 160, 107],
  yellow: [183, 121, 31],
  orange: [234, 88, 12],
  red: [220, 38, 38],
  gray: [107, 114, 128],
  lightBlue: [224, 242, 254],
  lightRed: [254, 226, 226],
  lightYellow: [254, 243, 199],
  lightGreen: [220, 252, 231],
};

const STATE_LABELS: Record<string, string> = {
  green: "Verde",
  yellow: "Amarillo",
  red: "Rojo",
  yellow_on: "Amarillo con atención",
  red_on: "Rojo con atención",
  gray: "Sin dato",
};

// Esta es la funcion principal de donde se extrae la información
// Row: 
export function ExecutiveExportPanel({ rows, plants, kpis, activeFilterLabels, n1Data }: Props) {
  const { hasPermission } = useAuth();
  const canExportPdf = hasPermission("export_pdf");
  const canViewCnc = hasPermission("view_costo_calidad");

  const [exporting, setExporting] = useState<ExportKind>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedDirector, setSelectedDirector] = useState<string>("");
  const cncKpisRef = useRef<CncKpiItem[]>([]);

  useEffect(() => {
    if (canViewCnc) {
      getCostoCalidad("")
        .then((res) => {
          if (res && res.costo_no_calidad_kpis) {
            cncKpisRef.current = res.costo_no_calidad_kpis;
          }
        })
        .catch((err) => console.warn("Pre-carga de Costo de Calidad falló:", err));
    } else {
      cncKpisRef.current = [];
    }
  }, [canViewCnc]);

  const regulatoryUnavailable = useMemo(() => hasRegulatoryFallback(plants), [plants]);
  const cutLabel = useMemo(() => buildCutLabel(rows, plants), [plants, rows]);

  const directorOptions = useMemo(() => {
    const set = new Set<string>();
    (n1Data || []).forEach((item) => {
      if (item.director_planta && item.director_planta.trim()) {
        set.add(item.director_planta.trim());
      }
    });
    return Array.from(set).sort();
  }, [n1Data]);

  function handleOpenPdfModal() {
    setExportError(null);
    if (!selectedDirector && directorOptions.length > 0) {
      setSelectedDirector(directorOptions[0]);
    }
    setIsModalOpen(true);
  }

  function handleConfirmPdfExport() {
    if (!selectedDirector) return;
    setIsModalOpen(false);
    setExportError(null);
    setExporting("pdf");

    window.setTimeout(() => {
      try {
        const targetDir = selectedDirector.trim().toLowerCase();
        const plantsOfDirector = new Set(
          (n1Data || [])
            .filter((d) => (d.director_planta || "").trim().toLowerCase() === targetDir)
            .map((d) => d.planta.trim().toLowerCase())
        );

        const filteredPlants = plants.filter((p) =>
          plantsOfDirector.has((p.plantName || p.plantId || "").trim().toLowerCase())
        );
        const filteredRows = rows.filter((r) =>
          plantsOfDirector.has((r.plantName || r.plantId || "").trim().toLowerCase())
        );
        const filteredN1 = (n1Data || []).filter(
          (d) => (d.director_planta || "").trim().toLowerCase() === targetDir
        );
        const customFilterLabels = [
          ...activeFilterLabels.filter((l) => !l.toLowerCase().includes("director")),
          `Director de Planta: ${selectedDirector}`
        ];

        exportToPdf(
          filteredRows,
          filteredPlants,
          kpis,
          customFilterLabels,
          regulatoryUnavailable,
          cutLabel,
          filteredN1,
          cncKpisRef.current
        );
      } catch (error) {
        setExportError(error instanceof Error ? error.message : "No fue posible generar el archivo.");
      } finally {
        setExporting(null);
      }
    }, 25);
  }

  function runExport(kind: Exclude<ExportKind, null>) {
    setExportError(null);
    setExporting(kind);
    window.setTimeout(() => {
      try {
        if (kind === "pdf") exportToPdf(rows, plants, kpis, activeFilterLabels, regulatoryUnavailable, cutLabel, n1Data, cncKpisRef.current);
        if (kind === "excel") exportToExcel(rows, plants, kpis, activeFilterLabels, regulatoryUnavailable, cutLabel);
        if (kind === "rules") exportBusinessRulesPdf();
      } catch (error) {
        setExportError(error instanceof Error ? error.message : "No fue posible generar el archivo.");
      } finally {
        setExporting(null);
      }
    }, 25);
  }

  return (
    <div style={{ marginLeft: "auto", display: "flex", alignItems: "center" }}>
      <div className="report-export-actions" style={{ display: "flex", gap: "8px", alignItems: "center" }}>
        <BusinessRulesPopover buttonText="Reglas" />
        <button
          className="primary-button"
          disabled={exporting !== null || !canExportPdf}
          onClick={handleOpenPdfModal}
          type="button"
          title={canExportPdf ? "Descargar informe ejecutivo oficial en PDF" : "Tu rol actual no tiene permisos para exportar PDF (Requiere Gestor, Calidad Corp. o Administrador)"}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "5px",
            padding: "6px 12px",
            fontSize: "12px",
            fontWeight: "600",
            whiteSpace: "nowrap",
            opacity: canExportPdf ? 1 : 0.5,
            cursor: canExportPdf ? "pointer" : "not-allowed"
          }}
        >
          <FileText size={15} />
          {exporting === "pdf" ? "Generando..." : "PDF Ejecutivo"}
        </button>
      </div>
      {exportError && <div className="error-banner">{exportError}</div>}

      {isModalOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(15, 23, 42, 0.45)",
            backdropFilter: "blur(4px)",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px"
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsModalOpen(false);
          }}
        >
          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "16px",
              width: "100%",
              maxWidth: "500px",
              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.15), 0 8px 10px -6px rgba(0, 0, 0, 0.1)",
              border: "1px solid #e2e8f0",
              overflow: "hidden"
            }}
          >
            {/* Header */}
            <div
              style={{
                padding: "20px 24px",
                borderBottom: "1px solid #f1f5f9",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between"
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: "17px", fontWeight: "700", color: "#0f172a" }}>
                  Exportar Reporte Ejecutivo
                </h3>
                <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#64748b" }}>
                  ¿Bajo qué criterio deseas exportar la información?
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                style={{
                  border: "none",
                  background: "#f1f5f9",
                  borderRadius: "8px",
                  padding: "6px",
                  cursor: "pointer",
                  color: "#64748b",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center"
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Content Body */}
            <div style={{ padding: "20px 24px", display: "flex", flexDirection: "column", gap: "14px" }}>
              {/* Opción 1: Por Director de Planta */}
              <div
                style={{
                  border: "2px solid #0284c7",
                  borderRadius: "12px",
                  padding: "16px",
                  backgroundColor: "#f0f9ff"
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <div
                      style={{
                        width: "28px",
                        height: "28px",
                        borderRadius: "6px",
                        background: "#0284c7",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#ffffff"
                      }}
                    >
                      <User size={16} />
                    </div>
                    <span style={{ fontWeight: "700", fontSize: "14px", color: "#0f172a" }}>
                      Por Director de Planta
                    </span>
                  </div>
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: "700",
                      color: "#0284c7",
                      background: "#e0f2fe",
                      padding: "3px 10px",
                      borderRadius: "12px",
                      border: "1px solid #bae6fd"
                    }}
                  >
                    Habilitado
                  </span>
                </div>
                <p style={{ margin: "0 0 12px", fontSize: "12px", color: "#475569" }}>
                  Selecciona el director para consolidar las plantas y riesgos bajo su cargo:
                </p>
                <select
                  value={selectedDirector}
                  onChange={(e) => setSelectedDirector(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                    color: "#1e293b",
                    background: "#ffffff",
                    outline: "none",
                    fontWeight: "500",
                    cursor: "pointer"
                  }}
                >
                  <option value="">-- Selecciona un Director de Planta --</option>
                  {directorOptions.map((dir) => (
                    <option key={dir} value={dir}>
                      {dir}
                    </option>
                  ))}
                </select>
              </div>

              {/* Opción 2: Por Unidad de Negocio */}
              <div
                style={{
                  border: "1px dashed #cbd5e1",
                  borderRadius: "12px",
                  padding: "16px",
                  backgroundColor: "#f8fafc",
                  opacity: 0.7,
                  cursor: "not-allowed"
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "6px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <div
                      style={{
                        width: "28px",
                        height: "28px",
                        borderRadius: "6px",
                        background: "#e2e8f0",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#64748b"
                      }}
                    >
                      <Building2 size={16} />
                    </div>
                    <span style={{ fontWeight: "700", fontSize: "14px", color: "#64748b" }}>
                      Por Unidad de Negocio
                    </span>
                  </div>
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: "700",
                      color: "#64748b",
                      background: "#e2e8f0",
                      padding: "3px 10px",
                      borderRadius: "12px",
                      border: "1px solid #cbd5e1"
                    }}
                  >
                    En construcción
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: "12px", color: "#94a3b8" }}>
                  Próximamente disponible para exportar por unidades de negocio.
                </p>
              </div>
            </div>

            {/* Footer */}
            <div
              style={{
                padding: "14px 24px",
                borderTop: "1px solid #f1f5f9",
                display: "flex",
                justifyContent: "flex-end",
                gap: "10px",
                background: "#fafafa"
              }}
            >
              <button
                type="button"
                className="secondary-button"
                onClick={() => setIsModalOpen(false)}
                style={{ padding: "8px 16px", fontSize: "13px" }}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="primary-button"
                disabled={!selectedDirector || exporting !== null}
                onClick={handleConfirmPdfExport}
                style={{
                  padding: "8px 18px",
                  fontSize: "13px",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  opacity: !selectedDirector || exporting !== null ? 0.6 : 1,
                  cursor: !selectedDirector || exporting !== null ? "not-allowed" : "pointer"
                }}
              >
                <FileText size={15} />
                {exporting === "pdf" ? "Generando..." : "Descargar PDF"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function ManagementDataTab({ rows, plants, kpis, activeFilterLabels, n1Data }: Props) {
  const [exporting, setExporting] = useState<ExportKind>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const topPlants = useMemo(() => rankPlantsForReport(plants).slice(0, 5), [plants]);
  const regulatoryUnavailable = useMemo(() => hasRegulatoryFallback(plants), [plants]);
  const cutLabel = useMemo(() => buildCutLabel(rows, plants), [plants, rows]);

  async function runExport(kind: Exclude<ExportKind, null>) {
    setExportError(null);
    setExporting(kind);
    try {
      if (kind === "pdf") {
        let cncKpis: CncKpiItem[] = [];
        try {
          const cncRes = await getCostoCalidad("");
          cncKpis = cncRes?.costo_no_calidad_kpis || [];
        } catch (e) {
          console.warn("No se pudieron cargar los datos de CNC:", e);
        }
        exportToPdf(rows, plants, kpis, activeFilterLabels, regulatoryUnavailable, cutLabel, n1Data, cncKpis);
      }
      if (kind === "excel") exportToExcel(rows, plants, kpis, activeFilterLabels, regulatoryUnavailable, cutLabel);
      if (kind === "rules") exportBusinessRulesPdf();
    } catch (error) {
      setExportError(error instanceof Error ? error.message : "No fue posible generar el archivo.");
    } finally {
      setExporting(null);
    }
  }


  // ---------------------- Este es el fronted de la pagina (no en el pdf) ------------------------------------------------------------
  return (
    <section className="management-report-view">
      <div className="panel management-report-hero">
        <div>
          <p className="eyebrow">Paquete ejecutivo</p>
          <h2>Reporte y datos</h2>
          <p>
            El PDF resume el estado del corte por planta y categoría. El Excel contiene el detalle de
            riesgos por planta, categoría y fuente.
          </p>
        </div>
        <div className="report-export-actions" style={{ display: "flex", gap: "10px" }}>
          <BusinessRulesPopover buttonText="Reglas de negocio" />
          <button
            className="secondary-button"
            disabled={exporting !== null}
            onClick={() => runExport("excel")}
            type="button"
            style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
          >
            <Sheet size={16} />
            {exporting === "excel" ? "Generando Excel..." : "Descargar Excel detallado"}
          </button>
        </div>
      </div>

      <section className="panel report-preview-panel">
        <div className="panel-header compact">
          <div>
            <h2>Vista previa del paquete</h2>
            <p>Contenido que se incluirá en las descargas ejecutivas.</p>
          </div>
          <Download size={18} />
        </div>
        <div className="report-preview-grid">
          <ReportKpi label="Corte" value={cutLabel} />
          <ReportKpi label="Entidades" value={plants.length} />
          <ReportKpi label="Filtros activos" value={activeFilterLabels.length || "Corte actual"} />
          <ReportKpi label="Fuente de datos" value={DATA_MODE_LABEL} tone="success" />
          <ReportKpi label="Atención prioritaria" value={rows.filter((row) => isPriorityState(row.state)).length} tone="danger" />
          <ReportKpi label="Regulatorio" value={regulatoryUnavailable ? "Sin datos" : "Con datos"} tone={regulatoryUnavailable ? "warning" : "success"} />
        </div>
        {regulatoryUnavailable && (
          <div className="report-source-warning">
            <AlertTriangle size={16} />
            <span>
              Regulatorio no devolvió riesgos visibles para este corte. Las celdas regulatorias se muestran
              como sin datos, sin asumir ausencia de riesgo.
            </span>
          </div>
        )}
        {exportError && <div className="error-banner">{exportError}</div>}
      </section>

      <div className="report-summary-grid">
        <ReportKpi label="Riesgos visibles" value={kpis.total_riesgos_visibles} />
        <ReportKpi label="Críticos" value={kpis.riesgos_criticos} tone="danger" />
        <ReportKpi label="Fuera de plan" value={kpis.riesgos_criticos_fuera_de_plan} tone="warning" />
        <ReportKpi label="Riesgos nuevos" value={kpis.focos_regulatorios_activos} tone="danger" />
        <ReportKpi label="Avance promedio" value={formatPercent(kpis.avance_promedio)} tone="success" />
        <ReportKpi label="Dif. vs plan" value={formatPercent(kpis.gap_promedio_vs_plan)} tone="warning" />
      </div>

      <section className="panel report-filter-summary">
        <div className="panel-header compact">
          <div>
            <h2>Filtros aplicados al reporte</h2>
            <p>El reporte usa la misma fuente de verdad global del dashboard.</p>
          </div>
        </div>
        {activeFilterLabels.length ? (
          <div className="report-filter-pills">
            {activeFilterLabels.map((label) => (
              <span key={label}>{label}</span>
            ))}
          </div>
        ) : (
          <p className="quiet-text">Sin filtros adicionales. Se muestra el corte actual visible.</p>
        )}
      </section>

      <section className="panel executive-report-preview">
        <div className="panel-header compact">
          <div>
            <h2>Lectura ejecutiva</h2>
            <p>Resumen que se incluye en el PDF para dirección.</p>
          </div>
          <Download size={18} />
        </div>
        <div className="executive-preview-list">
          <SortRuleNote compact rule={SORT_RULES["management-preview"]} />
          {topPlants.length ? (
            topPlants.map((plant, index) => (
              <article key={plant.plantId}>
                <span>{index + 1}</span>
                <div>
                  <strong>{plant.plantName}</strong>
                  <p>
                    {executiveStateLabel(plant.calculatedState)} - {categorySummaryForPreview(plant)}
                  </p>
                </div>
                <em>{plant.totalRiesgos ?? 0}</em>
              </article>
            ))
          ) : (
            <p className="quiet-text">Sin datos para elaborar lectura ejecutiva con los filtros aplicados.</p>
          )}
        </div>
      </section>

      <section className="panel management-data-panel">
        <div className="panel-header compact">
          <div>
            <h2>Tabla gerencial filtrada</h2>
            <p>Datos listos para revisión, descarga y seguimiento.</p>
          </div>
        </div>
        <SortRuleNote compact rule={SORT_RULES["management-table"]} />
        <ManagementDataTable rows={rows} />
      </section>
    </section>
  );
}

function ReportKpi({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: string | number;
  tone?: "default" | "danger" | "warning" | "success";
}) {
  return (
    <article className={`report-kpi report-kpi-${tone}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

function exportToExcel(
  rows: ManagementRiskRow[],
  plants: ExecutivePlantRiskPoint[],
  kpis: KpiResponse,
  activeFilterLabels: string[],
  regulatoryUnavailable: boolean,
  cutLabel: string,
  n1Data?: N1GeneralData[]
) {
  const detailRows = buildRiskDriverRows(plants);
  const establishmentRows = detailRows.filter((row) => normalize(row.category) === "establecimiento");
  const productRows = detailRows.filter((row) => normalize(row.category) === "producto");
  const regulatoryRows = detailRows.filter((row) => normalize(row.category) === "regulatorio");

  const sheets = [
    buildSheet("Resumen Ejecutivo", [
      "Planta",
      "Estado global",
      "Marco sanitario",
      "Complejidad",
      "Margen",
      "Establecimiento estado",
      "Establecimiento riesgos principales",
      "Producto estado",
      "Producto riesgos principales",
      "Regulatorio estado",
      "Regulatorio riesgos principales",
      "Tiene riesgo nuevo",
      "Total riesgos",
      "Total Críticos",
    ], plants.map((plant) => [
      safe(plant.entidadOperativaNombre || plant.plantName),
      executiveStateLabel(plant.calculatedState),
      safe(plant.marcoSanitario),
      safe(plant.complexityBand),
      plant.monthlyMargin ?? "No disponible",
      categoryStateForExport(plant, "Establecimiento"),
      categoryRisksForExport(plant, "Establecimiento"),
      categoryStateForExport(plant, "Producto"),
      categoryRisksForExport(plant, "Producto"),
      categoryStateForExport(plant, "Regulatorio"),
      categoryRisksForExport(plant, "Regulatorio"),
      yesNo(Boolean(plant.focusOn || plant.focusState === "on")),
      numberOrZero(plant.totalRiesgos),
      numberOrZero(plant.riesgosCriticos ?? plant.activeCriticalRiskCount),
    ])),
    buildSheet("Detalle por Planta", [
      "Planta / entidad",
      "Marco sanitario",
      "Complejidad operativa",
      "Margen / utilidad",
      "Categoría del riesgo",
      "Nivel de riesgo",
      "Nombre del riesgo",
      "Proyecto asociado",
      "Tipo de proyecto",
      "Clasificación de proyecto",
      "Fecha inicio del riesgo",
      "Es riesgo nuevo",
      "Estado visual",
      "Fuente",
    ], detailRows.map((row) => [
      row.plantName,
      row.marcoSanitario,
      row.complexityBand,
      row.monthlyMargin ?? "No disponible",
      row.category,
      row.riskLevel,
      row.riskName,
      row.projectName,
      row.projectType,
      row.projectClassification,
      row.startDate,
      yesNo(row.isNewRisk),
      row.stateLabel,
      row.source,
    ])),
    buildSheet("Establecimiento", [
      "Planta",
      "Nivel de riesgo",
      "Riesgo",
      "Proyecto",
      "Tipo de proyecto",
      "Fecha inicio",
      "Estado",
    ], establishmentRows.map((row) => [
      row.plantName,
      row.riskLevel,
      row.riskName,
      row.projectName,
      row.projectType,
      row.startDate,
      row.stateLabel,
    ])),
    buildSheet("Producto", [
      "Planta",
      "Nivel de riesgo",
      "Riesgo",
      "Proyecto",
      "Producto / familia si existe",
      "Fecha inicio",
      "Estado",
    ], productRows.map((row) => [
      row.plantName,
      row.riskLevel,
      row.riskName,
      row.projectName,
      row.productName,
      row.startDate,
      row.stateLabel,
    ])),
    buildSheet("Regulatorio", [
      "Planta",
      "Nivel / criticidad descriptiva",
      "Riesgo regulatorio",
      "Probabilidad",
      "Impacto",
      "Valor de riesgo",
      "Estado visual",
      "Fecha / corte",
      "Fuente",
    ], regulatoryRows.map((row) => [
      row.plantName,
      row.riskLevel,
      row.riskName,
      extractRegulatoryContext(row, "probabilidad"),
      extractRegulatoryContext(row, "impacto"),
      extractRegulatoryContext(row, "valor"),
      row.stateLabel,
      row.startDate,
      row.source,
    ])),
    buildSheet("Diccionario", [
      "Campo",
      "Descripción",
      "Regla",
      "Fuente",
      "Ejemplo",
    ], [
      ["Estado global", "Semáforo visible por planta", "Combina riesgo base y riesgo nuevo", "Vista gold / API", "Rojo con atención"],
      ["Centro", "Establecimiento", "Riesgos asociados a planta, instalaciones o cumplimiento operativo", "BigQuery real", "HVAC, agua, licencia"],
      ["Anillo 1", "Producto", "Riesgos asociados a producto o familia si existe el dato", "BigQuery real", "Producto / familia"],
      ["Anillo 2", "Regulatorio", "Riesgos de trámites, registros o fuente regulatoria", "BigQuery real", "Riesgo regulatorio por planta"],
      ["Trámite regulatorio", "Información de licencia, registro o gestión regulatoria disponible para el corte", "Se interpreta como evidencia regulatoria del anillo", "BigQuery real", "Licencia / trámite"],
      ["Riesgo nuevo", "Señal de atención adicional", "Fecha de inicio posterior al corte definido por negocio", "Vista gold / API", "Sí"],
      ["Margen / utilidad", "Relevancia de negocio usada para dimensionar burbuja", "Disponible cuando BigQuery lo expone", "Vista gold / API", "322961317"],
      ["Filtro aplicado", "Segmento usado en el dashboard", "Mismos filtros globales del monitor", "Frontend", activeFilterLabels.join(" | ") || "Sin filtros adicionales"],
    ]),
  ];

  const workbook = buildWorkbookXml(sheets);
  downloadBlob(
    new Blob(["\ufeff", workbook], { type: "application/vnd.ms-excel;charset=utf-8" }),
    `reporte-detallado-riesgos-${fileDate()}.xls`
  );
}


// .............................. CREACION DE REPORTE PDF ..................................................................

// Helpers de normalización para porcentaje de riesgo y tendencia (manejo seguro de base 100 vs base 0-1)
function normalizeRiskPercent(val?: number | null): number {
  if (val == null || isNaN(val)) return 0;
  const n = Number(val);
  return n > 1.0 ? n : n * 100;
}

function normalizeTrendPercent(val?: number | null): number {
  if (val == null || isNaN(val)) return 0;
  const n = Number(val);
  return Math.abs(n) > 1.0 ? n : n * 100;
}

// Helper para abreviar nombres largos de plantas manteniendo la ciudad/unidad clave visible
function formatPlantShortName(name: string): string {
  if (!name) return "";
  let clean = name.trim();
  clean = clean.replace(/^CENTRO DE MEZCLAS\s+/i, "CM ");
  clean = clean.replace(/^CENTRO DE MEZCLAS$/i, "CM Matriz");
  clean = clean.replace(/^PENICILINICOS\s+ORALES/i, "Penicilínicos Or.");
  clean = clean.replace(/^PENICILINICOS\s+/i, "Penicil. ");
  clean = clean.replace(/^CEFALOSPORINICOS\s+/i, "Cefalosporínicos");
  clean = clean.replace(/^PLANTA\s+/i, "");
  return clean;
}

function exportToPdf(
  rows: ManagementRiskRow[],       
  plants: ExecutivePlantRiskPoint[],
  kpis: KpiResponse,
  activeFilterLabels: string[],
  regulatoryUnavailable: boolean,
  cutLabel: string,
  n1Data?: N1GeneralData[],
  cncKpis?: CncKpiItem[]
) {
  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "letter" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 36;
  const usableWidth = pageWidth - margin * 2;
  let pageNumber = 1;

  // Extraer nombre del director si viene en los filtros o en n1Data
  const dirLabel = activeFilterLabels.find(l => l.toLowerCase().includes("director"));
  const directorName = dirLabel 
    ? dirLabel.replace(/^Director de Planta:\s*/i, "").trim()
    : (n1Data?.[0]?.director_planta || "Consolidado General");

  function addPage() {
    doc.addPage();
    pageNumber += 1;
    return paintReportPage(doc, pageWidth, pageHeight, margin, pageNumber);
  }

  // =========================================================================
  // === PÁGINA 1: DIAGNÓSTICO EJECUTIVO (MATRIZ + RANKING + CNC + TENDENCIA) ===
  // =========================================================================
  let y = paintReportPage(doc, pageWidth, pageHeight, margin, pageNumber);

  // --- Encabezado Principal ---
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(...PDF_COLORS.blue);
  doc.text("REPORTE EJECUTIVO DE RIESGOS EN PLANTAS", margin, y + 10);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(...PDF_COLORS.text);
  doc.text(`Dirección de Planta: ${directorName}`, margin, y + 25);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...PDF_COLORS.secondary);
  const corteText = `Corte: ${cutLabel || "diciembre de 2026"}   |   Emisión: ${new Date().toLocaleDateString("es-MX", { month: "short", year: "numeric" })}`;
  doc.text(corteText, pageWidth - margin, y + 12, { align: "right" });

  y += 34;

  // Línea divisoria superior
  doc.setDrawColor(...PDF_COLORS.border);
  doc.setLineWidth(0.8);
  doc.line(margin, y, margin + usableWidth, y);
  y += 10;

  // --- KPI Summary Bar ---
  const currentN1 = n1Data && n1Data.length > 0 ? n1Data : [];
  const totalPlants = currentN1.length;
  const avgRisk = totalPlants > 0 ? (currentN1.reduce((sum, d) => sum + normalizeRiskPercent(d.riesgo), 0) / totalPlants) : 0;
  const criticalPlants = currentN1.filter(d => 
    (d.criticidad_final || "").toLowerCase().includes("crit") || 
    normalizeRiskPercent(d.riesgo) >= 80
  ).length;
  const totalOpenRisks = currentN1.reduce((sum, d) => 
    sum + (d.cantidad_casos_crisis || 0) + (d.cantidad_regulatorio || 0) + (d.cantidad_proyectos_estrategicos || 0) + (d.cantidad_riesgos_mara || 0) + (d.cantidad_gmp_regulatorio || 0), 
    0
  );

  const kpiBarHeight = 42;
  drawExecutiveKpis(doc, margin, y, usableWidth, kpiBarHeight, {
    totalPlants,
    avgRisk,
    criticalPlants,
    totalOpenRisks
  });
  y += kpiBarHeight + 14;

  // --- Layout de 2 Columnas (Izquierda: Matriz N1, Derecha: Ranking + CNC + Tendencia) ---
  const colGap = 16;
  const leftColWidth = Math.floor(usableWidth * 0.52); // ~374 pt
  const rightColWidth = usableWidth - leftColWidth - colGap; // ~330 pt
  const contentHeight = pageHeight - margin - y - 36; // Altura disponible ~390 pt

  // Columna Izquierda: Matriz de Exposición (4 Cuadrantes)
  drawN1Matrix(doc, currentN1, margin, y, leftColWidth, contentHeight);

  // Filtrar plantas que apliquen a Costo de No Calidad (con límite válido)
  const validCncList: { displayName: string; cnc: CncKpiItem }[] = [];
  currentN1.forEach((plant) => {
    const rawName = plant.planta || "";
    const normName = normalizePlantForCnc(rawName);
    const found = (cncKpis || []).find((c) => {
      if (!c || !c.planta) return false;
      const cNorm = normalizePlantForCnc(c.planta);
      const cUpper = (c.planta || "").toUpperCase();
      return cNorm === normName || cUpper.includes(normName) || normName.includes(cUpper);
    });

    if (found && found.limite_menos_10 && found.limite_menos_10 !== "N/D" && found.limite_menos_10 !== "$0") {
      validCncList.push({ displayName: formatPlantShortName(rawName), cnc: found });
    }
  });

  const hasCncData = validCncList.length > 0;

  // Columna Derecha (Distribución dinámica según presencia de datos de CNC)
  const rightX = margin + leftColWidth + colGap;
  const nP = currentN1.length;
  const cardGap = 8;

  if (hasCncData) {
    // Caso 1: Dirección con plantas que aplican a CNC (ej. Farma MX / Oncológicos)
    const rankingHeight = nP <= 2 ? 88 : nP <= 4 ? 106 : 120;
    const cncCount = validCncList.length;
    const cncHeight = cncCount <= 2 ? 78 : cncCount <= 4 ? 96 : 114;

    // 1. Ranking de Criticidad
    drawN1RankingTable(doc, currentN1, rightX, y, rightColWidth, rankingHeight);

    // 2. Costo de No Calidad (solo plantas con datos aplicables)
    const cncY = y + rankingHeight + cardGap;
    drawN1CncTable(doc, validCncList, rightX, cncY, rightColWidth, cncHeight);

    // 3. Gráfico de Tendencias
    const trendY = cncY + cncHeight + cardGap;
    const trendHeight = contentHeight - (trendY - y);
    drawN1TrendChart(doc, currentN1, rightX, trendY, rightColWidth, trendHeight);
  } else {
    // Caso 2: Dirección sin datos de CNC aplicables (ej. Centros de Mezclas)
    // Se omite la tarjeta de CNC y se expande el Ranking para que quepan todas las plantas holgadamente
    const rankingHeight = Math.min(210, Math.max(120, 32 + nP * 21));

    // 1. Ranking de Criticidad
    drawN1RankingTable(doc, currentN1, rightX, y, rightColWidth, rankingHeight);

    // 2. Gráfico de Tendencias
    const trendY = y + rankingHeight + cardGap;
    const trendHeight = contentHeight - (trendY - y);
    drawN1TrendChart(doc, currentN1, rightX, trendY, rightColWidth, trendHeight);
  }

  // =========================================================================
  // === PÁGINA 2: FOCO Y DETALLE EJECUTIVO (PRODUCTO Y REGULATORIO) ===
  // =========================================================================
  y = addPage();

  // Encabezado de Página 2
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.setTextColor(...PDF_COLORS.blue);
  doc.text("DETALLE EJECUTIVO DE RIESGOS CLAVE POR PLANTA", margin, y + 10);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(...PDF_COLORS.secondary);
  doc.text(`Ejes estratégicos de Producto, Regulatorio, MARA y Casos de Crisis (${directorName})`, margin, y + 24);

  y += 32;

  doc.setDrawColor(...PDF_COLORS.border);
  doc.setLineWidth(0.8);
  doc.line(margin, y, margin + usableWidth, y);
  y += 12;

  // Tablas estructuradas por planta
  drawN1DetailedRiskTables(doc, currentN1, margin, y, usableWidth, pageHeight, addPage);

  try {
    const blobUrl = doc.output("bloburl");
    const newTab = window.open(blobUrl, "_blank");
    if (!newTab || newTab.closed || typeof newTab.closed === "undefined") {
      doc.save(`Reporte_Ejecutivo_Riesgos_${directorName.replace(/\s+/g, "_")}.pdf`);
    }
  } catch (e) {
    console.warn("No fue posible abrir en pestaña, descargando directamente:", e);
    doc.save(`Reporte_Ejecutivo_Riesgos_${directorName.replace(/\s+/g, "_")}.pdf`);
  }
}

//................................ FIN CREACION DE REPORTE PDF ..................................................................

// Función que dibuja la barra de KPIs superior
function drawExecutiveKpis(
  doc: jsPDF,
  x: number,
  y: number,
  width: number,
  height: number,
  data: { totalPlants: number; avgRisk: number; criticalPlants: number; totalOpenRisks: number }
) {
  const cards = [
    { label: "Plantas a cargo", value: `${data.totalPlants}`, tone: PDF_COLORS.blue },
    { label: "Nivel de riesgo prom.", value: `${data.avgRisk.toFixed(1)}%`, tone: data.avgRisk >= 75 ? PDF_COLORS.red : data.avgRisk >= 50 ? PDF_COLORS.yellow : PDF_COLORS.green },
    { label: "Atención prioritaria", value: `${data.criticalPlants}`, tone: data.criticalPlants > 0 ? PDF_COLORS.red : PDF_COLORS.green },
    { label: "Total riesgos abiertos", value: `${data.totalOpenRisks}`, tone: PDF_COLORS.secondary },
  ];

  const cardWidth = (width - (cards.length - 1) * 10) / cards.length;

  cards.forEach((card, i) => {
    const cx = x + i * (cardWidth + 10);
    doc.setFillColor(...PDF_COLORS.soft);
    doc.setDrawColor(...PDF_COLORS.border);
    doc.roundedRect(cx, y, cardWidth, height, 6, 6, "FD");

    // Pequeño indicador de color
    doc.setFillColor(...card.tone);
    doc.roundedRect(cx, y, 4, height, 2, 2, "F");

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...PDF_COLORS.secondary);
    doc.text(card.label.toUpperCase(), cx + 12, y + 15);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(...card.tone);
    doc.text(card.value, cx + 12, y + 33);
  });
}

// Función que dibuja la tabla de Ranking en la columna derecha con ajuste dinámico de filas
function drawN1RankingTable(
  doc: jsPDF,
  n1Data: N1GeneralData[],
  x: number,
  y: number,
  width: number,
  height: number
) {
  // Contenedor
  doc.setFillColor(...PDF_COLORS.white);
  doc.setDrawColor(...PDF_COLORS.border);
  doc.roundedRect(x, y, width, height, 8, 8, "FD");

  // Título
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(...PDF_COLORS.blue);
  doc.text("Ranking de Criticidad", x + 12, y + 18);

  const startY = y + 26;
  const colPlanta = x + 10;
  const colNivel = x + width * 0.46;
  const colRiesgo = x + width * 0.67;
  const colTendencia = x + width * 0.82;

  // Header de la tabla
  const headerHeight = 16;
  doc.setFillColor(241, 245, 249);
  doc.rect(x + 1, startY, width - 2, headerHeight, "F");
  doc.setDrawColor(226, 232, 240);
  doc.line(x + 1, startY + headerHeight, x + width - 1, startY + headerHeight);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(15, 23, 42); // Negro profundo para encabezados
  doc.text("PLANTA", colPlanta, startY + 11);
  doc.text("NIVEL", colNivel, startY + 11);
  doc.text("RIESGO", colRiesgo, startY + 11);
  doc.text("TENDENCIA", colTendencia, startY + 11);

  const sorted = [...n1Data].sort((a, b) => normalizeRiskPercent(b.riesgo) - normalizeRiskPercent(a.riesgo));
  const count = Math.max(1, sorted.length);
  const availableRowsH = height - (startY - y) - headerHeight - 8;
  const rowH = Math.min(22, Math.max(15, availableRowsH / count));
  const fontPt = count > 6 ? 7 : count > 4 ? 7.5 : 8;

  let rowY = startY + headerHeight + 2;

  sorted.forEach((item, index) => {
    const isEven = index % 2 === 0;
    if (isEven) {
      doc.setFillColor(248, 250, 252);
      doc.rect(x + 1, rowY, width - 2, rowH, "F");
    }

    doc.setFont("helvetica", "normal");
    doc.setFontSize(fontPt);
    doc.setTextColor(...PDF_COLORS.text);
    const shortName = formatPlantShortName(item.planta);
    const plantShort = doc.splitTextToSize(`${index + 1}. ${shortName}`, width * 0.43)[0];
    doc.text(plantShort, colPlanta, rowY + rowH * 0.68);

    // Badge Nivel
    const riskPctNum = normalizeRiskPercent(item.riesgo);
    const levelStr = item.criticidad_final || (riskPctNum >= 80 ? "Crítico" : riskPctNum >= 50 ? "Mayor" : "Menor");
    const isCrit = levelStr.toLowerCase().includes("crit");
    const isMay = levelStr.toLowerCase().includes("may");
    const badgeColor = isCrit ? PDF_COLORS.red : isMay ? PDF_COLORS.orange : PDF_COLORS.green;
    const badgeBg = isCrit ? PDF_COLORS.lightRed : isMay ? PDF_COLORS.lightYellow : PDF_COLORS.lightGreen;

    const badgeW = 38;
    const badgeH = Math.min(13, rowH - 4);
    doc.setFillColor(...badgeBg);
    doc.roundedRect(colNivel - 2, rowY + (rowH - badgeH) / 2, badgeW, badgeH, 3, 3, "F");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(fontPt - 0.5);
    doc.setTextColor(...badgeColor);
    doc.text(levelStr, colNivel + badgeW / 2 - 2, rowY + rowH * 0.68, { align: "center" });

    // Riesgo %
    doc.setFont("helvetica", "normal");
    doc.setFontSize(fontPt + 0.5);
    doc.setTextColor(...PDF_COLORS.text);
    const riskPct = `${Math.round(riskPctNum)}%`;
    doc.text(riskPct, colRiesgo, rowY + rowH * 0.68);

    // Tendencia
    const trendVal = normalizeTrendPercent(item.tendencia);
    const trendText = trendVal > 0 ? `+${trendVal.toFixed(1)}%` : trendVal < 0 ? `${trendVal.toFixed(1)}%` : "0.0%";
    const trendColor = trendVal > 0 ? PDF_COLORS.red : trendVal < 0 ? PDF_COLORS.green : PDF_COLORS.secondary;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(fontPt);
    doc.setTextColor(...trendColor);
    doc.text(trendText, colTendencia, rowY + rowH * 0.68);

    rowY += rowH;
  });

  if (sorted.length === 0) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...PDF_COLORS.secondary);
    doc.text("Sin plantas registradas para este director.", colPlanta, rowY + 14);
  }
}

// Helper para normalizar nombres de plantas con el catálogo de Costo de Calidad
function normalizePlantForCnc(plantName: string): string {
  const p = (plantName || "").toUpperCase().trim();
  if (p.includes("ONCO") || p.includes("INMUNO")) return "ONCOLOGICOS E INMUNOSUPRESORES";
  if (p.includes("CEFALOS")) return "CEFALOSPORINAS";
  if (p.includes("PENICILIN")) return "PENICILINICOS INYECTABLES";
  if (p.includes("LIOFILIZ")) return "LIOFILIZADOS NO ONCO";
  if (p.includes("SOLID")) return "FORMAS SOLIDAS";
  if (p.includes("LIQUID") || p.includes("LÍQUID")) return "LIQUIDOS";
  if (p.includes("CALLE 7") || p.includes("C7")) return "CALLE 7";
  if (p.includes("AMSA")) return "AMSA";
  if (p.includes("ELECTROLIT")) return "GENERALES ELECTROLIT";
  return p;
}

// Función que dibuja la tabla de Costo de No Calidad en la columna derecha de Página 1
function drawN1CncTable(
  doc: jsPDF,
  matchedList: { displayName: string; cnc: CncKpiItem }[],
  x: number,
  y: number,
  width: number,
  height: number
) {
  // Contenedor
  doc.setFillColor(...PDF_COLORS.white);
  doc.setDrawColor(...PDF_COLORS.border);
  doc.roundedRect(x, y, width, height, 8, 8, "FD");

  // Título con símbolo $ en verde
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(22, 163, 74);
  doc.text("$", x + 12, y + 17);
  doc.setTextColor(...PDF_COLORS.blue);
  doc.text("COSTO DE NO CALIDAD", x + 21, y + 17);

  const startY = y + 24;
  const colPlanta = x + 10;
  const colCncReal = x + width * 0.44;
  const colLimite = x + width * 0.62;
  const colMargen = x + width * 0.79;
  const colEstatus = x + width * 0.90;

  // Header de la tabla
  const headerHeight = 15;
  doc.setFillColor(241, 245, 249);
  doc.rect(x + 1, startY, width - 2, headerHeight, "F");
  doc.setDrawColor(226, 232, 240);
  doc.line(x + 1, startY + headerHeight, x + width - 1, startY + headerHeight);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(15, 23, 42); // Negro profundo para encabezados
  doc.text("PLANTA", colPlanta, startY + 10.5);
  doc.text("CNC REAL", colCncReal, startY + 10.5, { align: "right" });
  doc.text("LÍMITE (-10%)", colLimite, startY + 10.5, { align: "right" });
  doc.text("MARGEN", colMargen, startY + 10.5, { align: "right" });
  doc.text("ESTATUS", colEstatus, startY + 10.5, { align: "center" });

  const count = Math.max(1, matchedList.length);
  const availableRowsH = height - (startY - y) - headerHeight - 6;
  const rowH = Math.min(22, Math.max(14, availableRowsH / count));
  const fontPt = count > 5 ? 6.5 : count > 3 ? 7 : 7.5;

  let rowY = startY + headerHeight + 2;

  matchedList.forEach((item, index) => {
    const isEven = index % 2 === 0;
    if (isEven) {
      doc.setFillColor(248, 250, 252);
      doc.rect(x + 1, rowY, width - 2, rowH, "F");
    }

    // Nombre de Planta (en negrita)
    doc.setFont("helvetica", "bold");
    doc.setFontSize(fontPt);
    doc.setTextColor(...PDF_COLORS.text);
    const shortName = doc.splitTextToSize(item.displayName, width * 0.28)[0];
    doc.text(shortName, colPlanta, rowY + rowH * 0.68);

    // CNC Real (en negrita)
    doc.setFont("helvetica", "bold");
    doc.setFontSize(fontPt);
    doc.setTextColor(...PDF_COLORS.text);
    doc.text(item.cnc.cnc_real || "$0", colCncReal, rowY + rowH * 0.68, { align: "right" });

    // Límite (-10%)
    doc.setFont("helvetica", "bold");
    doc.setFontSize(fontPt);
    doc.setTextColor(219, 39, 119); // Tono magenta/fucsia oscuro de la app
    doc.text(item.cnc.limite_menos_10 || "$0", colLimite, rowY + rowH * 0.68, { align: "right" });

    // Margen
    const margenText = item.cnc.margen || "$0";
    const isNegative = margenText.startsWith("-");
    const margenColor: PdfRgb = isNegative ? [220, 38, 38] : [22, 163, 74];
    doc.setFont("helvetica", "bold");
    doc.setFontSize(fontPt);
    doc.setTextColor(...margenColor);
    doc.text(margenText, colMargen, rowY + rowH * 0.68, { align: "right" });

    // Badge Estatus (Cumple / Alerta / Desv.)
    const est = (item.cnc.estatus || "Cumple").toLowerCase();
    const isDesv = est.includes("desv");
    const isAlert = est.includes("alert");
    const badgeText = isDesv ? "Desv." : isAlert ? "Alerta" : "Cumple";
    const badgeColor: PdfRgb = isDesv ? [220, 38, 38] : isAlert ? [217, 119, 6] : [22, 163, 74];
    const badgeBg: PdfRgb = isDesv ? [254, 226, 226] : isAlert ? [254, 243, 199] : [220, 252, 231];

    const badgeW = 34;
    const badgeH = Math.min(13, rowH - 4);
    doc.setFillColor(...badgeBg);
    doc.roundedRect(colEstatus - badgeW / 2, rowY + (rowH - badgeH) / 2, badgeW, badgeH, 3, 3, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(fontPt - 0.5);
    doc.setTextColor(...badgeColor);
    doc.text(badgeText, colEstatus, rowY + rowH * 0.68, { align: "center" });

    rowY += rowH;
  });

  if (matchedList.length === 0) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...PDF_COLORS.secondary);
    doc.text("Sin registros de Costo de No Calidad para este director.", colPlanta, rowY + 12);
  }
}

// Función que dibuja el gráfico de líneas de Tendencias
function drawN1TrendChart(
  doc: jsPDF,
  n1Data: N1GeneralData[],
  x: number,
  y: number,
  width: number,
  height: number
) {
  // Contenedor
  doc.setFillColor(...PDF_COLORS.white);
  doc.setDrawColor(...PDF_COLORS.border);
  doc.roundedRect(x, y, width, height, 8, 8, "FD");

  // Título
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(...PDF_COLORS.blue);
  doc.text("Tendencia Histórica de Riesgo", x + 12, y + 18);

  const plotX = x + 38;
  const plotY = y + 28;
  const plotW = width - 50;

  // Colores para líneas de plantas (hasta 10 plantas con alta diferenciación)
  const lineColors: PdfRgb[] = [
    [2, 132, 199],  // Azul
    [220, 38, 38],  // Rojo
    [234, 88, 12],  // Naranja
    [16, 185, 129], // Verde Esmeralda
    [147, 51, 234], // Morado
    [217, 119, 6],  // Ámbar
    [6, 182, 212],  // Cian
    [236, 72, 153], // Rosa
    [100, 116, 139],// Slate
    [99, 102, 241], // Índigo
  ];

  const plantsToPlot = n1Data.slice(0, 10);
  const legendCols = plantsToPlot.length > 6 ? 3 : plantsToPlot.length > 2 ? 2 : 1;
  const legendRows = Math.ceil(plantsToPlot.length / legendCols);
  const legendSpace = legendRows * 11 + 6;
  const plotH = height - 40 - legendSpace;

  // Ejes y cuadrícula horizontal
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.5);

  const gridLevels = [0, 0.25, 0.5, 0.75, 1.0];
  gridLevels.forEach((lvl) => {
    const gy = plotY + plotH - lvl * plotH;
    doc.line(plotX, gy, plotX + plotW, gy);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.5);
    doc.setTextColor(...PDF_COLORS.secondary);
    doc.text(`${Math.round(lvl * 100)}%`, plotX - 6, gy + 2, { align: "right" });
  });

  // Recolectar datos temporales y trazar líneas
  plantsToPlot.forEach((plant, pIndex) => {
    const color = lineColors[pIndex % lineColors.length];
    const currentRisk = normalizeRiskPercent(plant.riesgo);
    const trendDelta = normalizeTrendPercent(plant.tendencia);

    const history = plant.historia && plant.historia.length > 0
      ? plant.historia
      : [
          { fecha: "M-3", riesgo: Math.max(0, currentRisk - trendDelta * 1.5) },
          { fecha: "M-2", riesgo: Math.max(0, currentRisk - trendDelta) },
          { fecha: "M-1", riesgo: Math.max(0, currentRisk - trendDelta * 0.5) },
          { fecha: "Actual", riesgo: currentRisk },
        ];

    const stepX = plotW / Math.max(1, history.length - 1);
    const points: { px: number; py: number }[] = [];

    history.forEach((h, hIdx) => {
      const px = plotX + hIdx * stepX;
      const normalizedRisk = Math.min(1, Math.max(0, normalizeRiskPercent(h.riesgo) / 100));
      const py = plotY + plotH - normalizedRisk * plotH;
      points.push({ px, py });

      // Etiquetas en eje X (solo para la primera planta)
      if (pIndex === 0) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(6.5);
        doc.setTextColor(...PDF_COLORS.secondary);
        const dateLabel = (h.fecha || "").slice(-5) || `T${hIdx + 1}`;
        doc.text(dateLabel, px, plotY + plotH + 10, { align: "center" });
      }
    });

    // Dibujar línea continua
    doc.setDrawColor(...color);
    doc.setLineWidth(1.6);
    for (let i = 0; i < points.length - 1; i++) {
      doc.line(points[i].px, points[i].py, points[i + 1].px, points[i + 1].py);
    }

    // Puntos sobre la línea
    points.forEach((pt) => {
      doc.setFillColor(...color);
      doc.circle(pt.px, pt.py, 2.3, "F");
    });
  });

  // Leyenda en la parte inferior en columnas estructuradas
  const legStartY = y + height - legendSpace + 6;
  const colW = (width - 24) / legendCols;

  plantsToPlot.forEach((plant, pIndex) => {
    const col = pIndex % legendCols;
    const row = Math.floor(pIndex / legendCols);
    const itemX = x + 12 + col * colW;
    const itemY = legStartY + row * 11;
    const color = lineColors[pIndex % lineColors.length];
    const shortName = formatPlantShortName(plant.planta);
    const maxChars = legendCols === 3 ? 17 : 24;
    const label = shortName.length > maxChars ? shortName.slice(0, maxChars - 1) + ".." : shortName;

    doc.setFillColor(...color);
    doc.circle(itemX + 3, itemY - 2.5, 2.5, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.5);
    doc.setTextColor(...PDF_COLORS.text);
    doc.text(label, itemX + 8, itemY);
  });
}

// =========================================================================================
// === TIPOS Y PARSERS PARA INFORMACIÓN GENERAL POR PLANTA (PÁGINA 2+) ===
// =========================================================================================

interface ParsedStrategicProject {
  riesgo: string;
  fechaCaducidad: string;
  impactoFinanciero: string;
  riesgoNegocio: string;
}

interface ParsedGmpRegulatory {
  procesoDocumento: string;
  causa: string;
  efecto: string;
  controlExistente: string;
  controlPropuesto: string;
  fechaEjecucion: string;
}

interface ParsedGenericRisk {
  titulo: string;
  detalle: string;
  impacto: string;
  estatus: string;
}

interface ParsedMaraRisk {
  informacion: string;
  clasificacion: string;
  riesgo: string;
  estatus: string;
  areaResponsable: string;
}

interface ParsedRegulatoryProcedure {
  descripcion: string;
  folio: string;
  producto: string;
  fechaIngreso: string;
  estatus: string;
  detalleTramite: string;
  riesgo: string;
  prevencion: string;
  fechaPrevencion?: string;
  detallePrevencion?: string;
}

interface PlantParsedSections {
  strategicProjects: ParsedStrategicProject[];
  gmpRegulatory: ParsedGmpRegulatory[];
  crisisCases: ParsedGenericRisk[];
  maraRisks: ParsedMaraRisk[];
  regulatory: ParsedRegulatoryProcedure[];
  productRisks: ParsedGenericRisk[];
}

function formatFinancialImpact(val: string): string {
  if (!val) return "Sin impacto";
  const num = Number(val.replace(/[^0-9.-]+/g, ""));
  if (!isNaN(num) && num > 0) {
    return "$" + num.toLocaleString("es-MX");
  }
  if (val.toLowerCase().includes("sin") || val === "0") {
    return "Sin impacto";
  }
  return val;
}

function formatRegulatoryDetail(detalle: string, prevencion?: string): string {
  if (!detalle) return prevencion ? `[Prevención]:\n${prevencion}` : "Sin detalle";

  // Normalizar puntos dobles y barras
  let clean = detalle
    .replace(/\.{2,}/g, ". ")
    .replace(/\|\s*/g, "\n");

  // Reemplazar saltos antes de números de lista: " 1.- ", " 1- ", " 1. ", " 1) "
  clean = clean.replace(/(?:^|\s+)(\d+)[\.\-–\)]\s*/g, "\n$1. ");

  // Normalizar encabezados comunes
  clean = clean.replace(/(?:^|\s+)(Trámite relacionado:?)/gi, "\n\n$1");
  clean = clean.replace(/(?:^|\s+)(La MCR consiste en:?)/gi, "\n$1\n");
  clean = clean.replace(/(?:^|\s+)(Solicitud de Modificación[^\n:]*:?)/gi, "$1\n");

  // Limpiar y estructurar líneas
  const formattedLines = clean
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  let result = formattedLines.join("\n");

  if (prevencion && !prevencion.toLowerCase().includes("no especificado") && prevencion !== "No") {
    let cleanPrev = prevencion
      .replace(/\.{2,}/g, ". ")
      .replace(/\|\s*/g, "\n")
      .replace(/(?:^|\s+)(\d+)[\.\-–\)]\s*/g, "\n$1. ");

    const prevLines = cleanPrev
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);

    result += `\n\n[Prevención]:\n${prevLines.join("\n")}`;
  }

  return result;
}

function parseGenericChunk(chunk: string): ParsedGenericRisk | null {
  const lines = chunk.split("\n").map(l => l.trim()).filter(Boolean);
  if (lines.length === 0) return null;

  let titulo = "";
  let detalle = "";
  let impacto = "Riesgo operativo";
  let estatus = "En plan";

  lines.forEach((l) => {
    const colonIdx = l.indexOf(":");
    if (colonIdx === -1) {
      if (!titulo) titulo = l;
      else detalle = detalle ? `${detalle} | ${l}` : l;
      return;
    }
    const k = l.slice(0, colonIdx).trim().toLowerCase();
    const v = l.slice(colonIdx + 1).trim();
    if (!v) return;

    if (k.includes("riesgo") || k.includes("proceso") || k.includes("caso") || k.includes("proyecto")) {
      titulo = v;
    } else if (k.includes("descripci") || k.includes("causa") || k.includes("detalle")) {
      detalle = v;
    } else if (k.includes("efecto") || k.includes("impacto")) {
      impacto = v;
    } else if (k.includes("estatus") || k.includes("estado") || k.includes("plan")) {
      estatus = v;
    }
  });

  if (!titulo && !detalle) return null;
  return {
    titulo: standardizeTextForPdf(titulo || detalle),
    detalle: standardizeTextForPdf(detalle || titulo),
    impacto: standardizeTextForPdf(impacto),
    estatus: standardizeTextForPdf(estatus)
  };
}

function parsePlantN1Sections(rawText: string): PlantParsedSections {
  const result: PlantParsedSections = {
    strategicProjects: [],
    gmpRegulatory: [],
    crisisCases: [],
    maraRisks: [],
    regulatory: [],
    productRisks: [],
  };

  if (!rawText) return result;

  const sectionRegex = /(?:={4,}|-{3,}\s*\[)\s*([^\]=\n]+?)\s*(?:\]\s*-{3,}|={4,})/gi;
  const sections: { name: string; content: string }[] = [];
  let match;
  let lastIndex = 0;
  let lastSecName = "";

  while ((match = sectionRegex.exec(rawText)) !== null) {
    if (lastSecName) {
      const content = rawText.slice(lastIndex, match.index).trim();
      sections.push({ name: lastSecName, content });
    }
    lastSecName = match[1].trim();
    lastIndex = match.index + match[0].length;
  }
  if (lastSecName) {
    const content = rawText.slice(lastIndex).trim();
    sections.push({ name: lastSecName, content });
  }

  if (sections.length === 0) {
    const rawBlocks = rawText.split(/(?:={4,}|-{3,})/);
    for (let i = 1; i < rawBlocks.length; i += 2) {
      sections.push({ name: (rawBlocks[i] || "").replace(/[\[\]]/g, "").trim(), content: (rawBlocks[i + 1] || "").trim() });
    }
  }

  sections.forEach((sec) => {
    const secLow = sec.name.toLowerCase();
    const content = sec.content;
    if (!content || content.toLowerCase().includes("sin registros")) return;

    const itemChunks = content.split(/\[\d+\]/).map((c) => c.trim()).filter(Boolean);

    if (secLow.includes("proyecto")) {
      itemChunks.forEach((chunk) => {
        const lines = chunk.split("\n").map((l) => l.trim()).filter(Boolean);
        let riesgo = "";
        let fechaCaducidad = "No especificado";
        let impactoFinanciero = "Sin impacto";
        let riesgoNegocio = "";

        lines.forEach((l) => {
          const colonIdx = l.indexOf(":");
          if (colonIdx === -1) return;
          const k = l.slice(0, colonIdx).trim().toLowerCase();
          const v = l.slice(colonIdx + 1).trim();
          if (!v) return;

          if (k.includes("riesgo del negocio") || k.includes("riesgo de negocio")) {
            riesgoNegocio = v;
          } else if (k === "riesgo" || k.includes("nombre")) {
            riesgo = v;
          } else if (k.includes("caducidad") || k.includes("fecha")) {
            fechaCaducidad = v;
          } else if (k.includes("financiero") || k.includes("impacto")) {
            impactoFinanciero = v;
          }
        });

        if (riesgo || riesgoNegocio) {
          const cleanRiesgo = standardizeTextForPdf(riesgo.replace(/^Centro de Mezclas [^-]+-\s*/i, "").trim() || riesgo);
          result.strategicProjects.push({
            riesgo: cleanRiesgo,
            fechaCaducidad: standardizeTextForPdf(fechaCaducidad),
            impactoFinanciero: formatFinancialImpact(impactoFinanciero),
            riesgoNegocio: standardizeTextForPdf(riesgoNegocio || cleanRiesgo),
          });
        }
      });
    } else if (secLow.includes("gmp regulatorio") || (secLow.includes("gmp") && secLow.includes("reg"))) {
      itemChunks.forEach((chunk) => {
        const lines = chunk.split("\n").map((l) => l.trim()).filter(Boolean);
        let procesoDocumento = "";
        let causa = "";
        let efecto = "";
        let controlExistente = "";
        let controlPropuesto = "";
        let fechaEjecucion = "No especificado";

        lines.forEach((l) => {
          const colonIdx = l.indexOf(":");
          if (colonIdx === -1) return;
          const k = l.slice(0, colonIdx).trim().toLowerCase();
          const v = l.slice(colonIdx + 1).trim();
          if (!v) return;

          if (k.includes("proceso") || k.includes("documento")) procesoDocumento = v;
          else if (k.includes("causa")) causa = v;
          else if (k.includes("efecto") || k.includes("impacto")) efecto = v;
          else if (k.includes("existente")) controlExistente = v;
          else if (k.includes("propuesto")) controlPropuesto = v;
          else if (k.includes("ejecuci") || k.includes("fecha")) fechaEjecucion = v;
        });

        if (procesoDocumento || causa || efecto) {
          result.gmpRegulatory.push({
            procesoDocumento: standardizeTextForPdf(procesoDocumento || "Trámite / Licencia"),
            causa: standardizeTextForPdf(causa || "No especificado"),
            efecto: standardizeTextForPdf(efecto || "Posible prevención"),
            controlExistente: standardizeTextForPdf(controlExistente || "En revisión"),
            controlPropuesto: standardizeTextForPdf(controlPropuesto || "Sin propuesta"),
            fechaEjecucion: standardizeTextForPdf(fechaEjecucion),
          });
        }
      });
    } else if (secLow.includes("crisis")) {
      itemChunks.forEach((chunk) => {
        const item = parseGenericChunk(chunk);
        if (item) result.crisisCases.push(item);
      });
    } else if (secLow.includes("mara")) {
      itemChunks.forEach((chunk) => {
        const lines = chunk.split("\n").map((l) => l.trim()).filter(Boolean);
        let informacion = "";
        let clasificacion = "GMP Planta";
        let riesgo = "";
        let estatus = "En Proceso";
        let areaResponsable = "TecFarma";

        lines.forEach((l) => {
          const colonIdx = l.indexOf(":");
          if (colonIdx === -1) return;
          const k = l.slice(0, colonIdx).trim().toLowerCase();
          const v = l.slice(colonIdx + 1).trim();
          if (!v) return;

          if (k.includes("informaci") || k.includes("producto") || k.includes("medicamento")) {
            informacion = v;
          } else if (k.includes("clasificaci")) {
            clasificacion = v;
          } else if (k === "riesgo" || k.includes("descripci")) {
            riesgo = v;
          } else if (k.includes("estatus") || k.includes("estado")) {
            estatus = v;
          } else if (k.includes("area") || k.includes("responsable") || k.includes("área")) {
            areaResponsable = v;
          }
        });

        if (informacion || riesgo) {
          result.maraRisks.push({
            informacion: standardizeTextForPdf(informacion || riesgo),
            clasificacion: standardizeTextForPdf(clasificacion || "GMP Planta"),
            riesgo: standardizeTextForPdf(riesgo || "Riesgo no especificado"),
            estatus: standardizeTextForPdf(estatus || "En Proceso"),
            areaResponsable: standardizeTextForPdf(areaResponsable || "TecFarma"),
          });
        }
      });
    } else if (secLow.includes("producto")) {
      itemChunks.forEach((chunk) => {
        const item = parseGenericChunk(chunk);
        if (item) result.productRisks.push(item);
      });
    } else if (secLow.includes("regulatorio")) {
      itemChunks.forEach((chunk) => {
        const lines = chunk.split("\n").map((l) => l.trim()).filter(Boolean);
        let descripcion = "";
        let folio = "";
        let producto = "";
        let fechaIngreso = "No especificado";
        let estatus = "En evaluación";
        let detalleTramite = "";
        let riesgo = "No";
        let prevencion = "No";
        let fechaPrevencion = "";
        let detallePrevencion = "";

        let currentKey = "";

        lines.forEach((l) => {
          const colonIdx = l.indexOf(":");
          if (colonIdx === -1) {
            if (currentKey === "detalle_tramite") {
              detalleTramite = detalleTramite ? `${detalleTramite} ${l}` : l;
            } else if (currentKey === "detalle_prevencion") {
              detallePrevencion = detallePrevencion ? `${detallePrevencion} ${l}` : l;
            }
            return;
          }
          const k = l.slice(0, colonIdx).trim().toLowerCase();
          const v = l.slice(colonIdx + 1).trim();

          if (k === "descripción" || k === "descripcion" || (k.includes("descripci") && !k.includes("prevenci") && !k.includes("trámite") && !k.includes("tramite"))) {
            descripcion = v;
            currentKey = "descripcion";
          } else if (k === "folio" || (k.includes("folio") && !k.includes("fecha") && !k.includes("ingreso"))) {
            folio = v;
            currentKey = "folio";
          } else if (k.includes("producto") || k.includes("medicamento")) {
            producto = v;
            currentKey = "producto";
          } else if (k.includes("fecha") && (k.includes("ingreso") || k.includes("folio"))) {
            fechaIngreso = v;
            currentKey = "fecha_ingreso";
          } else if (k.includes("estatus") || k.includes("estado")) {
            estatus = v;
            currentKey = "estatus";
          } else if (k.includes("detalle") && (k.includes("trámite") || k.includes("tramite"))) {
            detalleTramite = v;
            currentKey = "detalle_tramite";
          } else if (k === "riesgo") {
            riesgo = v;
            currentKey = "riesgo";
          } else if (k === "prevención" || k === "prevencion") {
            prevencion = v;
            currentKey = "prevencion";
          } else if (k.includes("fecha") && k.includes("prevenci")) {
            fechaPrevencion = v;
            currentKey = "fecha_prevencion";
          } else if (k.includes("detalle") && k.includes("prevenci")) {
            detallePrevencion = v;
            currentKey = "detalle_prevencion";
          } else {
            if (currentKey === "detalle_tramite") {
              detalleTramite = detalleTramite ? `${detalleTramite} ${l}` : l;
            } else if (currentKey === "detalle_prevencion") {
              detallePrevencion = detallePrevencion ? `${detallePrevencion} ${l}` : l;
            }
          }
        });

        if (producto || folio || descripcion || detalleTramite) {
          result.regulatory.push({
            descripcion: standardizeTextForPdf(descripcion || "MCR / Trámite"),
            folio: standardizeTextForPdf(folio || "Sin folio"),
            producto: standardizeTextForPdf(producto || "No especificado"),
            fechaIngreso: standardizeTextForPdf(fechaIngreso || "No especificado"),
            estatus: standardizeTextForPdf(estatus || "En evaluación"),
            detalleTramite: standardizeTextForPdf(detalleTramite || "Sin detalle"),
            riesgo: standardizeTextForPdf(riesgo || "No"),
            prevencion: standardizeTextForPdf(prevencion || "No"),
            fechaPrevencion: fechaPrevencion ? standardizeTextForPdf(fechaPrevencion) : undefined,
            detallePrevencion: detallePrevencion && !detallePrevencion.toLowerCase().includes("no especificado") ? standardizeTextForPdf(detallePrevencion) : undefined,
          });
        }
      });
    }
  });

  return result;
}

// Función que dibuja las tablas detalladas en Página 2 estructuradas por los 3 Ejes de Negocio:
// 1. ESTABLECIMIENTO (Proyectos Estratégicos y Casos de Crisis)
// 2. PRODUCTO (Riesgos MARA)
// 3. REGULATORIO (GMP Regulatorio y Regulatorio)
function drawN1DetailedRiskTables(
  doc: jsPDF,
  n1Data: N1GeneralData[],
  margin: number,
  startY: number,
  usableWidth: number,
  pageHeight: number,
  addPage: () => number
) {
  let y = startY;

  if (n1Data.length === 0) {
    drawReportCallout(doc, "Sin información", "No hay plantas registradas para esta dirección.", margin, y, usableWidth);
    return;
  }

  const sortedPlants = [...n1Data].sort((a, b) => normalizeRiskPercent(b.riesgo) - normalizeRiskPercent(a.riesgo));

  sortedPlants.forEach((plant, pIdx) => {
    // Si no cabe la cabecera y el primer bloque de la planta, agregar página
    if (y > pageHeight - margin - 120) {
      y = addPage();
    }

    // --- Barra de Título Principal de la Planta ---
    const plantHeaderHeight = 24;
    doc.setFillColor(241, 245, 249);
    doc.setDrawColor(...PDF_COLORS.blue);
    doc.roundedRect(margin, y, usableWidth, plantHeaderHeight, 4, 4, "FD");
    doc.setFillColor(...PDF_COLORS.blue);
    doc.roundedRect(margin, y, 4, plantHeaderHeight, 2, 2, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(...PDF_COLORS.blue);
    doc.text(`${pIdx + 1}. PLANTA: ${plant.planta}`, margin + 12, y + 16);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(...PDF_COLORS.text);
    const qualityDir = plant.director_calidad ? `Dir. Calidad: ${plant.director_calidad}` : "";
    const riskBadge = `Riesgo: ${Math.round(normalizeRiskPercent(plant.riesgo))}% (${plant.criticidad_final || "Mayor"})`;
    doc.text(`${qualityDir}   |   ${riskBadge}`, margin + usableWidth - 10, y + 16, { align: "right" });

    y += plantHeaderHeight + 8;

    // Parsear todas las fuentes de la planta
    const sections = parsePlantN1Sections(plant.informacion_general || "");

    const hasEstablecimiento = sections.strategicProjects.length > 0 || sections.crisisCases.length > 0;
    const hasProducto = sections.maraRisks.length > 0 || sections.productRisks.length > 0;
    const hasRegulatorio = sections.gmpRegulatory.length > 0 || sections.regulatory.length > 0;

    // =========================================================================
    // EJE 1: ESTABLECIMIENTO (Proyectos Estratégicos + Casos de Crisis)
    // =========================================================================
    if (sections.strategicProjects.length > 0) {
      if (y > pageHeight - margin - 70) y = addPage();

      // Cabecera de Sección
      doc.setFillColor(224, 242, 254);
      doc.setDrawColor(186, 230, 253);
      doc.roundedRect(margin, y, usableWidth, 18, 3, 3, "FD");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(2, 132, 199);
      doc.text(`ESTABLECIMIENTO  —  PROYECTOS ESTRATÉGICOS (${sections.strategicProjects.length} registros)`, margin + 8, y + 12);
      y += 18;

      // Header de Columnas
      const colW1 = Math.floor(usableWidth * 0.35); // Riesgo
      const colW2 = Math.floor(usableWidth * 0.35); // Riesgo del Negocio
      const colW3 = Math.floor(usableWidth * 0.16); // Impacto Financiero
      const colW4 = usableWidth - colW1 - colW2 - colW3; // Fecha Caducidad

      const colX1 = margin + 6;
      const colX2 = margin + colW1 + 6;
      const colX3 = margin + colW1 + colW2 + 6;
      const colX4 = margin + colW1 + colW2 + colW3 + 6;

      doc.setFillColor(241, 245, 249);
      doc.rect(margin, y, usableWidth, 14, "F");
      doc.setDrawColor(226, 232, 240);
      doc.line(margin, y + 14, margin + usableWidth, y + 14);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(7.5);
      doc.setTextColor(15, 23, 42); // Encabezados en negro profundo
      doc.text("RIESGO", colX1, y + 10);
      doc.text("RIESGO DEL NEGOCIO", colX2, y + 10);
      doc.text("IMPACTO FINANCIERO", colX3, y + 10);
      doc.text("VENCIMIENTO", colX4, y + 10);
      y += 14;

      // Filas
      sections.strategicProjects.forEach((proj, rIdx) => {
        const riesgoLines = doc.splitTextToSize(proj.riesgo, colW1 - 12);
        const negocioLines = doc.splitTextToSize(proj.riesgoNegocio, colW2 - 12);
        const rowH = Math.max(18, Math.max(riesgoLines.length, negocioLines.length) * 9 + 8);

        if (y + rowH > pageHeight - margin - 20) y = addPage();

        const isAlt = rIdx % 2 === 1;
        doc.setFillColor(isAlt ? 248 : 255, isAlt ? 250 : 255, isAlt ? 252 : 255);
        doc.rect(margin, y, usableWidth, rowH, "F");

        doc.setDrawColor(241, 245, 249);
        doc.line(margin, y + rowH, margin + usableWidth, y + rowH);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.5);
        doc.setTextColor(15, 23, 42); // Valores en negro oscuro
        doc.text(riesgoLines, colX1, y + 10);
        doc.text(negocioLines, colX2, y + 10);

        // Impacto Financiero
        const isHighImpact = proj.impactoFinanciero.startsWith("$");
        doc.setFont("helvetica", "normal");
        doc.setTextColor(isHighImpact ? 220 : 51, isHighImpact ? 38 : 65, isHighImpact ? 38 : 85);
        doc.text(proj.impactoFinanciero, colX3, y + 10);

        doc.setFont("helvetica", "normal");
        doc.setTextColor(51, 65, 85);
        doc.text(proj.fechaCaducidad, colX4, y + 10);

        y += rowH;
      });
      y += 8;
    }

    if (sections.crisisCases.length > 0) {
      if (y > pageHeight - margin - 70) y = addPage();

      doc.setFillColor(254, 242, 242);
      doc.setDrawColor(254, 202, 202);
      doc.roundedRect(margin, y, usableWidth, 18, 3, 3, "FD");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(220, 38, 38);
      doc.text(`ESTABLECIMIENTO  —  CASOS DE CRISIS (${sections.crisisCases.length} registros)`, margin + 8, y + 12);
      y += 18;

      const colC1 = Math.floor(usableWidth * 0.45);
      const colC2 = Math.floor(usableWidth * 0.38);
      const colC3 = usableWidth - colC1 - colC2;
      const colCX1 = margin + 6;
      const colCX2 = margin + colC1 + 6;
      const colCX3 = margin + colC1 + colC2 + 6;

      doc.setFillColor(241, 245, 249);
      doc.rect(margin, y, usableWidth, 14, "F");
      doc.setDrawColor(226, 232, 240);
      doc.line(margin, y + 14, margin + usableWidth, y + 14);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(7.5);
      doc.setTextColor(15, 23, 42);
      doc.text("CASO DE CRISIS / EVENTO", colCX1, y + 10);
      doc.text("DETALLE / IMPACTO", colCX2, y + 10);
      doc.text("ESTATUS / ACCIÓN", colCX3, y + 10);
      y += 14;

      sections.crisisCases.forEach((item, rIdx) => {
        const titleLines = doc.splitTextToSize(item.titulo, colC1 - 12);
        const detailLines = doc.splitTextToSize(item.detalle, colC2 - 12);
        const rowH = Math.max(18, Math.max(titleLines.length, detailLines.length) * 9 + 8);

        if (y + rowH > pageHeight - margin - 20) y = addPage();

        const isAlt = rIdx % 2 === 1;
        doc.setFillColor(isAlt ? 248 : 255, isAlt ? 250 : 255, isAlt ? 252 : 255);
        doc.rect(margin, y, usableWidth, rowH, "F");

        doc.setDrawColor(241, 245, 249);
        doc.line(margin, y + rowH, margin + usableWidth, y + rowH);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.5);
        doc.setTextColor(15, 23, 42);
        doc.text(titleLines, colCX1, y + 10);
        doc.text(detailLines, colCX2, y + 10);

        doc.setTextColor(220, 38, 38);
        doc.text(item.estatus, colCX3, y + 10);

        y += rowH;
      });
      y += 8;
    }

    // =========================================================================
    // EJE 2: PRODUCTO (Riesgos MARA)
    // =========================================================================
    if (sections.maraRisks.length > 0) {
      if (y > pageHeight - margin - 70) y = addPage();

      doc.setFillColor(255, 247, 237);
      doc.setDrawColor(254, 215, 170);
      doc.roundedRect(margin, y, usableWidth, 18, 3, 3, "FD");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(234, 88, 12);
      doc.text(`PRODUCTO  —  RIESGOS MARA (${sections.maraRisks.length} registros)`, margin + 8, y + 12);
      y += 18;

      const colM1 = Math.floor(usableWidth * 0.38); // Producto / Medicamento
      const colM2 = Math.floor(usableWidth * 0.20); // Riesgo
      const colM3 = Math.floor(usableWidth * 0.14); // Clasificación
      const colM4 = Math.floor(usableWidth * 0.14); // Área Responsable
      const colM5 = usableWidth - colM1 - colM2 - colM3 - colM4; // Estatus

      const colMX1 = margin + 6;
      const colMX2 = margin + colM1 + 6;
      const colMX3 = margin + colM1 + colM2 + 6;
      const colMX4 = margin + colM1 + colM2 + colM3 + 6;
      const colMX5 = margin + colM1 + colM2 + colM3 + colM4 + 6;

      doc.setFillColor(241, 245, 249);
      doc.rect(margin, y, usableWidth, 14, "F");
      doc.setDrawColor(226, 232, 240);
      doc.line(margin, y + 14, margin + usableWidth, y + 14);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(7.5);
      doc.setTextColor(15, 23, 42);
      doc.text("PRODUCTO / MEDICAMENTO", colMX1, y + 10);
      doc.text("RIESGO", colMX2, y + 10);
      doc.text("CLASIFICACIÓN", colMX3, y + 10);
      doc.text("ÁREA RESPONSABLE", colMX4, y + 10);
      doc.text("ESTATUS", colMX5, y + 10);
      y += 14;

      sections.maraRisks.forEach((item, rIdx) => {
        const infoLines = doc.splitTextToSize(item.informacion, colM1 - 12);
        const riesgoLines = doc.splitTextToSize(item.riesgo, colM2 - 12);
        const clasifLines = doc.splitTextToSize(item.clasificacion, colM3 - 12);
        const areaLines = doc.splitTextToSize(item.areaResponsable, colM4 - 12);
        const estatusLines = doc.splitTextToSize(item.estatus, colM5 - 12);

        const maxL = Math.max(infoLines.length, riesgoLines.length, clasifLines.length, areaLines.length, estatusLines.length);
        const rowH = Math.max(18, maxL * 9 + 8);

        if (y + rowH > pageHeight - margin - 20) y = addPage();

        const isAlt = rIdx % 2 === 1;
        doc.setFillColor(isAlt ? 248 : 255, isAlt ? 250 : 255, isAlt ? 252 : 255);
        doc.rect(margin, y, usableWidth, rowH, "F");

        doc.setDrawColor(241, 245, 249);
        doc.line(margin, y + rowH, margin + usableWidth, y + rowH);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.5);
        doc.setTextColor(15, 23, 42);
        doc.text(infoLines, colMX1, y + 10);
        doc.text(riesgoLines, colMX2, y + 10);
        doc.text(clasifLines, colMX3, y + 10);
        doc.text(areaLines, colMX4, y + 10);

        doc.setTextColor(234, 88, 12);
        doc.text(estatusLines, colMX5, y + 10);

        y += rowH;
      });
      y += 8;
    }

    // =========================================================================
    // EJE 3: REGULATORIO (GMP Regulatorio + Regulatorio General)
    // =========================================================================
    if (sections.gmpRegulatory.length > 0) {
      if (y > pageHeight - margin - 70) y = addPage();

      // Cabecera de Sección
      doc.setFillColor(243, 232, 255);
      doc.setDrawColor(233, 213, 255);
      doc.roundedRect(margin, y, usableWidth, 18, 3, 3, "FD");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(126, 34, 206);
      doc.text(`REGULATORIO  —  GMP REGULATORIO (${sections.gmpRegulatory.length} registros)`, margin + 8, y + 12);
      y += 18;

      // Header de Columnas
      const colG1 = Math.floor(usableWidth * 0.20); // Proceso / Doc
      const colG2 = Math.floor(usableWidth * 0.28); // Causa
      const colG3 = Math.floor(usableWidth * 0.18); // Efecto / Impacto
      const colG4 = Math.floor(usableWidth * 0.22); // Control Propuesto
      const colG5 = usableWidth - colG1 - colG2 - colG3 - colG4; // Fecha Ejecución

      const colGX1 = margin + 6;
      const colGX2 = margin + colG1 + 6;
      const colGX3 = margin + colG1 + colG2 + 6;
      const colGX4 = margin + colG1 + colG2 + colG3 + 6;
      const colGX5 = margin + colG1 + colG2 + colG3 + colG4 + 6;

      doc.setFillColor(241, 245, 249);
      doc.rect(margin, y, usableWidth, 14, "F");
      doc.setDrawColor(226, 232, 240);
      doc.line(margin, y + 14, margin + usableWidth, y + 14);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(7.5);
      doc.setTextColor(15, 23, 42); // Encabezados en negro profundo
      doc.text("PROCESO / DOCUMENTO", colGX1, y + 10);
      doc.text("CAUSA RAÍZ", colGX2, y + 10);
      doc.text("EFECTO / IMPACTO", colGX3, y + 10);
      doc.text("CONTROL PROPUESTO / EXISTENTE", colGX4, y + 10);
      doc.text("FECHA", colGX5, y + 10);
      y += 14;

      // Filas
      sections.gmpRegulatory.forEach((gmp, rIdx) => {
        const procLines = doc.splitTextToSize(gmp.procesoDocumento, colG1 - 12);
        const causaLines = doc.splitTextToSize(gmp.causa, colG2 - 12);
        const efectoLines = doc.splitTextToSize(gmp.efecto, colG3 - 12);
        const controlText = gmp.controlPropuesto !== "Sin propuesta" ? gmp.controlPropuesto : gmp.controlExistente;
        const controlLines = doc.splitTextToSize(controlText, colG4 - 12);

        const maxL = Math.max(procLines.length, causaLines.length, efectoLines.length, controlLines.length);
        const rowH = Math.max(18, maxL * 9 + 8);

        if (y + rowH > pageHeight - margin - 20) y = addPage();

        const isAlt = rIdx % 2 === 1;
        doc.setFillColor(isAlt ? 248 : 255, isAlt ? 250 : 255, isAlt ? 252 : 255);
        doc.rect(margin, y, usableWidth, rowH, "F");

        doc.setDrawColor(241, 245, 249);
        doc.line(margin, y + rowH, margin + usableWidth, y + rowH);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.5);
        doc.setTextColor(15, 23, 42);
        doc.text(procLines, colGX1, y + 10);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.5);
        doc.text(causaLines, colGX2, y + 10);

        doc.setFont("helvetica", "normal");
        doc.setTextColor(220, 38, 38);
        doc.text(efectoLines, colGX3, y + 10);

        doc.setFont("helvetica", "normal");
        doc.setTextColor(15, 23, 42);
        doc.text(controlLines, colGX4, y + 10);

        doc.setTextColor(51, 65, 85);
        doc.text(gmp.fechaEjecucion, colGX5, y + 10);

        y += rowH;
      });
      y += 8;
    }

    if (sections.regulatory.length > 0) {
      if (y > pageHeight - margin - 70) y = addPage();

      doc.setFillColor(250, 245, 255);
      doc.setDrawColor(233, 213, 255);
      doc.roundedRect(margin, y, usableWidth, 18, 3, 3, "FD");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(147, 51, 234);
      doc.text(`REGULATORIO  —  TRÁMITES Y LICENCIAS (${sections.regulatory.length} registros)`, margin + 8, y + 12);
      y += 18;

      const colR1 = Math.floor(usableWidth * 0.22); // Producto / Registro
      const colR2 = Math.floor(usableWidth * 0.18); // Trámite / Folio
      const colR3 = Math.floor(usableWidth * 0.37); // Detalle del Trámite / Prevención
      const colR4 = Math.floor(usableWidth * 0.11); // Riesgo / Prevención
      const colR5 = usableWidth - colR1 - colR2 - colR3 - colR4; // Estatus

      const colRX1 = margin + 6;
      const colRX2 = margin + colR1 + 6;
      const colRX3 = margin + colR1 + colR2 + 6;
      const colRX4 = margin + colR1 + colR2 + colR3 + 6;
      const colRX5 = margin + colR1 + colR2 + colR3 + colR4 + 6;

      doc.setFillColor(241, 245, 249);
      doc.rect(margin, y, usableWidth, 14, "F");
      doc.setDrawColor(226, 232, 240);
      doc.line(margin, y + 14, margin + usableWidth, y + 14);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(7.5);
      doc.setTextColor(15, 23, 42);
      doc.text("PRODUCTO / REGISTRO", colRX1, y + 10);
      doc.text("TRÁMITE / FOLIO", colRX2, y + 10);
      doc.text("DETALLE DEL TRÁMITE", colRX3, y + 10);
      doc.text("RIESGO / PREV.", colRX4, y + 10);
      doc.text("ESTATUS", colRX5, y + 10);
      y += 14;

      sections.regulatory.forEach((item, rIdx) => {
        const prodLines = doc.splitTextToSize(item.producto, colR1 - 12);
        const descLines = doc.splitTextToSize(item.descripcion, colR2 - 12);
        const folioText = item.folio && item.folio !== "Sin folio" ? `Folio: ${item.folio}` : "";
        const ingresoText = item.fechaIngreso && item.fechaIngreso !== "No especificado" ? `Ingreso: ${item.fechaIngreso}` : "";

        const formattedDetail = formatRegulatoryDetail(item.detalleTramite, item.detallePrevencion);
        const detailLines = doc.splitTextToSize(formattedDetail, colR3 - 12);

        const riesgoLine = item.riesgo === "Sí" ? "Riesgo: SÍ" : "Sin riesgo";
        const prevLine = item.prevencion === "Sí" ? "Prev: SÍ" : "Sin prev.";
        const estatusLines = doc.splitTextToSize(item.estatus, colR5 - 12);

        const extraDescLines = (folioText ? 1 : 0) + (ingresoText ? 1 : 0);
        const maxL = Math.max(
          prodLines.length,
          descLines.length + extraDescLines,
          detailLines.length,
          2,
          estatusLines.length
        );
        const rowH = Math.max(20, maxL * 8.5 + 8);

        if (y + rowH > pageHeight - margin - 20) y = addPage();

        const isAlt = rIdx % 2 === 1;
        doc.setFillColor(isAlt ? 248 : 255, isAlt ? 250 : 255, isAlt ? 252 : 255);
        doc.rect(margin, y, usableWidth, rowH, "F");

        doc.setDrawColor(241, 245, 249);
        doc.line(margin, y + rowH, margin + usableWidth, y + rowH);

        // Col 1: Producto
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.5);
        doc.setTextColor(15, 23, 42);
        doc.text(prodLines, colRX1, y + 10);

        // Col 2: Trámite + Folio + Fecha Ingreso
        doc.setFont("helvetica", "bold");
        doc.setTextColor(15, 23, 42);
        doc.text(descLines, colRX2, y + 10);

        let subOffset = 10 + descLines.length * 8.5;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7);
        doc.setTextColor(51, 65, 85);
        if (folioText) {
          doc.text(folioText, colRX2, y + subOffset);
          subOffset += 8;
        }
        if (ingresoText) {
          doc.text(ingresoText, colRX2, y + subOffset);
        }

        // Col 3: Detalle del trámite
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.5);
        doc.setTextColor(15, 23, 42);
        doc.text(detailLines, colRX3, y + 10);

        // Col 4: Riesgo / Prevención
        doc.setFont("helvetica", item.riesgo === "Sí" ? "bold" : "normal");
        doc.setFontSize(7);
        if (item.riesgo === "Sí") {
          doc.setTextColor(220, 38, 38);
        } else {
          doc.setTextColor(100, 116, 139);
        }
        doc.text(riesgoLine, colRX4, y + 10);

        doc.setFont("helvetica", item.prevencion === "Sí" ? "bold" : "normal");
        if (item.prevencion === "Sí") {
          doc.setTextColor(217, 119, 6);
        } else {
          doc.setTextColor(100, 116, 139);
        }
        doc.text(prevLine, colRX4, y + 18);

        // Col 5: Estatus
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.5);
        doc.setTextColor(147, 51, 234);
        doc.text(estatusLines, colRX5, y + 10);

        y += rowH;
      });
      y += 8;
    }

    // =========================================================================
    // CINTILLO DISCRETO: EJES DE NEGOCIO SIN ALERTA EN ESTE CORTE
    // =========================================================================
    const emptyAxes: string[] = [];
    if (!hasEstablecimiento) emptyAxes.push("Establecimiento");
    if (!hasProducto) emptyAxes.push("Producto (Riesgos MARA)");
    if (!hasRegulatorio) emptyAxes.push("Regulatorio");

    if (emptyAxes.length > 0) {
      if (y > pageHeight - margin - 25) y = addPage();

      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(margin, y, usableWidth, 14, 3, 3, "FD");

      doc.setFont("helvetica", "italic");
      doc.setFontSize(7);
      doc.setTextColor(...PDF_COLORS.secondary);
      const emptyText = `Ejes sin alertas abiertas en este corte: ${emptyAxes.join("   |   ")}`;
      doc.text(emptyText, margin + 8, y + 9.5);
      y += 18;
    }

    if (!hasEstablecimiento && !hasProducto && !hasRegulatorio) {
      doc.setFillColor(...PDF_COLORS.white);
      doc.rect(margin, y, usableWidth, 18, "F");
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(...PDF_COLORS.secondary);
      doc.text("No se identifican riesgos abiertos en este corte para esta planta.", margin + 8, y + 12);
      y += 22;
    }

    y += 10;
  });
}

function paintReportPage(doc: jsPDF, pageWidth: number, pageHeight: number, margin: number, pageNumber: number) {
  // * Fondo blanco y línea divisoria inferior *
  doc.setFillColor(...PDF_COLORS.white);
  doc.rect(0, 0, pageWidth, pageHeight, "F");
  doc.setDrawColor(...PDF_COLORS.border);
  doc.setLineWidth(0.7);
  // Linea de la parte de abajo
  doc.line(margin, pageHeight - 34, pageWidth - margin, pageHeight - 34);

  // * DEFINIR EXPLÍCITAMENTE EL FORMATO DEL PIE DE PÁGINA PARA TODAS LAS HOJAS: *
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8); // Tamaño fijo de 8 pt para todas las páginas
  doc.setTextColor(...PDF_COLORS.secondary);

  //  * Textos del pie de página *
  doc.text("Laboratorios PiSA - Monitor de Riesgos en Plantas (Uso Interno)", margin, pageHeight - 17);
  doc.text(`Página ${pageNumber}`, pageWidth - margin, pageHeight - 17, { align: "right" });

  return 36; 
}

// Función que dibuja el mapa de 4 cuadrantes con escala dinámica
function drawN1Matrix(doc: jsPDF, n1Data: N1GeneralData[], x: number, y: number, width: number, height: number) {
  doc.setFillColor(...PDF_COLORS.white);
  doc.setDrawColor(...PDF_COLORS.border);
  doc.roundedRect(x, y, width, height, 8, 8, "FD");

  // Título de la matriz
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(...PDF_COLORS.blue);
  doc.text("Matriz de Exposición (4 Cuadrantes)", x + 12, y + 18);

  const innerX = x + 10;
  const innerY = y + 26;
  const innerW = width - 20;
  const innerH = height - 34;

  const cx = innerX + innerW / 2;
  const cy = innerY + innerH / 2;

  // Líneas divisorias de los cuadrantes
  doc.setDrawColor(...PDF_COLORS.border);
  doc.setLineWidth(0.7);
  doc.line(cx, innerY, cx, innerY + innerH);
  doc.line(innerX, cy, innerX + innerW, cy);

  const dataWithVolume = n1Data.map(d => ({
    ...d,
    volume: (d.cantidad_casos_crisis || 0) + (d.cantidad_regulatorio || 0) + (d.cantidad_proyectos_estrategicos || 0) + (d.cantidad_riesgos_mara || 0) + (d.cantidad_gmp_regulatorio || 0),
    normRisk: normalizeRiskPercent(d.riesgo)
  }));
  const avgV = dataWithVolume.reduce((a, b) => a + b.volume, 0) / (dataWithVolume.length || 1);
  const avgR = dataWithVolume.reduce((a, b) => a + b.normRisk, 0) / (dataWithVolume.length || 1);

  const q1 = dataWithVolume.filter(d => d.normRisk >= avgR && d.volume >= Math.max(1, avgV));
  const q2 = dataWithVolume.filter(d => d.normRisk >= avgR && d.volume < Math.max(1, avgV));
  const q3 = dataWithVolume.filter(d => d.normRisk < avgR && d.volume >= Math.max(1, avgV));
  const q4 = dataWithVolume.filter(d => d.normRisk < avgR && d.volume < Math.max(1, avgV));

  const drawQuad = (qx: number, qy: number, qw: number, qh: number, title: string, color: PdfRgb, items: any[]) => {
    // Barra superior de color del cuadrante
    doc.setFillColor(...color);
    doc.rect(qx + 4, qy + 4, qw - 8, 3, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(...color);
    doc.text(title, qx + 8, qy + 18);
    
    doc.setTextColor(...PDF_COLORS.secondary);
    doc.setFontSize(8);
    doc.text(`${items.length}`, qx + qw - 14, qy + 18, { align: "right" });

    const fontPt = items.length > 5 ? 6.5 : 7.5;
    const lineStep = items.length > 5 ? 10 : 12;

    doc.setFont("helvetica", "normal");
    doc.setTextColor(...PDF_COLORS.text);
    doc.setFontSize(fontPt);
    let ty = qy + 32;

    items.sort((a,b) => b.normRisk - a.normRisk).forEach(item => {
      doc.setFillColor(...color);
      doc.circle(qx + 10, ty - 2.5, 2, "F");
      const shortName = formatPlantShortName(item.planta);
      const name = doc.splitTextToSize(shortName, qw - 46)[0];
      doc.text(name, qx + 16, ty);
      doc.setTextColor(...PDF_COLORS.secondary);
      doc.text(`v:${item.volume}`, qx + qw - 12, ty, { align: "right" });
      doc.setTextColor(...PDF_COLORS.text);
      ty += lineStep;
    });

    if (items.length === 0) {
      doc.setFont("helvetica", "italic");
      doc.setFontSize(7);
      doc.setTextColor(...PDF_COLORS.secondary);
      doc.text("Sin plantas", qx + qw / 2, qy + qh / 2, { align: "center" });
    }
  };

  const qw = innerW / 2;
  const qh = innerH / 2;
  // Q2 top-left, Q1 top-right, Q4 bottom-left, Q3 bottom-right
  drawQuad(innerX, innerY, qw, qh, "Vigilancia especial", PDF_COLORS.orange, q2);
  drawQuad(cx, innerY, qw, qh, "Atención prioritaria", PDF_COLORS.red, q1);
  drawQuad(innerX, cy, qw, qh, "Seguimiento regular", PDF_COLORS.green, q4);
  drawQuad(cx, cy, qw, qh, "Control de acumulación", PDF_COLORS.yellow, q3);
}

function drawExecutiveMap(doc: jsPDF, plants: ExecutivePlantRiskPoint[], x: number, y: number, width: number, height: number) {

  doc.setFillColor(...PDF_COLORS.soft);
  doc.setDrawColor(...PDF_COLORS.border);
  doc.roundedRect(x, y, width, height, 8, 8, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...PDF_COLORS.blue);
  doc.text("Mapa ejecutivo por planta", x + 14, y + 18);

  // 2. LA CUADRÍCULA / EJES (Líneas divisorias del plano cartesiano)
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...PDF_COLORS.secondary);
  doc.text("Centro = Establecimiento | Anillo 1 = Producto | Anillo 2 = Regulatorio | Tamaño = margen/relevancia", x + 14, y + 32);


  const plot = { x: x + 22, y: y + 48, w: width - 44, h: height - 74 };
  doc.setDrawColor(226, 232, 240);
  doc.line(plot.x, plot.y + plot.h * 0.5, plot.x + plot.w, plot.y + plot.h * 0.5);
  doc.line(plot.x + plot.w * 0.33, plot.y, plot.x + plot.w * 0.33, plot.y + plot.h);
  doc.line(plot.x + plot.w * 0.66, plot.y, plot.x + plot.w * 0.66, plot.y + plot.h);

  const topLabels = new Set(
    [...plants]
      .sort((a, b) => stateWeight(b.calculatedState) - stateWeight(a.calculatedState))
      .slice(0, 10)
      .map((plant) => plant.plantId)
  );

  const labelBoxes: PdfBox[] = [];

  plants.forEach((plant) => {
    const px = plot.x + clamp((Number(plant.x ?? 2) - 0.8) / 3, 0, 1) * plot.w;
    const py = plot.y + plot.h - clamp((Number(plant.y ?? 1) - 0.7) / 1.7, 0, 1) * plot.h;

    // *AUMENTAR EL TAMAÑO DE LOS CÍRCULOS (Antes: min 5, max 15. Ahora: min 10, max 26)*
    const radius = clamp((Number(plant.bubbleSize ?? plant.revenueSize ?? 28) / 3), 10, 26);

    const categories = categoryMap(plant);
    const establishment = categories.get("establecimiento")?.state ?? plant.calculatedState;
    const product = categories.get("producto")?.state ?? "gray";
    const regulatory = categories.get("regulatorio")?.state ?? "gray";

    // // * HALO MÁS GRUESO Y SEPARADO*
    // if (plant.focusOn || isPriorityState(plant.calculatedState)) {
    //   doc.setDrawColor(...stateColor(plant.calculatedState));
    //   doc.setLineWidth(2); // *Más grueso*
    //   doc.circle(px, py, radius + 10, "S");  // *Ajuste*
    // }

    // *CÍRCULO CENTRAL Y ANILLOS MÁS VISIBLES*
    doc.setFillColor(...stateColor(establishment));
    doc.setDrawColor(255, 255, 255);
    doc.setLineWidth(1.2);   // *Aqui se hace el ajuste*
    doc.circle(px, py, radius, "FD");

    // *Anillo Producto*
    doc.setDrawColor(...stateColor(product));
    doc.setLineWidth(1.5);   // *Se agrego esta linea*
    doc.circle(px, py, radius + 4, "S");

    // *Anillo Regulatorio*
    doc.setDrawColor(...stateColor(regulatory));
    doc.setLineWidth(1.5);
    doc.circle(px, py, radius + 7, "S");

    drawMapLabel(doc, shortPlantName(plant.plantName), px, py, radius, labelBoxes, plot);
  });
}

// ------ FUNCION PARA PONER EL NOMBRE DE LAS PLANTAS ---------------------------
function drawMapLabel(
  doc: jsPDF,
  label: string,
  px: number,
  py: number,
  radius: number,
  labelBoxes: PdfBox[],
  plot: { x: number; y: number; w: number; h: number }
) {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(...PDF_COLORS.text);

  // Divide el texto a un ancho máximo de 60 pt
  const lines = doc.splitTextToSize(label, 60).slice(0, 2);

  // Radio exterior total (círculo + anillos + halo)
  const outerRadius = radius + 10;

  // Se posiciona verticalmente debajo del círculo
  const textY = py + outerRadius + 8;

  // Dibuja el texto centrado debajo de la burbuja
  doc.text(lines, px, textY, { align: "center", maxWidth: 60 });
}

//--------------FIN FUNCION PARA PONER EL NOMBRE DE LAS PLANTAS ------------------------------------------------------

// ------ Dibuja el titulo de la pagina 2 de Ranking 
function drawSectionTitle(doc: jsPDF, title: string, y: number, margin: number) {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(...PDF_COLORS.blue);
  doc.text(title, margin, y);
  return y + 16;
}

function isCrisisRisk(riskName?: string | null): boolean {
  return /^Casos?\s+Crisis\s*:/i.test(
    String(riskName ?? "").trim()
  );
}

function cleanCrisisRiskName(riskName: string): string {
  return riskName
    .replace(/^Casos?\s+Crisis\s*:\s*/i, "")
    .trim();
}


// En tu Página 2 del Ranking, se utiliza como protección cuando los filtros aplicados no traen ninguna planta:
function drawReportCallout(
  doc: jsPDF,
  title: string,
  body: string,
  x: number,
  y: number,
  width: number,
  options: { compact?: boolean } = {}
) {
  const bodyLines = doc.splitTextToSize(body, width - 24);
  const height = Math.max(options.compact ? 32 : 42, (options.compact ? 24 : 28) + bodyLines.length * 10);
  doc.setFillColor(...PDF_COLORS.soft);
  doc.setDrawColor(...PDF_COLORS.border);
  doc.roundedRect(x, y, width, height, 6, 6, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...PDF_COLORS.blue);
  doc.text(title.toUpperCase(), x + 12, y + 14);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(...PDF_COLORS.text);
  doc.text(bodyLines, x + 12, y + (options.compact ? 26 : 30));
  return y + height;
}

// Indica una unión de tipos: le dice al código que el contenido de una celda de la tabla puede tener dos formas posibles:
type PdfCell = string | { text: string; dot?: PdfRgb };

// --- ES INDISPENSABEL PARA EL RANKING
function preparePdfCells(
  doc: jsPDF,
  cells: PdfCell[],
  widths: number[],
  options: { header?: boolean } = {}
) {
  const fontSize = options.header ? 7.5 : 7;

  doc.setFont(
    "helvetica",
    options.header ? "bold" : "normal"
  );

  doc.setFontSize(fontSize);

  const maxLines = options.header ? 1 : Infinity;
  const padding = 6;

  return cells.map((cell, index) => {
    const rawText =
      typeof cell === "string"
        ? cell
        : cell.text;

    const textWidth =
      widths[index] -
      padding * 2 -
      (typeof cell !== "string" && cell.dot ? 12 : 0);

    // --------------------------------------------------
    // 1. LIMPIAR / ESTANDARIZAR TEXTO
    // --------------------------------------------------

    const standardized =
      standardizeTextForPdf(rawText);

    // --------------------------------------------------
    // 2. RESPETAR LOS SALTOS DE LÍNEA ORIGINALES
    //
    // IMPORTANTE:
    // No enviamos todo el bloque de texto junto a
    // splitTextToSize().
    //
    // Cada línea lógica se procesa individualmente.
    // --------------------------------------------------

    const logicalLines =
      standardized.split("\n");

    const wrappedLines: string[] = [];

    logicalLines.forEach((logicalLine) => {

      // Conserva líneas vacías para separar secciones
      if (!logicalLine.trim()) {
        wrappedLines.push("");
        return;
      }

      const splitLines =
        doc.splitTextToSize(
          logicalLine,
          textWidth
        );

      splitLines.forEach((line: string) => {
        wrappedLines.push(line);
      });
    });

    // --------------------------------------------------
    // 3. PROTECCIÓN EXTRA PARA PALABRAS MUY LARGAS
    // --------------------------------------------------

    const finalLines: string[] = [];

    for (const line of wrappedLines) {

      if (!line) {
        finalLines.push("");
        continue;
      }

      if (doc.getTextWidth(line) <= textWidth) {
        finalLines.push(line);
        continue;
      }

      let current = "";

      for (const char of line) {

        if (
          doc.getTextWidth(current + char) >
          textWidth
        ) {

          if (current) {
            finalLines.push(current);
          }

          current = char;

        } else {

          current += char;

        }
      }

      if (current) {
        finalLines.push(current);
      }
    }

    return {
      cell,
      lines: finalLines.slice(0, maxLines),
    };
  });
}

function calculatePdfRowHeight(preparedCells: { lines: string[] }[], options: { header?: boolean } = {}) {
  const fontSize = options.header ? 7.5 : 7;
  const padding = 6;
  const lineHeight = fontSize + 3;
  return Math.max(
    options.header ? 22 : 34,
    Math.max(...preparedCells.map((cell) => cell.lines.length)) * lineHeight + padding * 2
  );
}

function drawPdfReportRow(
  doc: jsPDF,
  preparedCells: { cell: PdfCell; lines: string[] }[],
  rowHeight: number,
  widths: number[],
  x: number,
  y: number,
  options: { header?: boolean; alternate?: boolean } = {}
) {
  const fontSize = options.header ? 7.5 : 7;
  const padding = 6;
  const totalWidth = widths.reduce((total, width) => total + width, 0);

  doc.setFillColor(...(options.header ? PDF_COLORS.soft : options.alternate ? PDF_COLORS.soft : PDF_COLORS.white));
  doc.setDrawColor(...PDF_COLORS.border);
  doc.rect(x, y, totalWidth, rowHeight, "FD");
  doc.setFont("helvetica", options.header ? "bold" : "normal");
  doc.setFontSize(fontSize);
  doc.setTextColor(...(options.header ? PDF_COLORS.blue : PDF_COLORS.text));

  let cursor = x;
  preparedCells.forEach(({ cell, lines }, index) => {
    const hasDot = typeof cell !== "string" && Boolean(cell.dot);
    const textX = cursor + padding + (hasDot ? 12 : 0);
    if (hasDot && typeof cell !== "string" && cell.dot) {
      doc.setFillColor(...cell.dot);
      doc.circle(cursor + padding + 3, y + padding + 5, 3, "F");
      doc.setTextColor(...(options.header ? PDF_COLORS.blue : PDF_COLORS.text));
    }
    doc.text(lines, textX, y + padding + fontSize);
    if (index > 0) {
      doc.setDrawColor(...PDF_COLORS.border);
      doc.line(cursor, y, cursor, y + rowHeight);
    }
    cursor += widths[index];
  });

  return y + rowHeight;
}


// // * (Detectar si dos textos se enciman) *
// function boxesOverlap(a: PdfBox, b: PdfBox) {
//   return !(a.right < b.left || a.left > b.right || a.bottom < b.top || a.top > b.bottom);
// }

// // * (Evitar que el texto se salga del mapa) *
// function boxInsidePlot(box: PdfBox, plot: { x: number; y: number; w: number; h: number }) {
//   return box.left >= plot.x - 8 && box.right <= plot.x + plot.w + 8 && box.top >= plot.y - 4 && box.bottom <= plot.y + plot.h + 16;
// }

// function drawExecutiveReading(
//   doc: jsPDF,
//   plants: ExecutivePlantRiskPoint[],
//   kpis: KpiResponse,
//   x: number,
//   y: number,
//   width: number,
//   height: number
// ) {
//   doc.setFillColor(255, 255, 255);
//   doc.setDrawColor(...PDF_COLORS.border);
//   doc.roundedRect(x, y, width, height, 8, 8, "FD");
//   doc.setFont("helvetica", "bold");
//   doc.setFontSize(10);
//   doc.setTextColor(...PDF_COLORS.blue);
//   doc.text("Lectura ejecutiva del corte", x + 12, y + 18);

//   const redPlants = plants.filter((plant) => normalizeState(plant.calculatedState).includes("red")).length;
//   const yellowPlants = plants.filter((plant) => normalizeState(plant.calculatedState).includes("yellow")).length;
//   const topPlantNames = rankPlantsForReport(plants)
//     .slice(0, 3)
//     .map((plant) => plant.plantName)
//     .join(", ");
//   const categoryConcentration = dominantCategoryConcentration(plants);
//   const lines = [
//     `1. Entidades evaluadas: ${plants.length}.`,
//     `2. Estados: ${redPlants} en rojo y ${yellowPlants} en amarillo.`,
//     `3. Riesgos nuevos: ${kpis.focos_regulatorios_activos}.`,
//     `4. Mayor concentración: ${categoryConcentration}.`,
//     `5. Plantas con mayor criticidad: ${topPlantNames || "No disponible"}.`,
//   ];
//   let cursor = y + 38;
//   lines.forEach((line) => {
//     cursor = addWrappedText(doc, line, x + 12, cursor, width - 24, 8, PDF_COLORS.text);
//     cursor += 6;
//   });
// }

/*
// * Leyenda del mapa por el momento se elimino *
// function drawLegend(doc: jsPDF, x: number, y: number, width: number) {
//   const items = [
//     ["Rojo", "Atención inmediata / Crítico", PDF_COLORS.red],
//     ["Amarillo", "Seguimiento prioritario / Mayor", PDF_COLORS.yellow],
//     ["Verde", "Bajo control / Menor", PDF_COLORS.green],
//     ["Gris", "Sin dato o fuente temporalmente no disponible", PDF_COLORS.gray],
//     ["Halo", "Riesgo nuevo o atención prioritaria", PDF_COLORS.blue],
//   ] as const;
//   const itemWidth = width / items.length;
//   items.forEach(([label, text, color], index) => {
//     const itemX = x + itemWidth * index;
//     doc.setFillColor(...color);
//     doc.circle(itemX + 6, y + 5, 4, "F");
//     doc.setFont("helvetica", "bold");
//     doc.setFontSize(7);
//     doc.setTextColor(...PDF_COLORS.text);
//     doc.text(label, itemX + 14, y + 7);
//     doc.setFont("helvetica", "normal");
//     doc.setFontSize(6.5);
//     doc.setTextColor(...PDF_COLORS.secondary);
//     doc.text(doc.splitTextToSize(text, itemWidth - 18), itemX + 14, y + 18);
//   });
// }
*/

// function addWrappedText(
//   doc: jsPDF,
//   text: string,
//   x: number,
//   y: number,
//   width: number,
//   lineHeight: number,
//   color: PdfRgb
// ) {
//   doc.setFont("helvetica", "normal");
//   doc.setFontSize(8);
//   doc.setTextColor(...color);
//   const lines = doc.splitTextToSize(text, width);
//   doc.text(lines, x, y);
//   return y + lines.length * lineHeight;
// }

// function drawPlantDetailBlock(
//   doc: jsPDF,
//   plant: ExecutivePlantRiskPoint,
//   x: number,
//   y: number,
//   width: number
// ) {
//   const blockHeight = 162;
//   doc.setFillColor(...PDF_COLORS.white);
//   doc.setDrawColor(...PDF_COLORS.border);
//   doc.roundedRect(x, y, width, blockHeight, 8, 8, "FD");
//   doc.setFillColor(...stateColor(plant.calculatedState));
//   doc.rect(x, y, 5, blockHeight, "F");

//   doc.setFont("helvetica", "bold");
//   doc.setFontSize(10.5);
//   doc.setTextColor(...PDF_COLORS.text);
//   doc.text(plant.plantName, x + 14, y + 18);
//   drawStateBadge(doc, executiveStateLabel(plant.calculatedState), stateColor(plant.calculatedState), x + width - 116, y + 8, 100);
//   doc.setFont("helvetica", "normal");
//   doc.setFontSize(7.5);
//   doc.setTextColor(...PDF_COLORS.secondary);
//   doc.text(`Marco sanitario: ${plant.marcoSanitario} | Complejidad: ${plant.complexityBand} | Margen: ${formatMoney(plant.monthlyMargin)}`, x + 14, y + 33);

//   const categories = ["Establecimiento", "Producto", "Regulatorio"];
//   const colGap = 10;
//   const colWidth = (width - 28 - colGap * 2) / 3;
//   categories.forEach((category, index) => {
//     const categoryData = categoryMap(plant).get(normalize(category));
//     const categoryX = x + 14 + index * (colWidth + colGap);
//     const cardY = y + 46;
//     doc.setFillColor(...PDF_COLORS.soft);
//     doc.setDrawColor(...PDF_COLORS.border);
//     doc.roundedRect(categoryX, cardY, colWidth, 90, 6, 6, "FD");
//     doc.setFont("helvetica", "bold");
//     doc.setFontSize(7.5);
//     doc.setTextColor(...PDF_COLORS.text);
//     doc.text(category, categoryX + 8, cardY + 13);
//     doc.setFillColor(...stateColor(categoryData?.state ?? "gray"));
//     doc.circle(categoryX + colWidth - 10, cardY + 10, 4, "F");
//     doc.setFont("helvetica", "normal");
//     doc.setFontSize(7);
//     doc.setTextColor(...PDF_COLORS.text);
//     const body = categoryData
//       ? categorySummaryForPdf(plant, category, 2)
//       : "Sin datos visibles.";
//     doc.text(doc.splitTextToSize(body, colWidth - 16).slice(0, 6), categoryX + 8, cardY + 28);
//   });
//   return y + blockHeight;
// }



// function drawReportBanner(doc: jsPDF, text: string, x: number, y: number, width: number) {
//   const lines = doc.splitTextToSize(text, width - 36);
//   const height = Math.max(28, 18 + lines.length * 9);
//   doc.setFillColor(255, 251, 235);
//   doc.setDrawColor(217, 119, 6);
//   doc.roundedRect(x, y, width, height, 6, 6, "FD");
//   doc.setFillColor(...PDF_COLORS.yellow);
//   doc.circle(x + 13, y + 14, 4, "F");
//   doc.setFont("helvetica", "bold");
//   doc.setFontSize(8);
//   doc.setTextColor(...PDF_COLORS.text);
//   doc.text(lines, x + 26, y + 13);
//   return y + height;
// }

// function drawStateBadge(doc: jsPDF, label: string, color: PdfRgb, x: number, y: number, width: number) {
//   doc.setFillColor(255, 255, 255);
//   doc.setDrawColor(...color);
//   doc.roundedRect(x, y, width, 18, 9, 9, "FD");
//   doc.setFillColor(...color);
//   doc.circle(x + 10, y + 9, 3.5, "F");
//   doc.setFont("helvetica", "bold");
//   doc.setFontSize(7);
//   doc.setTextColor(...PDF_COLORS.text);
//   doc.text(label, x + 18, y + 12, { maxWidth: width - 22 });
// }

// function drawLightKpiCard(
//   doc: jsPDF,
//   item: { label: string; value: string | number; color: PdfRgb },
//   x: number,
//   y: number,
//   width: number,
//   height: number
// ) {
//   doc.setFillColor(...PDF_COLORS.white);
//   doc.setDrawColor(...PDF_COLORS.border);
//   doc.roundedRect(x, y, width, height, 6, 6, "FD");
//   doc.setFillColor(...item.color);
//   doc.rect(x, y, 4, height, "F");
//   doc.setTextColor(...PDF_COLORS.secondary);
//   doc.setFont("helvetica", "bold");
//   doc.setFontSize(7);
//   doc.text(item.label.toUpperCase(), x + 10, y + 15, { maxWidth: width - 16 });
//   doc.setTextColor(...PDF_COLORS.text);
//   doc.setFontSize(14);
//   doc.text(String(item.value), x + 10, y + 38, { maxWidth: width - 14 });
// }


function buildRiskDriverRows(plants: ExecutivePlantRiskPoint[]): ReportRiskDriverRow[] {
  return plants.flatMap((plant) => {
    const categoryRows = (plant.riskCategories ?? []).flatMap((category) => buildRowsForCategory(plant, category));
    if (categoryRows.length) return categoryRows;
    return (plant.explainingRisks ?? []).map((risk) => ({
      plantName: plant.plantName,
      marcoSanitario: plant.marcoSanitario,
      complexityBand: plant.complexityBand,
      monthlyMargin: plant.monthlyMargin,
      category: "Establecimiento",
      riskLevel: safe(risk.level),
      riskName: safe(risk.riskName),
      projectName: compactList(risk.projectNames) || "No disponible",
      projectType: safe(risk.projectType),
      projectClassification: "No disponible",
      startDate: "No disponible",
      isNewRisk: false,
      stateLabel: executiveStateLabel(plant.calculatedState),
      source: "BigQuery real",
      productName: safe(risk.productName),
    }));
  });
}

function buildRowsForCategory(plant: ExecutivePlantRiskPoint, category: PlantRiskCategory): ReportRiskDriverRow[] {
  const categoryName = safe(category.classification);
  const rows: ReportRiskDriverRow[] = [];

  (category.projects ?? []).forEach((project) => {
    rows.push(riskDriverFromProject(plant, category, project));
  });

  (category.relevantRisks ?? []).forEach((risk) => {
    rows.push(riskDriverFromNewRisk(plant, category, risk, false));
  });

  (category.newRisks ?? []).forEach((risk) => {
    rows.push(riskDriverFromNewRisk(plant, category, risk, true));
  });

  if (!rows.length && (category.totalRisks > 0 || category.pendingSource)) {
    rows.push({
      plantName: plant.plantName,
      marcoSanitario: plant.marcoSanitario,
      complexityBand: plant.complexityBand,
      monthlyMargin: plant.monthlyMargin,
      category: categoryName,
      riskLevel: displayRiskLevel(category.dominantRiskLevel ?? category.dominantNewRiskLevel),
      riskName: cleanSentence(category.pendingMessage || category.reasonSummary || "Sin detalle individual disponible"),
      projectName: "No disponible",
      projectType: "No disponible",
      projectClassification: "No disponible",
      startDate: safe(category.latestNewRiskDate),
      isNewRisk: category.totalNewRisks > 0,
      stateLabel: safe(category.stateLabel),
      source: category.pendingSource ? "Sin datos visibles" : "BigQuery real",
      productName: productSummary(plant),
    });
  }

  return rows;
}

function riskDriverFromProject(
  plant: ExecutivePlantRiskPoint,
  category: PlantRiskCategory,
  project: PlantProjectDetail
): ReportRiskDriverRow {
  return {
    plantName: plant.plantName,
    marcoSanitario: plant.marcoSanitario,
    complexityBand: plant.complexityBand,
    monthlyMargin: plant.monthlyMargin,
    category: safe(category.classification),
    riskLevel: displayRiskLevel(project.riskLevel),
    riskName: cleanSentence(safe(project.riskName)),
    projectName: cleanSentence(safe(project.projectName) || compactList(project.projectNames)),
    projectType: safe(project.projectType),
    projectClassification: safe(project.projectClassification),
    startDate: safe(project.targetDate),
    isNewRisk: false,
    stateLabel: safe(category.stateLabel),
    source: "BigQuery real",
    productName: safe(project.productName) || productSummary(plant),
  };
}

function riskDriverFromNewRisk(
  plant: ExecutivePlantRiskPoint,
  category: PlantRiskCategory,
  risk: PlantNewRiskDetail,
  isNewRisk: boolean
): ReportRiskDriverRow {
  return {
    plantName: plant.plantName,
    marcoSanitario: plant.marcoSanitario,
    complexityBand: plant.complexityBand,
    monthlyMargin: plant.monthlyMargin,
    category: safe(category.classification),
    riskLevel: displayRiskLevel(risk.riskLevel),
    riskName: cleanSentence(safe(risk.riskName)),
    projectName: cleanSentence(compactList(risk.projectNames) || "No disponible"),
    projectType: safe(risk.projectType),
    projectClassification: safe(risk.projectClassification),
    startDate: safe(risk.startDate),
    isNewRisk,
    stateLabel: safe(category.stateLabel),
    source: "BigQuery real",
    productName: productSummary(plant),
  };
}

function buildWorkbookXml(sheets: string[]) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <DocumentProperties xmlns="urn:schemas-microsoft-com:office:office">
  <Author>Monitor de Riesgos en Plantas</Author>
  <Created>${new Date().toISOString()}</Created>
 </DocumentProperties>
 <Styles>
  <Style ss:ID="Default" ss:Name="Normal"><Font ss:FontName="Calibri" ss:Size="11"/></Style>
  <Style ss:ID="Header"><Font ss:Bold="1" ss:Color="#FFFFFF"/><Interior ss:Color="#0B2E5F" ss:Pattern="Solid"/><Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1"/></Borders></Style>
  <Style ss:ID="Text"><Alignment ss:Vertical="Top" ss:WrapText="1"/><Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#D1D5DB"/></Borders></Style>
  <Style ss:ID="Number"><NumberFormat ss:Format="#,##0"/><Alignment ss:Vertical="Top"/><Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#D1D5DB"/></Borders></Style>
  <Style ss:ID="Red"><Interior ss:Color="#FEE2E2" ss:Pattern="Solid"/><Font ss:Color="#991B1B" ss:Bold="1"/><Alignment ss:Vertical="Top" ss:WrapText="1"/></Style>
  <Style ss:ID="Yellow"><Interior ss:Color="#FEF3C7" ss:Pattern="Solid"/><Font ss:Color="#92400E" ss:Bold="1"/><Alignment ss:Vertical="Top" ss:WrapText="1"/></Style>
  <Style ss:ID="Green"><Interior ss:Color="#DCFCE7" ss:Pattern="Solid"/><Font ss:Color="#166534" ss:Bold="1"/><Alignment ss:Vertical="Top" ss:WrapText="1"/></Style>
  <Style ss:ID="Gray"><Interior ss:Color="#E5E7EB" ss:Pattern="Solid"/><Font ss:Color="#374151" ss:Bold="1"/><Alignment ss:Vertical="Top" ss:WrapText="1"/></Style>
 </Styles>
 ${sheets.join("\n")}
</Workbook>`;
}

function buildSheet(name: string, headers: string[], rows: Array<Array<string | number | null | undefined>>) {
  const safeRows = rows.length ? rows : [["Sin datos disponibles"]];
  const safeHeaders = rows.length ? headers : ["Mensaje"];
  const columnCount = safeHeaders.length;
  const rowCount = safeRows.length + 1;

  return `<Worksheet ss:Name="${escapeXml(name.slice(0, 31))}">
  <Table>
    ${safeHeaders.map((header) => `<Column ss:AutoFitWidth="0" ss:Width="${columnWidth(header)}"/>`).join("\n")}
    <Row>${safeHeaders.map((header) => `<Cell ss:StyleID="Header"><Data ss:Type="String">${escapeXml(header)}</Data></Cell>`).join("")}</Row>
    ${safeRows
      .map((row) => `<Row>${safeHeaders.map((header, index) => cellXml(row[index], styleForCell(header, row[index]))).join("")}</Row>`)
      .join("\n")}
  </Table>
  <WorksheetOptions xmlns="urn:schemas-microsoft-com:office:excel">
    <FreezePanes/><FrozenNoSplit/><SplitHorizontal>1</SplitHorizontal><TopRowBottomPane>1</TopRowBottomPane>
  </WorksheetOptions>
  <AutoFilter x:Range="R1C1:R${rowCount}C${columnCount}" xmlns="urn:schemas-microsoft-com:office:excel"/>
 </Worksheet>`;
}

function cellXml(value: string | number | null | undefined, styleId = "Text") {
  const normalizedValue = value ?? "";
  const type = typeof normalizedValue === "number" ? "Number" : "String";
  return `<Cell ss:StyleID="${styleId}"><Data ss:Type="${type}">${escapeXml(String(normalizedValue))}</Data></Cell>`;
}

function styleForCell(header: string, value: unknown) {
  const text = normalize(`${header} ${String(value ?? "")}`);
  if (text.includes("rojo") || text.includes("critico") || text.includes("atencion prioritaria")) return "Red";
  if (text.includes("amarillo") || text.includes("mayor") || text.includes("pendiente")) return "Yellow";
  if (text.includes("verde") || text.includes("bajo control") || text.includes("si")) return "Green";
  if (text.includes("gris") || text.includes("sin dato") || text.includes("temporalmente")) return "Gray";
  return typeof value === "number" ? "Number" : "Text";
}

function columnWidth(header: string) {
  if (header.length > 28) return 180;
  if (header.includes("Riesgo") || header.includes("Principales") || header.includes("Regulatorio")) return 220;
  if (header.includes("Margen")) return 110;
  return 120;
}

function stateColor(state?: string | null): PdfRgb {
  const normalizedState = normalizeState(state);
  if (normalizedState.includes("red")) return PDF_COLORS.red;
  if (normalizedState.includes("yellow")) return PDF_COLORS.yellow;
  if (normalizedState.includes("green")) return PDF_COLORS.green;
  return PDF_COLORS.gray;
}

function normalizeState(state?: string | null) {
  return String(state ?? "gray").replace("-", "_").toLowerCase();
}

function executiveStateLabel(state?: string | null) {
  return STATE_LABELS[normalizeState(state)] ?? "Sin dato";
}

function isPriorityState(state?: string | null) {
  const normalizedState = normalizeState(state);
  return normalizedState === "red" || normalizedState === "red_on" || normalizedState === "yellow_on";
}

function rankPlantsForReport(plants: ExecutivePlantRiskPoint[]) {
  return [...plants].sort((left, right) => plantReportWeight(right) - plantReportWeight(left));
}

function plantReportWeight(plant: ExecutivePlantRiskPoint) {
  return (
    stateWeight(plant.calculatedState) * 1000 +
    (plant.riesgosCriticos ?? plant.activeCriticalRiskCount ?? 0) * 30 +
    (plant.riesgosMayores ?? plant.activeMajorRiskCount ?? 0) * 12 +
    (plant.totalRiesgosNuevos ?? 0) * 20 +
    (plant.totalRiesgos ?? 0)
  );
}

function categorySummaryForPreview(plant: ExecutivePlantRiskPoint) {
  const categoryName = [...REPORT_CATEGORIES].sort(
    (left, right) => categoryReportWeight(plant, right) - categoryReportWeight(plant, left)
  )[0];
  return `${categoryName}: ${categorySummaryForPdf(plant, categoryName, 1)}`;
}

function categoryReportWeight(plant: ExecutivePlantRiskPoint, categoryName: string) {
  const category = getReportCategory(plant, categoryName);
  if (!category) return 0;
  return (
    stateWeight(category.state) * 100 +
    (category.criticalRisks ?? 0) * 30 +
    (category.majorRisks ?? 0) * 12 +
    (category.totalNewRisks ?? 0) * 20 +
    (category.totalRisks ?? 0)
  );
}

function categoryStateForExport(plant: ExecutivePlantRiskPoint, categoryName: string) {
  const category = getReportCategory(plant, categoryName);
  return category?.stateLabel ?? "Sin datos";
}

function categoryRisksForExecutivePdf(
  category?: PlantRiskCategory | null
) {
  type ExecutiveRisk = {
    name: string;
    level: string;
  };

  const regularUnique = new Map<string, ExecutiveRisk>();
  const crisisUnique = new Map<string, ExecutiveRisk>();

  // --------------------------------------------------
  // AGREGAR RIESGO Y SEPARAR NORMAL VS CRISIS
  // --------------------------------------------------

  const addRisk = (
    riskName?: string | null,
    riskLevel?: string | null
  ) => {
    const originalName = cleanSentence(
      riskName || "Riesgo sin nombre"
    );

    if (
      !originalName ||
      normalize(originalName) === "riesgo sin nombre"
    ) {
      return;
    }

    const crisis = isCrisisRisk(originalName);

    const displayName = crisis
      ? cleanCrisisRiskName(originalName)
      : originalName;

    const key = normalize(displayName);

    if (!key) {
      return;
    }

    const targetMap = crisis
      ? crisisUnique
      : regularUnique;

    if (targetMap.has(key)) {
      return;
    }

    targetMap.set(key, {
      name: displayName,
      level: displayRiskLevel(riskLevel),
    });
  };

  // --------------------------------------------------
  // 1. PROYECTOS
  // --------------------------------------------------

  (category?.projects ?? []).forEach((project) => {
    addRisk(
      project.riskName,
      project.riskLevel
    );
  });

  // --------------------------------------------------
  // 2. RIESGOS RELEVANTES
  // --------------------------------------------------

  (category?.relevantRisks ?? []).forEach((risk) => {
    addRisk(
      risk.riskName,
      risk.riskLevel
    );
  });

  // --------------------------------------------------
  // 3. RIESGOS NUEVOS
  // --------------------------------------------------

  (category?.newRisks ?? []).forEach((risk) => {
    addRisk(
      risk.riskName,
      risk.riskLevel
    );
  });

  // --------------------------------------------------
  // RIESGOS NORMALES
  // --------------------------------------------------

  const all = Array.from(regularUnique.values());

  const critical = all.filter(
    (risk) => normalize(risk.level) === "critico"
  );

  const major = all.filter(
    (risk) => normalize(risk.level) === "mayor"
  );

  const others = all.filter(
    (risk) =>
      normalize(risk.level) !== "critico" &&
      normalize(risk.level) !== "mayor"
  );

  // --------------------------------------------------
  // CASOS DE CRISIS
  // --------------------------------------------------

  const crisisAll = Array.from(crisisUnique.values());

  const crisisCritical = crisisAll.filter(
    (risk) => normalize(risk.level) === "critico"
  );

  const crisisMajor = crisisAll.filter(
    (risk) => normalize(risk.level) === "mayor"
  );

  const crisisOthers = crisisAll.filter(
    (risk) =>
      normalize(risk.level) !== "critico" &&
      normalize(risk.level) !== "mayor"
  );

  return {
    // Riesgos normales
    critical,
    major,
    others,
    all,

    // Casos Crisis
    crisisCritical,
    crisisMajor,
    crisisOthers,
    crisisAll,
  };
}

function categoryRisksForExport(plant: ExecutivePlantRiskPoint, categoryName: string, maxItems = 3) {
  const category = getReportCategory(plant, categoryName);
  const risks = categoryRiskNames(category, maxItems);
  return risks.length ? risks.join(" | ") : "Sin riesgos visibles";
}

function cleanRegulatoryRiskName(
  riskName: string
): string {
  return riskName
    .replace(
      /^Riesgo\s+regulatorio\s+\d+\s*:\s*/i,
      ""
    )
    .trim();
}

function categorySummaryForPdf(
  plant: ExecutivePlantRiskPoint,
  categoryName: string,
  maxItems = Infinity
) {
  const category = getReportCategory(
    plant,
    categoryName
  );

  if (
    !category ||
    ((category.totalRisks ?? 0) === 0 &&
      !categoryRiskNames(category, 1).length)
  ) {
    return "Sin datos visibles.";
  }

  const {
    critical,
    major,
    others,
    all,
    crisisCritical,
    crisisMajor,
    crisisOthers,
    crisisAll,
  } = categoryRisksForExecutivePdf(category);

  const lines: string[] = [];

  // --------------------------------------------------
  // FORMATO ESPECIAL PARA REGULATORIO
  // --------------------------------------------------

  const formatRiskName = (riskName: string) => {
    if (normalize(categoryName) === "regulatorio") {
      return cleanRegulatoryRiskName(riskName);
    }

    return riskName;
  };

  // --------------------------------------------------
  // ESTADO
  // --------------------------------------------------

  lines.push(category.stateLabel ?? "Sin datos");

  // --------------------------------------------------
  // ¿EXISTEN CASOS DE CRISIS?
  // --------------------------------------------------

  const hasCrisis =
    normalize(categoryName) === "establecimiento" &&
    crisisAll.length > 0;

  // --------------------------------------------------
  // RIESGOS NORMALES
  // --------------------------------------------------

  if (hasCrisis) {
    lines.push("");
    lines.push("RIESGOS DE ESTABLECIMIENTO");
  }

  lines.push(
    `${all.length} riesgos | ` +
    `${critical.length} críticos`
  );

  if (critical.length > 0) {
    lines.push("");
    lines.push("CRÍTICOS");

    critical.forEach((risk) => {
      lines.push(
        `- ${formatRiskName(risk.name)}`
      );
    });
  }

  // --------------------------------------------------
  // MAYORES
  // POR AHORA NO SE MUESTRAN
  // --------------------------------------------------

  // if (major.length > 0) {
  //   lines.push("");
  //   lines.push("MAYORES");
  //
  //   major.forEach((risk) => {
  //     lines.push(
  //       `- ${formatRiskName(risk.name)}`
  //     );
  //   });
  // }

  // --------------------------------------------------
  // MENORES / OTROS
  // POR AHORA NO SE MUESTRAN
  // --------------------------------------------------

  // if (others.length > 0) {
  //   lines.push("");
  //   lines.push("MENORES");
  //
  //   others.forEach((risk) => {
  //     lines.push(
  //       `- ${formatRiskName(risk.name)}`
  //     );
  //   });
  // }

  // --------------------------------------------------
  // CASOS DE CRISIS
  // SOLO APLICA A ESTABLECIMIENTO
  // --------------------------------------------------

  if (hasCrisis) {
    lines.push("");
    lines.push("CASOS DE CRISIS");

    lines.push(
      `${crisisAll.length} casos | ` +
      `${crisisCritical.length} críticos`
    );

    if (crisisCritical.length > 0) {
      lines.push("");
      lines.push("CRÍTICOS");

      crisisCritical.forEach((risk) => {
        lines.push(`- ${risk.name}`);
      });
    }

    // Mayores de Crisis no se muestran actualmente.
    // Si después se requieren, ya están disponibles
    // en crisisMajor.

    // Menores/otros tampoco se muestran actualmente.
    // Están disponibles en crisisOthers.
  }

  return lines.join("\n");
}

function getReportCategory(plant: ExecutivePlantRiskPoint, categoryName: string) {
  return categoryMap(plant).get(normalize(categoryName));
}

function categoryRiskNames(category?: PlantRiskCategory | null, maxItems = 3) {
  const seen = new Set<string>();
  return [...(category?.relevantRisks ?? []), ...(category?.newRisks ?? [])]
    .map((risk) => cleanSentence(risk.riskName || "Riesgo sin nombre"))
    .filter((riskName) => {
      const key = normalize(riskName);
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, maxItems);
}

function dominantCategoryConcentration(plants: ExecutivePlantRiskPoint[]) {
  const totals = REPORT_CATEGORIES.map((categoryName) => {
    const aggregate = plants.reduce(
      (acc, plant) => {
        const category = getReportCategory(plant, categoryName);
        acc.total += category?.totalRisks ?? 0;
        acc.critical += category?.criticalRisks ?? 0;
        acc.major += category?.majorRisks ?? 0;
        acc.weight += categoryReportWeight(plant, categoryName);
        return acc;
      },
      { total: 0, critical: 0, major: 0, weight: 0 }
    );
    return { categoryName, ...aggregate };
  }).sort((left, right) => right.weight - left.weight);

  const top = totals[0];
  if (!top || top.total === 0) return "Sin concentración visible por categoría";
  return `${top.categoryName} (${top.total} riesgos, ${top.critical} críticos)`;
}

function extractRegulatoryContext(row: ReportRiskDriverRow, kind: "probabilidad" | "impacto" | "valor") {
  const text = `${row.projectName} ${row.projectClassification} ${row.projectType}`;
  if (kind === "valor") {
    const match = text.match(/P\s*x\s*I:\s*([^|]+)/i);
    return match?.[1]?.trim() || "No disponible";
  }
  return "No disponible";
}

function categoryMap(plant: ExecutivePlantRiskPoint) {
  const map = new Map<string, PlantRiskCategory>();
  (plant.riskCategories ?? []).forEach((category) => map.set(normalize(category.classification), category));
  return map;
}

function dominantRiskLevel(plant: ExecutivePlantRiskPoint) {
  return displayRiskLevel(
    plant.nivelRiesgoDominante ||
    (plant.riesgosCriticos || plant.activeCriticalRiskCount ? "Crítico" : "") ||
    (plant.riesgosMayores || plant.activeMajorRiskCount ? "Mayor" : "") ||
    "Sin nivel asignado"
  );
}

function categoryTotal(plant: ExecutivePlantRiskPoint, key: keyof PlantRiskCategory) {
  return (plant.riskCategories ?? []).reduce((total, category) => total + numberOrZero(category[key] as number), 0);
}

function hasRegulatoryFallback(plants: ExecutivePlantRiskPoint[]) {
  return plants.some(
    (plant) => {
      if (plant.regulatoryRisksPending) return true;
      const regulatoryCategory = (plant.riskCategories ?? []).find(
        (category) => normalize(category.classification) === "regulatorio"
      );
      if (!regulatoryCategory) return false;
      const pendingText = normalize(
        `${regulatoryCategory.pendingMessage ?? ""} ${regulatoryCategory.reasonSummary ?? ""} ${regulatoryCategory.actionSuggestion ?? ""}`
      );
      return (
        Boolean(regulatoryCategory.pendingSource) ||
        pendingText.includes("pendiente") ||
        pendingText.includes("temporalmente")
      );
    }
  );
}

function productSummary(plant: ExecutivePlantRiskPoint) {
  return compactList(plant.relatedProducts) || compactList(plant.explainingRisks?.map((risk) => risk.productName).filter(Boolean) as string[]);
}

function buildCutLabel(rows: ManagementRiskRow[], plants: ExecutivePlantRiskPoint[]) {
  const row = rows[0];
  if (row?.month && row?.year) return `${row.month} ${row.year}`;
  const plant = plants[0];
  if (plant?.month && plant?.year) return `${plant.month} ${plant.year}`;
  return "Corte actual";
}

function formatPercent(value?: number | null) {
  if (value === null || value === undefined) return "N/D";
  return `${Math.round(value * 100)}%`;
}

function formatMoney(value?: number | null) {
  if (value === null || value === undefined) return "No disponible";
  return new Intl.NumberFormat("es-MX", { maximumFractionDigits: 0 }).format(value);
}

function round(value?: number | null) {
  if (value === null || value === undefined) return "N/D";
  return Math.round(value * 100) / 100;
}

function fileDate() {
  return new Date().toISOString().slice(0, 10);
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function safe(value?: string | number | null) {
  if (value === null || value === undefined || value === "") return "No disponible";
  return String(value);
}

function yesNo(value: boolean) {
  return value ? "Sí" : "No";
}

function numberOrZero(value?: number | null) {
  return Number(value ?? 0);
}

function compactList(values?: Array<string | null | undefined>) {
  return Array.from(new Set((values ?? []).filter(Boolean).map(String))).slice(0, 3).join(" | ");
}

export function standardizeTextForPdf(
  value: string | number | null | undefined
): string {
  if (value === null || value === undefined) return "";

  let text = String(value);

  // 1. Normalización Unicode
  // Convierte caracteres visualmente equivalentes a una forma estándar.
  text = text.normalize("NFKC");

  // 2. Eliminar caracteres invisibles y de control
  // Conservamos únicamente \n porque sí lo utilizamos para saltos de línea.
  text = text.replace(
    /[\x00-\x09\x0B-\x1F\x7F-\x9F\u200B-\u200F\u202A-\u202E\u2060\uFEFF]/g,
    ""
  );

  // 3. Normalizar espacios Unicode
  // NBSP, thin-space, ideographic-space, etc. -> espacio normal.
  text = text.replace(
    /[\t\r\f\v\u00A0\u1680\u180E\u2000-\u200A\u202F\u205F\u3000]+/g,
    " "
  );

  // 4. Normalizar espacios alrededor de saltos de línea
  text = text
    .replace(/[ ]+\n/g, "\n")
    .replace(/\n[ ]+/g, "\n");

  // 5. Eliminar espacios repetidos
  text = text.replace(/ {2,}/g, " ");

  // 6. Corregir texto pegado con espaciado artificial:
  //
  // P r o d u c t o  -> Producto
  // V a l o r a c i ó n -> Valoración
  //
  // Se ejecuta varias veces porque puede haber más de una secuencia.
  const spacedWordRegex =
    /(?:^|(?<=\s|[•:;,.()-]))(?:[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]\s+){2,}[A-Za-zÁÉÍÓÚÜÑáéíóúüñ](?=$|\s|[•:;,.()-])/g;

  text = text.replace(spacedWordRegex, (match) =>
    match.replace(/\s+/g, "")
  );

  // 7. Casos donde viene prácticamente toda una frase
  // con espaciado artificial entre caracteres.
  //
  // Ejemplo:
  // "P r o d u c t o   c o n   F D E"
  //
  // Primero arreglamos secuencias largas de letras individuales.
  text = text.replace(
    /\b(?:[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]\s+){3,}[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]\b/g,
    (match) => match.replace(/\s+/g, "")
  );

  // 8. Normalizar nuevamente espacios después de las correcciones
  text = text.replace(/ {2,}/g, " ");

  // 9. Facilitar wrap después de "/"
  text = text.replace(/(\S)\/(\S)/g, "$1/ $2");

  // 10. Limpiar cada línea individualmente
  text = text
    .split("\n")
    .map((line) => line.trim())
    .join("\n");

  return text.trim();
}

function cleanSentence(value: string) {
  return standardizeTextForPdf(polishSpanishCopy(value))
    .replace(/\n/g, " ") // Remove embedded DB newlines inside a single sentence
    .replace(/:{2,}/g, ":")
    .replace(/\.{2,}/g, ".")
    .trim();
}

function displayRiskLevel(value?: string | null) {
  const normalizedValue = normalize(value);
  if (normalizedValue === "critico") return "Crítico";
  if (normalizedValue === "mayor") return "Mayor";
  if (normalizedValue === "menor") return "Menor";
  return safe(value);
}

function polishSpanishCopy(value: string) {
  return value
    .replace(/\bCriticos\b/g, "Críticos")
    .replace(/\bCritico\b/g, "Crítico")
    .replace(/\bcriticos\b/g, "críticos")
    .replace(/\bcritico\b/g, "crítico")
    .replace(/\bAccion\b/g, "Acción")
    .replace(/\baccion\b/g, "acción")
    .replace(/\batencion\b/g, "atención")
    .replace(/\bAtencion\b/g, "Atención")
    .replace(/\bSemaforo\b/g, "Semáforo")
    .replace(/\bsemaforo\b/g, "semáforo")
    .replace(/\bTamano\b/g, "Tamaño")
    .replace(/\btamano\b/g, "tamaño")
    .replace(/\bTramite\b/g, "Trámite")
    .replace(/\btramite\b/g, "trámite")
    .replace(/\bSenal\b/g, "Señal")
    .replace(/\bsenal\b/g, "señal")
    .replace(/\bvalidas\b/g, "válidas")
    .replace(/\bValidas\b/g, "Válidas")
    .replace(/\bconexion\b/g, "conexión")
    .replace(/\bConexion\b/g, "Conexión");
}

function normalize(value?: string | null) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function stateWeight(state?: string | null) {
  const weights: Record<string, number> = {
    red_on: 6,
    red: 5,
    yellow_on: 4,
    yellow: 3,
    green: 2,
    gray: 1,
  };
  return weights[normalizeState(state)] ?? 0;
}

function shortPlantName(name: string) {
  const normalizedName = normalize(name);
  const aliases: Record<string, string> = {
    "formas solidas": "FORMAS SOL.",
    "liofilizados no onco": "LIOF. NO ONCO",
    "penicilinicos inyectables": "PENI INY.",
    "penicilinicos orales": "PENI ORAL",
    "onco inmuno": "ONCO INM.",
  };
  if (aliases[normalizedName]) return aliases[normalizedName];
  return name.length > 13 ? `${name.slice(0, 12).toUpperCase()}.` : name.toUpperCase();
}
