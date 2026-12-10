import jsPDF from 'jspdf';

export interface BusinessRulesPdfOptions {
  generatedBy?: string;
  department?: string;
  version?: string;
}

export function exportBusinessRulesPdf(options: BusinessRulesPdfOptions = {}) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'letter'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  const totalPages = 5;

  const colors = {
    pisaNavy: [15, 44, 89] as [number, number, number],
    pisaBlue: [37, 99, 235] as [number, number, number],
    pisaDark: [24, 30, 42] as [number, number, number],
    pisaGray: [100, 116, 139] as [number, number, number],
    pisaLightBg: [248, 250, 252] as [number, number, number],
    pisaBorder: [226, 232, 240] as [number, number, number],
    white: [255, 255, 255] as [number, number, number],
    critico: [220, 38, 38] as [number, number, number],
    criticoBg: [254, 242, 242] as [number, number, number],
    mayor: [234, 88, 12] as [number, number, number],
    mayorBg: [255, 247, 237] as [number, number, number],
    moderada: [202, 138, 4] as [number, number, number],
    moderadaBg: [254, 252, 232] as [number, number, number],
    bajo: [22, 163, 74] as [number, number, number],
    bajoBg: [240, 253, 244] as [number, number, number]
  };

  const drawHeader = (pageNum: number, title: string, subtitle: string) => {
    // Barra superior institucional
    doc.setFillColor(...colors.pisaNavy);
    doc.rect(0, 0, pageWidth, 4, 'F');

    // Logo / Texto institucional
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(...colors.pisaNavy);
    doc.text('GRUPO PiSA', margin, 14);

    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...colors.pisaNavy);
    doc.text('DOCUMENTO DE REGLAS DE NEGOCIO', pageWidth - margin, 12, { align: 'right' });
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...colors.pisaGray);
    doc.text('Monitor Ejecutivo de Riesgos en Plantas', margin, 18.5);
    doc.text('Metodología Oficial de Integración, Extracción y Ponderación', pageWidth - margin, 16.5, { align: 'right' });

    // Línea divisoria
    doc.setDrawColor(...colors.pisaBorder);
    doc.setLineWidth(0.5);
    doc.line(margin, 21, pageWidth - margin, 21);

    // Título de sección
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(...colors.pisaNavy);
    doc.text(title, margin, 27);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...colors.pisaGray);
    doc.text(subtitle, margin, 31.5);
  };

  const drawFooter = (pageNum: number) => {
    const y = pageHeight - 9;
    doc.setDrawColor(...colors.pisaBorder);
    doc.setLineWidth(0.4);
    doc.line(margin, y - 3, pageWidth - margin, y - 3);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...colors.pisaGray);
    doc.text('Dirección de Calidad e Ingeniería Regulatoria — Marco Metodológico Oficial', margin, y);
    doc.text(`Página ${pageNum} de ${totalPages}`, pageWidth - margin, y, { align: 'right' });
  };

  const drawCard = (
    x: number,
    y: number,
    w: number,
    h: number,
    title?: string,
    strokeColor = colors.pisaBorder,
    fillColor = colors.pisaLightBg
  ) => {
    doc.setFillColor(...fillColor);
    doc.setDrawColor(...strokeColor);
    doc.setLineWidth(0.3);
    doc.roundedRect(x, y, w, h, 2, 2, 'FD');

    if (title) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(...colors.pisaNavy);
      doc.text(title, x + 3.5, y + 5.5);
    }
  };

  // Helper para dibujar tablas nativas limpias y elegantes
  const drawCustomTable = (
    startY: number,
    headers: string[],
    widths: number[],
    rows: string[][],
    footers?: string[],
    aligns: ('left' | 'center' | 'right')[] = ['left', 'center', 'center', 'left'],
    rowHeight = 7
  ): number => {
    let y = startY;
    const headerHeight = 7;

    // Encabezado
    doc.setFillColor(...colors.pisaNavy);
    doc.rect(margin, y, contentWidth, headerHeight, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...colors.white);

    let curX = margin;
    headers.forEach((h, i) => {
      const w = widths[i];
      const align = aligns[i] || 'left';
      const textX = align === 'center' ? curX + w / 2 : align === 'right' ? curX + w - 2 : curX + 2.5;
      doc.text(h, textX, y + 4.8, { align });
      curX += w;
    });

    y += headerHeight;

    // Filas
    rows.forEach((row, rowIndex) => {
      const isAlt = rowIndex % 2 === 1;
      doc.setFillColor(...(isAlt ? colors.pisaLightBg : colors.white));
      doc.setDrawColor(...colors.pisaBorder);
      doc.setLineWidth(0.2);
      doc.rect(margin, y, contentWidth, rowHeight, 'FD');

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.2);
      doc.setTextColor(...colors.pisaDark);

      let cellX = margin;
      row.forEach((cell, cellIndex) => {
        const w = widths[cellIndex];
        const align = aligns[cellIndex] || 'left';
        const textX = align === 'center' ? cellX + w / 2 : align === 'right' ? cellX + w - 2 : cellX + 2.5;
        
        if (cellIndex === 0) {
          doc.setFont('helvetica', 'bold');
        } else {
          doc.setFont('helvetica', 'normal');
        }

        const splitText = doc.splitTextToSize(cell, w - 4);
        doc.text(splitText[0] || '', textX, y + 4.8, { align });
        cellX += w;
      });

      y += rowHeight;
    });

    // Footer opcional
    if (footers) {
      doc.setFillColor(239, 246, 255);
      doc.setDrawColor(...colors.pisaBorder);
      doc.rect(margin, y, contentWidth, headerHeight, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(...colors.pisaNavy);

      let footX = margin;
      footers.forEach((foot, i) => {
        const w = widths[i];
        const align = aligns[i] || 'left';
        const textX = align === 'center' ? footX + w / 2 : align === 'right' ? footX + w - 2 : footX + 2.5;
        doc.text(foot, textX, y + 4.8, { align });
        footX += w;
      });

      y += headerHeight;
    }

    return y;
  };

  // ==========================================
  // PÁGINA 1: OBJETIVO, PILARES Y FUENTES (PARTE 1)
  // ==========================================
  drawHeader(
    1,
    '1. Marco Estratégico y Fuentes de Riesgo (Parte I)',
    'Objetivo institucional, dimensiones de evaluación y extracción de fuentes iniciales'
  );

  let currentY = 36;

  // Box: Propósito
  drawCard(margin, currentY, contentWidth, 16, 'Propósito del Monitor para Dirección', colors.pisaBlue, [239, 246, 255]);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...colors.pisaDark);
  const propositoText = 
    'El Monitor Ejecutivo de Riesgos en Plantas proporciona a la Alta Dirección una visión integral, oportuna y objetiva de la exposición al riesgo en todas las instalaciones farmacéuticas y operativas de Grupo PiSA.';
  doc.text(doc.splitTextToSize(propositoText, contentWidth - 7), margin + 3.5, currentY + 10.5);

  currentY += 20;

  // 3 Pilares con formato 100% estandarizado
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...colors.pisaNavy);
  doc.text('Tres Pilares de Evaluación del Desempeño Operativo', margin, currentY);
  currentY += 4;

  const colWidth = (contentWidth - 6) / 3;

  // Pilar 1: Establecimiento
  drawCard(margin, currentY, colWidth, 26, '1. Establecimiento', colors.pisaBlue, colors.white);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...colors.pisaDark);
  doc.text('Condiciones de infraestructura, licencias sanitarias vigentes, estado de instalaciones, auditorías y capacidad instalada de producción.', margin + 3.5, currentY + 10, { maxWidth: colWidth - 7 });

  // Pilar 2: Producto y Calidad
  drawCard(margin + colWidth + 3, currentY, colWidth, 26, '2. Producto y Calidad', colors.mayor, colors.white);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...colors.pisaDark);
  doc.text('Aseguramiento y control de calidad, quejas de mercado, desviaciones en proceso, fallas internas y costo de no calidad.', margin + colWidth + 6.5, currentY + 10, { maxWidth: colWidth - 7 });

  // Pilar 3: Regulatorio
  drawCard(margin + (colWidth + 3) * 2, currentY, colWidth, 26, '3. Regulatorio', colors.bajo, colors.white);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...colors.pisaDark);
  doc.text('Trámites sanitarios ante COFEPRIS y agencias sanitarias internacionales, renovaciones, prórrogas y modificaciones a registros.', margin + (colWidth + 3) * 2 + 3.5, currentY + 10, { maxWidth: colWidth - 7 });

  currentY += 31;

  // Introducción a las 5 fuentes
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...colors.pisaNavy);
  doc.text('Criterios de Extracción y Preparación por Fuente de Riesgo', margin, currentY);
  currentY += 4;

  drawCard(margin, currentY, contentWidth, 18, '', colors.pisaBorder, colors.pisaLightBg);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(...colors.pisaDark);
  const introFuentes = 
    'El Monitor de Riesgos de Plantas integra información proveniente de cinco fuentes: Proyectos Estratégicos, Casos Crisis, Regulatorio, GMP Regulatorio y Riesgos MARA. Cada frente se incorpora conforme a sus criterios específicos de selección y preparación para consolidar la exposición al riesgo por instalación.';
  doc.text(doc.splitTextToSize(introFuentes, contentWidth - 7), margin + 3.5, currentY + 6);

  currentY += 23;

  // Fuente 1: Proyectos Estratégicos
  drawCard(margin, currentY, contentWidth, 38, 'Fuente 1. Proyectos Estratégicos', colors.pisaBlue, colors.white);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...colors.pisaDark);
  const rn01Text = 
    '• Origen de Datos: Lista de SharePoint "Proyectos Estratégicos Unión 25".\n' +
    '• Criterio de Selección: Se considera la totalidad de los registros disponibles en la lista de SharePoint sin aplicar filtros previos de estatus o criticidad en la fase de extracción.\n' +
    '• Alcance Directivo: Incorpora las iniciativas clave de modernización, transferencias analíticas, expansión de líneas y automatizaciones críticas que inciden directamente en el plan de negocio.\n' +
    '• Resultado de Preparación: Base homogénea de proyectos para su posterior vinculación y consolidación por planta.';
  doc.text(doc.splitTextToSize(rn01Text, contentWidth - 8), margin + 4, currentY + 9.5);

  currentY += 43;

  // Fuente 2: Casos Crisis
  drawCard(margin, currentY, contentWidth, 40, 'Fuente 2. Casos Crisis', colors.critico, colors.white);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...colors.pisaDark);
  const rn02Text = 
    '• Origen de Datos: Vista en BigQuery: psa-intreg-aad.care_app.vw_riesgos_casos_crisis.\n' +
    '• Criterio de Selección: Se incorporan exclusivamente los casos activos y no resueltos mediante la exclusión de registros con estatus concluido.\n' +
    '• Condición SQL Aplicada: Status != \'Concluido\' (se excluyen registros concluidos; los registros nulos no se incorporan).\n' +
    '• Alcance Directivo: Monitorea contingencias operativas, quejas críticas y alertas de farmacovigilancia con potencial de impacto reputacional, regulatorio o legal.\n' +
    '• Resultado de Preparación: Inventario de casos de crisis abiertos para su integración al perfil de riesgo de cada planta.';
  doc.text(doc.splitTextToSize(rn02Text, contentWidth - 8), margin + 4, currentY + 9.5);

  drawFooter(1);

  // ==========================================
  // PÁGINA 2: FUENTES DE RIESGO (PARTE 2)
  // ==========================================
  doc.addPage();
  drawHeader(
    2,
    '2. Criterios de Selección y Preparación de Fuentes (Parte II)',
    'Reglas de extracción para Regulatorio, GMP Regulatorio y Riesgos MARA'
  );

  currentY = 36;

  // Fuente 3: Regulatorio
  drawCard(margin, currentY, contentWidth, 68, 'Fuente 3. Regulatorio (Trámites Sanitarios)', colors.bajo, colors.white);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.3);
  doc.setTextColor(...colors.pisaDark);
  const rn03Text = 
    '• Origen de Datos: Plataforma de Trámites de Regulatorio (Vista: psa-intreg-aad.reporting_bd_tramites.VW_TRS_TRAMITE_REGISTRO).\n' +
    '• Criterio de Selección: Se consideran los trámites que satisfacen simultáneamente tres filtros de control de riesgo:\n' +
    '  a) Exclusión por Estatus (ETR_DESCRIPCION): Se excluyen Autorizado, Autorizado (en trámite relacionado), Cancelado, Entregado al cliente, Enviado por correo, Enviado por correo sin recibir y Desistimiento.\n' +
    '  b) Exclusión por Tipo de Trámite (TCA_DESCRIPCION): Se excluyen Escrito Libre, Corrección Interna, Cita ante el CMN, Autorización de protocolo clínico, Prórroga subsecuente, MCR Menor, MCR Moderada y Nuevo Registro.\n' +
    '  c) Señalización de Riesgo o Prevención: Se incluyen únicamente los registros con TRS_RIESGO = TRUE OR TRS_PREVENCIÓN = TRUE.\n' +
    '     (Riesgo Sí / Prevención Sí: Incluido | Riesgo Sí / Prevención No: Incluido | Riesgo No / Prevención Sí: Incluido | Riesgo No / Prevención No: Excluido)\n' +
    '• Consideración Técnica: Registros con valores nulos en estatus o tipo de trámite no superan los filtros de consulta.\n' +
    '• Resultado de Preparación: Trámites regulatorios activos con riesgo o prevención para análisis de continuidad comercial.';
  doc.text(doc.splitTextToSize(rn03Text, contentWidth - 8), margin + 4, currentY + 9.5);

  currentY += 72;

  // Fuente 4: GMP Regulatorio
  drawCard(margin, currentY, contentWidth, 72, 'Fuente 4. GMP Regulatorio (Matrices de Plantas y Establecimientos)', colors.mayor, colors.white);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(...colors.pisaDark);
  const rn04Text = 
    '• Origen de Datos: Matrices de riesgos en SharePoint distribuidas en dos libros y siete hojas de trabajo:\n' +
    '  - Libro 1 (02. Riesgos en plantas.xlsx): Hojas Plantas Pisa de fabricación, Plantas Pympsa y Plantas Aissa.\n' +
    '  - Libro 2 (03. Riesgos Centro de Mezclas y UHD.xlsx): Hojas Centro de Mezclas, Unidades de Hemo, Laboratorios y Almacenes.\n' +
    '• Reglas de Homologación y Limpieza de Estructura:\n' +
    '  1. Identificación de Tablas: Detección del marcador "Matriz de Riesgos" para delimitar la sección de datos en cada hoja.\n' +
    '  2. Normalización de Encabezados: Promoción de la fila de encabezados y depuración de espacios en blanco.\n' +
    '  3. Depuración de Columnas: Exclusión de las 2 primeras columnas auxiliares de cada matriz preparada.\n' +
    '  4. Propagación de Identidad de Empresa: En Centros de Mezclas, UHD, Laboratorios y Almacenes, los campos vacíos de "Empresa" se completan con el último valor válido anterior (fill down).\n' +
    '  5. Consolidación Unificada: Integración de los registros preparados de las 7 hojas bajo el frente GMP Regulatorio.\n' +
    '• Resultado de Preparación: Estructura homologada de hallazgos de BPF, CAPAs y auditorías para consolidación por planta.';
  doc.text(doc.splitTextToSize(rn04Text, contentWidth - 8), margin + 4, currentY + 9.5);

  currentY += 76;

  // Fuente 5: Riesgos MARA
  drawCard(margin, currentY, contentWidth, 38, 'Fuente 5. Riesgos MARA (Matriz CVP)', colors.pisaNavy, colors.white);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.3);
  doc.setTextColor(...colors.pisaDark);
  const rn05Text = 
    '• Origen de Datos: Base de datos CVP (Tabla BigQuery: psa-intreg-aad.Proyectos_CVP.CVP_Matriz_General).\n' +
    '• Criterio de Selección: Se consideran exclusivamente los registros cuya clasificación en el campo SECCION PPT LINEA corresponda exactamente a: "2 - Alto - Mft Activa".\n' +
    '• Criterio de Exclusión: Se descartan los registros asociados a otras clasificaciones de sección.\n' +
    '• Resultado de Preparación: Incorporación focalizada de riesgos ambientales, seguridad de procesos y líneas de manufactura activa.';
  doc.text(doc.splitTextToSize(rn05Text, contentWidth - 8), margin + 4, currentY + 9.5);

  drawFooter(2);

  // ==========================================
  // PÁGINA 3: INTEGRACIÓN, ESTRUCTURA Y RESUMEN
  // ==========================================
  doc.addPage();
  drawHeader(
    3,
    '3. Integración, Estructura Común y Resumen de Fuentes',
    'Esquema canónico de datos, preservación de origen y resumen de fuentes'
  );

  currentY = 36;

  // Principios de Consolidación
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...colors.pisaNavy);
  doc.text('Principios Generales de Integración y Gobierno de Datos', margin, currentY);
  currentY += 4;

  drawCard(margin, currentY, contentWidth, 44, 'Gobernanza y Normalización de Registros', colors.pisaBorder, colors.white);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...colors.pisaDark);
  const rn06a09Text = 
    '• Trazabilidad de Origen: Cada registro conserva la identificación de su frente original para permitir auditorías y desgloses detallados en el monitor ejecutivo.\n' +
    '• Esquema Canónico: Los datos heterogéneos se normalizan en una estructura estándar de cuatro campos esenciales (Planta, Información, Criticidad, Fuente).\n' +
    '• Aplicación Previa de Filtros: Las reglas de inclusión y exclusión de cada fuente se aplican de forma estricta antes de la etapa de ponderación de riesgo.\n' +
    '• Homologación de Establecimientos: Los nombres de planta se cruzan contra el catálogo maestro institucional de Grupo PiSA; los registros no homologados se aíslan para auditoría y nunca se asumen en riesgo cero.';
  doc.text(doc.splitTextToSize(rn06a09Text, contentWidth - 8), margin + 4, currentY + 9.5);

  currentY += 49;

  // Tabla de Estructura Canónica
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...colors.pisaNavy);
  doc.text('Estructura Canónica de Integración de Datos', margin, currentY);
  currentY += 3;

  const tableEstructuraWidths = [35, contentWidth - 35];
  currentY = drawCustomTable(
    currentY,
    ['Campo Canónico', 'Descripción y Propósito en el Monitor'],
    tableEstructuraWidths,
    [
      ['Planta', 'Establecimiento o instalación operativa al que corresponde el evento de riesgo.'],
      ['Información', 'Descripción detallada, hallazgo, estatus del proyecto o motivo de prevención.'],
      ['Criticidad', 'Clasificación o severidad de riesgo asociada al registro original.'],
      ['Fuente', 'Frente de información de origen (Proyectos Estratégicos, Crisis, Regulatorio, GMP, MARA).']
    ],
    undefined,
    ['left', 'left'],
    6.8
  );

  currentY += 8;

  // Resumen Ejecutivo de Fuentes
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...colors.pisaNavy);
  doc.text('Resumen Ejecutivo de Fuentes y Criterios de Selección', margin, currentY);
  currentY += 3;

  const tableResumenWidths = [42, 28, contentWidth - 70];
  currentY = drawCustomTable(
    currentY,
    ['Fuente', 'Origen Técnico', 'Criterio Principal de Incorporación'],
    tableResumenWidths,
    [
      ['Proyectos Estratégicos', 'SharePoint', 'Totalidad de registros disponibles en lista "Proyectos Estratégicos Unión 25".'],
      ['Casos Crisis', 'BigQuery (Care App)', 'Registros cuyo estatus sea estrictamente diferente de "Concluido".'],
      ['Regulatorio', 'BigQuery (Trámites)', 'Trámites activos que superan exclusiones y tienen TRS_RIESGO o TRS_PREVENCIÓN = TRUE.'],
      ['GMP Regulatorio', 'SharePoint (2 Excel)', 'Información preparada y normalizada de las 7 hojas de matrices de riesgo.'],
      ['Riesgos MARA', 'BigQuery (CVP)', 'Registros de CVP clasificados exactamente como "2 - Alto - Mft Activa".']
    ],
    undefined,
    ['left', 'left', 'left'],
    6.8
  );

  currentY += 6;

  // Tarjeta de resultado de integración
  drawCard(margin, currentY, contentWidth, 18, 'Resultado de la Integración', colors.pisaNavy, [239, 246, 255]);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...colors.pisaDark);
  const resultText = 
    'Conjunto consolidado de registros provenientes de los cinco frentes de información, preparado para la homologación contra el catálogo maestro institucional y la posterior evaluación de criticidad ponderada por planta.';
  doc.text(doc.splitTextToSize(resultText, contentWidth - 7), margin + 3.5, currentY + 7.5);

  drawFooter(3);

  // ==========================================
  // PÁGINA 4: PONDERACIÓN, SEVERIDAD Y FÓRMULAS
  // ==========================================
  doc.addPage();
  drawHeader(
    4,
    '4. Ponderación de Riesgos y Algoritmo de Cálculo',
    'Pesos por fuente, escalas estándar de severidad y límites de saturación'
  );

  currentY = 36;

  // Ponderación de Fuentes
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...colors.pisaNavy);
  doc.text('Distribución Oficial de Pesos por Fuente (Total = 100 pts)', margin, currentY);
  currentY += 3;

  const tablePesosWidths = [46, 22, 20, contentWidth - 88];
  currentY = drawCustomTable(
    currentY,
    ['Fuente de Riesgo', 'Peso Máximo', '% Aporte', 'Justificación Directiva'],
    tablePesosWidths,
    [
      ['Proyectos Estratégicos', '50 pts', '50%', 'Impacto directo en planes de expansión, flujo comercial y compromisos clave.'],
      ['GMP Regulatorio', '15 pts', '15%', 'Cumplimiento de Buenas Prácticas de Fabricación y CAPAs mayores.'],
      ['Riesgos MARA', '15 pts', '15%', 'Análisis de Riesgos Ambientales, seguridad de procesos y manufactura activa.'],
      ['Regulatorio', '10 pts', '10%', 'Trámites sanitarios activos, renovaciones de registros y prevenciones.'],
      ['Casos Crisis', '10 pts', '10%', 'Eventos críticos de contingencia, quejas y alertas de farmacovigilancia.']
    ],
    ['CAPACIDAD TOTAL', '100 pts', '100%', 'Tope teórico máximo de acumulación de riesgo por instalación'],
    ['left', 'center', 'center', 'left'],
    6.5
  );

  currentY += 6;

  // Escala Estándar de Severidad
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...colors.pisaNavy);
  doc.text('Escala Estándar de Severidad y Jerarquía de Riesgo', margin, currentY);
  currentY += 3;

  const cardW = (contentWidth - 9) / 4;

  // Card Crítico
  drawCard(margin, currentY, cardW, 30, '', colors.critico, colors.criticoBg);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...colors.critico);
  doc.text('Crítico', margin + 3, currentY + 6);
  doc.setFontSize(11);
  doc.text('100 pts', margin + cardW - 3, currentY + 6.5, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...colors.pisaDark);
  doc.text('Jerarquía: Nivel 4\nRiesgo inminente de paro de línea o revocación de licencia.', margin + 3, currentY + 13, { maxWidth: cardW - 6 });

  // Card Mayor
  drawCard(margin + cardW + 3, currentY, cardW, 30, '', colors.mayor, colors.mayorBg);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...colors.mayor);
  doc.text('Mayor', margin + cardW + 6, currentY + 6);
  doc.setFontSize(11);
  doc.text('75 pts', margin + (cardW * 2), currentY + 6.5, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...colors.pisaDark);
  doc.text('Jerarquía: Nivel 3\nDesviación relevante con plan correctivo activo.', margin + cardW + 6, currentY + 13, { maxWidth: cardW - 6 });

  // Card Moderada
  drawCard(margin + (cardW + 3) * 2, currentY, cardW, 30, '', colors.moderada, colors.moderadaBg);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...colors.moderada);
  doc.text('Moderada', margin + (cardW + 3) * 2 + 3, currentY + 6);
  doc.setFontSize(11);
  doc.text('50 pts', margin + (cardW + 3) * 2 + cardW - 3, currentY + 6.5, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...colors.pisaDark);
  doc.text('Jerarquía: Nivel 2\nRiesgo operativo bajo control y monitoreo en planta.', margin + (cardW + 3) * 2 + 3, currentY + 13, { maxWidth: cardW - 6 });

  // Card Bajo
  drawCard(margin + (cardW + 3) * 3, currentY, cardW, 30, '', colors.bajo, colors.bajoBg);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...colors.bajo);
  doc.text('Bajo', margin + (cardW + 3) * 3 + 3, currentY + 6);
  doc.setFontSize(11);
  doc.text('25 pts', margin + (cardW + 3) * 3 + cardW - 3, currentY + 6.5, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...colors.pisaDark);
  doc.text('Jerarquía: Nivel 1\nDesempeño dentro de parámetros estándar.', margin + (cardW + 3) * 3 + 3, currentY + 13, { maxWidth: cardW - 6 });

  currentY += 35;

  // Fórmulas de Cálculo y Saturación
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...colors.pisaNavy);
  doc.text('Fórmulas Matemáticas de Ponderación e Integración', margin, currentY);
  currentY += 3;

  drawCard(margin, currentY, contentWidth, 54, 'Algoritmo de Cálculo y Límites de Saturación', colors.pisaBlue, colors.white);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  doc.setTextColor(...colors.pisaDark);
  const formulaText = 
    '1. Contribución Individual por Evento:\n' +
    '   Puntos del Evento = (Severidad Estándar × Peso Máximo de la Fuente) / 100\n' +
    '   Ejemplo: Evento Crítico (100) en Proyectos Estratégicos = (100 × 50) / 100 = 50.0 pts.\n' +
    '   Ejemplo: Evento Mayor (75) en GMP Regulatorio = (75 × 15) / 100 = 11.25 pts.\n\n' +
    '2. Límite de Saturación por Fuente (Tope Anti-Saturación):\n' +
    '   Puntos Fuente = MÍNIMO ( Suma de Puntos de Eventos de la Fuente, Peso Máximo de la Fuente )\n' +
    '   Propósito: Evita que la acumulación excesiva de eventos menores distorsione el riesgo global más allá del peso asignado.\n\n' +
    '3. Índice General de Riesgo de la Planta (Escala 0 a 100 pts):\n' +
    '   Índice General = Suma de Puntos Efectivos de las 5 Fuentes (redondeado a 1 decimal).';
  doc.text(doc.splitTextToSize(formulaText, contentWidth - 8), margin + 4, currentY + 9.5);

  drawFooter(4);

  // ==========================================
  // PÁGINA 5: CLASIFICACIÓN, REGLA DE ORO Y MONITOR
  // ==========================================
  doc.addPage();
  drawHeader(
    5,
    '5. Clasificación, Principio de No Dilución y Uso del Monitor',
    'Umbrales de riesgo, blindaje directivo de criticidad y guía de la matriz ejecutiva'
  );

  currentY = 36;

  // Umbrales de Clasificación del Índice
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...colors.pisaNavy);
  doc.text('Clasificación del Índice General de Riesgo (0 a 100 pts)', margin, currentY);
  currentY += 3;

  const umbralW = (contentWidth - 9) / 4;

  // Crítico
  drawCard(margin, currentY, umbralW, 25, '', colors.critico, colors.criticoBg);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...colors.critico);
  doc.text('Crítico (80 – 100 pts)', margin + 3, currentY + 6);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...colors.pisaDark);
  doc.text('Intervención ejecutiva urgente y asignación de recursos inmediata.', margin + 3, currentY + 11.5, { maxWidth: umbralW - 6 });

  // Mayor
  drawCard(margin + umbralW + 3, currentY, umbralW, 25, '', colors.mayor, colors.mayorBg);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...colors.mayor);
  doc.text('Mayor (50 – 79 pts)', margin + umbralW + 6, currentY + 6);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...colors.pisaDark);
  doc.text('Seguimiento prioritario semanal y plan de mitigación activo.', margin + umbralW + 6, currentY + 11.5, { maxWidth: umbralW - 6 });

  // Moderada
  drawCard(margin + (umbralW + 3) * 2, currentY, umbralW, 25, '', colors.moderada, colors.moderadaBg);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...colors.moderada);
  doc.text('Moderada (25 – 49 pts)', margin + (umbralW + 3) * 2 + 3, currentY + 6);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...colors.pisaDark);
  doc.text('Monitoreo regular operativo dentro de comités de planta.', margin + (umbralW + 3) * 2 + 3, currentY + 11.5, { maxWidth: umbralW - 6 });

  // Bajo
  drawCard(margin + (umbralW + 3) * 3, currentY, umbralW, 25, '', colors.bajo, colors.bajoBg);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...colors.bajo);
  doc.text('Bajo (0 – 24 pts)', margin + (umbralW + 3) * 3 + 3, currentY + 6);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...colors.pisaDark);
  doc.text('Operación estable bajo estándares de calidad y control.', margin + (umbralW + 3) * 3 + 3, currentY + 11.5, { maxWidth: umbralW - 6 });

  currentY += 30;

  // Regla de Oro: Protección de Criticidad Máxima
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...colors.pisaNavy);
  doc.text('Regla de Oro: Protección de Criticidad Máxima (Principio de No Dilución)', margin, currentY);
  currentY += 3;

  drawCard(margin, currentY, contentWidth, 38, 'Principio de Blindaje Directivo contra Dilución de Riesgo', colors.critico, [254, 242, 242]);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  doc.setTextColor(...colors.pisaDark);
  const rn10Text = 
    'En la gestión directiva de riesgos farmacéuticos, NINGÚN evento grave debe quedar enmascarado por un promedio numérico bajo.\n\n' +
    '• Criterio Fundamental: La clasificación final de una planta NUNCA puede ser inferior a la criticidad más alta registrada entre sus eventos individuales.\n' +
    '• Aplicación Práctica: Si una planta tiene un Índice Acumulado de 20 pts (nivel Bajo), pero presenta AL MENOS UN EVENTO CRÍTICO en cualquier fuente, la planta se clasifica y colorea automáticamente como CRÍTICA en todos los tableros y mapas.\n\n' +
    'Fórmula de Blindaje: Criticidad Final = MÁXIMO ( Criticidad por Índice Acumulado, Criticidad Máxima Individual )';
  doc.text(doc.splitTextToSize(rn10Text, contentWidth - 8), margin + 4, currentY + 9.5);

  currentY += 43;

  // Guía de la Matriz N1: Cuadrantes
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...colors.pisaNavy);
  doc.text('Guía de Interpretación de la Matriz de Exposición al Riesgo (N1)', margin, currentY);
  currentY += 3;

  const quadW = (contentWidth - 4) / 2;

  // Q1
  drawCard(margin, currentY, quadW, 24, 'Q1. Prioritaria (Alta Severidad / Alto Volumen)', colors.critico, colors.criticoBg);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(...colors.pisaDark);
  doc.text('Múltiples focos de riesgo y alta severidad. Requiere intervención ejecutiva y reasignación de recursos.', margin + 3.5, currentY + 9.5, { maxWidth: quadW - 7 });

  // Q2
  drawCard(margin + quadW + 4, currentY, quadW, 24, 'Q2. Vigilancia Especial (Alta Severidad / Bajo Volumen)', colors.mayor, colors.mayorBg);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(...colors.pisaDark);
  doc.text('Pocos eventos pero de impacto crítico o mayor (ej. riesgo regulatorio puntual). Seguimiento sin demora.', margin + quadW + 7.5, currentY + 9.5, { maxWidth: quadW - 7 });

  currentY += 27;

  // Q3
  drawCard(margin, currentY, quadW, 24, 'Q3. Acumulación (Baja Severidad / Alto Volumen)', colors.moderada, colors.moderadaBg);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(...colors.pisaDark);
  doc.text('Alto volumen de hallazgos menores. Alerta preventiva para evitar degradación de la capacidad operativa.', margin + 3.5, currentY + 9.5, { maxWidth: quadW - 7 });

  // Q4
  drawCard(margin + quadW + 4, currentY, quadW, 24, 'Q4. Regular (Baja Severidad / Bajo Volumen)', colors.bajo, colors.bajoBg);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(...colors.pisaDark);
  doc.text('Operación controlada con mínima incidencia. Mantiene estabilidad y cumplimiento en procesos clave.', margin + quadW + 7.5, currentY + 9.5, { maxWidth: quadW - 7 });

  drawFooter(5);

  // Generar y abrir en nueva pestaña
  const blob = doc.output('blob');
  const url = URL.createObjectURL(blob);
  window.open(url, '_blank');
}
