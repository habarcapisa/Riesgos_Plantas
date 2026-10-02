export type SortRuleId =
  | "kpi-cards"
  | "executive-plant-map"
  | "operational-risk-map"
  | "priority-ranking"
  | "plant-history"
  | "plant-summary"
  | "monthly-trend"
  | "management-preview"
  | "management-table";

export type SortRule = {
  id: SortRuleId;
  label: string;
  description: string;
  priorityFactors: string[];
  appliesTo: string[];
};

export const SORT_RULES: Record<SortRuleId, SortRule> = {
  "kpi-cards": {
    id: "kpi-cards",
    label: "Orden de lectura ejecutivo",
    description:
      "Las tarjetas van de estado general a señales de intervención: corte, criticidad, plan, operación y riesgo nuevo.",
    priorityFactors: ["Corte actual", "Criticidad", "Avance contra plan", "Acciones pendientes", "Riesgo nuevo"],
    appliesTo: ["KPI cards"],
  },
  "executive-plant-map": {
    id: "executive-plant-map",
    label: "Posición fija por planta",
    description:
      "No es ranking. Cada planta conserva una ubicación estable; el eje horizontal separa complejidad operativa y el eje vertical separa marco sanitario.",
    priorityFactors: ["Marco sanitario", "Complejidad operativa", "Margen mensual para tamaño", "Estado oficial para color"],
    appliesTo: ["Mapa ejecutivo por planta"],
  },
  "operational-risk-map": {
    id: "operational-risk-map",
    label: "Ubicación por severidad y plan",
    description:
      "Cada punto se coloca por nivel de riesgo original y diferencia contra plan; abajo significa atraso y a la derecha mayor criticidad.",
    priorityFactors: ["Nivel de riesgo original", "Diferencia vs plan", "Proyectos para tamaño", "Riesgo nuevo para onda"],
    appliesTo: ["Mapa operativo por avance"],
  },
  "priority-ranking": {
    id: "priority-ranking",
    label: "Mayor atención primero",
    description:
      "La lista se ordena de mayor a menor nivel de atención para decidir qué revisar antes.",
    priorityFactors: ["Criticidad", "Avance pendiente", "Atraso contra plan", "Riesgos sin proyecto", "Riesgo nuevo"],
    appliesTo: ["Riesgos que requieren revisión", "Ranking accionable"],
  },
  "plant-history": {
    id: "plant-history",
    label: "Planta estable y meses en secuencia",
    description:
      "Las plantas mantienen el orden del mapa ejecutivo y los puntos avanzan de izquierda a derecha por mes.",
    priorityFactors: ["Orden fijo de planta", "Mes cronológico", "Color oficial mensual", "Riesgo nuevo mensual"],
    appliesTo: ["Histórico mensual de riesgo"],
  },
  "plant-summary": {
    id: "plant-summary",
    label: "Mayor carga de atención primero",
    description:
      "Las plantas se ordenan por carga total de atención para indicar dónde conviene revisar primero.",
    priorityFactors: ["Estado visual", "Riesgos críticos", "Proyectos atrasados", "Riesgos nuevos"],
    appliesTo: ["Carga de atención por planta"],
  },
  "monthly-trend": {
    id: "monthly-trend",
    label: "Tiempo de izquierda a derecha",
    description:
      "El gráfico no rankea plantas ni riesgos; muestra el avance mensual en secuencia cronológica.",
    priorityFactors: ["Mes", "Avance real", "Plan", "Diferencia vs plan"],
    appliesTo: ["Avance mensual contra plan"],
  },
  "management-preview": {
    id: "management-preview",
    label: "Top por criticidad del corte",
    description:
      "El resumen del reporte muestra primero las plantas con mayor estado visual y mayor carga de riesgos críticos.",
    priorityFactors: ["Estado visual", "Riesgos críticos", "Riesgos mayores", "Riesgos nuevos"],
    appliesTo: ["Lectura ejecutiva del reporte", "PDF ejecutivo"],
  },
  "management-table": {
    id: "management-table",
    label: "Orden inicial por críticos",
    description:
      "La tabla abre con mayor número de riesgos críticos primero; cada columna puede reordenarse manualmente.",
    priorityFactors: ["Riesgos críticos", "Columna seleccionada por el usuario", "Filtros globales"],
    appliesTo: ["Tabla gerencial filtrada", "Excel"],
  },
};

export function describeSortRule(rule: SortRule) {
  return `${rule.label}: ${rule.description}`;
}
