export interface N1GeneralData {
  planta: string;
  unidad_operativa: string;
  unidad_negocio: string;
  criticidad_final: string;
  riesgo: number;
  cantidad_casos_crisis: number;
  cantidad_regulatorio: number;
  cantidad_proyectos_estrategicos: number;
  informacion_general: string;
  tendencia?: number;
  cantidad_riesgos_mara?: number;
  cantidad_gmp_regulatorio?: number;
  director_planta?: string;
  director_calidad?: string;
  historia?: { fecha: string; riesgo: number }[];
}


