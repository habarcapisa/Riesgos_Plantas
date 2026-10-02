import { useEffect, useState } from "react";
import { getPlantRiskClass } from "../domain/riskRules";
import type { ExecutivePlantRiskPoint, PlantBubbleDetail, PlantProjectDetail, PlantRiskCategory, PlantRiskState } from "../types/risk";
import { formatCompactList } from "../utils/riskContext";

interface Props {
  plant: ExecutivePlantRiskPoint | null;
  detail?: PlantBubbleDetail | null;
  isLoading?: boolean;
  error?: string | null;
}

const INITIAL_VISIBLE_ROWS = 5;

export function PlantRiskDetailPanel({ plant, detail, isLoading = false, error = null }: Props) {
  const [showAllSram, setShowAllSram] = useState(false);

  useEffect(() => {
    setShowAllSram(false);
  }, [plant?.plantId]);

  if (!plant) {
    return (
      <aside className="plant-detail-panel empty">
        <span>Ficha ejecutiva</span>
        <strong>Selecciona una planta</strong>
        <p>El panel mostrará el motivo del riesgo, la acción sugerida y el contexto de seguimiento disponible.</p>
      </aside>
    );
  }

  const establishmentRisks = detail?.establishmentRisks ?? [];
  const productRisks = detail?.productRisks ?? [];
  const sramEvents = detail?.sramEvents ?? [];
  const sramRows = showAllSram ? sramEvents : sramEvents.slice(0, INITIAL_VISIBLE_ROWS);
  const projectSummary = detail?.projectsSummary;
  const newRiskSummary = detail?.newRiskSummary;
  const sramSummary = detail?.sramSummary;
  const totalNewRisks = newRiskSummary?.totalNewRisks ?? plant.totalRiesgosNuevos ?? 0;
  const criticalNewRisks = newRiskSummary?.criticalNewRisks ?? plant.totalRiesgosNuevosCriticos ?? 0;
  const majorNewRisks = newRiskSummary?.majorNewRisks ?? plant.totalRiesgosNuevosMayores ?? 0;
  const latestNewRiskDate = newRiskSummary?.latestNewRiskDate ?? plant.fechaUltimoRiesgoNuevo;
  const categorySource = detail?.riskCategories?.length ? detail.riskCategories : plant.riskCategories ?? [];
  const establishmentCategory = getCategory(categorySource, "Establecimiento") ?? fallbackCategory("Establecimiento", plant.calculatedState);
  const productCategory = getCategory(categorySource, "Producto") ?? fallbackCategory("Producto", "gray");
  const regulatoryCategory = getCategory(categorySource, "Regulatorio") ?? fallbackCategory("Regulatorio", "gray", true);
  const mainCategory = getMainCategory([establishmentCategory, productCategory, regulatoryCategory]);
  const sramValidas = sramSummary?.validSram ?? plant.totalSramValidas ?? 0;
  const executiveSummary = buildExecutiveSummary(plant, mainCategory, totalNewRisks, sramValidas);

  return (
    <aside className={`plant-detail-panel ${getPlantRiskClass(plant.calculatedState)}`}>
      <div className="plant-detail-header">
        <div>
          <span>Resumen ejecutivo</span>
          <strong>{plant.plantName}</strong>
          <small>{plant.unidadNegocio || "Unidad de negocio no disponible"}</small>
        </div>
        <em>{attentionLabel(plant.calculatedState)}</em>
      </div>

      <div className="executive-summary-box compact-executive-summary">
        <span className="section-kicker">Lectura del corte</span>
        <p>{executiveSummary}</p>
        <strong>Acción: {plant.accionSugerida || plant.actionSuggestion || "Revisar avance y ruta de mitigación."}</strong>
      </div>

      <details className="plant-detail-accordion compact-detail-accordion">
        <summary>Ver contexto del corte</summary>
        <div className="plant-detail-status-grid">
          <Metric label="Atención" value={plant.calculatedStateLabel} />
          <Metric label="Frente principal" value={mainCategory.classification} />
          <Metric label="Corte" value={plant.month || "Sin corte"} />
          <Metric label="Marco" value={plant.marcoSanitario} />
        </div>
      </details>

      {isLoading && <p className="detail-inline-status">Cargando detalle real...</p>}
      {error && <p className="detail-inline-status error">No fue posible cargar detalle de planta.</p>}

      <div className="plant-detail-metrics">
        <span>Margen {formatCurrency(detail?.margenMensual ?? plant.monthlyMargin)}</span>
        <span>{plant.activeCriticalRiskCount} críticos</span>
        <span>{plant.activeMajorRiskCount} mayores</span>
        <span>{totalNewRisks} nuevos</span>
        <span>{criticalNewRisks} nuevos críticos</span>
        <span>{projectSummary?.overdueProjects ?? plant.proyectosAtrasados ?? 0} atrasados</span>
        <span>{projectSummary?.projectsWithoutPlan ?? plant.proyectosSinProyecto ?? 0} sin ruta</span>
      </div>

      <CategoryRiskSection
        category={establishmentCategory}
        description="Estado del establecimiento y avance de mitigación del corte actual."
        emptyMessage="Sin riesgos relevantes de establecimiento en el corte actual."
        kind="establishment"
        projects={establishmentRisks}
        title="Riesgos de establecimiento"
      >
        <SramContextBlock
          plant={plant}
          rows={sramRows}
          sramEventsLength={sramEvents.length}
          sramSummary={sramSummary}
          showAllSram={showAllSram}
          toggleShowAllSram={() => setShowAllSram((current) => !current)}
        />
      </CategoryRiskSection>

      <CategoryRiskSection
        category={productCategory}
        description="Riesgos ligados a producto con información disponible en el corte."
        emptyMessage="Sin riesgos relevantes de producto en el corte actual."
        kind="product"
        projects={productRisks}
        title="Riesgos de producto"
      />

      <CategoryRiskSection
        category={regulatoryCategory}
        description={detail?.regulatoryRisksMessage || "Pendiente de fuente regulatoria."}
        emptyMessage="Pendiente de fuente regulatoria."
        kind="regulatory"
        projects={[]}
        title="Riesgos regulatorios"
      />

      <details className="plant-detail-accordion">
        <summary>Ver mitigación de planta</summary>
        <div className="plant-detail-summary-grid">
          <Metric label="Proyectos" value={projectSummary?.totalProjects ?? plant.totalProjects ?? plant.totalRiesgos ?? 0} />
          <Metric label="Completados" value={projectSummary?.completedProjects ?? plant.proyectosCompletados ?? 0} />
          <Metric label="En tiempo" value={projectSummary?.inTimeProjects ?? plant.proyectosEnTiempo ?? 0} />
          <Metric label="Avance" value={formatPercent(projectSummary?.avgRealProgress ?? plant.avanceReal)} />
          <Metric label="Plan" value={formatPercent(projectSummary?.avgExpectedProgress ?? plant.avancePlan)} />
          <Metric label="Dif. vs plan" value={formatPercent(projectSummary?.avgPlanDifference ?? plant.diferenciaVsPlan)} />
        </div>
      </details>

      <details className="plant-detail-accordion">
        <summary>Ver riesgos nuevos</summary>
        <div className="plant-detail-summary-grid">
          <Metric label="Total" value={totalNewRisks} />
          <Metric label="Críticos" value={criticalNewRisks} />
          <Metric label="Mayores" value={majorNewRisks} />
          <Metric label="Más reciente" value={formatDate(latestNewRiskDate)} />
        </div>
        {detail?.newRisks?.length ? (
          <div className="plant-detail-record-list">
            {detail.newRisks.slice(0, INITIAL_VISIBLE_ROWS).map((risk, index) => (
              <article key={`${plant.plantId}-new-risk-${risk.riskCode ?? index}`}>
                <div className="record-title-row">
                  <strong>{risk.riskCode || "Sin código"}</strong>
                  <span>{risk.riskLevel || "Sin criticidad"}</span>
                </div>
                <p>{risk.riskName || "Riesgo sin nombre disponible"}</p>
                <div className="record-meta-grid">
                  <span>Inicio {formatDate(risk.startDate)}</span>
                  <span>{risk.projectType || "Tipo no disponible"}</span>
                  <span>Avance {formatPercent(risk.realProgress)}</span>
                  <span>Plan {formatPercent(risk.expectedProgress)}</span>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="quiet-text">Sin riesgos nuevos reportados para esta planta.</p>
        )}
      </details>

      {detail?.dataNotes?.length ? (
        <details className="plant-detail-accordion">
          <summary>Ver notas de dato</summary>
          <ul className="plant-detail-notes">
            {detail.dataNotes.map((note) => (
              <li key={note}>{cleanExecutiveText(note)}</li>
            ))}
          </ul>
        </details>
      ) : null}
    </aside>
  );
}

function CategoryRiskSection({
  category,
  description,
  title,
  projects,
  emptyMessage,
  kind,
  children
}: {
  category: PlantRiskCategory;
  description: string;
  title: string;
  projects: PlantProjectDetail[];
  emptyMessage: string;
  kind: "establishment" | "product" | "regulatory";
  children?: React.ReactNode;
}) {
  return (
    <section className={`plant-detail-section category-section category-${kind}`}>
      <div className="section-heading-row">
        <div>
          <span className="section-kicker">{kind === "regulatory" ? "Fuente pendiente" : "Categoría"}</span>
          <h3>{title}</h3>
        </div>
        <span className={`category-pill ${kind}`}>{categoryAttentionLabel(category)}</span>
      </div>
      <p className="quiet-text">{cleanExecutiveText(description)}</p>
      <div className="category-summary-row">
        <span>{category.totalRisks ?? projects.length} riesgos</span>
        <span>{category.criticalRisks ?? 0} críticos</span>
        <span>{category.majorRisks ?? 0} mayores</span>
        <span>{category.totalNewRisks ?? 0} nuevos</span>
      </div>

      <details className="plant-detail-accordion">
        <summary>Ver riesgos relevantes</summary>
        {projects.length ? <ProjectList projects={projects} title={title} /> : <p className="quiet-text">{emptyMessage}</p>}
      </details>

      {children}
    </section>
  );
}

function ProjectList({ projects, title }: { projects: PlantProjectDetail[]; title: string }) {
  const [showAll, setShowAll] = useState(false);
  const visibleProjects = showAll ? projects : projects.slice(0, INITIAL_VISIBLE_ROWS);

  return (
    <>
      <div className="plant-detail-record-list">
        {visibleProjects.map((project, index) => (
          <article key={`${title}-${project.riskCode ?? index}`}>
            <div className="record-title-row">
              <strong>{project.riskCode || "Sin código"}</strong>
              <span>{project.riskLevel || "Sin criticidad"}</span>
            </div>
            <p>{project.riskName || "Riesgo sin nombre disponible"}</p>
            <div className="record-meta-grid">
              <span>{project.projectType || "Sin proyecto"}</span>
              <span>{project.status || "Estatus no disponible"}</span>
              <span>Avance {formatPercent(project.realProgress)}</span>
              <span>Plan {formatPercent(project.expectedProgress)}</span>
              <span>Dif. {formatPercent(project.planDifference)}</span>
              <span>{project.targetDate ? formatDate(project.targetDate) : "Fecha objetivo no disponible"}</span>
            </div>
            <small>Proyecto: {project.projectName || "Proyecto no disponible"}</small>
          </article>
        ))}
      </div>
      {projects.length > INITIAL_VISIBLE_ROWS && (
        <button className="detail-list-toggle" onClick={() => setShowAll((current) => !current)} type="button">
          {showAll ? "Ver menos" : `Ver ${projects.length - INITIAL_VISIBLE_ROWS} más`}
        </button>
      )}
    </>
  );
}

function SramContextBlock({
  plant,
  rows,
  sramEventsLength,
  sramSummary,
  showAllSram,
  toggleShowAllSram
}: {
  plant: ExecutivePlantRiskPoint;
  rows: NonNullable<PlantBubbleDetail["sramEvents"]>;
  sramEventsLength: number;
  sramSummary?: PlantBubbleDetail["sramSummary"];
  showAllSram: boolean;
  toggleShowAllSram: () => void;
}) {
  const total = sramSummary?.totalSram ?? plant.totalSram ?? 0;
  const valid = sramSummary?.validSram ?? plant.totalSramValidas ?? 0;

  return (
    <details className="plant-detail-accordion sram-context-section">
      <summary>Ver contexto SRAM</summary>
      <p className="quiet-text">Contexto de farmacovigilancia/calidad asociado al establecimiento.</p>
      <div className="plant-detail-summary-grid">
        <Metric label="Total SRAM" value={total} />
        <Metric label="Vigentes" value={valid} />
        <Metric label="Abiertas" value={sramSummary?.openSram ?? 0} />
        <Metric label="Última fecha" value={formatDate(sramSummary?.latestReportDate)} />
      </div>
      {sramSummary?.mainProducts?.length ? (
        <p className="quiet-text">Producto principal: {formatCompactList(sramSummary.mainProducts, 3)}</p>
      ) : null}
      {sramSummary?.mainInstitutions?.length ? (
        <p className="quiet-text">Institución o cliente: {formatCompactList(sramSummary.mainInstitutions, 3)}</p>
      ) : null}

      {rows.length ? (
        <div className="plant-detail-record-list">
          {rows.map((event) => (
            <article key={`${plant.plantId}-sram-${event.caseNumber}`}>
              <div className="record-title-row">
                <strong>{event.caseNumber}</strong>
                <span>{event.status || "Estatus no disponible"}</span>
              </div>
              <p>{event.productName || "Producto no disponible"}</p>
              <div className="record-meta-grid">
                <span>Lote: {event.lotNumber || "No disponible"}</span>
                <span>{event.institutionName || event.clientType || "Institución no disponible"}</span>
                <span>Reporte {formatDate(event.reportDate)}</span>
                <span>{event.severity || event.priority || "Severidad no disponible"}</span>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p className="quiet-text">{valid > 0 ? "Detalle SRAM pendiente de mapeo." : "Sin SRAM vigente atribuible."}</p>
      )}
      {sramEventsLength > INITIAL_VISIBLE_ROWS && (
        <button className="detail-list-toggle" onClick={toggleShowAllSram} type="button">
          {showAllSram ? "Ver menos" : `Ver ${sramEventsLength - INITIAL_VISIBLE_ROWS} más`}
        </button>
      )}
    </details>
  );
}

function getCategory(categories: NonNullable<PlantBubbleDetail["riskCategories"]>, classification: string) {
  const expected = normalizeCategory(classification);
  return categories.find((category) => normalizeCategory(category.classification) === expected);
}

function fallbackCategory(classification: string, state: PlantRiskState, pendingSource = false): PlantRiskCategory {
  return {
    classification,
    clasificacion: classification,
    state,
    stateLabel: state === "gray" ? "Sin datos" : state,
    baseColor: state === "yellow_on" ? "yellow" : state === "red_on" ? "red" : state,
    focusOn: state === "yellow_on" || state === "red_on",
    eventColor: state === "yellow_on" || state === "red_on" ? state : null,
    totalRisks: 0,
    criticalRisks: 0,
    majorRisks: 0,
    totalProjects: 0,
    overdueProjects: 0,
    projectsWithoutPlan: 0,
    realProgress: null,
    expectedProgress: null,
    planDifference: null,
    totalNewRisks: 0,
    criticalNewRisks: 0,
    majorNewRisks: 0,
    latestNewRiskDate: null,
    eventReason: pendingSource ? "Pendiente de fuente regulatoria." : "Sin riesgos nuevos.",
    reasonSummary: pendingSource ? "Pendiente de fuente regulatoria." : "Sin riesgos relevantes.",
    actionSuggestion: pendingSource ? "Pendiente de fuente regulatoria." : "Validar disponibilidad de datos.",
    relevantRisks: [],
    newRisks: [],
    projects: [],
    pendingSource,
    pendingMessage: pendingSource ? "Pendiente de fuente regulatoria." : null
  };
}

function normalizeCategory(value: unknown) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

function Metric({ label, value }: { label: string; value: string | number | null | undefined }) {
  return (
    <span>
      <small>{label}</small>
      <strong>{value ?? "N/D"}</strong>
    </span>
  );
}

function getMainCategory(categories: PlantRiskCategory[]) {
  return [...categories].sort((a, b) => categoryPriority(b) - categoryPriority(a))[0];
}

function categoryPriority(category: PlantRiskCategory) {
  if (category.pendingSource) return -1;
  return (
    (category.criticalRisks ?? 0) * 5 +
    (category.majorRisks ?? 0) * 3 +
    (category.totalNewRisks ?? 0) * 4 +
    stateWeight(category.state)
  );
}

function stateWeight(state: PlantRiskState) {
  if (state === "red_on") return 14;
  if (state === "red") return 12;
  if (state === "yellow_on") return 9;
  if (state === "yellow") return 7;
  if (state === "green") return 2;
  return 0;
}

function attentionLabel(state: PlantRiskState) {
  if (state === "red" || state === "red_on") return "Prioridad alta";
  if (state === "yellow" || state === "yellow_on") return "Bajo seguimiento";
  if (state === "green") return "Sin atención prioritaria";
  return "Sin datos";
}

function categoryAttentionLabel(category: PlantRiskCategory) {
  if (category.pendingSource) return "Pendiente de fuente";
  if (category.criticalRisks > 0 || category.state === "red" || category.state === "red_on") return "Crítico";
  if (category.majorRisks > 0 || category.state === "yellow" || category.state === "yellow_on") return "Seguimiento";
  if (category.state === "green") return "Sin atención prioritaria";
  return "Sin riesgos relevantes";
}

function buildExecutiveSummary(
  plant: ExecutivePlantRiskPoint,
  mainCategory: PlantRiskCategory,
  totalNewRisks: number,
  _sramValidas: number
) {
  const attention = attentionLabel(plant.calculatedState).toLowerCase();
  const category = mainCategory.classification || "Establecimiento";
  const reason = getExecutiveReason(mainCategory);
  const newRiskCopy = totalNewRisks > 0 ? `${totalNewRisks} riesgos nuevos.` : "Sin riesgos nuevos.";

  if (plant.calculatedState === "gray") {
    return `${plant.plantName} no tiene datos suficientes para clasificar el corte. La revisión debe confirmar disponibilidad de información.`;
  }

  return `${plant.plantName} está en ${attention} por ${reason} en ${category}. ${newRiskCopy}`;
}

function getExecutiveReason(category: PlantRiskCategory) {
  if (category.pendingSource) return "fuente regulatoria pendiente";
  if ((category.criticalRisks ?? 0) > 0 || category.state === "red" || category.state === "red_on") {
    return "riesgo crítico vigente";
  }
  if ((category.majorRisks ?? 0) > 0 || category.state === "yellow" || category.state === "yellow_on") {
    return "riesgo mayor bajo seguimiento";
  }
  if ((category.totalNewRisks ?? 0) > 0) return "riesgo nuevo";
  if (category.state === "green") return "seguimiento en línea";
  return "riesgos bajo seguimiento";
}

function cleanExecutiveText(value?: string | null) {
  const text = String(value ?? "").trim();
  if (!text) return "Sin explicación disponible.";
  return text
    .replace(/Foco apagado:\s*/gi, "")
    .replace(/Foco prendido por\s*/gi, "")
    .replace(/sin riesgos nuevos(?: de la categoría)? posteriores al 31\/01\/2026\.?/gi, "Sin riesgos nuevos.")
    .replace(/riesgo nuevo posterior al 31\/01\/2026\.?/gi, "Riesgo nuevo.")
    .replace(/Existe al menos un riesgo crítico vigente(?: en la categoría)?\.?/gi, "Riesgo crítico vigente.")
    .replace(/Pendiente de conexión a fuente regulatoria\.?/gi, "Pendiente de fuente regulatoria.")
    .replace(/\s+\|\s+/g, " · ");
}

function formatCurrency(value?: number | null) {
  if (value === null || value === undefined) return "N/D";
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 0
  }).format(value);
}

function formatPercent(value?: number | null) {
  if (value === null || value === undefined) return "N/D";
  return `${Math.round(value * 100)}%`;
}

function formatDate(value?: string | null) {
  if (!value) return "No disponible";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("es-MX", { day: "2-digit", month: "short", year: "numeric" }).format(date);
}
