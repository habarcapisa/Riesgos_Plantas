export interface KpiResponse {
  total_riesgos_visibles: number;
  riesgos_criticos: number;
  riesgos_criticos_fuera_de_plan: number;
  avance_promedio: number | null;
  gap_promedio_vs_plan: number | null;
  total_proyectos: number;
  proyectos_atrasados: number;
  proyectos_completados: number;
  proyectos_sin_proyecto: number;
  tasa_atraso_global: number | null;
  tasa_completado_global: number | null;
  tasa_sin_proyecto_global: number | null;
  exposicion_residual_total: number;
  focos_regulatorios_activos: number;
  riesgos_criticos_con_foco_regulatorio: number;
  score_foco_regulatorio_total: number;
  plantas_con_datos?: number;
  plantas_sin_datos?: number;
  plantas_en_rojo?: number;
  plantas_rojo_prendido?: number;
  total_sram?: number;
  total_sram_validas?: number;
  total_riesgos_nuevos?: number;
  total_riesgos_nuevos_criticos?: number;
  total_riesgos_nuevos_mayores?: number;
  total_riesgos_nuevos_menores?: number;
  total_riesgos_nuevos_sin_nivel?: number;
  margen_mensual_total?: number | null;
  source?: "bigquery" | "mock" | string;
  view?: string | null;
  lastUpdated?: string;
  items?: ExecutiveKpiItem[];
}

export interface ExecutiveKpiItem {
  id: string;
  title: string;
  value: number | string | null;
  secondaryValue?: number | string | null;
  suffix?: string;
  description?: string;
  state?: PlantRiskState | "neutral";
  filterPatch?: Partial<DashboardFilters>;
  available: boolean;
}

export interface PlantPriorityItem {
  plantId: string;
  plantName: string;
  unidadNegocio?: string | null;
  licenciaSanitaria?: string | null;
  establecimiento?: string | null;
  licenciaEstablecimiento?: string | null;
  unidadOperativa?: string | null;
  entidadOperativaId?: string | null;
  entidadOperativaNombre?: string | null;
  tipoEntidadOperativa?: string | null;
  plantIdHomologado?: string | null;
  plantaHomologada?: string | null;
  sinPosicionMapa?: boolean;
  marcoSanitario: MarcoSanitario;
  complexityBand: ComplexityBand;
  state: PlantRiskState;
  stateLabel: PlantRiskStateLabel;
  focusOn: boolean;
  totalSram?: number;
  totalSramValidas?: number;
  totalRiesgosNuevos?: number;
  totalRiesgosNuevosCriticos?: number;
  totalRiesgosNuevosMayores?: number;
  totalRiesgosNuevosMenores?: number;
  totalRiesgosNuevosSinNivel?: number;
  nivelRiesgoNuevoDominante?: string | null;
  fechaUltimoRiesgoNuevo?: string | null;
  riesgosNuevosRelevantes?: PlantNewRiskDetail[];
  riskCategories?: PlantRiskCategory[];
  establishmentState?: PlantRiskState;
  productState?: PlantRiskState;
  regulatoryState?: PlantRiskState;
  riesgosCriticos?: number;
  riesgosMayores?: number;
  riesgosSinNivel?: number;
  nivelRiesgoDominante?: string | null;
  proyectosAtrasados?: number;
  proyectosSinProyecto?: number;
  margenMensual?: number | null;
  motivoEvento?: string | null;
  motivoColorFinal?: string | null;
  accionSugerida?: string | null;
  hasData: boolean;
  attentionScore: number;
}

export interface PlantBubbleDetail {
  plantId: string;
  plantName: string;
  unidadNegocio?: string | null;
  licenciaSanitaria?: string | null;
  establecimiento?: string | null;
  licenciaEstablecimiento?: string | null;
  unidadOperativa?: string | null;
  entidadOperativaId?: string | null;
  entidadOperativaNombre?: string | null;
  tipoEntidadOperativa?: string | null;
  plantIdHomologado?: string | null;
  plantaHomologada?: string | null;
  sinPosicionMapa?: boolean;
  fechaMes?: string | null;
  marcoSanitario?: MarcoSanitario | string | null;
  complexityBand?: ComplexityBand | string | null;
  state: PlantRiskState;
  stateLabel: PlantRiskStateLabel | string;
  baseColor?: string | null;
  focusOn: boolean;
  eventColor?: string | null;
  motivoColorFinal?: string | null;
  motivoEvento?: string | null;
  margenMensual?: number | null;
  margenBrutoPct?: number | null;
  bubbleSize?: number | null;
  projectsSummary: PlantProjectsSummary;
  projects: PlantProjectDetail[];
  riskCategories?: PlantRiskCategory[];
  establishmentRisks?: PlantProjectDetail[];
  productRisks?: PlantProjectDetail[];
  regulatoryRisksPending?: boolean;
  regulatoryRisksMessage?: string;
  newRiskSummary?: PlantNewRiskSummary;
  newRisks?: PlantNewRiskDetail[];
  sramSummary: PlantSramSummaryBlock;
  sramEvents: PlantSramDetail[];
  dataNotes?: string[];
}

