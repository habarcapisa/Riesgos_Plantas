import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Filter, RotateCcw, SlidersHorizontal, X } from "lucide-react";
import { getCurrentRisks, getExecutiveMap, getKpis, getPlantBubbleDetail, getPlantHistory } from "./api/risks";
import { KpiCard } from "./components/KpiCard";
import { InfoTooltip } from "./components/InfoTooltip";
import { PlantRiskDetailPanel } from "./components/PlantRiskDetailPanel";
import { PlantRiskHistoryView } from "./components/PlantRiskHistoryView";
import { PriorityRiskTable } from "./components/PriorityRiskTable";
import { RiskLegend } from "./components/RiskLegend";
import { RiskMapSwitcher, type RiskMapMode } from "./components/RiskMapSwitcher";
import { SortRuleNote } from "./components/SortRuleNote";
import { FullscreenVisualModal, VisualFocusButton } from "./components/VisualFocus";
import { ExecutivePlantBubbleMap } from "./components/charts/ExecutivePlantBubbleMap";
import { MonthlyHistoryChart } from "./components/charts/MonthlyHistoryChart";
import { OperationalRiskBubbleMap } from "./components/charts/OperationalRiskBubbleMap";
import { ManagementDataTab } from "./components/reports/ManagementDataTab";
import { KPI_TOOLTIPS, SECTION_TOOLTIPS } from "./constants/tooltipContent";
import { DATA_MODE_LABEL, isProdMode } from "./config/appMode";
import { SORT_RULES } from "./domain/sortRules";
import {
  getFocusLabel,
  getFocusState,
  getFocusStateClass,
  getRiskLevelLabel,
  getRiskTrafficLightClass,
  getRiskTrafficLightLabel,
  getRiskTrafficLightState,
  getRiskToneClass,
  getRiskToneFromLevel,
  getSemaphoreClass,
  getSemaphoreLabel,
  normalizeText
} from "./utils/riskVisuals";
import {
  formatCompactList,
  formatProjectProgress,
  getEventProducts,
  getPlantProducts,
  getRiskProducts,
  getRiskProjectNames
} from "./utils/riskContext";
import type {
  BubbleRiskPoint,
  DashboardFilters,
  ExecutivePlantRiskPoint,
  KpiCardConfig,
  KpiResponse,
  ManagementRiskRow,
  MonthlyHistoryPoint,
  PlantBubbleDetail,
  PlantPriorityItem,
  PlantRiskHistoryRow,
  PlantSummary,
  RegulatoryTriggerEvent,
  RiskRecord,
  SelectedIndicator
} from "./types/risk";

type DashboardView = "current" | "report";
type VisualFocusId = "mainMap" | "priority" | "plantHistory" | "plantSummary" | "monthlyTrend";

const EMPTY_FILTERS: DashboardFilters = {
  planta: "",
  riesgo_ordenado: "",
  marco_sanitario: "",
  estado_actual: "",
  evento_detonador: "",
  nivel_de_riesgo: "",
  tipo_riesgo: "",
  tipo_de_proyecto: "",
  clasificacion: "",
  clasificacion_de_proyecto: "",
  indicador_calidad: "",
  unidad_negocio: "",
  licencia_establecimiento: "",
  unidad_operativa: "PLANTAS",
  entidad_operativa_id: "",
  mes_corte: "",
  anio_plp: "",
  foco_regulatorio: "",
  quickFilters: []
};

const DATA_MODE = DATA_MODE_LABEL;

type FilterOption = string | { value: string; label: string };

type ActiveFilterChip = {
  id: string;
  label: string;
  field?: keyof DashboardFilters;
  quickFilter?: string;
};

type PlantPriorityRow = PlantPriorityItem & {
  raw: ExecutivePlantRiskPoint;
};

