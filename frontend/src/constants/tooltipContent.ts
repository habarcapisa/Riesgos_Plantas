import type { SelectedIndicator, TooltipContent } from "../types/risk";

export const KPI_TOOLTIPS: Record<SelectedIndicator, TooltipContent> = {
  total: {
    title: "Riesgos del corte actual",
    content:
      "Cuenta los riesgos visibles del mes actual. Solo considera registros habilitados para visualización y marcados como último mes visible."
  },
  critical: {
    title: "Riesgos críticos",
    content:
      "Cuenta los riesgos cuyo nivel normalizado es Crítico. Ayuda a dimensionar la exposición más severa del portafolio."
  },
  criticalOut: {
    title: "Críticos atrasados contra plan",
    content:
      "Cuenta riesgos críticos cuyo avance real es menor al avance planeado. Es una señal directa de intervención ejecutiva."
  },
  progress: {
    title: "Avance real promedio",
    content:
      "Promedia el avance real ajustado de mitigación para los riesgos visibles. Indica cuánto se ha avanzado en promedio."
  },
  gap: {
    title: "Diferencia vs plan",
    content:
      "Calcula avance real menos avance planeado. Un valor negativo indica atraso contra plan; un valor positivo indica avance igual o superior al plan."
  },
  delayed: {
    title: "Proyectos atrasados",
    content:
      "Suma acciones o proyectos asociados que están fuera de tiempo. Ayuda a ubicar carga operativa que requiere recuperación."
  },
  noProject: {
    title: "Riesgos sin proyecto",
    content:
      "Suma riesgos con acciones sin asignar o sin ruta de mitigación. En riesgos críticos, esta señal requiere atención inmediata."
  },
  exposure: {
    title: "Riesgo pendiente ponderado",
    content:
      "Estima criticidad pendiente multiplicando el peso del nivel de riesgo por el avance que falta. No es riesgo residual formal porque no usa probabilidad e impacto."
  },
  regulatoryFocus: {
    title: "Riesgos nuevos",
    content:
      "Cuenta plantas con al menos un riesgo nuevo. En el mapa se refuerza con halo u onda para llamar la atención sin cambiar la lógica base."
  },
  criticalRegulatoryFocus: {
    title: "Críticos con riesgo nuevo",
    content:
      "Cuenta casos donde existe riesgo nuevo y la lectura final requiere prioridad alta por criticidad o porque la planta ya estaba en rojo."
  }
};

export const SECTION_TOOLTIPS: Record<string, TooltipContent> = {
  filters: {
    title: "Filtros del análisis",
    content:
      "Los filtros segmentan el mismo corte de riesgos visibles por planta, criticidad, tipo de proyecto e indicador de calidad. No cambian las reglas de cálculo."
  },
  bubbleMap: {
    title: "Mapa ejecutivo y mapa operativo",
    content:
      "La vista principal usa posición fija por planta, tamaño por margen mensual y color por nivel de atención. Centro, anillo 1 y anillo 2 separan Establecimiento, Producto y Regulatorio."
  },
  priorityRanking: {
    title: "Riesgos que requieren revisión",
    content:
      "Ordena de mayor a menor atención. Pesan primero la criticidad y el color final; después avance pendiente, atrasos, acciones sin ruta y riesgos nuevos."
  },
  plantView: {
    title: "Carga de atención por planta",
    content:
      "Prioriza plantas que concentran mayor atención de gestión. Combina color final, riesgos críticos, atrasos, riesgos sin ruta, riesgos nuevos y carga de proyectos."
  },
  monthlyTrend: {
    title: "Avance mensual contra plan",
    content:
      "Compara avance real, plan y diferencia contra plan a través del tiempo. El eje avanza de izquierda a derecha por mes; no es ranking de planta ni de riesgo."
  }
};