export interface PlantProjectsSummary {
  totalProjects: number;
  completedProjects: number;
  overdueProjects: number;
  projectsWithoutPlan: number;
  inTimeProjects: number;
  avgRealProgress?: number | null;
  avgExpectedProgress?: number | null;
  avgPlanDifference?: number | null;
}

export interface PlantProjectDetail {
  riskId?: string | null;
  riskName?: string | null;
  riskCode?: string | null;
  classification?: "Establecimiento" | "Producto" | "Regulatorio" | string | null;
  unidadNegocio?: string | null;
  projectName?: string | null;
  projectType?: string | null;
  projectClassification?: string | null;
  projectNames?: string[];
  riskLevel?: "Critico" | "Crítico" | "Mayor" | "Menor" | "Sin clasificar" | string | null;
  status?: string | null;
  realProgress?: number | null;
  expectedProgress?: number | null;
  planDifference?: number | null;
  totalProjects?: number | null;
  completedProjects?: number | null;
  overdueProjects?: number | null;
  projectsWithoutPlan?: number | null;
  inTimeProjects?: number | null;
  targetDate?: string | null;
  productName?: string | null;
}

export interface PlantRiskCategory {
  classification: "Establecimiento" | "Producto" | "Regulatorio" | string;
  clasificacion?: string;
  state: PlantRiskState;
  stateLabel: PlantRiskStateLabel | string;
  baseColor?: "green" | "yellow" | "red" | "gray" | null;
  focusOn: boolean;
  eventColor?: "yellow_on" | "red_on" | null;
  totalRisks: number;
  criticalRisks: number;
  majorRisks: number;
  minorRisks?: number;
  unleveledRisks?: number;
  dominantRiskLevel?: string | null;
  totalProjects: number;
  overdueProjects: number;
  projectsWithoutPlan: number;
  realProgress?: number | null;
  expectedProgress?: number | null;
  planDifference?: number | null;
  totalNewRisks: number;
  criticalNewRisks: number;
  majorNewRisks: number;
  minorNewRisks?: number;
  unleveledNewRisks?: number;
  dominantNewRiskLevel?: string | null;
  latestNewRiskDate?: string | null;
  eventReason?: string | null;
  reasonSummary?: string | null;
  actionSuggestion?: string | null;
  relevantRisks: PlantNewRiskDetail[];
  newRisks: PlantNewRiskDetail[];
  projects?: PlantProjectDetail[];
  pendingSource?: boolean;
  pendingMessage?: string | null;
}

export interface PlantNewRiskSummary {
  totalNewRisks: number;
  criticalNewRisks: number;
  majorNewRisks: number;
  minorNewRisks?: number;
  unleveledNewRisks?: number;
  dominantNewRiskLevel?: string | null;
  latestNewRiskDate?: string | null;
}

export interface PlantNewRiskDetail {
  riskName?: string | null;
  riskCode?: string | null;
  riskLevel?: "Critico" | "Crítico" | "Mayor" | "Menor" | "Sin clasificar" | string | null;
  projectType?: string | null;
  projectClassification?: string | null;
  projectNames?: string[];
  status?: string | null;
  startDate?: string | null;
  realProgress?: number | null;
  expectedProgress?: number | null;
  overdueProjects?: number | null;
  projectsWithoutPlan?: number | null;
}

export interface PlantSramSummaryBlock {
  totalSram: number;
  validSram: number;
  openSram: number;
  closedSram: number;
  latestReportDate?: string | null;
  mainProducts: string[];
  mainInstitutions: string[];
}

export interface PlantSramDetail {
  caseNumber: string;
  productName?: string | null;
  lotNumber?: string | null;
  institutionName?: string | null;
  clientType?: string | null;
  reportDate?: string | null;
  relevantDate?: string | null;
  relevantDateLabel?: string | null;
  status?: string | null;
  isClosed?: boolean | null;
  severity?: string | null;
  priority?: string | null;
  assignedDepartment?: string | null;
  origin?: string | null;
  recurrence?: string | null;
  reason?: string | null;
}