export default function Dashboard() {
  const [allRisks, setAllRisks] = useState<RiskRecord[]>([]);
  const [filters, setFilters] = useState<DashboardFilters>(EMPTY_FILTERS);
  const [selectedRisk, setSelectedRisk] = useState<RiskRecord | null>(null);
  const [executivePlants, setExecutivePlants] = useState<ExecutivePlantRiskPoint[]>([]);
  const [plantHistory, setPlantHistory] = useState<PlantRiskHistoryRow[]>([]);
  const [selectedPlant, setSelectedPlant] = useState<ExecutivePlantRiskPoint | null>(null);
  const [plantDetails, setPlantDetails] = useState<Record<string, PlantBubbleDetail | undefined>>({});
  const [plantDetailLoading, setPlantDetailLoading] = useState<Record<string, boolean | undefined>>({});
  const [plantDetailErrors, setPlantDetailErrors] = useState<Record<string, string | undefined>>({});
  const [mapMode, setMapMode] = useState<RiskMapMode>("executive");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [dashboardView, setDashboardView] = useState<DashboardView>("current");
  const [apiKpis, setApiKpis] = useState<KpiResponse | null>(null);
  const [kpisExpanded, setKpisExpanded] = useState(() =>
    typeof window === "undefined" ? true : window.matchMedia("(min-width: 900px)").matches
  );
  const [focusedVisual, setFocusedVisual] = useState<VisualFocusId | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.allSettled([getKpis(), getCurrentRisks(), getExecutiveMap(), getPlantHistory()])
      .then(([kpiResult, riskResult, executiveMapResult, plantHistoryResult]) => {
        const errors: string[] = [];

        if (kpiResult.status === "fulfilled") {
          setApiKpis(kpiResult.value);
        } else {
          errors.push(`KPIs: ${formatLoadError(kpiResult.reason)}`);
        }

        if (riskResult.status === "fulfilled") {
          setAllRisks(riskResult.value);
        } else {
          errors.push(`Riesgos: ${formatLoadError(riskResult.reason)}`);
        }

        if (executiveMapResult.status === "fulfilled") {
          setExecutivePlants(executiveMapResult.value);
          setSelectedPlant(
            executiveMapResult.value.find((plant) => plant.calculatedState === "red_on") ??
              executiveMapResult.value[0] ??
              null
          );
        } else {
          errors.push(`Mapa ejecutivo: ${formatLoadError(executiveMapResult.reason)}`);
        }

        if (plantHistoryResult.status === "fulfilled") {
          setPlantHistory(plantHistoryResult.value);
        } else {
          errors.push(`Historico: ${formatLoadError(plantHistoryResult.reason)}`);
        }

        setError(errors.length ? errors.join(" | ") : null);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "No se pudo cargar la información.");
      });
  }, []);

  const filterOptions = useMemo(() => buildFilterOptions(allRisks, executivePlants, filters), [allRisks, executivePlants, filters]);
  const filteredRisks = useMemo(
    () => allRisks.filter((risk) => matchesFilters(risk, filters, executivePlants)),
    [allRisks, executivePlants, filters]
  );
  const filteredExecutivePlants = useMemo(
    () => filterExecutivePlants(executivePlants, filteredRisks, filters),
    [executivePlants, filteredRisks, filters]
  );
  const usesExecutivePlantSource = allRisks.length === 0 && executivePlants.length > 0;
  const kpis = useMemo(
    () =>
      filteredRisks.length
        ? computeKpis(filteredRisks)
        : executivePlants.length
          ? computeKpisFromExecutivePlants(filteredExecutivePlants)
          : apiKpis ?? computeKpisFromExecutivePlants([]),
    [apiKpis, executivePlants.length, filteredExecutivePlants, filteredRisks]
  );
  const kpiCards = useMemo(() => buildKpiCards(kpis, usesExecutivePlantSource), [kpis, usesExecutivePlantSource]);
  const bubble = useMemo(() => buildBubbleData(filteredRisks), [filteredRisks]);
  const priority = useMemo(() => [...filteredRisks].sort(byPriority).slice(0, 10), [filteredRisks]);
  const plantPriority = useMemo(() => buildPlantPriorityRows(filteredExecutivePlants).slice(0, 10), [filteredExecutivePlants]);
  const plants = useMemo(
    () => (filteredRisks.length ? buildPlantSummary(filteredRisks) : buildPlantSummaryFromExecutivePlants(filteredExecutivePlants)),
    [filteredExecutivePlants, filteredRisks]
  );
  const history = useMemo(() => (isProdMode ? [] : filteredRisks.length ? buildMockMonthlyHistory(filteredRisks) : []), [filteredRisks]);
  const filteredPlantHistory = useMemo(
    () => filterPlantHistory(plantHistory, filteredExecutivePlants, filters),
    [plantHistory, filteredExecutivePlants, filters]
  );
  const managementRows = useMemo(
    () => buildManagementRows(filteredExecutivePlants, filteredRisks, filteredPlantHistory),
    [filteredExecutivePlants, filteredPlantHistory, filteredRisks]
  );
  const primaryKpiCards = kpiCards.slice(0, 4);
  const secondaryKpiCards = kpiCards.slice(4);
  const activeFilterChips = useMemo(() => buildActiveFilterChips(filters, kpiCards, executivePlants), [executivePlants, filters, kpiCards]);
  const activeFilters = activeFilterChips.length;
  const kpiSummary = buildKpiSummary(kpis, usesExecutivePlantSource);
  const executiveBrief = useMemo(
    () => buildExecutiveBrief(filteredExecutivePlants, plantPriority),
    [filteredExecutivePlants, plantPriority]
  );
  const mainMapTitle = mapMode === "executive" ? "Mapa ejecutivo por planta" : "Mapa operativo por avance";
  const cutLabel = useMemo(() => buildCutLabel(executivePlants), [executivePlants]);

  useEffect(() => {
    if (selectedRisk && !filteredRisks.some((risk) => risk.riesgo_ordenado === selectedRisk.riesgo_ordenado)) {
      setSelectedRisk(null);
    }
  }, [filteredRisks, selectedRisk]);

  useEffect(() => {
    if (selectedPlant && filteredExecutivePlants.some((plant) => plant.plantId === selectedPlant.plantId)) return;
    setSelectedPlant(
      filteredExecutivePlants.find((plant) => plant.calculatedState === "red_on") ?? filteredExecutivePlants[0] ?? null
    );
  }, [filteredExecutivePlants, selectedPlant]);

  useEffect(() => {
    if (selectedPlant) loadPlantDetail(selectedPlant);
  }, [selectedPlant?.plantId, selectedPlant?.entidadOperativaId, selectedPlant?.unidadNegocio, selectedPlant?.unidadOperativa]);

  useEffect(() => {
    if (filters.unidad_negocio || !filterOptions.unidades.length) return;
    const farma = filterOptions.unidades.find((unidad) => normalizeText(String(getOptionValue(unidad))) === "farma");
    if (farma) {
      const unidad = String(getOptionValue(farma));
      setFilters((current) => (current.unidad_negocio ? current : { ...current, unidad_negocio: unidad }));
    }
  }, [filterOptions.unidades, filters.unidad_negocio]);

  function loadPlantDetail(plant: ExecutivePlantRiskPoint) {
    const plantId = plant.plantId;
    const unidadNegocio = plant.unidadNegocio ?? null;
    const unidadOperativa = plant.unidadOperativa ?? null;
    const entidadOperativaId = plant.entidadOperativaId ?? plant.plantId;
    const detailKey = buildPlantDetailKey(plantId, unidadNegocio, unidadOperativa, entidadOperativaId);
    if (!plantId || plantDetails[detailKey] || plantDetailLoading[detailKey]) return;

    setPlantDetailLoading((current) => ({ ...current, [plantId]: true, [detailKey]: true }));
    setPlantDetailErrors((current) => ({ ...current, [plantId]: undefined, [detailKey]: undefined }));

    getPlantBubbleDetail(plantId, unidadNegocio, unidadOperativa, entidadOperativaId)
      .then((detail) => {
        if (detail) {
          setPlantDetails((current) => ({ ...current, [plantId]: detail, [detailKey]: detail }));
        }
      })
      .catch((err) => {
        setPlantDetailErrors((current) => ({
          ...current,
          [plantId]: err instanceof Error ? err.message : "No fue posible cargar detalle de planta.",
          [detailKey]: err instanceof Error ? err.message : "No fue posible cargar detalle de planta."
        }));
      })
      .finally(() => {
        setPlantDetailLoading((current) => ({ ...current, [plantId]: false, [detailKey]: false }));
      });
  }

  function updateGlobalFilters(nextFilters: Partial<DashboardFilters>) {
    setFilters((current) => ({ ...current, ...nextFilters }));
  }

  function clearAllFilters() {
    setFilters(EMPTY_FILTERS);
    setSelectedRisk(null);
  }

  function applyQuickFilter(filterId: SelectedIndicator) {
    if (filterId === "total") {
      clearAllFilters();
      return;
    }

    setFilters((current) => {
      const isActive = current.quickFilters.includes(filterId);
      return {
        ...current,
        quickFilters: isActive
          ? current.quickFilters.filter((item) => item !== filterId)
          : [...current.quickFilters, filterId]
      };
    });
  }

  function removeFilterChip(chip: ActiveFilterChip) {
    if (chip.quickFilter) {
      setFilters((current) => ({
        ...current,
        quickFilters: current.quickFilters.filter((item) => item !== chip.quickFilter)
      }));
      return;
    }

    const field = chip.field;
    if (!field) return;

    setFilters((current) => {
      const next = { ...current };
      if (field === "quickFilters") {
        next.quickFilters = [];
      } else {
        next[field] = "";
      }
      if (field === "tipo_riesgo") next.indicador_calidad = "";
      if (field === "riesgo_ordenado") next.riesgo_ordenado = "";
      if (field === "entidad_operativa_id") next.planta = "";
      if (field === "unidad_operativa") {
        next.entidad_operativa_id = "";
        next.planta = "";
      }
      return next;
    });

    if (field === "riesgo_ordenado") setSelectedRisk(null);
  }

  function handleSelectPlant(plant: ExecutivePlantRiskPoint) {
    setSelectedPlant(plant);
    loadPlantDetail(plant);
    updateGlobalFilters({
      planta: plant.plantName,
      licencia_establecimiento: plant.licenciaEstablecimiento ?? "",
      unidad_operativa: plant.unidadOperativa ?? "",
      entidad_operativa_id: plant.entidadOperativaId ?? plant.plantId,
      marco_sanitario: plant.marcoSanitario,
      estado_actual: plant.calculatedState,
      foco_regulatorio: plant.focusState
    });
  }

  function handleHoverPlant(plant: ExecutivePlantRiskPoint) {
    loadPlantDetail(plant);
  }

  function handleSelectRisk(risk: RiskRecord) {
    setSelectedRisk(risk);
    updateGlobalFilters({
      riesgo_ordenado: risk.riesgo_ordenado,
      planta: splitPlants(risk.Plantas)[0] ?? "",
      nivel_de_riesgo: risk.nivel_de_riesgo_norm,
      foco_regulatorio: getFocusState(risk)
    });
  }

  return (
    <div className="app-shell dashboard-shell">
      <aside className={`sidebar dashboard-sidebar sidebar-filters ${filtersOpen ? "open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">MR</div>
          <div>
            <strong>Matriz Riesgos</strong>
            <span>Plantas</span>
          </div>
          <button
            aria-label="Cerrar filtros"
            className="icon-button sidebar-close"
            onClick={() => setFiltersOpen(false)}
            type="button"
          >
            <X size={16} />
          </button>
        </div>

        <SidebarFilters
          activeFilters={activeFilters}
          filterOptions={filterOptions}
          filters={filters}
          kpis={kpis}
          activeFilterChips={activeFilterChips}
          onClear={clearAllFilters}
          onChange={updateGlobalFilters}
          onRemoveFilter={removeFilterChip}
        />

        <nav>
          <a className="active">Estado actual</a>
          <a>Mapa ejecutivo</a>
          <a>Mapa operativo</a>
          <a>Riesgos a revisar</a>
          <a>Histórico mensual</a>
          <a>Vista por planta</a>
          <a>Ficha del riesgo</a>
        </nav>
      </aside>
      {filtersOpen && (
        <button
          aria-label="Cerrar panel de filtros"
          className="filter-backdrop"
          onClick={() => setFiltersOpen(false)}
          type="button"
        />
      )}

      <main className="main dashboard-main">
        <header className="page-header executive-header">
          <div>
            <p className="eyebrow">Monitor de Riesgos en Plantas</p>
            <h1>{dashboardView === "current" ? "Estado actual por planta" : "Reporte y datos"}</h1>
            <p className="subtitle">
              {dashboardView === "current"
                ? "Mapa ejecutivo fijo, riesgos nuevos y modelo operativo de mitigación."
                : "Tabla filtrada, descarga a Excel y reporte ejecutivo en PDF."}
            </p>
          </div>
          <div className="header-actions">
            <button className="mobile-filter-toggle" onClick={() => setFiltersOpen(true)} type="button">
              <SlidersHorizontal size={16} />
              Filtros
              {activeFilters > 0 && <span>{activeFilters}</span>}
            </button>
            <span className="date-pill">{cutLabel}</span>
            <span className="mode-pill">{DATA_MODE}</span>
          </div>
        </header>

        <div className="dashboard-view-tabs" role="tablist" aria-label="Vistas del monitor">
          <button
            className={dashboardView === "current" ? "active" : ""}
            onClick={() => setDashboardView("current")}
            role="tab"
            type="button"
          >
            Estado actual
          </button>
          <button
            className={dashboardView === "report" ? "active" : ""}
            onClick={() => setDashboardView("report")}
            role="tab"
            type="button"
          >
            Reporte y datos
          </button>
        </div>

        {error && <div className="error-banner">{error}</div>}

        {dashboardView === "report" ? (
          <ManagementDataTab
            activeFilterLabels={activeFilterChips.map((chip) => chip.label)}
            kpis={kpis}
            plants={filteredExecutivePlants}
            rows={managementRows}
          />
        ) : (
          <>
        <section className="panel filters-panel">
          <div className="panel-header compact">
            <div>
              <div className="section-title-row">
                <h2>Filtros</h2>
                <InfoTooltip content={SECTION_TOOLTIPS.filters.content} position="right" title={SECTION_TOOLTIPS.filters.title} />
              </div>
              <p>{activeFilters > 0 ? `${activeFilters} activos` : "Corte actual visible"}</p>
            </div>
            <button className="secondary-button" onClick={clearAllFilters} type="button">
              Limpiar filtros
            </button>
          </div>

          <div className="filters-grid filters-main">
            <FilterSelect
              label="Unidad de negocio"
              value={filters.unidad_negocio}
              options={filterOptions.unidades}
              onChange={(value) => setFilters((current) => ({ ...current, unidad_negocio: value }))}
            />
            <FilterSelect
              label="Alcance"
              value={filters.clasificacion}
              options={filterOptions.clasificacionesFuncionales}
              onChange={(value) => setFilters((current) => ({ ...current, clasificacion: value }))}
            />
            <FilterSelect
              label="Planta"
              value={filters.planta}
              options={filterOptions.plantas}
              onChange={(value) => setFilters((current) => ({ ...current, planta: value }))}
            />
            <FilterSelect
              label="Criticidad"
              value={filters.nivel_de_riesgo}
              options={filterOptions.niveles}
              onChange={(value) => setFilters((current) => ({ ...current, nivel_de_riesgo: value }))}
            />
          </div>

          <details className="advanced-filters">
            <summary>Más filtros</summary>
            <div className="filters-grid filters-secondary">
              <FilterSelect
                label="Tipo de proyecto"
                value={filters.tipo_de_proyecto}
                options={filterOptions.tipos}
                onChange={(value) => setFilters((current) => ({ ...current, tipo_de_proyecto: value }))}
              />
              <FilterSelect
                label="Clasificación"
                value={filters.clasificacion_de_proyecto}
                options={filterOptions.clasificaciones}
                onChange={(value) => setFilters((current) => ({ ...current, clasificacion_de_proyecto: value }))}
              />
              <FilterSelect
                label="Riesgo nuevo"
                value={filters.foco_regulatorio}
                options={filterOptions.focos}
                onChange={(value) => setFilters((current) => ({ ...current, foco_regulatorio: value }))}
              />
              <FilterSelect
                label="Año PLP"
                value={filters.anio_plp}
                options={filterOptions.anios}
                onChange={(value) => setFilters((current) => ({ ...current, anio_plp: value }))}
              />
            </div>
          </details>

          <div className="filter-summary">
            <span>{kpis.total_riesgos_visibles} riesgos</span>
            <span>{kpis.riesgos_criticos} críticos</span>
            <span>{kpis.riesgos_criticos_fuera_de_plan} fuera de plan</span>
            <span>{kpis.focos_regulatorios_activos} con riesgo nuevo</span>
          </div>
        </section>

        <section className={`kpi-zone kpi-accordion ${kpisExpanded ? "expanded" : "collapsed"}`}>
          <button
            aria-controls="dashboard-kpi-cards"
            aria-expanded={kpisExpanded}
            className="kpi-accordion-header"
            onClick={() => setKpisExpanded((current) => !current)}
            type="button"
          >
            <span>
              <strong>Indicadores clave</strong>
              <em>{kpiSummary}</em>
            </span>
            <span className="kpi-accordion-action">
              {kpisExpanded ? "Ocultar indicadores" : "Mostrar indicadores"}
              {kpisExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </span>
          </button>

          {kpisExpanded && (
            <div className="kpi-accordion-body" id="dashboard-kpi-cards">
              <SortRuleNote compact rule={SORT_RULES["kpi-cards"]} />

              <section className="kpi-grid kpi-grid-primary">
                {primaryKpiCards.map((card) => (
                  <KpiCard
                    active={card.id !== "total" && filters.quickFilters.includes(card.id)}
                    key={card.id}
                    onClick={() => applyQuickFilter(card.id)}
                    subtitle={card.subtitle}
                    title={card.title}
                    tone={card.tone}
                    tooltip={card.tooltip}
                    value={card.value}
                  />
                ))}
              </section>

              <section className="kpi-grid kpi-grid-secondary">
                {secondaryKpiCards.map((card) => (
                  <KpiCard
                    active={filters.quickFilters.includes(card.id)}
                    key={card.id}
                    onClick={() => applyQuickFilter(card.id)}
                    subtitle={card.subtitle}
                    title={card.title}
                    tone={card.tone}
                    tooltip={card.tooltip}
                    value={card.value}
                  />
                ))}
              </section>
            </div>
          )}
        </section>

        <section className="executive-brief-panel">
          <div>
            <span>Resumen directivo</span>
            <strong>{executiveBrief.title}</strong>
            <p>{executiveBrief.message}</p>
          </div>
          <div className="executive-brief-metrics">
            {executiveBrief.metrics.map((metric) => (
              <button
                className={metric.tone ? `brief-metric ${metric.tone}` : "brief-metric"}
                key={metric.label}
                onClick={() => metric.filterPatch && updateGlobalFilters(metric.filterPatch)}
                type="button"
              >
                <span>{metric.label}</span>
                <strong>{metric.value}</strong>
              </button>
            ))}
          </div>
        </section>

        <section className="content-grid content-grid-main-map">
          <div className="panel panel-large panel-map-wide">
            <div className="panel-header">
              <div>
                <div className="section-title-row">
                  <h2>{mainMapTitle}</h2>
                  <InfoTooltip
                    content={SECTION_TOOLTIPS.bubbleMap.content}
                    position="right"
                    title={SECTION_TOOLTIPS.bubbleMap.title}
                  />
                </div>
                <SortRuleNote
                  compact
                  rule={mapMode === "executive" ? SORT_RULES["executive-plant-map"] : SORT_RULES["operational-risk-map"]}
                />
                <div className="map-semantics-note">
                  <span>
                    {mapMode === "executive"
                      ? "Centro = Establecimiento. Anillo 1 = Producto. Anillo 2 = Regulatorio. Color = nivel de riesgo dominante. Halo = riesgo nuevo."
                      : "Color = nivel de atencion. Halo = riesgo nuevo que requiere revision."}
                  </span>
                </div>
              </div>
              <div className="map-header-tools">
                <VisualFocusButton onClick={() => setFocusedVisual("mainMap")} />
                <RiskMapSwitcher onChange={setMapMode} value={mapMode} />
                <RiskLegend
                  activeFocus={filters.foco_regulatorio}
                  activeState={filters.estado_actual}
                  onSelectFocus={(focus) =>
                    updateGlobalFilters({ foco_regulatorio: filters.foco_regulatorio === focus ? "" : focus })
                  }
                  onSelectState={(state) =>
                    updateGlobalFilters({ estado_actual: filters.estado_actual === state ? "" : state })
                  }
                />
              </div>
            </div>
            {mapMode === "executive" ? (
              <div className="executive-map-layout">
                <ExecutivePlantBubbleMap
                  data={filteredExecutivePlants}
                  loadingDetailByPlantId={plantDetailLoading}
                  onSelectPlant={handleSelectPlant}
                  onHoverPlant={handleHoverPlant}
                  plantDetails={plantDetails}
                  selectedPlantId={selectedPlant?.plantId}
                />
                <PlantRiskDetailPanel
                  detail={selectedPlant ? plantDetails[selectedPlant.plantId] : null}
                  error={selectedPlant ? plantDetailErrors[selectedPlant.plantId] : null}
                  isLoading={selectedPlant ? Boolean(plantDetailLoading[selectedPlant.plantId]) : false}
                  plant={selectedPlant}
                />
              </div>
            ) : (
              <OperationalRiskBubbleMap data={bubble} onSelectRisk={handleSelectRisk} selectedRisk={selectedRisk} />
            )}
          </div>
        </section>

        <section className="panel priority-secondary-panel">
          <details className="secondary-detail-accordion">
            <summary>
              <div>
                <div className="section-title-row">
                  <h2>Riesgos que requieren revision</h2>
                  <InfoTooltip
                    content={SECTION_TOOLTIPS.priorityRanking.content}
                    position="right"
                    title={SECTION_TOOLTIPS.priorityRanking.title}
                />
              </div>
                <SortRuleNote compact rule={SORT_RULES["priority-ranking"]} />
                <p>Lista secundaria ordenada por estado, riesgo nuevo, criticidad, atraso y margen.</p>
              </div>
              <VisualFocusButton onClick={() => setFocusedVisual("priority")} />
            </summary>
            {priority.length ? (
              <PriorityRiskTable data={priority} onSelectRisk={handleSelectRisk} />
            ) : (
              <PlantPriorityList data={plantPriority} onSelectPlant={handleSelectPlant} />
            )}
          </details>
        </section>

        <section className="panel plant-history-panel">
          <div className="panel-header">
            <div>
              <div className="section-title-row">
                <h2>Histórico mensual de riesgo</h2>
                <InfoTooltip
                  content="Muestra el estado mensual por planta con la misma escala oficial del mapa ejecutivo. Permite ver si la planta mejoró, se mantuvo o incorporó riesgo nuevo."
                  position="right"
                  title="Evolución de estado por planta"
                />
              </div>
              <SortRuleNote compact rule={SORT_RULES["plant-history"]} />
              <p>Nivel de atención por planta y mes.</p>
            </div>
            <VisualFocusButton onClick={() => setFocusedVisual("plantHistory")} />
          </div>
          <PlantRiskHistoryView
            data={filteredPlantHistory}
            executivePlants={filteredExecutivePlants}
            onSelectPlant={handleSelectPlant}
            selectedPlantId={selectedPlant?.plantId}
          />
        </section>

        <section className="panel plant-panel">
          <div className="panel-header">
            <div>
              <div className="section-title-row">
                <h2>Carga de atención por planta</h2>
                <InfoTooltip
                  content={SECTION_TOOLTIPS.plantView.content}
                  position="right"
                  title={SECTION_TOOLTIPS.plantView.title}
                />
              </div>
              <SortRuleNote compact rule={SORT_RULES["plant-summary"]} />
              <p>Combina criticidad, atrasos, riesgos nuevos y carga de proyectos.</p>
            </div>
            <VisualFocusButton onClick={() => setFocusedVisual("plantSummary")} />
          </div>

          <div className="plant-list">
            {plants.map((plant, index) => (
              <button
                className={`plant-row semaphore-${getSemaphoreClass(plant.semaforo_planta)}`}
                key={`${plant.planta}-${index}`}
                onClick={() => updateGlobalFilters({ planta: filters.planta === plant.planta ? "" : plant.planta })}
                title={`Filtrar por ${plant.planta}`}
                type="button"
              >
                <div className="plant-row-header">
                  <div>
                    <strong>{plant.planta}</strong>
                    <span className={`badge semaphore-${getSemaphoreClass(plant.semaforo_planta)}`}>
                      {getSemaphoreLabel(plant.semaforo_planta)}
                    </span>
                  </div>
                  <span>Atención {round(plant.score_prioridad_total)}</span>
                </div>
                <div className={`plant-bar semaphore-${getSemaphoreClass(plant.semaforo_planta)}`}>
                  <span style={{ width: `${Math.max(8, plant.barPercent ?? 0)}%` }} />
                </div>
                <div
                  className="plant-metrics"
                  title={`${plant.total_riesgos} riesgos · ${plant.proyectos_sin_proyecto} sin proyecto · ${plant.eventos_ram_sram ?? 0} SRAM como contexto`}
                >
                  <span>
                    {plant.riesgos_criticos} críticos · {plant.proyectos_atrasados} atrasados · {plant.focos_regulatorios_activos ?? 0} nuevos
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>

        <section className="panel trend-panel">
          <div className="panel-header">
            <div>
              <div className="section-title-row">
                <h2>Avance mensual contra plan</h2>
                <InfoTooltip
                  content={SECTION_TOOLTIPS.monthlyTrend.content}
                  position="right"
                  title={SECTION_TOOLTIPS.monthlyTrend.title}
                />
              </div>
              <SortRuleNote compact rule={SORT_RULES["monthly-trend"]} />
              <p>Tendencia ejecutiva.</p>
            </div>
            <VisualFocusButton onClick={() => setFocusedVisual("monthlyTrend")} />
          </div>
          <MonthlyHistoryChart data={history} />
        </section>
          </>
        )}
      </main>

      {focusedVisual && (
        <FullscreenVisualModal
          title={getFocusedVisualTitle(focusedVisual, mainMapTitle)}
          onClose={() => setFocusedVisual(null)}
        >
          {focusedVisual === "mainMap" &&
            (mapMode === "executive" ? (
              <div className="executive-map-layout focus-visual-layout">
                <ExecutivePlantBubbleMap
                  data={filteredExecutivePlants}
                  loadingDetailByPlantId={plantDetailLoading}
                  onSelectPlant={handleSelectPlant}
                  onHoverPlant={handleHoverPlant}
                  plantDetails={plantDetails}
                  selectedPlantId={selectedPlant?.plantId}
                />
                <PlantRiskDetailPanel
                  detail={selectedPlant ? plantDetails[selectedPlant.plantId] : null}
                  error={selectedPlant ? plantDetailErrors[selectedPlant.plantId] : null}
                  isLoading={selectedPlant ? Boolean(plantDetailLoading[selectedPlant.plantId]) : false}
                  plant={selectedPlant}
                />
              </div>
            ) : (
              <OperationalRiskBubbleMap data={bubble} onSelectRisk={handleSelectRisk} selectedRisk={selectedRisk} />
            ))}

          {focusedVisual === "priority" &&
            (priority.length ? (
              <PriorityRiskTable data={priority} onSelectRisk={handleSelectRisk} />
            ) : (
              <PlantPriorityList data={plantPriority} onSelectPlant={handleSelectPlant} />
            ))}

          {focusedVisual === "plantHistory" && (
            <PlantRiskHistoryView
              data={filteredPlantHistory}
              executivePlants={filteredExecutivePlants}
              onSelectPlant={handleSelectPlant}
              selectedPlantId={selectedPlant?.plantId}
            />
          )}

          {focusedVisual === "plantSummary" && (
            <div className="plant-list focus-plant-list">
              {plants.map((plant, index) => (
                <button
                  className={`plant-row semaphore-${getSemaphoreClass(plant.semaforo_planta)}`}
                  key={`${plant.planta}-${index}`}
                  onClick={() => updateGlobalFilters({ planta: filters.planta === plant.planta ? "" : plant.planta })}
                  title={`Filtrar por ${plant.planta}`}
                  type="button"
                >
                  <div className="plant-row-header">
                    <div>
                      <strong>{plant.planta}</strong>
                      <span className={`badge semaphore-${getSemaphoreClass(plant.semaforo_planta)}`}>
                        {getSemaphoreLabel(plant.semaforo_planta)}
                      </span>
                    </div>
                    <span>Atención {round(plant.score_prioridad_total)}</span>
                  </div>
                  <div className={`plant-bar semaphore-${getSemaphoreClass(plant.semaforo_planta)}`}>
                    <span style={{ width: `${Math.max(8, plant.barPercent ?? 0)}%` }} />
                  </div>
                  <div className="plant-metrics">
                    <span>
                      {plant.riesgos_criticos} críticos · {plant.proyectos_atrasados} atrasados ·{" "}
                      {plant.focos_regulatorios_activos ?? 0} nuevos
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}

          {focusedVisual === "monthlyTrend" && <MonthlyHistoryChart data={history} />}
        </FullscreenVisualModal>
      )}

      {selectedRisk && <RiskSidePanel risk={selectedRisk} onClose={() => setSelectedRisk(null)} />}
    </div>
  );
}

function ActiveFiltersBar({
  chips,
  onClear,
  onRemove
}: {
  chips: ActiveFilterChip[];
  onClear: () => void;
  onRemove: (chip: ActiveFilterChip) => void;
}) {
  return (
    <section className="active-filters-bar" aria-label="Filtros activos">
      <div className="active-filters-heading">
        <span>Filtros activos</span>
        {chips.length > 0 && <small>{chips.length}</small>}
      </div>
      {chips.length > 0 ? (
        <>
          <div className="active-filter-chips">
            {chips.map((chip) => (
              <button className="active-filter-chip" key={chip.id} onClick={() => onRemove(chip)} type="button">
                {chip.label}
                <X size={13} />
              </button>
            ))}
          </div>
          <button className="active-filters-clear" onClick={onClear} type="button">
            Limpiar todo
          </button>
        </>
      ) : (
        <p className="active-filters-empty">Sin filtros adicionales.</p>
      )}
    </section>
  );
}

function PlantPriorityList({
  data,
  onSelectPlant
}: {
  data: PlantPriorityRow[];
  onSelectPlant?: (plant: ExecutivePlantRiskPoint) => void;
}) {
  if (!data.length) {
    return (
      <div className="controlled-empty-state">
        <strong>Sin plantas para mostrar</strong>
        <span>No hay datos del corte actual con los filtros aplicados.</span>
      </div>
    );
  }

  return (
    <div className="priority-list plant-priority-list">
      {data.map((plant, index) => (
        <button
          className={`priority-item ${plantStateToneClass(plant.state)} ${plant.focusOn ? "focus-on" : ""}`}
          key={`${plant.plantId}-${plant.plantName}-${index}`}
          onClick={() => onSelectPlant?.(plant.raw)}
          title={`Filtrar por ${plant.plantName}. Orden: estado final, riesgos nuevos, críticos, atrasos y margen mensual.`}
          type="button"
        >
          <div className="priority-rank">{index + 1}</div>
          <div className="priority-content">
            <div className="priority-title-row">
              <span className="risk-code">{plant.stateLabel}</span>
              <strong>{plant.plantName}</strong>
            </div>
            <span>{plant.marcoSanitario} · Complejidad {plant.complexityBand}</span>
            <div className="priority-meta">
              <span className={`badge state-badge ${plantStateToneClass(plant.state)}`}>{plant.stateLabel}</span>
              <span className={`badge focus-badge focus-${plant.focusOn ? "on" : "off"} ${plantStateToneClass(plant.state)}`}>
                {plant.focusOn ? "Riesgo nuevo" : "Sin riesgo nuevo"}
              </span>
              <span title="Riesgos nuevos">Nuevos {plant.totalRiesgosNuevos ?? 0}</span>
              <span title="Margen mensual">{formatCurrency(plant.margenMensual)}</span>
            </div>
            <div className="priority-metrics">
              <span title="Riesgos críticos">Crít {plant.riesgosCriticos ?? 0}</span>
              <span title="Proyectos atrasados">Atr {plant.proyectosAtrasados ?? 0}</span>
              <span title="Nivel de atención">Score {round(plant.attentionScore)}</span>
            </div>
            <p className="plant-priority-reason">{formatPlantPriorityReason(plant)}</p>
          </div>
        </button>
      ))}
    </div>
  );
}

function formatPlantPriorityReason(plant: PlantPriorityRow) {
  const cleanedReason = cleanDashboardReason(plant.motivoColorFinal || plant.accionSugerida);
  const facts = [
    (plant.riesgosCriticos ?? 0) > 0 ? `${plant.riesgosCriticos} críticos` : "",
    (plant.proyectosAtrasados ?? 0) > 0 ? `${plant.proyectosAtrasados} atrasados` : "",
    (plant.proyectosSinProyecto ?? 0) > 0 ? `${plant.proyectosSinProyecto} sin ruta` : "",
    (plant.totalRiesgosNuevos ?? 0) > 0 ? `${plant.totalRiesgosNuevos} nuevos` : "Sin riesgos nuevos"
  ].filter(Boolean);

  return `${cleanedReason} ${facts.join(" · ")}.`;
}

function cleanDashboardReason(value?: string | null) {
  const text = String(value ?? "").trim();
  const normalized = text
    .replace(/Foco apagado:\s*/gi, "")
    .replace(/Foco prendido por\s*/gi, "")
    .replace(/sin riesgos nuevos(?: de la categoría)? posteriores al 31\/01\/2026\.?/gi, "Sin riesgos nuevos.")
    .replace(/riesgo nuevo posterior al 31\/01\/2026\.?/gi, "Riesgo nuevo.")
    .replace(/Existe al menos un riesgo crítico vigente(?: en la categoría)?\.?/gi, "Riesgo crítico vigente.")
    .replace(/Pendiente de conexión a fuente regulatoria\.?/gi, "Pendiente de fuente regulatoria.")
    .replace(/\s+\|\s+/g, " · ")
    .trim();
  const firstSentence = normalized.split(".").map((part) => part.trim()).find(Boolean);
  return firstSentence ? `${firstSentence}.` : "Revisar avance y ruta de mitigación.";
}

function SidebarFilters({
  activeFilters,
  activeFilterChips,
  filterOptions,
  filters,
  kpis,
  onChange,
  onClear,
  onRemoveFilter
}: {
  activeFilters: number;
  activeFilterChips: ActiveFilterChip[];
  filterOptions: ReturnType<typeof buildFilterOptions>;
  filters: DashboardFilters;
  kpis: KpiResponse;
  onChange: (filters: Partial<DashboardFilters>) => void;
  onClear: () => void;
  onRemoveFilter: (chip: ActiveFilterChip) => void;
}) {
  return (
    <section className="sidebar-filter-panel" aria-label="Filtros del dashboard">
      <div className="sidebar-filter-heading">
        <div>
          <span className="sidebar-kicker">Panel</span>
          <h2>
            <Filter size={17} />
            Filtros
          </h2>
        </div>
        <button className="secondary-button clear-filter-button" onClick={onClear} type="button">
          <RotateCcw size={14} />
          Limpiar
        </button>
      </div>

      <div className="sidebar-filter-metrics">
        <span>
          <strong>{kpis.total_riesgos_visibles}</strong>
          Riesgos
        </span>
        <span>
          <strong>{kpis.riesgos_criticos}</strong>
          Críticos
        </span>
        <span>
          <strong>{kpis.focos_regulatorios_activos}</strong>
          Riesgo nuevo
        </span>
      </div>

      <div className="active-filter-pill">{activeFilters > 0 ? `${activeFilters} filtros activos` : "Corte actual"}</div>

      <ActiveFiltersBar chips={activeFilterChips} onClear={onClear} onRemove={onRemoveFilter} />

      <details className="sidebar-filter-group" open>
        <summary>Corte</summary>
        <div className="sidebar-filter-fields">
          <FilterSelect
            label="Unidad de negocio"
            value={filters.unidad_negocio}
            options={filterOptions.unidades}
            onChange={(value) => onChange({ unidad_negocio: value })}
          />
          <FilterSelect
            label="Licencia / establecimiento"
            value={filters.licencia_establecimiento}
            options={filterOptions.licenciasEstablecimientos}
            onChange={(value) => onChange({ licencia_establecimiento: value })}
          />
          <FilterSelect
            label="Unidad operativa"
            value={filters.unidad_operativa}
            options={filterOptions.unidadesOperativas}
            onChange={(value) => onChange({ unidad_operativa: value, entidad_operativa_id: "", planta: "" })}
          />
          <FilterSelect
            label="Alcance"
            value={filters.clasificacion}
            options={filterOptions.clasificacionesFuncionales}
            onChange={(value) => onChange({ clasificacion: value })}
          />
          <FilterSelect
            label="Planta / entidad"
            value={filters.entidad_operativa_id}
            options={filterOptions.entidadesOperativas}
            onChange={(value) => {
              const selected = filterOptions.entidadesOperativas.find((option) => getOptionValue(option) === value);
              onChange({ entidad_operativa_id: value, planta: selected ? getOptionLabel(selected) : "" });
            }}
          />
          <FilterSelect
            label="Marco sanitario"
            value={filters.marco_sanitario}
            options={filterOptions.marcos}
            onChange={(value) => onChange({ marco_sanitario: value })}
          />
          <FilterSelect
            label="Estado actual"
            value={filters.estado_actual}
            options={filterOptions.estados}
            onChange={(value) => onChange({ estado_actual: value })}
          />
          <FilterSelect
            label="Riesgo nuevo"
            value={filters.foco_regulatorio}
            options={filterOptions.focos}
            onChange={(value) => onChange({ foco_regulatorio: value })}
          />
        </div>
      </details>

      <details className="sidebar-filter-group" open>
        <summary>Señales</summary>
        <div className="sidebar-filter-fields">
          <FilterSelect
            label="Evento detonador"
            value={filters.evento_detonador}
            options={filterOptions.eventos}
            onChange={(value) => onChange({ evento_detonador: value })}
          />
          <FilterSelect
            label="Criticidad"
            value={filters.nivel_de_riesgo}
            options={filterOptions.niveles}
            onChange={(value) => onChange({ nivel_de_riesgo: value })}
          />
          <FilterSelect
            label="Tipo de riesgo"
            value={filters.tipo_riesgo}
            options={filterOptions.tiposRiesgo}
            onChange={(value) => onChange({ tipo_riesgo: value, indicador_calidad: value })}
          />
        </div>
      </details>

      <details className="sidebar-filter-group">
        <summary>Operación</summary>
        <div className="sidebar-filter-fields">
          <FilterSelect
            label="Contención / Remediación"
            value={filters.tipo_de_proyecto}
            options={filterOptions.tipos}
            onChange={(value) => onChange({ tipo_de_proyecto: value })}
          />
          <FilterSelect
            label="Clasificación de proyecto"
            value={filters.clasificacion_de_proyecto}
            options={filterOptions.clasificaciones}
            onChange={(value) => onChange({ clasificacion_de_proyecto: value })}
          />
          <FilterSelect
            label="Mes / corte"
            value={filters.mes_corte}
            options={filterOptions.meses}
            onChange={(value) => onChange({ mes_corte: value })}
          />
          <FilterSelect
            label="Año"
            value={filters.anio_plp}
            options={filterOptions.anios}
            onChange={(value) => onChange({ anio_plp: value })}
          />
        </div>
      </details>

      <details className="sidebar-filter-group">
        <summary>Más</summary>
        <div className="sidebar-filter-fields">
          <FilterSelect
            label="Clasificación"
            value={filters.clasificacion_de_proyecto}
            options={filterOptions.clasificaciones}
            onChange={(value) => onChange({ clasificacion_de_proyecto: value })}
          />
          <FilterSelect
            label="Indicador"
            value={filters.indicador_calidad}
            options={filterOptions.indicadores}
            onChange={(value) => onChange({ indicador_calidad: value })}
          />
        </div>
      </details>
    </section>
  );
}

function FilterSelect({
  label,
  value,
  options,
  onChange
}: {
  label: string;
  value: string;
  options: FilterOption[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="filter-field">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">Todos</option>
        {options.map((option) => {
          const optionValue = typeof option === "string" ? option : option.value;
          const optionLabel = typeof option === "string" ? option : option.label;

          return (
          <option key={optionValue} value={optionValue}>
            {optionLabel}
          </option>
          );
        })}
      </select>
    </label>
  );
}

function getOptionValue(option: FilterOption) {
  return typeof option === "string" ? option : option.value;
}

function getOptionLabel(option: FilterOption) {
  return typeof option === "string" ? option : option.label;
}

function buildPlantDetailKey(
  plantId: string,
  unidadNegocio?: string | null,
  unidadOperativa?: string | null,
  entidadOperativaId?: string | null
) {
  return `${plantId}::${normalizeText(unidadNegocio || "todas")}::${normalizeText(unidadOperativa || "todas")}::${normalizeText(
    entidadOperativaId || plantId || "sin-entidad"
  )}`;
}

function RiskSidePanel({ risk, onClose }: { risk: RiskRecord; onClose: () => void }) {
  const trafficState = getRiskTrafficLightState(risk);
  const products = getRiskProducts(risk);
  const projects = risk.proyectos_asociados || [];

  return (
    <aside className="risk-drawer">
      <div className="drawer-header">
        <div>
          <span className="drawer-kicker">Ficha de intervención</span>
          <span className="risk-code">{risk.riesgo_ordenado}</span>
          <h2>{risk.riesgo}</h2>
        </div>
        <button aria-label="Cerrar detalle" className="icon-button" onClick={onClose} type="button">
          ×
        </button>
      </div>

      <div className="drawer-badges">
        <span className={`badge risk-badge ${getRiskToneClass(getRiskToneFromLevel(risk.nivel_de_riesgo_norm))}`}>
          Nivel original: {getRiskLevelLabel(risk.nivel_de_riesgo_norm)}
        </span>
        <span className={`badge state-badge ${getRiskTrafficLightClass(trafficState)}`}>
          Estado actual: {getRiskTrafficLightLabel(trafficState)}
        </span>
        <span
          className={`badge focus-badge focus-${getFocusStateClass(risk)} ${getRiskTrafficLightClass(trafficState)}`}
        >
          {getFocusLabel(risk)}
        </span>
      </div>

      <section className={`regulatory-focus-card ${hasRegulatoryFocus(risk) ? "active" : ""}`}>
        <div>
          <span>Señal asociada</span>
          <strong>{hasRegulatoryFocus(risk) ? risk.tipo_evento_principal || "Evento detonador" : "Sin evento detonador asociado"}</strong>
        </div>
        <p>
          {hasRegulatoryFocus(risk)
            ? risk.motivo_foco_principal || (risk.eventos_foco_regulatorio || []).join(" · ")
            : "No hay detonantes regulatorios adicionales asociados a este riesgo en el corte actual."}
        </p>
        <em>{hasRegulatoryFocus(risk) ? risk.ranking_motivo_prioridad || risk.accion_regulatoria_sugerida : "Sin evento detonador asociado en el corte actual."}</em>
      </section>

      <section className="risk-context-card">
        <div>
          <span>Producto asociado</span>
          <strong>{products.length ? formatCompactList(products, 3) : "Sin producto asociado en el corte"}</strong>
        </div>
        <div>
          <span>Proyectos incluidos</span>
          {projects.length ? (
            <ul>
              {projects.map((project) => (
                <li key={`${project.projectName}-${project.plantName || ""}`}>
                  <strong>{project.projectName}</strong>
                  <small>{formatProjectProgress(project) || "Sin detalle de avance"}</small>
                </li>
              ))}
            </ul>
          ) : (
            <p>{getRiskProjectNames(risk).length ? formatCompactList(getRiskProjectNames(risk), 3) : "Sin desglose de proyectos en el corte"}</p>
          )}
        </div>
      </section>

      <dl className="risk-detail-grid">
        <Detail label="Planta" value={risk.Plantas} />
        <Detail label="Nivel de riesgo" value={risk.nivel_de_riesgo_norm} />
        <Detail label="Avance real" value={formatPercent(risk.avg_avance_real_ajustado)} />
        <Detail label="Plan" value={formatPercent(risk.avg_plan_relativo_anio)} />
        <Detail label="Dif. vs plan" value={formatPercent(risk.gap_vs_plan)} />
        <Detail label="Total de proyectos" value={risk.total_proyectos} />
        <Detail label="Proyectos completados" value={risk.proyectos_completados} />
        <Detail label="Proyectos atrasados" value={risk.proyectos_atrasados} />
        <Detail label="Proyectos sin asignar" value={risk.proyectos_sin_proyecto} />
        <Detail label="Fecha objetivo" value={risk.fecha_objetivo_final} />
        <Detail label="Riesgo nuevo" value={getFocusLabel(risk)} />
        <Detail label="Evento principal" value={risk.tipo_evento_principal || "Ninguno"} />
        <Detail label="Subtipo" value={risk.subtipo_evento_principal || "Ninguno"} />
        <Detail label="Último evento" value={risk.ultimo_evento_detonador || "Sin evento"} />
        <Detail label="Motivo" value={risk.motivo_foco_principal || "Sin evento detonador asociado en el corte actual"} />
        <Detail label="Eventos detonadores" value={risk.eventos_detonadores_count ?? 0} />
        <Detail label="Relevancia del evento" value={round(risk.max_peso_total_evento || 0)} />
        <Detail label="Prioridad operativa" value={round(getBasePriority(risk))} />
        <Detail label="Nivel de atención" value={round(getAdjustedPriority(risk))} />
        <Detail label="Ajuste por detonador" value={`+${round(risk.incremento_por_foco || 0)}`} />
      </dl>

      <TriggerEventList risk={risk} />

      <div className="drawer-action">
        <span>Acción sugerida</span>
        <strong>{risk.accion_sugerida}</strong>
      </div>
    </aside>
  );
}

function Detail({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function TriggerEventList({ risk }: { risk: RiskRecord }) {
  const events = risk.eventos_detonadores || [];
  const fallbackProducts = getRiskProducts(risk);
  if (!events.length) return null;

  return (
    <section className="trigger-event-list">
      <span>Eventos detonadores</span>
      {events.map((event) => (
        <article key={event.id_evento}>
          <strong>
            {event.fecha_evento} · {event.tipo_evento}
          </strong>
          <p>{event.motivo_foco}</p>
          <EventProductLine event={event} fallbackProducts={fallbackProducts} />
          <small>
            {event.subtipo_evento} · {event.estatus_evento} · Peso {round(event.peso_total_evento)}
          </small>
        </article>
      ))}
    </section>
  );
}

function EventProductLine({
  event,
  fallbackProducts
}: {
  event: RegulatoryTriggerEvent;
  fallbackProducts: string[];
}) {
  const products = getEventProducts(event, fallbackProducts);
  if (!products.length) return null;

  return <small>Producto: {formatCompactList(products, 2)}</small>;
}

function LegendDot({
  label,
  tone
}: {
  label: string;
  tone: "red" | "yellow" | "green" | "gray" | "focus-off" | "focus-on";
}) {
  return (
    <span className="legend-dot">
      <i className={tone} />
      {label}
    </span>
  );
}

function buildManagementRows(
  plants: ExecutivePlantRiskPoint[],
  risks: RiskRecord[],
  historyRows: PlantRiskHistoryRow[]
): ManagementRiskRow[] {
  const historyByPlant = new Map(historyRows.map((row) => [row.plantId, row]));

  return plants.map((plant) => {
    const explainingCodes = new Set(plant.explainingRisks.map((risk) => risk.riskCode));
    const plantRisks = risks.filter(
      (risk) => splitPlants(risk.Plantas).includes(plant.plantName) || explainingCodes.has(risk.riesgo_ordenado)
    );
    const sortedRisks = [...plantRisks].sort(byPriority);
    const mainRisk = sortedRisks[0];
    const fallbackRisk = plant.explainingRisks[0];
    const criticalCount = plantRisks.length ? plantRisks.filter(isCritical).length : plant.activeCriticalRiskCount;
    const majorCount = plantRisks.length
      ? plantRisks.filter((risk) => normalizeText(risk.nivel_de_riesgo_norm) === "mayor").length
      : plant.activeMajorRiskCount;
    const realProgress = plantRisks.length ? average(plantRisks.map((risk) => risk.avg_avance_real_ajustado)) : null;
    const expectedProgress = plantRisks.length ? average(plantRisks.map((risk) => risk.avg_plan_relativo_anio)) : null;
    const productContext = mainRisk
      ? formatCompactList(getRiskProducts(mainRisk), 2)
      : formatCompactList(getPlantProducts(plant), 2);

    return {
      id: plant.plantId,
      plantId: plant.plantId,
      plantName: plant.plantName,
      marcoSanitario: plant.marcoSanitario,
      state: plant.calculatedState,
      stateLabel: plant.calculatedStateLabel,
      focusOn: plant.focusState === "on",
      mainTriggerEvent: plant.triggerEvents[0]?.businessLabel || mainRisk?.tipo_evento_principal || "Sin evento",
      attentionLevel: mainRisk ? getAdjustedPriority(mainRisk) : getPlantStateScore(plant.calculatedState),
      mainRiskId: mainRisk?.riesgo_ordenado || fallbackRisk?.riskCode,
      mainRiskName: mainRisk?.riesgo || fallbackRisk?.riskName,
      riskCriticality: mainRisk?.nivel_de_riesgo_norm || fallbackRisk?.level,
      riskType: mainRisk?.tipo_de_proyecto_final || mainRisk?.tipo_de_proyecto || fallbackRisk?.projectType,
      activeCriticalRisks: criticalCount,
      activeMajorRisks: majorCount,
      overdueProjects: plantRisks.length ? sum(plantRisks, "proyectos_atrasados") : 0,
      risksWithoutPlan: plantRisks.length ? sum(plantRisks, "proyectos_sin_proyecto") : 0,
      realProgress,
      expectedProgress,
      planDifference:
        realProgress !== null && expectedProgress !== null && realProgress !== undefined && expectedProgress !== undefined
          ? realProgress - expectedProgress
          : null,
      suggestedAction: plant.accionSugerida || mainRisk?.accion_sugerida || "Sin acción sugerida disponible en la fuente real.",
      colorReason: plant.motivoColor,
      lastRelevantChange: getManagementLastChange(historyByPlant.get(plant.plantId)),
      month: plant.month,
      year: plant.year,
      productContext,
      monthlyMargin: plant.monthlyMargin,
    };
  });
}

function getManagementLastChange(row?: PlantRiskHistoryRow) {
  if (!row || row.cells.length < 2) return "Sin histórico comparable";

  for (let index = row.cells.length - 1; index > 0; index -= 1) {
    const current = row.cells[index];
    const previous = row.cells[index - 1];
    const delta = getPlantStateScore(current.calculatedState) - getPlantStateScore(previous.calculatedState);
    if (delta > 0) return `${current.month}: subió criticidad +${delta}%`;
    if (delta < 0) return `${current.month}: bajó criticidad ${delta}%`;
  }

  const lastCell = row.cells[row.cells.length - 1];
  return `Estable en ${lastCell.calculatedStateLabel}`;
}

function getPlantStateScore(state: string) {
  if (state === "red_on") return 100;
  if (state === "red") return 82;
  if (state === "yellow_on") return 65;
  if (state === "yellow") return 50;
  if (state === "green") return 18;
  return 0;
}

function buildKpiSummary(kpis: KpiResponse, plantMode: boolean) {
  if (plantMode) {
    return `${kpis.focos_regulatorios_activos} con riesgo nuevo - ${kpis.plantas_rojo_prendido ?? 0} rojo prendido - ${
      kpis.plantas_sin_datos ?? 0
    } sin datos`;
  }

  return `${kpis.riesgos_criticos} críticos - ${kpis.riesgos_criticos_fuera_de_plan} fuera de plan - ${kpis.focos_regulatorios_activos} con riesgo nuevo`;
}

function buildExecutiveBrief(plants: ExecutivePlantRiskPoint[], priorityRows: PlantPriorityRow[]) {
  const withData = plants.filter((plant) => plant.hasData);
  const redPlants = withData.filter((plant) => plant.calculatedState === "red" || plant.calculatedState === "red_on");
  const newRiskPlants = withData.filter((plant) => plant.focusOn || plant.focusState === "on");
  const topPlant = priorityRows[0]?.raw ?? redPlants[0] ?? newRiskPlants[0] ?? withData[0];
  const topCategory = topPlant ? getDominantCategory(topPlant) : null;

  const title = topPlant
    ? `${topPlant.plantName} concentra la lectura prioritaria`
    : "Sin entidades visibles con los filtros aplicados";
  const message = topPlant
    ? `${topCategory ? `${topCategory.classification}: ` : ""}${cleanDashboardReason(
        topCategory?.reasonSummary || topPlant.motivoColorFinal || topPlant.accionSugerida || topPlant.actionSuggestion
      )}`
    : "Ajusta filtros o valida la disponibilidad de datos del corte actual.";

  return {
    title,
    message,
    metrics: [
      {
        label: "En rojo",
        value: redPlants.length,
        tone: "risk-red",
        filterPatch: { estado_actual: "red" } as Partial<DashboardFilters>
      },
      {
        label: "Con riesgo nuevo",
        value: newRiskPlants.length,
        tone: "risk-yellow",
        filterPatch: { foco_regulatorio: "on" } as Partial<DashboardFilters>
      },
      {
        label: "Prioridad",
        value: topPlant?.plantName ?? "N/D",
        tone: topPlant ? plantStateToneClass(topPlant.calculatedState) : "risk-gray",
        filterPatch: topPlant
          ? ({
              planta: topPlant.plantName,
              entidad_operativa_id: topPlant.entidadOperativaId ?? topPlant.plantId,
              unidad_operativa: topPlant.unidadOperativa ?? "",
              estado_actual: topPlant.calculatedState
            } as Partial<DashboardFilters>)
          : undefined
      }
    ]
  };
}

function getDominantCategory(plant: ExecutivePlantRiskPoint) {
  return [...(plant.riskCategories ?? [])]
    .filter((category) => !category.pendingSource)
    .sort((left, right) => categoryScore(right) - categoryScore(left))[0];
}

function categoryScore(category: { state: string; totalNewRisks?: number; criticalRisks?: number; majorRisks?: number }) {
  return getPlantStateScore(category.state) + (category.totalNewRisks ?? 0) * 8 + (category.criticalRisks ?? 0) * 14 + (category.majorRisks ?? 0) * 8;
}

function buildCutLabel(plants: ExecutivePlantRiskPoint[]) {
  const datedPlant = plants.find((plant) => plant.fechaMes || (plant.month && plant.month !== "Sin corte"));
  if (!datedPlant) return "Corte actual";
  if (datedPlant.month && datedPlant.month !== "Sin corte" && datedPlant.year) {
    return `${datedPlant.month} ${datedPlant.year}`;
  }

  if (datedPlant.fechaMes) {
    const date = new Date(`${datedPlant.fechaMes}T00:00:00`);
    if (!Number.isNaN(date.getTime())) {
      return date.toLocaleDateString("es-MX", { month: "long", year: "numeric" });
    }
  }

  return "Corte actual";
}

function getFocusedVisualTitle(visual: VisualFocusId, mapTitle: string) {
  const titles: Record<VisualFocusId, string> = {
    mainMap: mapTitle,
    priority: "Riesgos que requieren revisión",
    plantHistory: "Historico mensual de riesgo",
    plantSummary: "Carga de atención por planta",
    monthlyTrend: "Avance mensual contra plan"
  };

  return titles[visual];
}

function buildFilterOptions(risks: RiskRecord[], executivePlants: ExecutivePlantRiskPoint[], filters: DashboardFilters) {
  const byBusinessUnit = executivePlants.filter(
    (plant) => !filters.unidad_negocio || normalizeText(plant.unidadNegocio) === normalizeText(filters.unidad_negocio)
  );
  const byLicense = byBusinessUnit.filter(
    (plant) =>
      !filters.licencia_establecimiento ||
      normalizeText(plant.licenciaEstablecimiento) === normalizeText(filters.licencia_establecimiento)
  );
  const byOperatingUnit = byLicense.filter(
    (plant) => !filters.unidad_operativa || normalizeText(plant.unidadOperativa) === normalizeText(filters.unidad_operativa)
  );
  const entityOptions = byOperatingUnit
    .map((plant) => ({
      value: plant.entidadOperativaId || plant.plantId,
      label: plant.entidadOperativaNombre || plant.plantName
    }))
    .filter((option, index, list) => list.findIndex((item) => item.value === option.value) === index)
    .sort((a, b) => a.label.localeCompare(b.label, "es"));

  return {
    plantas: sortUnique([...risks.flatMap((risk) => splitPlants(risk.Plantas)), ...byOperatingUnit.map((plant) => plant.plantName)]),
    licenciasEstablecimientos: sortUnique(byBusinessUnit.map((plant) => plant.licenciaEstablecimiento)),
    unidadesOperativas: sortUnique(byLicense.map((plant) => plant.unidadOperativa)),
    entidadesOperativas: entityOptions,
    marcos: sortUnique(executivePlants.map((plant) => plant.marcoSanitario)),
    estados: [
      { value: "green", label: "Verde" },
      { value: "yellow", label: "Amarillo" },
      { value: "red", label: "Rojo" },
      { value: "yellow_on", label: "Amarillo prendido" },
      { value: "red_on", label: "Rojo prendido" },
      { value: "gray", label: "Sin datos" }
    ],
    eventos: sortUnique([
      ...risks.map((risk) => risk.tipo_evento_principal || "Sin evento"),
      ...executivePlants.flatMap((plant) => plant.triggerEvents.map((event) => event.businessLabel))
    ]),
    niveles: sortUnique(risks.map((risk) => risk.nivel_de_riesgo_norm)),
    tiposRiesgo: sortUnique(risks.map((risk) => risk.indicador_calidad)),
    tipos: sortUnique(risks.map((risk) => risk.tipo_de_proyecto_final || risk.tipo_de_proyecto)),
    clasificacionesFuncionales: sortUnique([
      ...risks.map((risk) => risk.clasificacion || ""),
      ...executivePlants.flatMap((plant) => (plant.riskCategories ?? []).map((category) => category.classification))
    ]),
    clasificaciones: sortUnique(risks.map((risk) => risk.clasificacion_de_proyecto)),
    indicadores: sortUnique(risks.map((risk) => risk.indicador_calidad)),
    unidades: sortUnique([
      ...risks.map((risk) => risk.unidad_negocio),
      ...executivePlants.map((plant) => plant.unidadNegocio || "")
    ]),
    meses: sortUnique(risks.map((risk) => risk.mes)),
    anios: sortUnique(risks.map((risk) => String(risk.anio_plp))),
    focos: [
      { value: "off", label: "Sin riesgo nuevo" },
      { value: "on", label: "Riesgo nuevo" },
    ]
  };
}

function buildActiveFilterChips(
  filters: DashboardFilters,
  kpiCards: KpiCardConfig[],
  executivePlants: ExecutivePlantRiskPoint[]
): ActiveFilterChip[] {
  const quickLabels = new Map(kpiCards.map((card) => [card.id, card.title]));
  const chips: ActiveFilterChip[] = [];

  const addField = (field: keyof DashboardFilters, label: string, value?: string | number | null) => {
    if (!value) return;
    chips.push({ id: `field-${String(field)}`, label: `${label}: ${value}`, field });
  };

  addField("riesgo_ordenado", "Riesgo", filters.riesgo_ordenado);
  if (!filters.entidad_operativa_id) addField("planta", "Planta", filters.planta);
  addField("marco_sanitario", "Marco", filters.marco_sanitario);
  addField("estado_actual", "Estado", getStateFilterLabel(filters.estado_actual));
  addField(
    "foco_regulatorio",
    "Riesgo nuevo",
    filters.foco_regulatorio === "on" ? "Sí" : filters.foco_regulatorio === "off" ? "No" : ""
  );
  addField("evento_detonador", "Evento", filters.evento_detonador);
  addField("nivel_de_riesgo", "Criticidad", filters.nivel_de_riesgo);
  addField("tipo_riesgo", "Tipo de riesgo", filters.tipo_riesgo);
  addField("tipo_de_proyecto", "Proyecto", filters.tipo_de_proyecto);
  addField("clasificacion", "Alcance", filters.clasificacion);
  addField("clasificacion_de_proyecto", "Clasificación", filters.clasificacion_de_proyecto);
  addField("indicador_calidad", "Indicador", filters.indicador_calidad);
  addField("unidad_negocio", "Unidad", filters.unidad_negocio);
  addField("licencia_establecimiento", "Licencia", filters.licencia_establecimiento);
  addField("unidad_operativa", "Unidad operativa", filters.unidad_operativa);
  addField("entidad_operativa_id", "Entidad", getEntityFilterLabel(filters.entidad_operativa_id, executivePlants));
  addField("mes_corte", "Mes", filters.mes_corte);
  addField("anio_plp", "Anio", filters.anio_plp);

  filters.quickFilters.forEach((filter) => {
    chips.push({
      id: `quick-${filter}`,
      label: `KPI: ${quickLabels.get(filter as SelectedIndicator) ?? filter}`,
      quickFilter: filter
    });
  });

  return chips;
}

function getEntityFilterLabel(entityId: string, executivePlants: ExecutivePlantRiskPoint[]) {
  if (!entityId) return "";
  const entity = executivePlants.find((plant) => (plant.entidadOperativaId || plant.plantId) === entityId);
  return entity?.entidadOperativaNombre || entity?.plantName || entityId;
}

function matchesFilters(risk: RiskRecord, filters: DashboardFilters, executivePlants: ExecutivePlantRiskPoint[]) {
  const riskRecord = risk as RiskRecord & {
    licencia_establecimiento?: string;
    unidad_operativa?: string;
    entidad_operativa_id?: string;
  };
  return (
    (!filters.planta || splitPlants(risk.Plantas).includes(filters.planta)) &&
    (!filters.riesgo_ordenado || risk.riesgo_ordenado === filters.riesgo_ordenado) &&
    (!filters.marco_sanitario || riskHasPlantWithMarco(risk, filters.marco_sanitario, executivePlants)) &&
    (!filters.estado_actual || matchesStateFilter(risk, filters.estado_actual)) &&
    (!filters.evento_detonador || (risk.tipo_evento_principal || "Sin evento") === filters.evento_detonador) &&
    (!filters.nivel_de_riesgo || risk.nivel_de_riesgo_norm === filters.nivel_de_riesgo) &&
    (!filters.tipo_riesgo || risk.indicador_calidad === filters.tipo_riesgo) &&
    (!filters.tipo_de_proyecto || (risk.tipo_de_proyecto_final || risk.tipo_de_proyecto) === filters.tipo_de_proyecto) &&
    (!filters.clasificacion || risk.clasificacion === filters.clasificacion) &&
    (!filters.clasificacion_de_proyecto || risk.clasificacion_de_proyecto === filters.clasificacion_de_proyecto) &&
    (!filters.indicador_calidad || risk.indicador_calidad === filters.indicador_calidad) &&
    (!filters.unidad_negocio || risk.unidad_negocio === filters.unidad_negocio) &&
    (!filters.licencia_establecimiento ||
      !riskRecord.licencia_establecimiento ||
      normalizeText(riskRecord.licencia_establecimiento) === normalizeText(filters.licencia_establecimiento)) &&
    (!filters.unidad_operativa ||
      !riskRecord.unidad_operativa ||
      normalizeText(riskRecord.unidad_operativa) === normalizeText(filters.unidad_operativa)) &&
    (!filters.entidad_operativa_id ||
      !riskRecord.entidad_operativa_id ||
      normalizeText(riskRecord.entidad_operativa_id) === normalizeText(filters.entidad_operativa_id)) &&
    (!filters.mes_corte || risk.mes === filters.mes_corte) &&
    (!filters.anio_plp || String(risk.anio_plp) === filters.anio_plp) &&
    (!filters.foco_regulatorio || getFocusState(risk) === filters.foco_regulatorio) &&
    matchesQuickFilters(risk, filters.quickFilters)
  );
}

function matchesQuickFilters(risk: RiskRecord, quickFilters: string[]) {
  return quickFilters.every((filter) => {
    if (filter === "total") return true;
    if (filter === "critical") return isCritical(risk);
    if (filter === "criticalOut") return isCritical(risk) && risk.gap_vs_plan < 0;
    if (filter === "progress") return risk.avg_avance_real_ajustado < 0.6;
    if (filter === "gap") return risk.gap_vs_plan < 0;
    if (filter === "delayed") return risk.proyectos_atrasados > 0;
    if (filter === "noProject") return risk.proyectos_sin_proyecto > 0;
    if (filter === "exposure") return risk.exposicion_residual > 0;
    if (filter === "regulatoryFocus") return hasRegulatoryFocus(risk);
    if (filter === "criticalRegulatoryFocus") return isCritical(risk) && hasRegulatoryFocus(risk);
    return true;
  });
}

function getStateFilterLabel(state: string) {
  const labels: Record<string, string> = {
    green: "Verde",
    yellow: "Amarillo",
    red: "Rojo",
    yellow_on: "Amarillo prendido",
    red_on: "Rojo prendido",
    gray: "Sin datos"
  };

  return labels[state] ?? state;
}

function filterExecutivePlants(
  plants: ExecutivePlantRiskPoint[],
  filteredRisks: RiskRecord[],
  filters: DashboardFilters
) {
  const hasRiskScopedFilter = Boolean(
    filters.tipo_riesgo ||
      filters.tipo_de_proyecto ||
      filters.clasificacion ||
      filters.clasificacion_de_proyecto ||
      filters.unidad_negocio ||
      filters.licencia_establecimiento ||
      filters.unidad_operativa ||
      filters.entidad_operativa_id ||
      filters.mes_corte ||
      filters.anio_plp ||
      filters.riesgo_ordenado
  );
  const filteredPlantNames = new Set(filteredRisks.flatMap((risk) => splitPlants(risk.Plantas).map(normalizeText)));

  return plants.filter((plant) => {
    if (filters.planta && normalizeText(plant.plantName) !== normalizeText(filters.planta)) return false;
    if (filters.unidad_negocio && normalizeText(plant.unidadNegocio) !== normalizeText(filters.unidad_negocio)) return false;
    if (
      filters.licencia_establecimiento &&
      normalizeText(plant.licenciaEstablecimiento) !== normalizeText(filters.licencia_establecimiento)
    ) {
      return false;
    }
    if (filters.unidad_operativa && normalizeText(plant.unidadOperativa) !== normalizeText(filters.unidad_operativa)) {
      return false;
    }
    if (
      filters.entidad_operativa_id &&
      normalizeText(plant.entidadOperativaId || plant.plantId) !== normalizeText(filters.entidad_operativa_id)
    ) {
      return false;
    }
    if (
      filters.clasificacion &&
      !(plant.riskCategories ?? []).some((category) => {
        const categoryKey = normalizeText(category.classification);
        const filterKey = normalizeText(filters.clasificacion);
        return categoryKey === filterKey && (filterKey === "regulatorio" || category.totalRisks > 0);
      })
    ) {
      return false;
    }
    if (filters.marco_sanitario && plant.marcoSanitario !== filters.marco_sanitario) return false;
    if (filters.estado_actual && plant.calculatedState !== filters.estado_actual) return false;
    if (filters.foco_regulatorio && plant.focusState !== filters.foco_regulatorio) return false;
    if (filters.nivel_de_riesgo && !filteredRisks.length && !matchesPlantRiskLevel(plant, filters.nivel_de_riesgo)) {
      return false;
    }
    if (filters.evento_detonador) {
      const eventMatch =
        filters.evento_detonador === "Sin evento"
          ? plant.triggerEvents.length === 0
          : plant.triggerEvents.some(
              (event) => event.businessLabel === filters.evento_detonador || event.eventType === filters.evento_detonador
            );
      if (!eventMatch) return false;
    }
    if (filters.quickFilters.length && !matchesPlantQuickFilters(plant, filters.quickFilters)) return false;
    if (hasRiskScopedFilter && filteredRisks.length > 0 && !filteredPlantNames.has(normalizeText(plant.plantName))) return false;
    return true;
  });
}

function matchesPlantRiskLevel(plant: ExecutivePlantRiskPoint, level: string) {
  const normalized = normalizeText(level);
  if (normalized === "critico") return (plant.riesgosCriticos ?? plant.activeCriticalRiskCount) > 0;
  if (normalized === "mayor") return (plant.riesgosMayores ?? plant.activeMajorRiskCount) > 0;
  if (normalized === "menor") return plant.calculatedState === "green";
  if (normalized === "sin clasificar") return !plant.hasData;
  return true;
}

function matchesPlantQuickFilters(plant: ExecutivePlantRiskPoint, quickFilters: string[]) {
  return quickFilters.every((filter) => {
    if (filter === "total") return true;
    if (filter === "critical") return plant.calculatedState === "red" || plant.calculatedState === "red_on";
    if (filter === "criticalOut") return plant.calculatedState === "red_on";
    if (filter === "progress") return (plant.avanceReal ?? 1) < 0.6;
    if (filter === "gap") return (plant.diferenciaVsPlan ?? 0) < 0;
    if (filter === "delayed") return (plant.proyectosAtrasados ?? 0) > 0;
    if (filter === "noProject") return (plant.proyectosSinProyecto ?? 0) > 0;
    if (filter === "exposure") return !plant.hasData;
    if (filter === "regulatoryFocus") return plant.focusState === "on";
    if (filter === "criticalRegulatoryFocus") return (plant.totalRiesgosNuevosCriticos ?? 0) > 0 || plant.calculatedState === "red_on";
    return true;
  });
}

function filterPlantHistory(
  rows: PlantRiskHistoryRow[],
  plants: ExecutivePlantRiskPoint[],
  filters: DashboardFilters
) {
  const visiblePlantIds = new Set(plants.map((plant) => plant.plantId));
  return rows.filter((row) => {
    if (!visiblePlantIds.has(row.plantId)) return false;
    if (filters.mes_corte) return row.cells.some((cell) => cell.month === filters.mes_corte);
    return true;
  });
}

function riskHasPlantWithMarco(
  risk: RiskRecord,
  marcoSanitario: string,
  executivePlants: ExecutivePlantRiskPoint[]
) {
  const plantsByName = new Map(executivePlants.map((plant) => [plant.plantName, plant.marcoSanitario]));
  return splitPlants(risk.Plantas).some((plantName) => plantsByName.get(plantName) === marcoSanitario);
}

function matchesStateFilter(risk: RiskRecord, state: string) {
  const trafficState = getRiskTrafficLightState(risk);
  if (state === "yellow_on") return trafficState === "yellow" && getFocusState(risk) === "on";
  if (state === "red_on") return trafficState === "red" && getFocusState(risk) === "on";
  return trafficState === state;
}

function computeKpis(risks: RiskRecord[]): KpiResponse {
  const totalProjects = sum(risks, "total_proyectos");
  const delayed = sum(risks, "proyectos_atrasados");
  const completed = sum(risks, "proyectos_completados");
  const noProject = sum(risks, "proyectos_sin_proyecto");
  const progress = average(risks.map((risk) => risk.avg_avance_real_ajustado));
  const gap = average(risks.map((risk) => risk.gap_vs_plan));
  const regulatoryFocus = risks.filter(hasRegulatoryFocus);

  return {
    total_riesgos_visibles: risks.length,
    riesgos_criticos: risks.filter(isCritical).length,
    riesgos_criticos_fuera_de_plan: risks.filter((risk) => isCritical(risk) && risk.gap_vs_plan < 0).length,
    avance_promedio: progress,
    gap_promedio_vs_plan: gap,
    total_proyectos: totalProjects,
    proyectos_atrasados: delayed,
    proyectos_completados: completed,
    proyectos_sin_proyecto: noProject,
    tasa_atraso_global: totalProjects ? delayed / totalProjects : null,
    tasa_completado_global: totalProjects ? completed / totalProjects : null,
    tasa_sin_proyecto_global: totalProjects ? noProject / totalProjects : null,
    exposicion_residual_total: risks.reduce((total, risk) => total + (risk.exposicion_residual || 0), 0),
    focos_regulatorios_activos: regulatoryFocus.length,
    riesgos_criticos_con_foco_regulatorio: regulatoryFocus.filter(isCritical).length,
    score_foco_regulatorio_total: regulatoryFocus.reduce((total, risk) => total + (risk.score_foco_regulatorio || 0), 0)
  };
}

function computeKpisFromExecutivePlants(plants: ExecutivePlantRiskPoint[]): KpiResponse {
  const withData = plants.filter((plant) => plant.hasData);
  const withoutData = plants.filter((plant) => !plant.hasData);
  const totalRisks = withData.reduce((total, plant) => total + (plant.totalRiesgos ?? plant.activeCriticalRiskCount + plant.activeMajorRiskCount), 0);
  const critical = withData.reduce((total, plant) => total + (plant.riesgosCriticos ?? plant.activeCriticalRiskCount), 0);
  const delayed = withData.reduce((total, plant) => total + (plant.proyectosAtrasados ?? 0), 0);
  const noProject = withData.reduce((total, plant) => total + (plant.proyectosSinProyecto ?? 0), 0);
  const focusPlants = withData.filter((plant) => plant.focusState === "on");
  const progress = average(withData.map((plant) => plant.avanceReal));
  const plan = average(withData.map((plant) => plant.avancePlan));
  const gap = average(withData.map((plant) => plant.diferenciaVsPlan));

  return {
    total_riesgos_visibles: totalRisks,
    riesgos_criticos: critical,
    riesgos_criticos_fuera_de_plan: withData.reduce(
      (total, plant) => total + ((plant.riesgosCriticos ?? plant.activeCriticalRiskCount) > 0 && (plant.diferenciaVsPlan ?? 0) < 0 ? 1 : 0),
      0
    ),
    avance_promedio: progress,
    gap_promedio_vs_plan: gap ?? (progress !== null && plan !== null ? progress - plan : null),
    total_proyectos: 0,
    proyectos_atrasados: delayed,
    proyectos_completados: 0,
    proyectos_sin_proyecto: noProject,
    tasa_atraso_global: null,
    tasa_completado_global: null,
    tasa_sin_proyecto_global: null,
    exposicion_residual_total: withData.reduce((total, plant) => total + getPlantStateScore(plant.calculatedState) / 100, 0),
    focos_regulatorios_activos: focusPlants.length,
    riesgos_criticos_con_foco_regulatorio: focusPlants.filter((plant) => (plant.riesgosCriticos ?? plant.activeCriticalRiskCount) > 0).length,
    score_foco_regulatorio_total: focusPlants.reduce((total, plant) => total + (plant.totalRiesgosNuevos ?? 0), 0),
    plantas_con_datos: withData.length,
    plantas_sin_datos: withoutData.length,
    plantas_en_rojo: withData.filter((plant) => plant.calculatedState === "red" || plant.calculatedState === "red_on").length,
    plantas_rojo_prendido: withData.filter((plant) => plant.calculatedState === "red_on").length,
    total_sram: withData.reduce((total, plant) => total + (plant.totalSram ?? 0), 0),
    total_sram_validas: withData.reduce((total, plant) => total + (plant.totalSramValidas ?? 0), 0),
    total_riesgos_nuevos: withData.reduce((total, plant) => total + (plant.totalRiesgosNuevos ?? 0), 0),
    total_riesgos_nuevos_criticos: withData.reduce((total, plant) => total + (plant.totalRiesgosNuevosCriticos ?? 0), 0),
    margen_mensual_total: withData.reduce((total, plant) => total + (plant.monthlyMargin ?? plant.margenMensual ?? 0), 0)
  };
}

function buildKpiCards(kpis: KpiResponse, plantMode = false): KpiCardConfig[] {
  return [
    {
      id: "total",
      title: plantMode ? "Plantas con datos" : "Riesgos del corte",
      value: plantMode ? kpis.plantas_con_datos ?? kpis.total_riesgos_visibles : kpis.total_riesgos_visibles,
      subtitle: plantMode ? "Del corte actual" : "Visibles este mes",
      tone: "default",
      tooltip: KPI_TOOLTIPS.total
    },
    {
      id: "critical",
      title: plantMode ? "Plantas en rojo" : "Riesgos críticos",
      value: plantMode ? kpis.plantas_en_rojo ?? kpis.riesgos_criticos : kpis.riesgos_criticos,
      subtitle: plantMode ? "Atencion alta" : "Severidad alta",
      tone: "danger",
      tooltip: KPI_TOOLTIPS.critical
    },
    {
      id: "criticalOut",
      title: plantMode ? "Rojo prendido" : "Críticos fuera de plan",
      value: plantMode ? kpis.plantas_rojo_prendido ?? kpis.riesgos_criticos_fuera_de_plan : kpis.riesgos_criticos_fuera_de_plan,
      subtitle: plantMode ? "Con riesgo nuevo" : "Requieren revisión",
      tone: "danger",
      tooltip: KPI_TOOLTIPS.criticalOut
    },
    {
      id: "progress",
      title: "Avance real promedio",
      value: formatPercent(kpis.avance_promedio),
      subtitle: "Mitigación",
      tone: "success",
      tooltip: KPI_TOOLTIPS.progress
    },
    {
      id: "gap",
      title: "Diferencia vs plan",
      value: formatPercent(kpis.gap_promedio_vs_plan),
      subtitle: "Real menos plan",
      tone: "warning",
      tooltip: KPI_TOOLTIPS.gap
    },
    {
      id: "delayed",
      title: "Proyectos atrasados",
      value: kpis.proyectos_atrasados,
      subtitle: "Fuera de tiempo",
      tone: "warning",
      tooltip: KPI_TOOLTIPS.delayed
    },
    {
      id: "noProject",
      title: "Riesgos sin proyecto",
      value: kpis.proyectos_sin_proyecto,
      subtitle: "Sin ruta asignada",
      tone: "danger",
      tooltip: KPI_TOOLTIPS.noProject
    },
    {
      id: "exposure",
      title: plantMode ? "Plantas sin datos" : "Riesgo pendiente",
      value: plantMode ? kpis.plantas_sin_datos ?? round(kpis.exposicion_residual_total) : round(kpis.exposicion_residual_total),
      subtitle: plantMode ? "Pendientes del corte" : "Ponderado",
      tone: "warning",
      tooltip: KPI_TOOLTIPS.exposure
    },
    {
      id: "regulatoryFocus",
      title: "Riesgos nuevos",
      value: kpis.focos_regulatorios_activos,
      subtitle: "Por riesgo nuevo",
      tone: "danger",
      tooltip: KPI_TOOLTIPS.regulatoryFocus
    },
    {
      id: "criticalRegulatoryFocus",
      title: plantMode ? "Nuevos críticos" : "Críticos con riesgo nuevo",
      value: plantMode ? kpis.total_riesgos_nuevos_criticos ?? kpis.riesgos_criticos_con_foco_regulatorio : kpis.riesgos_criticos_con_foco_regulatorio,
      subtitle: plantMode ? "Requieren atención" : "Intensificados",
      tone: "danger",
      tooltip: KPI_TOOLTIPS.criticalRegulatoryFocus
    }
  ];
}

function buildBubbleData(risks: RiskRecord[]): BubbleRiskPoint[] {
  return risks.map((risk) => ({
    label: risk.riesgo_ordenado,
    risk_name: risk.riesgo,
    plantas: risk.Plantas,
    x_severidad: risk.peso_nivel_riesgo,
    y_gap_vs_plan: risk.gap_vs_plan,
    bubble_size: risk.total_proyectos,
    nivel: risk.nivel_de_riesgo_norm,
    semaforo: risk.semaforo_riesgo,
    accion_sugerida: risk.accion_sugerida,
    score_prioridad: risk.score_prioridad,
    score_prioridad_ajustado: getAdjustedPriority(risk),
    foco_regulatorio_activo: hasRegulatoryFocus(risk),
    nivel_foco_regulatorio: risk.nivel_foco_regulatorio,
    raw: risk
  }));
}

function buildIndicatorRisks(risks: RiskRecord[], selected: SelectedIndicator) {
  const source = [...risks];
  if (selected === "critical") return source.filter(isCritical).sort(byPriority);
  if (selected === "criticalOut") return source.filter((risk) => isCritical(risk) && risk.gap_vs_plan < 0).sort(byPriority);
  if (selected === "delayed") return source.filter((risk) => risk.proyectos_atrasados > 0).sort(byPriority);
  if (selected === "noProject") return source.filter((risk) => risk.proyectos_sin_proyecto > 0).sort(byPriority);
  if (selected === "exposure") return source.sort((a, b) => b.exposicion_residual - a.exposicion_residual);
  if (selected === "regulatoryFocus") return source.filter(hasRegulatoryFocus).sort(byPriority);
  if (selected === "criticalRegulatoryFocus") return source.filter((risk) => isCritical(risk) && hasRegulatoryFocus(risk)).sort(byPriority);
  if (selected === "gap") return source.sort((a, b) => a.gap_vs_plan - b.gap_vs_plan);
  if (selected === "progress") return source.sort((a, b) => a.avg_avance_real_ajustado - b.avg_avance_real_ajustado);
  return source.sort(byPriority);
}

function buildPlantSummary(risks: RiskRecord[]): PlantSummary[] {
  const map = new Map<string, PlantSummary>();

  risks.forEach((risk) => {
    splitPlants(risk.Plantas).forEach((planta) => {
      const hasFocus = hasRegulatoryFocus(risk);
      const trafficState = getRiskTrafficLightState(risk);
      const hasRamSram = isRamOrSram(risk);
      const current =
        map.get(planta) ??
        ({
          planta,
          total_riesgos: 0,
          riesgos_criticos: 0,
          riesgos_criticos_fuera_de_plan: 0,
          proyectos_atrasados: 0,
          proyectos_sin_proyecto: 0,
          exposicion_residual_total: 0,
          score_prioridad_total: 0,
          focos_regulatorios_activos: 0,
          riesgos_criticos_con_foco_regulatorio: 0,
          riesgos_rojos: 0,
          riesgos_amarillos: 0,
          riesgos_verdes: 0,
          eventos_ram_sram: 0,
          riesgos_sin_proyecto_con_foco: 0,
          riesgos_criticos_con_avance_bajo: 0,
          semaforo_planta: "Gris"
        } satisfies PlantSummary);

      current.total_riesgos += 1;
      current.riesgos_criticos += isCritical(risk) ? 1 : 0;
      current.riesgos_criticos_fuera_de_plan += isCritical(risk) && risk.gap_vs_plan < 0 ? 1 : 0;
      current.proyectos_atrasados += risk.proyectos_atrasados;
      current.proyectos_sin_proyecto += risk.proyectos_sin_proyecto;
      current.exposicion_residual_total += risk.exposicion_residual;
      current.score_prioridad_total += getAdjustedPriority(risk);
      current.focos_regulatorios_activos = (current.focos_regulatorios_activos || 0) + (hasFocus ? 1 : 0);
      current.riesgos_criticos_con_foco_regulatorio =
        (current.riesgos_criticos_con_foco_regulatorio || 0) + (hasFocus && isCritical(risk) ? 1 : 0);
      current.riesgos_rojos = (current.riesgos_rojos || 0) + (trafficState === "red" ? 1 : 0);
      current.riesgos_amarillos = (current.riesgos_amarillos || 0) + (trafficState === "yellow" ? 1 : 0);
      current.riesgos_verdes = (current.riesgos_verdes || 0) + (trafficState === "green" ? 1 : 0);
      current.eventos_ram_sram = (current.eventos_ram_sram || 0) + (hasRamSram ? 1 : 0);
      current.riesgos_sin_proyecto_con_foco =
        (current.riesgos_sin_proyecto_con_foco || 0) + (hasFocus && risk.proyectos_sin_proyecto > 0 ? 1 : 0);
      current.riesgos_criticos_con_avance_bajo =
        (current.riesgos_criticos_con_avance_bajo || 0) + (isCritical(risk) && risk.avg_avance_real_ajustado < 0.6 ? 1 : 0);
      map.set(planta, current);
    });
  });

  const baseRows = [...map.values()];

  const rows: PlantSummary[] = baseRows.map((plant) => ({
    ...plant,
    semaforo_planta: getPlantSemaphore(plant)
  }));
  const maxBarScore = Math.max(...rows.map((plant) => plant.score_prioridad_total), 1);

  return rows
    .map((plant) => ({ ...plant, barPercent: (plant.score_prioridad_total / maxBarScore) * 100 }))
    .sort((a, b) => b.score_prioridad_total - a.score_prioridad_total);
}

function buildPlantPriorityRows(plants: ExecutivePlantRiskPoint[]): PlantPriorityRow[] {
  return [...plants]
    .sort(comparePlantsByAttention)
    .map((plant) => ({
      plantId: plant.plantId,
      plantName: plant.plantName,
      marcoSanitario: plant.marcoSanitario,
      complexityBand: plant.complexityBand,
      state: plant.calculatedState,
      stateLabel: plant.calculatedStateLabel,
      focusOn: plant.focusState === "on",
      totalSram: plant.totalSram,
      totalSramValidas: plant.totalSramValidas,
      totalRiesgosNuevos: plant.totalRiesgosNuevos,
      totalRiesgosNuevosCriticos: plant.totalRiesgosNuevosCriticos,
      totalRiesgosNuevosMayores: plant.totalRiesgosNuevosMayores,
      fechaUltimoRiesgoNuevo: plant.fechaUltimoRiesgoNuevo,
      riesgosNuevosRelevantes: plant.riesgosNuevosRelevantes,
      riesgosCriticos: plant.riesgosCriticos ?? plant.activeCriticalRiskCount,
      riesgosMayores: plant.riesgosMayores ?? plant.activeMajorRiskCount,
      proyectosAtrasados: plant.proyectosAtrasados,
      proyectosSinProyecto: plant.proyectosSinProyecto,
      margenMensual: plant.monthlyMargin ?? plant.margenMensual,
      motivoEvento: plant.motivoEvento,
      motivoColorFinal: plant.motivoColorFinal ?? plant.motivoColor,
      accionSugerida: plant.accionSugerida,
      hasData: plant.hasData,
      attentionScore: getPlantAttentionScore(plant),
      raw: plant
    }));
}

function buildPlantSummaryFromExecutivePlants(plants: ExecutivePlantRiskPoint[]): PlantSummary[] {
  const rows = plants.map((plant) => {
    const totalRiesgos = plant.totalRiesgos ?? plant.activeCriticalRiskCount + plant.activeMajorRiskCount;
    const critical = plant.riesgosCriticos ?? plant.activeCriticalRiskCount;
    const focusOn = plant.focusState === "on";
    const stateTone = plantStateTone(plant.calculatedState);
    const score = getPlantAttentionScore(plant);

    return {
      planta: plant.plantName,
      total_riesgos: plant.hasData ? totalRiesgos : 0,
      riesgos_criticos: plant.hasData ? critical : 0,
      riesgos_criticos_fuera_de_plan: plant.calculatedState === "red" || plant.calculatedState === "red_on" ? 1 : 0,
      proyectos_atrasados: plant.proyectosAtrasados ?? 0,
      proyectos_sin_proyecto: plant.proyectosSinProyecto ?? 0,
      exposicion_residual_total: score / 100,
      score_prioridad_total: score,
      focos_regulatorios_activos: focusOn ? 1 : 0,
      riesgos_criticos_con_foco_regulatorio: focusOn && critical > 0 ? 1 : 0,
      riesgos_rojos: stateTone === "red" ? 1 : 0,
      riesgos_amarillos: stateTone === "yellow" ? 1 : 0,
      riesgos_verdes: stateTone === "green" ? 1 : 0,
      eventos_ram_sram: plant.totalSramValidas ?? 0,
      riesgos_sin_proyecto_con_foco: focusOn && (plant.proyectosSinProyecto ?? 0) > 0 ? 1 : 0,
      riesgos_criticos_con_avance_bajo: critical > 0 && (plant.avanceReal ?? 1) < 0.6 ? 1 : 0,
      semaforo_planta: plant.calculatedState === "gray" ? "Gris" : stateTone === "red" ? "Rojo" : stateTone === "yellow" ? "Amarillo" : "Verde"
    } satisfies PlantSummary;
  });
  const maxBarScore = Math.max(...rows.map((plant) => plant.score_prioridad_total), 1);

  return rows
    .map((plant) => ({ ...plant, barPercent: (plant.score_prioridad_total / maxBarScore) * 100 }))
    .sort((a, b) => b.score_prioridad_total - a.score_prioridad_total);
}

function comparePlantsByAttention(a: ExecutivePlantRiskPoint, b: ExecutivePlantRiskPoint) {
  return (
    getPlantStateWeight(b.calculatedState) - getPlantStateWeight(a.calculatedState) ||
    (b.totalRiesgosNuevosCriticos ?? 0) - (a.totalRiesgosNuevosCriticos ?? 0) ||
    (b.totalRiesgosNuevos ?? 0) - (a.totalRiesgosNuevos ?? 0) ||
    (b.riesgosCriticos ?? b.activeCriticalRiskCount) - (a.riesgosCriticos ?? a.activeCriticalRiskCount) ||
    (b.proyectosAtrasados ?? 0) - (a.proyectosAtrasados ?? 0) ||
    (b.monthlyMargin ?? b.margenMensual ?? 0) - (a.monthlyMargin ?? a.margenMensual ?? 0) ||
    a.plantName.localeCompare(b.plantName, "es")
  );
}

function getPlantAttentionScore(plant: ExecutivePlantRiskPoint) {
  return (
    getPlantStateWeight(plant.calculatedState) * 10 +
    (plant.totalRiesgosNuevosCriticos ?? 0) * 4 +
    (plant.totalRiesgosNuevos ?? 0) * 2 +
    (plant.riesgosCriticos ?? plant.activeCriticalRiskCount) * 2 +
    (plant.proyectosAtrasados ?? 0) +
    (plant.proyectosSinProyecto ?? 0)
  );
}

function getPlantStateWeight(state: ExecutivePlantRiskPoint["calculatedState"]) {
  const weights = {
    red_on: 6,
    red: 5,
    yellow_on: 4,
    yellow: 3,
    green: 2,
    gray: 1
  };
  return weights[state] ?? 0;
}

function plantStateTone(state: ExecutivePlantRiskPoint["calculatedState"]) {
  if (state === "red" || state === "red_on") return "red";
  if (state === "yellow" || state === "yellow_on") return "yellow";
  if (state === "green") return "green";
  return "gray";
}

function plantStateToneClass(state: ExecutivePlantRiskPoint["calculatedState"]) {
  return `risk-${plantStateTone(state)}`;
}

function getPlantSemaphore(plant: PlantSummary): PlantSummary["semaforo_planta"] {
  if (!plant.total_riesgos) return "Gris";

  if ((plant.riesgos_rojos || 0) > 0) {
    return "Rojo";
  }

  if (
    (plant.riesgos_amarillos || 0) > 0 ||
    (plant.focos_regulatorios_activos || 0) > 0 ||
    plant.proyectos_atrasados > 0 ||
    plant.proyectos_sin_proyecto > 0
  ) {
    return "Amarillo";
  }

  return (plant.riesgos_verdes || 0) > 0 ? "Verde" : "Gris";
}

function buildMockMonthlyHistory(risks: RiskRecord[]): MonthlyHistoryPoint[] {
  const months = [
    { fecha_mes: "2026-03-01", mes: "Marzo", progressOffset: 0.13, planOffset: 0.18 },
    { fecha_mes: "2026-04-01", mes: "Abril", progressOffset: 0.08, planOffset: 0.12 },
    { fecha_mes: "2026-05-01", mes: "Mayo", progressOffset: 0.04, planOffset: 0.06 },
    { fecha_mes: "2026-06-01", mes: "Junio", progressOffset: 0, planOffset: 0 }
  ];
  const avgProgress = average(risks.map((risk) => risk.avg_avance_real_ajustado)) ?? 0;
  const avgPlan = average(risks.map((risk) => risk.avg_plan_relativo_anio)) ?? 0;
  const delayed = risks.reduce((total, risk) => total + risk.proyectos_atrasados, 0);
  const criticalOut = risks.filter((risk) => isCritical(risk) && risk.gap_vs_plan < 0).length;

  return months.map((month, index) => {
    const avance = clamp(avgProgress - month.progressOffset);
    const plan = clamp(avgPlan - month.planOffset);
    return {
      anio_plp: 2026,
      fecha_mes: month.fecha_mes,
      mes: month.mes,
      avance_promedio: avance,
      plan_promedio: plan,
      gap_promedio: avance - plan,
      riesgos_criticos_fuera_de_plan: Math.max(0, criticalOut - (3 - index > 0 ? 1 : 0)),
      proyectos_atrasados: Math.max(0, delayed - (3 - index))
    };
  });
}

function splitPlants(value: string) {
  return value.split(",").map((plant) => plant.trim()).filter(Boolean);
}

function formatLoadError(error: unknown) {
  return error instanceof Error ? error.message : "No se pudo cargar la informacion.";
}

function sortUnique(values: Array<string | number | null | undefined>) {
  return [...new Set(values.map((value) => String(value ?? "").trim()).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, "es")
  );
}

function sum(risks: RiskRecord[], key: keyof RiskRecord) {
  return risks.reduce((total, risk) => total + (Number(risk[key]) || 0), 0);
}

function average(values: Array<number | null | undefined>) {
  const clean = values.filter((value): value is number => value !== null && value !== undefined);
  return clean.length ? clean.reduce((total, value) => total + value, 0) / clean.length : null;
}

function byPriority(a: RiskRecord, b: RiskRecord) {
  return getAdjustedPriority(b) - getAdjustedPriority(a);
}

function isCritical(risk: RiskRecord) {
  return getRiskToneFromLevel(risk.nivel_de_riesgo_norm) === "red";
}

function hasRegulatoryFocus(risk: RiskRecord) {
  return getFocusState(risk) === "on";
}

function isRamOrSram(risk: RiskRecord) {
  const eventType = normalizeText(risk.tipo_evento_principal);
  return eventType === "ram" || eventType === "sram";
}

function getAdjustedPriority(risk: RiskRecord) {
  return risk.score_prioridad_activada ?? risk.score_prioridad_ajustado ?? risk.score_prioridad + ((risk.score_foco_regulatorio || 0) * 1.25);
}

function getBasePriority(risk: RiskRecord) {
  return risk.score_prioridad_base ?? risk.score_prioridad;
}

function clamp(value: number) {
  return Math.max(0, Math.min(1, value));
}

function formatPercent(value?: number | null) {
  if (value === null || value === undefined) return "N/D";
  return `${Math.round(value * 100)}%`;
}

function formatCurrency(value?: number | null) {
  if (value === null || value === undefined) return "Sin margen";
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 0
  }).format(value);
}

function round(value?: number | null) {
  if (value === null || value === undefined) return "N/D";
  return Math.round(value * 100) / 100;
}
