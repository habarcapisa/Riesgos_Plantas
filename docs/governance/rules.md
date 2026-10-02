# Gobernanza y reglas

## Reglas obligatorias

1. Actual = es_ultimo_mes_visible_actual = 1.
2. Visual = mostrar_en_visuales = 1.
3. No modificar fuente.
4. No inventar probabilidad ni impacto.
5. No mezclar escalas sin validar.
6. Documentar supuestos.

## Umbrales iniciales

- gap_vs_plan <= -0.15 en crÃ­tico: Escalar.
- crÃ­tico con proyectos_sin_proyecto > 0: Asignar ruta.
- proyectos_atrasados > 0 y gap < 0: Plan de recuperaciÃ³n.
- avance >= 1: Validar cierre documental.

## Pendientes

- Confirmar tabla real.
- Confirmar escala 0-1 o 0-100.
- Confirmar estatus oficiales.
- Confirmar dueÃ±o de riesgo.
- Confirmar si existe probabilidad/impacto.

## Capa Ejecutiva Por Planta

La capa ejecutiva es la lectura principal del MVP y se construye sobre el modelo operativo existente. No elimina las reglas de `es_ultimo_mes_visible_actual`, `mostrar_en_visuales`, normalización de riesgo, diferencia vs plan, exposición residual, prioridad accionable ni acción sugerida.

### Estados Oficiales

El color base depende solo del nivel de riesgo vigente:

- Verde: solo riesgos menores vigentes.
- Amarillo: al menos un riesgo mayor vigente y ningun riesgo critico.
- Rojo: al menos un riesgo critico vigente.
- Gris: riesgo sin nivel asignado, informacion insuficiente o sin riesgos visibles.
- Amarillo prendido: riesgo nuevo no critico, siempre que el color base no sea rojo.
- Rojo prendido: color base rojo con riesgo nuevo, o riesgo nuevo critico.

Avance, plan, brecha, proyectos atrasados y proyectos sin ruta son contexto operativo y priorizacion. No cambian el color base.

### Riesgo nuevo

La senal visual adicional solo tiene dos estados: sin riesgo nuevo o con riesgo nuevo. El halo significa riesgo nuevo posterior al 31/01/2026. No se usan estados visibles como foco intenso, foco intermitente o foco critico. SRAM permanece como contexto, pero no activa la senal visual principal.

### Orden De Evaluación

1. Evaluar si la entidad tiene datos visibles del corte.
2. Normalizar el nivel de riesgo.
3. Determinar el nivel dominante: Critico > Mayor > Menor > Sin clasificar.
4. Asignar color base por nivel dominante.
5. Evaluar si existe riesgo nuevo con `fecha_inicio_del_riesgo > 2026-01-31`.
6. Intensificar a amarillo prendido o rojo prendido si aplica.
7. Mantener el modelo operativo para explicar avance, plan, brecha, proyectos y accion sugerida.

## Reglas De Ordenamiento Y Lectura Visual

El orden de cada visual debe ser explícito para evitar interpretaciones incorrectas. La interfaz debe mostrar el criterio de orden o ubicación junto al gráfico, tabla o ranking.

### KPI cards

- Criterio: orden de lectura ejecutivo.
- Lectura: estado general del corte, criticidad, avance contra plan, carga operativa y foco regulatorio.
- No es ranking; son señales de diagnóstico rápido.

### Mapa ejecutivo por planta

- Criterio: posición fija por planta.
- No es ranking dinámico.
- Eje horizontal: complejidad operativa baja, media y alta.
- Eje vertical: marco sanitario nacional o internacional.
- Tamaño de burbuja: margen mensual relativo.
- Color: nivel de riesgo dominante.
- Halo: riesgo nuevo posterior al 31/01/2026.

### Mapa operativo por avance

- Criterio: ubicación por severidad y cumplimiento contra plan.
- Derecha: mayor nivel de riesgo original.
- Abajo: mayor atraso contra plan.
- Tamaño: cantidad de proyectos asociados.
- Color: estado actual del riesgo.
- Halo: riesgo nuevo posterior al 31/01/2026.

### Riesgos que requieren revisión

- Criterio: mayor nivel de atención primero.
- Orden: descendente por prioridad ajustada.
- Factores: criticidad, riesgo nuevo, avance pendiente, diferencia contra plan, proyectos atrasados y riesgos sin proyecto.
- Uso: decidir qué revisar primero.

### Histórico mensual de riesgo

- Criterio: planta estable y meses en secuencia.
- Plantas: mantienen el orden fijo del mapa ejecutivo.
- Meses: orden cronológico de izquierda a derecha.
- Puntos: color oficial mensual.
- Halo: riesgo nuevo en el mes correspondiente.

### Riesgo acumulado por planta

- Criterio: mayor carga total de atención primero.
- Orden: descendente por suma de prioridad ajustada de los riesgos visibles de la planta.
- Factores: riesgos criticos, proyectos atrasados, riesgos sin proyecto y riesgos nuevos.
- Uso: identificar plantas con mayor concentración de atención.

### Avance mensual contra plan

- Criterio: tiempo de izquierda a derecha.
- No es ranking de planta ni de riesgo.
- Lectura: avance real, plan y diferencia contra plan por mes.

### Reporte y datos

- Lectura ejecutiva: top por nivel de atención.
- Tabla gerencial: orden inicial por nivel de atención descendente.
- La tabla puede reordenarse manualmente por columna sin cambiar reglas de negocio.
