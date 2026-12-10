export interface N2RiskData {
  id: string; // ID interno para React
  planta: string;
  unidad_negocio?: string | null;
  unidad_operativa?: string | null;
  riesgo: string; // Nombre del riesgo
  fecha_caducidad: string | null; // Formato YYYY-MM-DD o null
  ponderacion_riesgo: number; // 0 a 100
  impacto_financiero: number; // Valor numérico para tamaño de burbuja
  nivel_riesgo: string;
  relacion_otro_riesgo?: string;
  detectabilidad?: string;
  impacto_regulatorio?: string;
  impacto_negocio?: string;
  impacto_paciente?: string;
  impacto_reputacion?: string;
  riesgo_de_negocio?: string;
  meta_adicional?: string | null;
  subsistemas?: string | null;
  estatus_contencion?: string | null;
  estatus_remediacion?: string | null;
  mes_cierre_contencion?: string | null;
  mes_cierre_remediacion?: string | null;
}