export interface RiskRecord {
  riesgo: string;
  anio_plp: number;
  fecha_mes: string;
  mes: string;
  indicador_calidad: string;
  unidad_negocio: string;
  Plantas: string;
  num_riesgo: number;
  riesgo_ordenado: string;
  tipo_de_proyecto: string;
  clasificacion: string | null;
  clasificacion_de_proyecto: string;
  nivel_de_riesgo: string;
  nivel_de_riesgo_norm: string;
  avg_avance_real_ajustado: number;
  avg_plan_relativo_anio: number;
  gap_vs_plan: number;
  total_proyectos: number;
  proyectos_completados: number;
  proyectos_atrasados: number;
  proyectos_sin_proyecto: number;
  proyectos_en_tiempo: number;
  fecha_objetivo_final: string;
  estatus_riesgo: string;
  tipo_de_proyecto_final: string;
  peso_nivel_riesgo: number;
  exposicion_residual: number;
  score_prioridad: number;
  score_prioridad_ajustado?: number;
  accion_sugerida: string;
  semaforo_riesgo: string;
  foco_regulatorio_activo?: boolean;
  tiene_foco_regulatorio?: boolean;
  nivel_foco_regulatorio?: string;
  estado_foco_regulatorio?: "Apagado" | "Prendido" | string;
  color_foco_regulatorio?: string;
  eventos_foco_regulatorio?: string[];
  eventos_detonadores_count?: number;
  max_peso_total_evento?: number;
  suma_peso_total_evento?: number;
  ultimo_evento_detonador?: string | null;
  tipo_evento_principal?: string | null;
  subtipo_evento_principal?: string | null;
  motivo_foco_principal?: string;
  fuente_foco_regulatorio?: string;
  score_foco_regulatorio?: number;
  score_prioridad_base?: number;
  score_prioridad_activada?: number;
  incremento_por_foco?: number;
  ranking_motivo_prioridad?: string;
  eventos_detonadores?: RegulatoryTriggerEvent[];
  accion_regulatoria_sugerida?: string;
  producto_asociado?: string | null;
  productos_asociados?: string[];
  proyectos_asociados?: RiskProjectSummary[];
}

export interface RegulatoryTriggerEvent {
  id_evento: string;
  fecha_evento: string;
  tipo_evento: string;
  subtipo_evento: string;
  planta_homologada: string;
  nivel_impacto: string;
  estatus_evento: string;
  cierre_en_tiempo: boolean;
  descripcion_evento: string;
  motivo_foco: string;
  peso_total_evento: number;
  producto_asociado?: string | null;
  productos_asociados?: string[];
  lote_asociado?: string | null;
  mercado?: string | null;
}

export interface RiskProjectSummary {
  projectName: string;
  projectType?: string;
  plantName?: string;
  status?: string;
  progress?: number;
  plan?: number;
  owner?: string;
}

export interface BubbleRiskPoint {
  label: string;
  risk_name: string;
  plantas: string;
  x_severidad: number;
  y_gap_vs_plan: number;
  bubble_size: number;
  nivel: string;
  semaforo: string;
  accion_sugerida: string;
  score_prioridad: number;
  score_prioridad_ajustado?: number;
  foco_regulatorio_activo?: boolean;
  nivel_foco_regulatorio?: string;
  raw: RiskRecord;
}

export interface PlantSummary {
  planta: string;
  total_riesgos: number;
  riesgos_criticos: number;
  riesgos_criticos_fuera_de_plan: number;
  proyectos_atrasados: number;
  proyectos_sin_proyecto: number;
  exposicion_residual_total: number;
  score_prioridad_total: number;
  focos_regulatorios_activos?: number;
  riesgos_criticos_con_foco_regulatorio?: number;
  riesgos_rojos?: number;
  riesgos_amarillos?: number;
  riesgos_verdes?: number;
  eventos_ram_sram?: number;
  riesgos_sin_proyecto_con_foco?: number;
  riesgos_criticos_con_avance_bajo?: number;
  semaforo_planta: "Rojo" | "Amarillo" | "Verde" | "Gris";
  barPercent?: number;
}

export interface HistoryPoint {
  fecha_mes: string;
  mes: string;
  avance_promedio: number;
  plan_promedio: number;
  gap_promedio: number;
  riesgos_criticos_fuera_de_plan: number;
  proyectos_atrasados: number;
}

export interface MonthlyHistoryPoint extends HistoryPoint {}

