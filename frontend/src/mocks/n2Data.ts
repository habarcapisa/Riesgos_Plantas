import { N2RiskData } from '../types/n2';

export const n2MockData: N2RiskData[] = [
  // Con fecha_caducidad (Para la gráfica)
  { riesgo: 'Riesgo Mock', id: '1', planta: 'Planta Tlajomulco', fecha_caducidad: '2026-11-15', ponderacion_riesgo: 85, impacto_financiero: 5000000, nivel_riesgo: 'Rojo' },
  { riesgo: 'Riesgo Mock', id: '2', planta: 'Planta El Salto', fecha_caducidad: '2027-02-28', ponderacion_riesgo: 60, impacto_financiero: 2500000, nivel_riesgo: 'Naranja' },
  { riesgo: 'Riesgo Mock', id: '3', planta: 'Centro de Distribución', fecha_caducidad: '2026-12-10', ponderacion_riesgo: 40, impacto_financiero: 1000000, nivel_riesgo: 'Amarillo' },
  { riesgo: 'Riesgo Mock', id: '4', planta: 'Planta Santa Anita', fecha_caducidad: '2027-05-20', ponderacion_riesgo: 95, impacto_financiero: 8000000, nivel_riesgo: 'Rojo' },
  { riesgo: 'Riesgo Mock', id: '5', planta: 'Planta Zapopan', fecha_caducidad: '2027-01-15', ponderacion_riesgo: 25, impacto_financiero: 800000, nivel_riesgo: 'Verde' },
  { riesgo: 'Riesgo Mock', id: '6', planta: 'Biológicos', fecha_caducidad: '2026-10-30', ponderacion_riesgo: 75, impacto_financiero: 4500000, nivel_riesgo: 'Naranja' },
  { riesgo: 'Riesgo Mock', id: '7', planta: 'Farmacéutica', fecha_caducidad: '2027-08-05', ponderacion_riesgo: 15, impacto_financiero: 500000, nivel_riesgo: 'Verde' },
  { riesgo: 'Riesgo Mock', id: '8', planta: 'Maquila Externa', fecha_caducidad: '2027-03-12', ponderacion_riesgo: 65, impacto_financiero: 3000000, nivel_riesgo: 'Naranja' },
  { riesgo: 'Riesgo Mock', id: '9', planta: 'Planta México', fecha_caducidad: '2026-11-05', ponderacion_riesgo: 90, impacto_financiero: 6000000, nivel_riesgo: 'Rojo' },
  { riesgo: 'Riesgo Mock', id: '10', planta: 'Planta Monterrey', fecha_caducidad: '2027-06-30', ponderacion_riesgo: 45, impacto_financiero: 1500000, nivel_riesgo: 'Amarillo' },
  
  // Sin fecha_caducidad (Para la tabla inferior)
  { riesgo: 'Riesgo Mock', id: '11', planta: 'Oncológicos', fecha_caducidad: null, ponderacion_riesgo: 88, impacto_financiero: 7500000, nivel_riesgo: 'Rojo' },
  { riesgo: 'Riesgo Mock', id: '12', planta: 'Penicilínicos', fecha_caducidad: null, ponderacion_riesgo: 70, impacto_financiero: 3500000, nivel_riesgo: 'Naranja' },
  { riesgo: 'Riesgo Mock', id: '13', planta: 'Cefalosporínicos', fecha_caducidad: null, ponderacion_riesgo: 55, impacto_financiero: 2000000, nivel_riesgo: 'Amarillo' },
  { riesgo: 'Riesgo Mock', id: '14', planta: 'Hormonales', fecha_caducidad: null, ponderacion_riesgo: 92, impacto_financiero: 9000000, nivel_riesgo: 'Rojo' },
  { riesgo: 'Riesgo Mock', id: '15', planta: 'Soluciones Inyectables', fecha_caducidad: null, ponderacion_riesgo: 20, impacto_financiero: 600000, nivel_riesgo: 'Verde' },
];
