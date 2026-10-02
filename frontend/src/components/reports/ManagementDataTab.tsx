// Codigo TypeScript/JavaScript

// Vista ejecutiva (PDF / Excel )

import { useMemo, useState } from "react";
import { AlertTriangle, Download, FileText, Sheet } from "lucide-react";
import { jsPDF } from "jspdf";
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

const REPORT_CATEGORIES = ["Establecimiento", "Producto", "Regulatorio"] as const;

export type Props = {
  rows: ManagementRiskRow[];
  plants: ExecutivePlantRiskPoint[];
  kpis: KpiResponse;
  activeFilterLabels: string[];
};

type ExportKind = "pdf" | "excel" | null;
type PdfRgb = [number, number, number];
type PdfBox = { left: number; right: number; top: number; bottom: number };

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
  red: [220, 38, 38],
  gray: [107, 114, 128],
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
export function ExecutiveExportPanel({ rows, plants, kpis, activeFilterLabels }: Props) {
  const [exporting, setExporting] = useState<ExportKind>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const regulatoryUnavailable = useMemo(() => hasRegulatoryFallback(plants), [plants]);
  const cutLabel = useMemo(() => buildCutLabel(rows, plants), [plants, rows]);

  function runExport(kind: Exclude<ExportKind, null>) {
    setExportError(null);
    setExporting(kind);
    window.setTimeout(() => {
      try {
        if (kind === "pdf") exportToPdf(rows, plants, kpis, activeFilterLabels, regulatoryUnavailable, cutLabel);
        if (kind === "excel") exportToExcel(rows, plants, kpis, activeFilterLabels, regulatoryUnavailable, cutLabel);
      } catch (error) {
        setExportError(error instanceof Error ? error.message : "No fue posible generar el archivo.");
      } finally {
        setExporting(null);
      }
    }, 25);
  }

  return (
    <div style={{ marginBottom: "24px" }}>
      <div className="panel management-report-hero">
        <div>
          <p className="eyebrow">Paquete ejecutivo</p>
          <h2>Reporte y datos</h2>
          <p>
            El PDF resume el estado del corte por planta y categoría. El Excel contiene el detalle de
            riesgos por planta, categoría y fuente.
          </p>
        </div>
        <div className="report-export-actions">
          <button
            className="primary-button"
            disabled={exporting !== null}
            onClick={() => runExport("pdf")}
            type="button"
          >
            <FileText size={16} />
            {exporting === "pdf" ? "Generando PDF..." : "Descargar PDF ejecutivo"}
          </button>
          <button
            className="secondary-button"
            disabled={exporting !== null}
            onClick={() => runExport("excel")}
            type="button"
          >
            <Sheet size={16} />
            {exporting === "excel" ? "Generando Excel..." : "Descargar Excel detallado"}
          </button>
        </div>
      </div>
      {exportError && <div className="error-banner">{exportError}</div>}
    </div>
  );
}