export interface DashboardFilters {
  planta: string;
  riesgo_ordenado: string;
  marco_sanitario: string;
  estado_actual: string;
  evento_detonador: string;
  nivel_de_riesgo: string;
  tipo_riesgo: string;
  tipo_de_proyecto: string;
  clasificacion_de_proyecto: string;
  clasificacion: string;
  indicador_calidad: string;
  unidad_negocio: string;
  licencia_establecimiento: string;
  unidad_operativa: string;
  entidad_operativa_id: string;
  mes_corte: string;
  anio_plp: string;
  foco_regulatorio: string;
  quickFilters: string[];
}

export type SelectedIndicator =
  | "total"
  | "critical"
  | "criticalOut"
  | "progress"
  | "gap"
  | "delayed"
  | "noProject"
  | "exposure"
  | "regulatoryFocus"
  | "criticalRegulatoryFocus";

export interface TooltipContent {
  title?: string;
  content: string;
}

export interface KpiCardConfig {
  id: SelectedIndicator;
  title: string;
  value: string | number;
  subtitle: string;
  tone: "default" | "danger" | "warning" | "success" | "info";
  tooltip: TooltipContent;
}

export interface ManagementRiskRow {
  id: string;
  plantId: string;
  plantName: string;
  marcoSanitario: MarcoSanitario;
  state: PlantRiskState;
  stateLabel: PlantRiskStateLabel;
  focusOn: boolean;
  mainTriggerEvent?: string;
  attentionLevel: number;
  mainRiskId?: string;
  mainRiskName?: string;
  riskCriticality?: "Crítico" | "Mayor" | "Menor" | "Sin clasificar" | string;
  riskType?: "Contención" | "Remediación" | string;
  activeCriticalRisks: number;
  activeMajorRisks: number;
  overdueProjects: number;
  risksWithoutPlan: number;
  realProgress?: number | null;
  expectedProgress?: number | null;
  planDifference?: number | null;
  suggestedAction: string;
  colorReason: string;
  lastRelevantChange?: string;
  month: string;
  year: number;
  productContext?: string;
  monthlyMargin?: number | null;
}

export type PlantRiskState = "green" | "yellow" | "red" | "yellow_on" | "red_on" | "gray";
export type PlantRiskStateLabel = "Verde" | "Amarillo" | "Rojo" | "Amarillo prendido" | "Rojo prendido" | "Sin datos";
export type PlantFocusState = "off" | "on";
export type MarcoSanitario = "Nacional" | "Internacional" | "Sin clasificar";
export type ComplexityBand = "Baja" | "Media" | "Alta" | "Sin clasificar";

export type TriggerEventType =
  | "RIESGO_NUEVO"
  | "RAM"
  | "SRAM"
  | "FALSIFICADO"
  | "CCILE"
  | "QUEJA_CRITICA_CALIDAD"
  | "CASO_CRISIS"
  | "DESVIACION_RECURRENTE"
  | "CIERRE_RID_FUERA_TIEMPO"
  | "EVENTO_BAJA_PONDERACION"
  | "NINGUNO";

export interface TriggerEventRule {
  eventType: TriggerEventType;
  businessLabel: string;
  weight: number;
  severity: "low" | "medium" | "high";
  turnsFocusOn: boolean;
  canEscalateToRed: boolean;
  description: string;
  products?: string[];
  projectNames?: string[];
  newRiskCount?: number;
  newCriticalRiskCount?: number;
  newMajorRiskCount?: number;
  newMinorRiskCount?: number;
  newUnleveledRiskCount?: number;
  newRisks?: PlantNewRiskDetail[];
}

export interface PlantExplainingRisk {
  riskCode: string;
  riskName: string;
  level: "Mayor" | "Crítico" | string;
  projectType: "Contención" | "Remediación" | string;
  projects: number;
  productName?: string;
  projectNames?: string[];
}

