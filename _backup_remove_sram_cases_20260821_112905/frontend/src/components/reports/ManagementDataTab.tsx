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

type Props = {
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
  actionSuggestion: string;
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

export function ManagementDataTab({ rows, plants, kpis, activeFilterLabels }: Props) {
  const [exporting, setExporting] = useState<ExportKind>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const topRows = useMemo(() => [...rows].sort((a, b) => b.attentionLevel - a.attentionLevel).slice(0, 5), [rows]);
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
    <section className="management-report-view">
      <div className="panel management-report-hero">
        <div>
          <p className="eyebrow">Paquete ejecutivo</p>
          <h2>Reporte y datos</h2>
          <p>
            El PDF está diseñado para revisión directiva. El Excel contiene el detalle para análisis y
            seguimiento con los mismos filtros globales del dashboard.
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
          <ReportKpi label="Regulatorio" value={regulatoryUnavailable ? "Pendiente" : "Disponible"} tone={regulatoryUnavailable ? "warning" : "success"} />
        </div>
        {regulatoryUnavailable && (
          <div className="report-source-warning">
            <AlertTriangle size={16} />
            <span>
              La fuente regulatoria está temporalmente no disponible. El reporte mostrará Establecimiento y
              Producto con datos reales; Regulatorio aparecerá como fuente temporalmente no disponible.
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
          {topRows.length ? (
            topRows.map((row, index) => (
              <article key={row.id}>
                <span>{index + 1}</span>
                <div>
                  <strong>{row.plantName}</strong>
                  <p>
                    {executiveStateLabel(row.state)} - {row.mainRiskName || "Sin riesgo principal"} - {executiveActionForRow(row)}
                  </p>
                </div>
                <em>{round(row.attentionLevel)}</em>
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
      "Corte",
      "Unidad de negocio",
      "Unidad operativa",
      "Planta / entidad",
      "Estado global",
      "Riesgo máximo",
      "Tiene riesgo nuevo",
      "Tiene atención prioritaria",
      "Total riesgos",
      "Total Críticos",
      "Total mayores",
      "Total menores",
      "Regulatorio disponible",
      "Comentario ejecutivo",
    ], plants.map((plant) => [
      cutLabel,
      safe(plant.unidadNegocio),
      safe(plant.unidadOperativa),
      safe(plant.entidadOperativaNombre || plant.plantName),
      executiveStateLabel(plant.calculatedState),
      dominantRiskLevel(plant),
      yesNo(Boolean(plant.focusOn || plant.focusState === "on")),
      yesNo(isPriorityState(plant.calculatedState)),
      numberOrZero(plant.totalRiesgos),
      numberOrZero(plant.riesgosCriticos ?? plant.activeCriticalRiskCount),
      numberOrZero(plant.riesgosMayores ?? plant.activeMajorRiskCount),
      numberOrZero(categoryTotal(plant, "minorRisks")),
      regulatoryUnavailable ? "No - fuente temporalmente no disponible" : "Sí",
      executiveCommentForPlant(plant, regulatoryUnavailable),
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
      "Acción sugerida",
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
      executiveActionForDriver(row),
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
      "Acción sugerida",
    ], establishmentRows.map((row) => [
      row.plantName,
      row.riskLevel,
      row.riskName,
      row.projectName,
      row.projectType,
      row.startDate,
      row.stateLabel,
      executiveActionForDriver(row),
    ])),
    buildSheet("Producto", [
      "Planta",
      "Nivel de riesgo",
      "Riesgo",
      "Proyecto",
      "Producto / familia si existe",
      "Fecha inicio",
      "Estado",
      "Acción sugerida",
    ], productRows.map((row) => [
      row.plantName,
      row.riskLevel,
      row.riskName,
      row.projectName,
      row.productName,
      row.startDate,
      row.stateLabel,
      executiveActionForDriver(row),
    ])),
    buildSheet(
      "Regulatorio",
      regulatoryUnavailable
        ? ["Mensaje", "Detalle"]
        : ["Planta", "Nivel de riesgo", "Riesgo regulatorio", "Trámite / licencia / registro", "Estado", "Fecha relevante", "Acción sugerida"],
      regulatoryUnavailable
        ? [
            ["Fuente regulatoria temporalmente no disponible", "Pendiente de permisos de consulta"],
            ["Datos disponibles", "Establecimiento y Producto provienen de BigQuery real"],
            ["Nota de interpretación", "Regulatorio no debe interpretarse como sin riesgo"],
          ]
        : regulatoryRows.map((row) => [
            row.plantName,
            row.riskLevel,
            row.riskName,
            row.projectName,
            row.stateLabel,
            row.startDate,
            executiveActionForDriver(row),
          ])
    ),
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
      ["Anillo 2", "Regulatorio", "Riesgos de trámites, registros o fuente regulatoria", "BigQuery / fallback", "Fuente temporalmente no disponible"],
      ["Trámite regulatorio", "Información de licencia, registro o gestión regulatoria cuando la fuente esté disponible", "Se reporta como fuente temporalmente no disponible si hay fallback", "BigQuery / fallback", "Pendiente de permisos"],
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

function exportToPdf(
  rows: ManagementRiskRow[],
  plants: ExecutivePlantRiskPoint[],
  kpis: KpiResponse,
  activeFilterLabels: string[],
  regulatoryUnavailable: boolean,
  cutLabel: string
) {
  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "letter" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 36;
  const usableWidth = pageWidth - margin * 2;
  let pageNumber = 1;
  let y = paintReportPage(doc, pageWidth, pageHeight, margin, pageNumber);
  const generatedAt = new Date().toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short" });
  const rankedRows = [...rows].sort((a, b) => b.attentionLevel - a.attentionLevel);
  const topRows = rankedRows.slice(0, 10);
  const priorityPlants = plants.filter((plant) => isPriorityState(plant.calculatedState) || plant.focusOn).slice(0, 14);

  function addPage() {
    doc.addPage();
    pageNumber += 1;
    y = paintReportPage(doc, pageWidth, pageHeight, margin, pageNumber);
  }

  function ensureSpace(height: number) {
    if (y + height <= pageHeight - 46) return;
    addPage();
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(...PDF_COLORS.blue);
  doc.text("Mapa ejecutivo de riesgos por planta", margin, y);
  y += 15;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(...PDF_COLORS.secondary);
  doc.text("Panorama visual de riesgos por establecimiento, producto y regulatorio", margin, y);
  y += 13;
  doc.setFontSize(8.5);
  doc.text(`Generado: ${generatedAt} | Corte: ${cutLabel} | ${plants.length} entidades | ${DATA_MODE_LABEL}`, margin, y);
  y += 14;

  const filters = activeFilterLabels.length
    ? activeFilterLabels.join(" | ")
    : "Corte actual visible, sin filtros adicionales.";
  y = drawReportCallout(doc, "Filtros aplicados", filters, margin, y, usableWidth, { compact: true });
  y += 8;

  if (regulatoryUnavailable) {
    y = drawReportBanner(
      doc,
      "Fuente regulatoria temporalmente no disponible. No debe interpretarse como ausencia de riesgo regulatorio.",
      margin,
      y,
      usableWidth
    );
    y += 10;
  }

  const kpiItems = [
    { label: "Entidades", value: plants.length, color: PDF_COLORS.blue },
    { label: "Críticos", value: kpis.riesgos_criticos, color: PDF_COLORS.red },
    { label: "Fuera de plan", value: kpis.riesgos_criticos_fuera_de_plan, color: PDF_COLORS.yellow },
    { label: "Riesgos nuevos", value: kpis.focos_regulatorios_activos, color: PDF_COLORS.red },
    { label: "Avance promedio", value: formatPercent(kpis.avance_promedio), color: PDF_COLORS.green },
    { label: "Regulatorio", value: regulatoryUnavailable ? "Pendiente" : "Disponible", color: regulatoryUnavailable ? PDF_COLORS.yellow : PDF_COLORS.green },
  ];
  const cardGap = 10;
  const cardWidth = (usableWidth - cardGap * (kpiItems.length - 1)) / kpiItems.length;
  kpiItems.forEach((item, index) => drawLightKpiCard(doc, item, margin + index * (cardWidth + cardGap), y, cardWidth, 46));
  y += 58;

  const mapHeight = 224;
  const mapWidth = usableWidth * 0.68;
  const mapGap = 14;
  drawExecutiveMap(doc, plants, margin, y, mapWidth, mapHeight);
  drawExecutiveReading(doc, rankedRows, regulatoryUnavailable, margin + mapWidth + mapGap, y, usableWidth - mapWidth - mapGap, mapHeight);
  y += mapHeight + 10;

  drawLegend(doc, margin, y, usableWidth);
  y += 34;

  addPage();
  y = drawSectionTitle(doc, "Ranking de plantas que requieren atención", y, margin);
  if (!topRows.length) {
    y = drawReportCallout(doc, "Sin registros", "No hay datos para los filtros aplicados.", margin, y, usableWidth);
  } else {
    const priorityWidths = [24, 90, 72, 86, 188, 200, 64];
    y = drawPdfReportRow(
      doc,
      ["#", "Planta", "Estado", "Dominio", "Driver principal", "Acción ejecutiva", "Nivel"],
      priorityWidths,
      margin,
      y,
      { header: true }
    );
    topRows.forEach((row, index) => {
      ensureSpace(56);
      y = drawPdfReportRow(
        doc,
        [
          String(index + 1),
          row.plantName,
          { text: executiveStateLabel(row.state), dot: stateColor(row.state) },
          classifyArea(row),
          cleanSentence(`${row.mainRiskName || "Sin riesgo principal"}${row.productContext ? ` | Producto: ${row.productContext}` : ""}`),
          executiveActionForRow(row),
          String(round(row.attentionLevel)),
        ],
        priorityWidths,
        margin,
        y,
        { alternate: index % 2 === 1 }
      );
    });
  }

  ensureSpace(82);
  y += 12;
  y = drawSectionTitle(doc, "Lectura de prioridad del corte", y, margin);
  const attentionText = priorityPlants.length
    ? priorityPlants.map((plant) => `${plant.plantName}: ${executiveStateLabel(plant.calculatedState)}`).join(" | ")
    : "No se identifican plantas con riesgo nuevo o atención prioritaria en el corte filtrado.";
  y = drawReportCallout(doc, "Plantas con atención prioritaria", attentionText, margin, y, usableWidth, { compact: true });

  addPage();
  y = drawSectionTitle(doc, "Detalle resumido por planta", y, margin);
  [...plants]
    .sort((a, b) => (b.displayOrder ?? 999) - (a.displayOrder ?? 999))
    .forEach((plant) => {
      ensureSpace(154);
      y = drawPlantDetailBlock(doc, plant, margin, y, usableWidth, regulatoryUnavailable);
      y += 10;
    });

  //doc.save(`reporte-ejecutivo-riesgos-${fileDate()}.pdf`);
  window.open(doc.output("bloburl"), "_blank");                    
}

function paintReportPage(doc: jsPDF, pageWidth: number, pageHeight: number, margin: number, pageNumber: number) {
  doc.setFillColor(...PDF_COLORS.white);
  doc.rect(0, 0, pageWidth, pageHeight, "F");
  doc.setDrawColor(...PDF_COLORS.border);
  doc.setLineWidth(0.7);
  doc.line(margin, 66, pageWidth - margin, 66);
  doc.line(margin, pageHeight - 34, pageWidth - margin, pageHeight - 34);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(...PDF_COLORS.blue);
  doc.text("Monitor de Riesgos en Plantas", margin, 32);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...PDF_COLORS.secondary);
  doc.text("Reporte ejecutivo imprimible", margin, 47);
  doc.text("Uso interno", margin, pageHeight - 17);
  doc.text(`Página ${pageNumber}`, pageWidth - margin, pageHeight - 17, { align: "right" });

  return 82;
}

function drawExecutiveMap(doc: jsPDF, plants: ExecutivePlantRiskPoint[], x: number, y: number, width: number, height: number) {
  doc.setFillColor(...PDF_COLORS.soft);
  doc.setDrawColor(...PDF_COLORS.border);
  doc.roundedRect(x, y, width, height, 8, 8, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...PDF_COLORS.blue);
  doc.text("Mapa ejecutivo por planta", x + 14, y + 18);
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
    const radius = clamp((Number(plant.bubbleSize ?? plant.revenueSize ?? 28) / 5), 5, 15);
    const categories = categoryMap(plant);
    const establishment = categories.get("establecimiento")?.state ?? plant.calculatedState;
    const product = categories.get("producto")?.state ?? "gray";
    const regulatory = categories.get("regulatorio")?.state ?? "gray";

    if (plant.focusOn || isPriorityState(plant.calculatedState)) {
      doc.setDrawColor(...stateColor(plant.calculatedState));
      doc.setLineWidth(1.2);
      doc.circle(px, py, radius + 7, "S");
    }

    doc.setFillColor(...stateColor(establishment));
    doc.setDrawColor(255, 255, 255);
    doc.setLineWidth(0.9);
    doc.circle(px, py, radius, "FD");
    doc.setDrawColor(...stateColor(product));
    doc.circle(px, py, radius + 3, "S");
    doc.setDrawColor(...stateColor(regulatory));
    doc.circle(px, py, radius + 6, "S");

    if (topLabels.has(plant.plantId)) {
      drawMapLabel(doc, shortPlantName(plant.plantName), px, py, radius, labelBoxes, plot);
    }
  });
}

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
  doc.setFontSize(5.3);
  doc.setTextColor(...PDF_COLORS.text);

  const lines = doc.splitTextToSize(label, 34).slice(0, 2);
  const labelWidth = Math.min(34, Math.max(...lines.map((line: string) => doc.getTextWidth(line))) + 4);
  const labelHeight = lines.length * 6;
  const candidates = [
    { x: px, y: py + radius + 10 },
    { x: px, y: py - radius - labelHeight - 6 },
    { x: px - radius - 18, y: py + 2 },
    { x: px + radius + 18, y: py + 2 },
    { x: px, y: py + radius + 20 },
  ];

  const chosen = candidates.find((candidate) => {
    const box = labelBox(candidate.x, candidate.y, labelWidth, labelHeight);
    return boxInsidePlot(box, plot) && !labelBoxes.some((existing) => boxesOverlap(existing, box));
  }) ?? candidates[0];
  const box = labelBox(chosen.x, chosen.y, labelWidth, labelHeight);
  labelBoxes.push(box);
  doc.text(lines, chosen.x, chosen.y, { align: "center", maxWidth: 34 });
}

function labelBox(x: number, y: number, width: number, height: number): PdfBox {
  return {
    left: x - width / 2,
    right: x + width / 2,
    top: y - 5,
    bottom: y + height,
  };
}

function boxesOverlap(a: PdfBox, b: PdfBox) {
  return !(a.right < b.left || a.left > b.right || a.bottom < b.top || a.top > b.bottom);
}

function boxInsidePlot(box: PdfBox, plot: { x: number; y: number; w: number; h: number }) {
  return box.left >= plot.x - 8 && box.right <= plot.x + plot.w + 8 && box.top >= plot.y - 4 && box.bottom <= plot.y + plot.h + 16;
}

function drawExecutiveReading(
  doc: jsPDF,
  rankedRows: ManagementRiskRow[],
  regulatoryUnavailable: boolean,
  x: number,
  y: number,
  width: number,
  height: number
) {
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...PDF_COLORS.border);
  doc.roundedRect(x, y, width, height, 8, 8, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...PDF_COLORS.blue);
  doc.text("Lectura ejecutiva automática", x + 12, y + 18);

  const leader = rankedRows[0];
  const lines = [
    `1. Mayor atención: ${leader?.plantName ?? "No disponible"}.`,
    `2. Principal causa: ${leader?.mainRiskName ?? "No disponible"}.`,
    `3. Acción: ${leader ? executiveActionForRow(leader) : "No disponible"}`,
    regulatoryUnavailable
      ? "4. Regulatorio: fuente temporalmente no disponible."
      : "4. Regulatorio: disponible en el corte.",
  ];
  let cursor = y + 38;
  lines.forEach((line) => {
    cursor = addWrappedText(doc, line, x + 12, cursor, width - 24, 8, PDF_COLORS.text);
    cursor += 6;
  });
}

function drawLegend(doc: jsPDF, x: number, y: number, width: number) {
  const items = [
    ["Rojo", "Atención inmediata / Crítico", PDF_COLORS.red],
    ["Amarillo", "Seguimiento prioritario / Mayor", PDF_COLORS.yellow],
    ["Verde", "Bajo control / Menor", PDF_COLORS.green],
    ["Gris", "Sin dato o fuente temporalmente no disponible", PDF_COLORS.gray],
    ["Halo", "Riesgo nuevo o atención prioritaria", PDF_COLORS.blue],
  ] as const;
  const itemWidth = width / items.length;
  items.forEach(([label, text, color], index) => {
    const itemX = x + itemWidth * index;
    doc.setFillColor(...color);
    doc.circle(itemX + 6, y + 5, 4, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.setTextColor(...PDF_COLORS.text);
    doc.text(label, itemX + 14, y + 7);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.5);
    doc.setTextColor(...PDF_COLORS.secondary);
    doc.text(doc.splitTextToSize(text, itemWidth - 18), itemX + 14, y + 18);
  });
}

function addWrappedText(
  doc: jsPDF,
  text: string,
  x: number,
  y: number,
  width: number,
  lineHeight: number,
  color: PdfRgb
) {
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...color);
  const lines = doc.splitTextToSize(text, width);
  doc.text(lines, x, y);
  return y + lines.length * lineHeight;
}

function drawPlantDetailBlock(
  doc: jsPDF,
  plant: ExecutivePlantRiskPoint,
  x: number,
  y: number,
  width: number,
  regulatoryUnavailable: boolean
) {
  const blockHeight = 142;
  doc.setFillColor(...PDF_COLORS.white);
  doc.setDrawColor(...PDF_COLORS.border);
  doc.roundedRect(x, y, width, blockHeight, 8, 8, "FD");
  doc.setFillColor(...stateColor(plant.calculatedState));
  doc.rect(x, y, 5, blockHeight, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(...PDF_COLORS.text);
  doc.text(plant.plantName, x + 14, y + 18);
  drawStateBadge(doc, executiveStateLabel(plant.calculatedState), stateColor(plant.calculatedState), x + width - 116, y + 8, 100);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...PDF_COLORS.secondary);
  doc.text(`Marco sanitario: ${plant.marcoSanitario} | Complejidad: ${plant.complexityBand} | Margen: ${formatMoney(plant.monthlyMargin)}`, x + 14, y + 33);

  const categories = ["Establecimiento", "Producto", "Regulatorio"];
  const colGap = 10;
  const colWidth = (width - 28 - colGap * 2) / 3;
  categories.forEach((category, index) => {
    const categoryData = categoryMap(plant).get(normalize(category));
    const categoryX = x + 14 + index * (colWidth + colGap);
    const pending = category === "Regulatorio" && regulatoryUnavailable;
    const cardY = y + 46;
    doc.setFillColor(...PDF_COLORS.soft);
    doc.setDrawColor(...PDF_COLORS.border);
    doc.roundedRect(categoryX, cardY, colWidth, 50, 6, 6, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(...PDF_COLORS.text);
    doc.text(category, categoryX + 8, cardY + 13);
    doc.setFillColor(...stateColor(categoryData?.state ?? "gray"));
    doc.circle(categoryX + colWidth - 10, cardY + 10, 4, "F");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.setTextColor(...PDF_COLORS.text);
    const body = pending
      ? "Fuente regulatoria temporalmente no disponible"
      : `${categoryData?.stateLabel ?? "Sin dato"} | Riesgos: ${categoryData?.totalRisks ?? 0} | Críticos: ${categoryData?.criticalRisks ?? 0}`;
    doc.text(doc.splitTextToSize(body, colWidth - 16).slice(0, 3), categoryX + 8, cardY + 28);
  });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(...PDF_COLORS.blue);
  doc.text("Acción ejecutiva sugerida", x + 14, y + 113);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...PDF_COLORS.text);
  doc.text(doc.splitTextToSize(executiveActionForPlant(plant, regulatoryUnavailable), width - 180).slice(0, 2), x + 116, y + 113);
  return y + blockHeight;
}

function drawSectionTitle(doc: jsPDF, title: string, y: number, margin: number) {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(...PDF_COLORS.blue);
  doc.text(title, margin, y);
  return y + 16;
}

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

function drawReportBanner(doc: jsPDF, text: string, x: number, y: number, width: number) {
  const lines = doc.splitTextToSize(text, width - 36);
  const height = Math.max(28, 18 + lines.length * 9);
  doc.setFillColor(255, 251, 235);
  doc.setDrawColor(217, 119, 6);
  doc.roundedRect(x, y, width, height, 6, 6, "FD");
  doc.setFillColor(...PDF_COLORS.yellow);
  doc.circle(x + 13, y + 14, 4, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...PDF_COLORS.text);
  doc.text(lines, x + 26, y + 13);
  return y + height;
}

function drawStateBadge(doc: jsPDF, label: string, color: PdfRgb, x: number, y: number, width: number) {
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...color);
  doc.roundedRect(x, y, width, 18, 9, 9, "FD");
  doc.setFillColor(...color);
  doc.circle(x + 10, y + 9, 3.5, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  doc.setTextColor(...PDF_COLORS.text);
  doc.text(label, x + 18, y + 12, { maxWidth: width - 22 });
}

function drawLightKpiCard(
  doc: jsPDF,
  item: { label: string; value: string | number; color: PdfRgb },
  x: number,
  y: number,
  width: number,
  height: number
) {
  doc.setFillColor(...PDF_COLORS.white);
  doc.setDrawColor(...PDF_COLORS.border);
  doc.roundedRect(x, y, width, height, 6, 6, "FD");
  doc.setFillColor(...item.color);
  doc.rect(x, y, 4, height, "F");
  doc.setTextColor(...PDF_COLORS.secondary);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  doc.text(item.label.toUpperCase(), x + 10, y + 15, { maxWidth: width - 16 });
  doc.setTextColor(...PDF_COLORS.text);
  doc.setFontSize(14);
  doc.text(String(item.value), x + 10, y + 38, { maxWidth: width - 14 });
}

type PdfCell = string | { text: string; dot?: PdfRgb };

function drawPdfReportRow(
  doc: jsPDF,
  cells: PdfCell[],
  widths: number[],
  x: number,
  y: number,
  options: { header?: boolean; alternate?: boolean } = {}
) {
  const fontSize = options.header ? 7.5 : 7;
  const maxLines = options.header ? 1 : 3;
  const padding = 6;
  const preparedCells = cells.map((cell, index) => {
    const text = typeof cell === "string" ? cell : cell.text;
    const textWidth = widths[index] - padding * 2 - (typeof cell !== "string" && cell.dot ? 12 : 0);
    return {
      cell,
      lines: doc.splitTextToSize(String(text), textWidth).slice(0, maxLines),
    };
  });
  const lineHeight = fontSize + 3;
  const rowHeight = Math.max(
    options.header ? 22 : 34,
    Math.max(...preparedCells.map((cell) => cell.lines.length)) * lineHeight + padding * 2
  );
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
      actionSuggestion: safe(plant.accionSugerida),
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
      actionSuggestion: cleanSentence(category.pendingMessage || safe(category.actionSuggestion)),
      source: category.pendingSource ? "Fuente temporalmente no disponible" : "BigQuery real",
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
    actionSuggestion: cleanSentence(safe(category.actionSuggestion)),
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
    actionSuggestion: cleanSentence(safe(category.actionSuggestion)),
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
  if (header.includes("Riesgo") || header.includes("Comentario") || header.includes("Accion") || header.includes("Acción")) return 220;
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

function classifyArea(row: ManagementRiskRow) {
  const text = normalize(`${row.mainRiskName ?? ""} ${row.riskType ?? ""} ${row.productContext ?? ""}`);
  if (text.includes("producto") || row.productContext) return "Producto";
  if (text.includes("registro") || text.includes("licencia") || text.includes("cofepris")) return "Regulatorio";
  return "Establecimiento";
}

function executiveActionForRow(row: ManagementRiskRow) {
  const state = normalizeState(row.state);
  const area = classifyArea(row);
  if (row.focusOn) return "Confirmar seguimiento del riesgo nuevo.";
  if (state === "red" || state === "red_on") {
    if (area === "Producto") return "Revisar plan de mitigación de producto.";
    if (area === "Regulatorio") return "Confirmar estatus regulatorio y responsable de seguimiento.";
    return "Escalar revisión con responsable del plan.";
  }
  if (state === "yellow" || state === "yellow_on") return "Mantener seguimiento prioritario.";
  if (state === "green") return "Mantener monitoreo.";
  return cleanSentence(row.suggestedAction || "Validar disponibilidad de datos para el corte.");
}

function executiveActionForDriver(row: ReportRiskDriverRow) {
  const state = normalize(row.stateLabel);
  const category = normalize(row.category);
  if (row.isNewRisk) return "Confirmar seguimiento del riesgo nuevo.";
  if (state.includes("rojo")) {
    if (category.includes("producto")) return "Revisar plan de mitigación de producto.";
    if (category.includes("regulatorio")) return "Confirmar fuente regulatoria cuando se restablezca el permiso.";
    return "Validar remediación de establecimiento.";
  }
  if (state.includes("amarillo")) return "Mantener seguimiento prioritario.";
  if (state.includes("verde")) return "Mantener monitoreo.";
  if (normalize(row.source).includes("temporalmente")) return "Confirmar fuente regulatoria cuando se restablezca el permiso.";
  return cleanSentence(row.actionSuggestion || "Validar disponibilidad de datos para el corte.");
}

function executiveActionForPlant(plant: ExecutivePlantRiskPoint, regulatoryUnavailable: boolean) {
  const state = normalizeState(plant.calculatedState);
  if (plant.focusOn || plant.focusState === "on") return "Confirmar seguimiento del riesgo nuevo.";
  if (normalizeState(plant.productState) === "red" || normalizeState(plant.productState) === "red_on") {
    return "Revisar plan de mitigación de producto.";
  }
  if (normalizeState(plant.establishmentState) === "red" || normalizeState(plant.establishmentState) === "red_on") {
    return "Validar remediación de establecimiento.";
  }
  if (regulatoryUnavailable) return "Confirmar fuente regulatoria cuando se restablezca el permiso.";
  if (state === "red" || state === "red_on") return "Escalar revisión con responsable del plan.";
  if (state === "yellow" || state === "yellow_on") return "Mantener seguimiento prioritario.";
  if (state === "green") return "Mantener monitoreo.";
  return cleanSentence(plant.accionSugerida || plant.actionSuggestion || "Validar disponibilidad de datos para el corte.");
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

function executiveCommentForPlant(plant: ExecutivePlantRiskPoint, regulatoryUnavailable: boolean) {
  const parts = [
    `${executiveStateLabel(plant.calculatedState)} por ${cleanSentence(plant.motivoColor || plant.reasonSummary || "motivo no disponible")}`,
    plant.focusOn ? "riesgo nuevo activo" : "sin riesgo nuevo activo",
    executiveActionForPlant(plant, regulatoryUnavailable),
  ];
  if (regulatoryUnavailable) parts.push("regulatorio temporalmente no disponible");
  return parts.join("; ");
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

function cleanSentence(value: string) {
  return polishSpanishCopy(value).replace(/\s+/g, " ").replace(/:{2,}/g, ":").replace(/\.{2,}/g, ".").trim();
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