export function ManagementDataTab({ rows, plants, kpis, activeFilterLabels }: Props) {
  const [exporting, setExporting] = useState<ExportKind>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const topPlants = useMemo(() => rankPlantsForReport(plants).slice(0, 5), [plants]);
  const regulatoryUnavailable = useMemo(() => hasRegulatoryFallback(plants), [plants]);
  const cutLabel = useMemo(() => buildCutLabel(rows, plants), [plants, rows]);

  function runExport(kind: Exclude<ExportKind, null>) {
    setExportError(null);
    setExporting(kind);
    window.setTimeout(() => {
      try {
        if (kind === "pdf") exportToPdf(rows, plants, kpis, activeFilterLabels, regulatoryUnavailable, cutLabel);
        if (kind === "excel") exportToExcel(rows, plants, kpis, activeFilterLabels, regulatoryUnavailable, cutLabel);
      } catch (error) {
        setExportError(error instanceof Error ? error.message : "No fue posible generar el archivo.");
      } finally {
        setExporting(null);
      }
    }, 25);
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
        <div className="report-export-actions">
          <button
            className="secondary-button"
            disabled={exporting !== null}
            onClick={() => runExport("excel")}
            type="button"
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
  cutLabel: string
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

// -- Funcion que recibe la informacion --
// rows: Lista de registros o filas con datos de gestión de riesgo.
//plants: Lista de plantas con sus métricas y puntos de riesgo.
//kpis: Objeto con indicadores clave de rendimiento (KPIs).
//activeFilterLabels: Textos que describen los filtros aplicados al generar el reporte (para mostrarlos como contexto).
//regulatoryUnavailable: Bandera booleana que indica si la información regulatoria está disponible o no.
//cutLabel: Etiqueta que indica el corte de información (fecha, periodo o corte temporal).

function exportToPdf(
  rows: ManagementRiskRow[],       
  plants: ExecutivePlantRiskPoint[],
  kpis: KpiResponse,
  activeFilterLabels: string[],
  regulatoryUnavailable: boolean,
  cutLabel: string
) {

  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "letter" });  // configuracionn de la hoja 
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 36;
  const usableWidth = pageWidth - margin * 2;
  let pageNumber = 1;
  let y = paintReportPage(doc, pageWidth, pageHeight, margin, pageNumber);
  //const generatedAt = new Date().toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short" });
  const rankedPlants = rankPlantsForReport(plants);
  const topPlants = rankedPlants.slice(0, 10);

  // * POR EL MOMENTO NO SE NECESITA EN EL REPORTE *
  //const priorityPlants = rankedPlants.filter((plant) => isPriorityState(plant.calculatedState) || plant.focusOn).slice(0, 14);

  function addPage() {
    doc.addPage();
    pageNumber += 1;
    y = paintReportPage(doc, pageWidth, pageHeight, margin, pageNumber);
  }

  function ensureSpace(height: number) {
    if (y + height <= pageHeight - 46) return;
    addPage();
  }

  // === PÁGINA 1: MAPA EJECUTIVO ===

  // Titulo del reporte ---------------------------------------------------------------------------
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(...PDF_COLORS.blue);
  doc.text("MAPA EJECUTIVO DE RIESGOS POR PLANTAS", pageWidth / 2, y, { align: "center" });
  //------------------------------------------------------------------------------------------------

  // Espacio entre el titulo y la descripción 
  y += 26;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(...PDF_COLORS.secondary);
  doc.text("Panorama visual de riesgos por establecimiento, producto y regulatorio", margin, y);
  y += 13;



  const mapHeight = 440;
  const mapWidth = usableWidth; 

  // --------------------SE CREA EL MAPA ---------------------------------------------------------------------------
  drawExecutiveMap(doc, plants, margin, y, mapWidth, mapHeight);
  y += mapHeight + 10;
  // ----------------------------FIN SE CREA EL MAPA--------------------------------------------------------------------------

  // === PÁGINA 2: RANKING DE PLANTAS ===

  // ------------------- TABLA DE RANKING POR PLANTA -----------------------------------------------------------
  addPage();
  y = drawSectionTitle(doc, "Ranking de plantas que requieren atención", y, margin);
  if (!topPlants.length) {
    y = drawReportCallout(doc, "Sin registros", "No hay datos para los filtros aplicados.", margin, y, usableWidth);
  } else {
    const priorityWidths = [24, 76, 76, 138, 160, 126, 120];
    const headerCells = ["#", "Planta", "Estado global", "Establecimiento", "Producto", "Regulatorio"];
    const prepHeader = preparePdfCells(doc, headerCells, priorityWidths, { header: true });
    const headerRh = calculatePdfRowHeight(prepHeader, { header: true });
    
    y = drawPdfReportRow(doc, prepHeader, headerRh, priorityWidths, margin, y, { header: true });
    
    topPlants.forEach((plant, index) => {
      const rowCells = [
        String(index + 1),
        plant.plantName,
        { text: executiveStateLabel(plant.calculatedState), dot: stateColor(plant.calculatedState) },
        categorySummaryForPdf(plant, "Establecimiento", Infinity),
        categorySummaryForPdf(plant, "Producto", Infinity),
        categorySummaryForPdf(plant, "Regulatorio", Infinity),
      ];

      const prepCells = preparePdfCells(doc, rowCells, priorityWidths, { header: false });
      const rh = calculatePdfRowHeight(prepCells, { header: false });

      // If this row would exceed the page height, add a new page and redraw header
      // 595.28 is standard A4 height, pageHeight is not explicitly in this scope, but 595.28 - margin (32) is ~560
      if (y + rh > 595.28 - 40) {
        addPage();
        y = drawSectionTitle(doc, "Ranking de plantas que requieren atención (cont.)", y, margin);
        y = drawPdfReportRow(doc, prepHeader, headerRh, priorityWidths, margin, y, { header: true });
      }

      y = drawPdfReportRow(doc, prepCells, rh, priorityWidths, margin, y, { alternate: index % 2 === 1 });
    });
  }

  // ---------------------------FIN TABLA DE RANKING POR PLANTA -----------------------------------------------------------------

  // ❌ --------------  POR EL MOMENTO NO SE NECESITA EN EL REPORTE --------------------------------------------------

  // ensureSpace(82);
  // y += 12;
  // y = drawSectionTitle(doc, "Lectura de prioridad del corte", y, margin);
  // const attentionText = priorityPlants.length
  //   ? priorityPlants.map((plant) => `${plant.plantName}: ${executiveStateLabel(plant.calculatedState)}`).join(" | ")
  //   : "No se identifican plantas con riesgo nuevo o estado rojo en el corte filtrado.";
  // y = drawReportCallout(doc, "Plantas con mayor criticidad", attentionText, margin, y, usableWidth, { compact: true });

  // addPage();
  // y = drawSectionTitle(doc, "Detalle resumido por planta", y, margin);
  // [...plants]
  //   .sort((a, b) => (b.displayOrder ?? 999) - (a.displayOrder ?? 999))
  //   .forEach((plant) => {
  //     ensureSpace(174);
  //     y = drawPlantDetailBlock(doc, plant, margin, y, usableWidth);
  //     y += 10;
  //   });

  // ----------------- FIN  POR EL MOMENTO NO SE NECESITA EN EL REPORTE -------------------------------------------------------


  //doc.save(`reporte-ejecutivo-riesgos-${fileDate()}.pdf`);
  window.open(doc.output("bloburl"), "pdf_preview");
}

//................................ FIN CREACION DE REPORTE PDF ..................................................................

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
  doc.text("Uso interno", margin, pageHeight - 17);
  doc.text(`Página ${pageNumber}`, pageWidth - margin, pageHeight - 17, { align: "right" });

  return 36; 
}

// Función que dubuja el mapa --------------------------------------------------------------------------------------------------------------------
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