export interface PlantRiskInput {
  plantId: string;
  plantName: string;
  unidadNegocio?: string | null;
  licenciaSanitaria?: string | null;
  establecimiento?: string | null;
  licenciaEstablecimiento?: string | null;
  unidadOperativa?: string | null;
  entidadOperativaId?: string | null;
  entidadOperativaNombre?: string | null;
  tipoEntidadOperativa?: string | null;
  plantIdHomologado?: string | null;
  plantaHomologada?: string | null;
  sinPosicionMapa?: boolean;
  month: string;
  year: number;
  hasData: boolean;
  baseColor?: "green" | "yellow" | "red" | "gray" | null;
  hasActiveMajorContainmentOrRemediationRisk: boolean;
  hasActiveCriticalContainmentOrRemediationRisk: boolean;
  activeMajorRiskCount: number;
  activeCriticalRiskCount: number;
  containmentRiskCount: number;
  remediationRiskCount: number;
  hasActiveCrisisCase: boolean;
  hasHighCrisisCase: boolean;
  activeCrisisCaseCount: number;
  hasActiveComplaint: boolean;
  hasSRAM: boolean;
  hasRAM: boolean;
  hasFalsificado: boolean;
  hasCCILE: boolean;
  hasNewRisk?: boolean;
  hasNewCriticalRisk?: boolean;
  totalRiesgosNuevos?: number;
  totalRiesgosNuevosCriticos?: number;
  totalRiesgosNuevosMayores?: number;
  totalRiesgosNuevosMenores?: number;
  totalRiesgosNuevosSinNivel?: number;
  nivelRiesgoNuevoDominante?: string | null;
  hasActiveTriggerEvent: boolean;
  maxTriggerWeight: number;
  triggerEventCount: number;
  triggerEventTypes: TriggerEventType[];
  relatedProducts?: string[];
  relatedProjects?: string[];
  reasonSummary: string;
  actionSuggestion: string;
}

export interface ExecutivePlantRiskPoint extends PlantRiskInput {
  fechaMes?: string | null;
  marcoSanitario: MarcoSanitario;
  complexityBand: ComplexityBand;
  x: number;
  y: number;
  revenueSize: number;
  bubbleSize: number;
  margenBrutoPct?: number | null;
  margenMensual?: number | null;
  monthlyMargin?: number | null;
  monthlyMarginSourceName?: string;
  monthlyMarginScaleLabel?: string;
  baseColor?: "green" | "yellow" | "red" | "gray" | null;
  focusOn?: boolean;
  eventColor?: "yellow_on" | "red_on" | null;
  state?: PlantRiskState;
  stateLabel?: PlantRiskStateLabel;
  totalSram?: number;
  totalSramValidas?: number;
  totalRiesgosNuevos?: number;
  totalRiesgosNuevosCriticos?: number;
  totalRiesgosNuevosMayores?: number;
  totalRiesgosNuevosMenores?: number;
  totalRiesgosNuevosSinNivel?: number;
  nivelRiesgoNuevoDominante?: string | null;
  fechaUltimoRiesgoNuevo?: string | null;
  riesgosNuevosRelevantes?: PlantNewRiskDetail[];
  riskCategories?: PlantRiskCategory[];
  categoriasRiesgo?: PlantRiskCategory[];
  establishmentState?: PlantRiskState;
  productState?: PlantRiskState;
  regulatoryState?: PlantRiskState;
  establishmentRisks?: PlantNewRiskDetail[];
  productRisks?: PlantNewRiskDetail[];
  regulatoryRisksPending?: boolean;
  totalRiesgos?: number;
  totalProjects?: number;
  riesgosCriticos?: number;
  riesgosMayores?: number;
  riesgosSinNivel?: number;
  nivelRiesgoDominante?: string | null;
  proyectosAtrasados?: number;
  proyectosCompletados?: number;
  proyectosSinProyecto?: number;
  proyectosEnTiempo?: number;
  avanceReal?: number | null;
  avancePlan?: number | null;
  diferenciaVsPlan?: number | null;
  motivoEvento?: string | null;
  motivoColorFinal?: string | null;
  displayOrder: number;
  isActive: boolean;
  calculatedState: PlantRiskState;
  calculatedStateLabel: PlantRiskStateLabel;
  focusState: PlantFocusState;
  focusLabel: "Sin riesgo nuevo" | "Riesgo nuevo" | "Sin atención prioritaria" | "Atención prioritaria";
  triggerEvents: TriggerEventRule[];
  explainingRisks: PlantExplainingRisk[];
  motivoColor: string;
  accionSugerida: string;
}

export interface PlantRiskHistoryCell {
  plantId: string;
  plantName: string;
  month: string;
  monthKey: string;
  year: number;
  calculatedState: PlantRiskState;
  calculatedStateLabel: PlantRiskStateLabel;
  focusState: PlantFocusState;
  focusLabel: "Sin riesgo nuevo" | "Riesgo nuevo" | "Sin atención prioritaria" | "Atención prioritaria";
  motivoColor: string;
  triggerEvents: TriggerEventRule[];
  relatedProducts?: string[];
  relatedProjects?: string[];
}

export interface PlantRiskHistoryRow {
  plantId: string;
  plantName: string;
  marcoSanitario: MarcoSanitario;
  displayOrder: number;
  cells: PlantRiskHistoryCell[];
}
