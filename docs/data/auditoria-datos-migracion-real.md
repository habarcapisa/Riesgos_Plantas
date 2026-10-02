# Auditoría de datos requeridos para migrar el Monitor de Riesgos en Plantas de mock a datos reales

## Alcance de esta auditoría

Este documento identifica qué información necesita el dashboard actual para entregar los mismos resultados con datos reales. No define SQL final, no conecta fuentes productivas y no propone nombres reales de tablas. El objetivo es que el dueño de datos pueda comparar sus fuentes disponibles contra las necesidades funcionales del monitor.

Archivos revisados: `AGENTS.md`, `README.md`, documentación de producto, gobernanza, diseño, contrato de datos, tipos TypeScript, API frontend, dashboard principal, componentes de mapas, ranking, histórico, tabla gerencial, PDF/Excel, reglas de riesgo y servicios mock del backend.

## 1. Resumen ejecutivo

El dashboard actual ya opera como un monitor integral y no como una visual aislada. Para migrarlo de mock a datos reales se requieren cuatro bloques de información:

1. **Base de riesgos, proyectos y avance mensual**: riesgos visibles, plantas asociadas, criticidad, tipo de mitigación, avance real, avance planeado, diferencia contra plan, proyectos atrasados, proyectos sin plan y fechas objetivo.
2. **Eventos detonadores**: RAM, SRAM, quejas críticas, CCILE, casos de crisis y, en segunda etapa, eventos de TracWise como desviaciones, CAPA, OOS/FDE, RID, recurrencias y sistemas críticos.
3. **Catálogos maestros**: plantas, homologación de nombres, productos, lotes, líneas, evento detonador, severidad, semáforo, marco sanitario, complejidad, posición fija del mapa y margen mensual por planta.
4. **Capa semántica calculada**: estado base, foco prendido, color final, score de atención, acción sugerida, motivo del color, ranking, KPIs, histórico mensual por planta y tabla gerencial.

La brecha principal no está en dibujar el dashboard, sino en **atribuir correctamente cada riesgo/evento a planta, producto, lote y mes**. Si esa relación no existe o no está homologada, el foco no debe prenderse automáticamente porque se perdería trazabilidad.

Hallazgos clave:

- El mock actual mezcla datos fuente y datos derivados en los mismos objetos. En datos reales deben separarse en tablas/vistas.
- El mapa ejecutivo y el histórico por planta dependen hoy de datasets mock específicos; en modo BigQuery real esos endpoints todavía no tienen implementación funcional.
- Varias reglas se recalculan en frontend (`computeKpis`, `buildPlantSummary`, `buildManagementRows`, `buildMonthlyHistory`, semáforo operativo y score de histórico). Para producción deben migrarse a backend o capa semántica.
- El dashboard necesita conservar dos niveles: riesgo/proyecto operativo y estado ejecutivo por planta.
- El histórico mensual visible debe venir de una fuente mensual real, no de escenarios simulados.

## 2. Inventario de datasets mock actuales

### 2.1 `MOCK_RISKS`

Dataset principal de riesgos actuales. Alimenta `/api/risks/current`, `/api/risks/kpis`, `/api/risks/bubble`, `/api/risks/operational-map`, `/api/risks/priority`, `/api/risks/by-plant` y gran parte de los cálculos del frontend.

| Campo | Tipo actual | Significado de negocio | Naturaleza | Origen real esperado | Requerido |
|---|---|---|---|---|---|
| `riesgo` | string | Nombre/descripción del riesgo | Fuente | Tabla de riesgos/proyectos | Sí |
| `anio_plp` | number | Año del plan/corte | Fuente | Tabla de riesgos/proyectos | Sí |
| `fecha_mes` | string date | Mes del registro | Fuente | Tabla mensual de riesgos | Sí |
| `mes` | string | Nombre visible del mes | Derivado/fuente | Fecha de corte o calendario | Sí |
| `indicador_calidad` | string | Indicador o tipo de riesgo asociado | Fuente/catálogo | Tabla de riesgos o catálogo de indicadores | Sí |
| `unidad_negocio` | string | Unidad de negocio | Fuente/catálogo | Tabla de riesgos o catálogo organizacional | Deseable |
| `Plantas` | string | Planta(s) asociadas al riesgo | Fuente no normalizada | Tabla riesgo-planta o campo a homologar | Sí |
| `num_riesgo` | number | Número interno del riesgo | Fuente | Tabla de riesgos | Sí |
| `riesgo_ordenado` | string | Código visible tipo R 3 | Derivado/fuente | Tabla de riesgos o regla de presentación | Sí |
| `tipo_de_proyecto` | string | Contención, remediación u otro | Fuente | Tabla de proyectos | Sí |
| `clasificacion_de_proyecto` | string | Operativo, inversión u otra | Fuente/catálogo | Tabla de proyectos | Deseable |
| `nivel_de_riesgo` | string | Criticidad original | Fuente | Tabla de riesgos | Sí |
| `nivel_de_riesgo_norm` | string | Criticidad homologada | Derivado | Regla semántica | Sí |
| `avg_avance_real_ajustado` | number | Avance real de mitigación | Fuente/derivado | Tabla de proyectos/avance mensual | Sí |
| `avg_plan_relativo_anio` | number | Avance planeado del corte | Fuente/derivado | Tabla de plan mensual | Sí |
| `gap_vs_plan` | number | Diferencia real menos plan | Derivado | Vista semántica | Sí |
| `total_proyectos` | number | Proyectos asociados al riesgo | Fuente/derivado | Tabla de proyectos, agregada por riesgo | Sí |
| `proyectos_completados` | number | Proyectos terminados | Fuente/derivado | Tabla de proyectos | Sí |
| `proyectos_atrasados` | number | Proyectos fuera de tiempo | Fuente/derivado | Tabla de proyectos con fecha/status | Sí |
| `proyectos_sin_proyecto` | number | Riesgos sin ruta/plan | Fuente/derivado | Tabla de riesgos/proyectos | Sí |
| `proyectos_en_tiempo` | number | Proyectos en tiempo | Fuente/derivado | Tabla de proyectos | Deseable |
| `fecha_objetivo_final` | string date | Fecha compromiso | Fuente | Tabla de proyectos/riesgos | Sí |
| `estatus_riesgo` | string | Estado operativo del riesgo | Fuente/derivado | Tabla de riesgos o regla semántica | Deseable |
| `tipo_de_proyecto_final` | string | Tipo homologado | Derivado/catálogo | Catálogo de tipo de mitigación | Sí |
| `peso_nivel_riesgo` | number | Peso de criticidad | Derivado | Regla Crítico=5, Mayor=3, Menor=1 | Sí |
| `exposicion_residual` | number | Riesgo pendiente por mitigar | Derivado | Vista semántica | Sí |
| `score_prioridad` | number | Prioridad base | Derivado | Vista semántica | Sí |
| `accion_sugerida` | string | Acción recomendada por regla | Derivado | Motor de reglas | Sí |
| `semaforo_riesgo` | string | Color base del riesgo | Derivado | Motor de reglas | Sí |
| `nivel_foco_regulatorio` | string | Estado textual del foco | Derivado | Eventos detonadores + regla | Sí |
| `eventos_foco_regulatorio` | string[] | Eventos asociados al foco | Fuente/derivado | Fact de eventos detonadores | Sí |
| `fuente_foco_regulatorio` | string | Origen del evento | Fuente | Sistema fuente de evento | Sí |
| `score_foco_regulatorio` | number | Intensidad del foco | Derivado | Regla de evento/severidad/cluster | Sí |
| `accion_regulatoria_sugerida` | string | Acción por detonador | Derivado | Motor de reglas | Deseable |
| `tiene_foco_regulatorio` | boolean | Si prende foco | Derivado | Eventos vigentes + regla | Sí |
| `estado_foco_regulatorio` | string | Prendido/apagado | Derivado | Regla de foco | Sí |
| `color_foco_regulatorio` | string | Color auxiliar del foco | Derivado | Regla visual | Deseable |
| `eventos_detonadores_count` | number | Número de eventos activos | Derivado | Fact eventos | Sí |
| `max_peso_total_evento` | number | Mayor peso de evento | Derivado | Fact evento score | Sí |
| `suma_peso_total_evento` | number | Suma de pesos de eventos | Derivado | Fact evento score | Deseable |
| `ultimo_evento_detonador` | string/date | Último evento registrado | Fuente/derivado | Fact eventos | Deseable |
| `tipo_evento_principal` | string | Evento dominante | Derivado | Regla de dominancia por peso/vigencia | Sí |
| `subtipo_evento_principal` | string | Subtipo del evento | Fuente | Sistema fuente de evento | Deseable |
| `motivo_foco_principal` | string | Explicación del foco | Derivado | Motor de reglas | Sí |
| `score_prioridad_base` | number | Score sin foco | Derivado | Vista semántica | Sí |
| `score_prioridad_activada` | number | Score con foco | Derivado | Vista semántica | Sí |
| `score_prioridad_ajustado` | number | Score final usado en ranking | Derivado | Vista semántica | Sí |
| `incremento_por_foco` | number | Aumento por detonador | Derivado | Regla de foco | Deseable |
| `ranking_motivo_prioridad` | string | Razón compacta del ranking | Derivado | Motor de reglas | Deseable |
| `eventos_detonadores` | array | Detalle de eventos | Fuente/derivado | Fact eventos detonadores | Sí |
| `producto_asociado` | string | Producto principal asociado | Fuente/catálogo | Evento, riesgo, proyecto o producto-planta | Sí cuando aplique |
| `productos_asociados` | string[] | Productos asociados | Fuente/catálogo | Evento/riesgo/proyecto | Deseable |
| `proyectos_asociados` | array | Proyectos que explican el riesgo | Fuente | Tabla de proyectos detalle | Sí |

### 2.2 `MOCK_HISTORY`

Dataset mensual agregado. Está disponible en `/api/risks/history`, aunque el dashboard actual reconstruye el gráfico mensual desde `MOCK_RISKS` en `Dashboard.tsx`.

| Campo | Tipo actual | Significado | Naturaleza | Origen real esperado | Requerido |
|---|---|---|---|---|---|
| `anio_plp` | number | Año del corte | Fuente | Calendario/tabla mensual | Sí |
| `fecha_mes` | string date | Mes del corte | Fuente | Tabla histórica | Sí |
| `mes` | string | Mes visible | Derivado/fuente | Calendario | Sí |
| `avance_promedio` | number | Promedio de avance real | Derivado | Vista histórica | Sí |
| `plan_promedio` | number | Promedio de plan | Derivado | Vista histórica | Sí |
| `gap_promedio` | number | Avance menos plan | Derivado | Vista histórica | Sí |
| `riesgos_criticos_fuera_de_plan` | number | Críticos con gap negativo | Derivado | Vista histórica | Sí |
| `proyectos_atrasados` | number | Proyectos atrasados del mes | Derivado | Vista histórica | Sí |

### 2.3 `PLANT_POSITION_CATALOG`

Catálogo visual del mapa ejecutivo. Alimenta posición fija, marco sanitario, complejidad, margen y orden.

| Campo | Tipo actual | Significado | Naturaleza | Origen real esperado | Requerido |
|---|---|---|---|---|---|
| `plantId` | string | Identificador estable de planta | Catálogo | Catálogo oficial de plantas | Sí |
| `plantName` | string | Nombre visible | Catálogo | Catálogo oficial/homologado | Sí |
| `marcoSanitario` | string | Nacional o Internacional | Catálogo | Catálogo de planta/marco sanitario | Sí |
| `complexityBand` | string | Baja, Media, Alta | Catálogo/regla | Catálogo de complejidad operativa | Sí |
| `x` | number | Posición horizontal fija | Catálogo visual | Catálogo de posición | Sí |
| `y` | number | Posición vertical fija | Catálogo visual | Catálogo de posición | Sí |
| `revenueSize` | number | Tamaño relativo normalizado | Derivado | Margen/ingresos por planta | Sí para burbujas |
| `bubbleSize` | number | Tamaño visual final | Derivado | Regla de escala visual | Deseable |
| `displayOrder` | number | Orden estable | Catálogo | Catálogo de posición | Sí |
| `isActive` | boolean | Planta activa en visual | Catálogo | Catálogo de plantas | Sí |
| `monthlyMargin` | number | Margen mensual | Fuente | Fuente financiera o proxy aprobado | Deseable alto |
| `monthlyMarginSourceName` | string | Nombre fuente del margen | Catálogo/homologación | Catálogo margen-planta | Deseable |
| `monthlyMarginScaleLabel` | string | Explicación de escala | Derivado | Regla visual | Deseable |

### 2.4 `PLANT_MONTHLY_MARGIN`

Tabla mock de margen por planta usada para dimensionar burbujas.

| Campo | Tipo actual | Significado | Naturaleza | Origen real esperado | Requerido |
|---|---|---|---|---|---|
| `plantId` | string key | Planta | Catálogo | Catálogo oficial de plantas | Sí |
| `margin` | number | Margen mensual bruto | Fuente | Fuente financiera aprobada | Deseable alto |
| `sourceName` | string | Nombre como viene en fuente | Fuente/homologación | Catálogo financiero | Deseable |

### 2.5 `MOCK_PLANT_RISK_INPUTS`

Dataset de entradas para calcular el estado ejecutivo por planta. Alimenta `/api/risks/executive-map`, `/api/risks/plant-detail/{plant_id}` y contexto del histórico por planta.

| Campo | Tipo actual | Significado | Naturaleza | Origen real esperado | Requerido |
|---|---|---|---|---|---|
| `plantId`, `plantName` | string | Planta | Catálogo | Catálogo oficial de plantas | Sí |
| `month`, `year` | string/number | Corte | Fuente | Calendario/tabla mensual | Sí |
| `hasData` | boolean | Hay datos suficientes | Derivado | Regla de completitud | Sí |
| `hasActiveMajorContainmentOrRemediationRisk` | boolean | Riesgo mayor vigente | Derivado | Riesgos/proyectos por planta | Sí |
| `hasActiveCriticalContainmentOrRemediationRisk` | boolean | Riesgo crítico vigente | Derivado | Riesgos/proyectos por planta | Sí |
| `activeMajorRiskCount`, `activeCriticalRiskCount` | number | Conteo por criticidad | Derivado | Vista por planta | Sí |
| `containmentRiskCount`, `remediationRiskCount` | number | Conteo por tipo de mitigación | Derivado | Vista por planta | Sí |
| `hasActiveCrisisCase`, `hasHighCrisisCase`, `activeCrisisCaseCount` | boolean/number | Casos de crisis activos | Fuente/derivado | Fuente de crisis | Sí para foco |
| `hasActiveComplaint` | boolean | Queja activa | Fuente/derivado | Quejas RAM/SRAM/CCILE/calidad | Sí para foco |
| `hasSRAM`, `hasRAM`, `hasFalsificado`, `hasCCILE` | boolean | Tipos de detonador | Fuente/derivado | Fuentes de eventos | Sí para foco |
| `hasActiveTriggerEvent` | boolean | Cualquier detonador vigente | Derivado | Fact eventos | Sí |
| `maxTriggerWeight` | number | Peso máximo de evento | Derivado | Fact evento score | Sí |
| `triggerEventCount` | number | Eventos activos | Derivado | Fact eventos | Sí |
| `triggerEventTypes` | string[] | Tipos de eventos | Fuente/derivado | Fact eventos + catálogo | Sí |
| `relatedProducts` | string[] | Productos relacionados | Fuente/catálogo | Eventos/riesgos/producto-planta | Sí cuando aplique |
| `relatedProjects` | string[] | Proyectos relacionados | Fuente | Tabla de proyectos | Sí |
| `reasonSummary` | string | Motivo del color | Derivado | Motor de reglas | Sí |
| `actionSuggestion` | string | Acción sugerida | Derivado | Motor de reglas | Sí |
| `explainingRisks` | array | Riesgos que explican el estado de planta | Derivado/fuente | Riesgos asociados a planta | Sí |

### 2.6 `PLANT_HISTORY_SCENARIOS`

Escenario mock de estados mensuales por planta.

| Campo | Tipo actual | Significado | Naturaleza | Origen real esperado | Requerido |
|---|---|---|---|---|---|
| `plantId` | string key | Planta | Catálogo | Catálogo oficial de plantas | Sí |
| `states[]` | string[] | Estado por mes | Derivado | Vista estado final planta-mes | Sí |

### 2.7 `RISK_PRODUCT_PROJECT_CONTEXT`, `SUPPLEMENTAL_PLANT_RISK_CONTEXT`, `RISK_CONTEXT_BY_CODE`

Datasets auxiliares que enriquecen riesgos y plantas con productos/proyectos.

| Campo | Tipo actual | Significado | Naturaleza | Origen real esperado | Requerido |
|---|---|---|---|---|---|
| `riskCode` / `riesgo` | string key | Llave de relación | Mock | Riesgo ID estable | Sí |
| `producto_asociado` | string | Producto principal | Fuente/catálogo | Producto asociado a riesgo/evento/proyecto | Sí cuando aplique |
| `productos_asociados` | string[] | Productos relacionados | Fuente/catálogo | Relación riesgo-producto/evento-producto | Deseable |
| `proyectos_asociados` | array | Proyectos relacionados | Fuente | Tabla de proyectos detalle | Sí |
| `projectName` | string | Nombre de proyecto | Fuente | Tabla de proyectos | Sí |
| `projectType` | string | Tipo del proyecto | Fuente/catálogo | Catálogo tipo proyecto | Sí |
| `plantName` | string | Planta del proyecto | Fuente/catálogo | Proyecto-planta homologado | Sí |
| `status` | string | Estado del proyecto | Fuente | Tabla de proyectos | Sí |
| `progress`, `plan` | number | Avance y plan | Fuente/derivado | Tabla de avance | Sí |

## 3. Visuales del dashboard y datos requeridos

### A. KPIs ejecutivos

Necesitan:

- Riesgos visibles del corte actual.
- Criticidad normalizada.
- Gap contra plan.
- Avance real y plan.
- Conteos de proyectos por estado.
- Riesgos sin plan/proyecto.
- Exposición residual.
- Focos prendidos.
- Críticos con foco.
- Score de foco total.

Hoy se calculan en backend para `/api/risks/kpis`, pero la vista actual del dashboard los recalcula en frontend desde `/api/risks/current`. En real, deben venir de una vista semántica o endpoint central para evitar diferencias.

### B. Mapa ejecutivo por planta

Necesita:

- `plant_id`, nombre homologado y alias visible.
- Marco sanitario: Nacional/Internacional.
- Complejidad operativa: Baja/Media/Alta.
- Posición fija `x/y`.
- Margen mensual o proxy aprobado para tamaño de burbuja.
- Estado base de la planta.
- Eventos detonadores vigentes.
- Foco prendido/apagado.
- Color final oficial.
- Motivo del color.
- Riesgos y proyectos que explican el estado.
- Productos relacionados cuando existan eventos o riesgos por producto.
- Acción sugerida.

El endpoint `/api/risks/executive-map` actualmente solo funciona en modo mock. En modo real debe alimentarse de una vista final por planta-mes.

### C. Mapa operativo por avance

Necesita:

- Riesgo, código de riesgo y planta(s).
- Nivel de riesgo normalizado y peso.
- Avance real.
- Avance planeado.
- Gap contra plan.
- Total de proyectos.
- Proyectos atrasados y sin proyecto.
- Semáforo base del riesgo.
- Evento detonador principal, foco y score ajustado.
- Productos/proyectos asociados para tooltip.
- Acción sugerida.

Granularidad recomendada: riesgo-mes, con relación normalizada a planta y proyectos.

### D. Ranking de riesgos que requieren revisión

Necesita:

- Riesgo y código.
- Planta(s).
- Estado semafórico.
- Foco prendido/apagado.
- Evento principal.
- Producto principal.
- Número de proyectos.
- Gap, atrasos y score ajustado.
- Acción sugerida.

Orden actual: prioridad ajustada descendente. En real, este orden debe salir de backend/capa semántica, no de ordenamiento local únicamente.

### E. Histórico mensual por planta

Necesita:

- Planta.
- Mes/año.
- Estado final mensual.
- Foco mensual.
- Motivo mensual.
- Evento(s) mensual(es).
- Producto/proyecto asociado.
- Score o nivel de criticidad mensual.
- Cambio contra mes anterior.
- Acción sugerida vigente.

Hoy se apoya en `PLANT_HISTORY_SCENARIOS`; por lo tanto, para datos reales se requiere una vista `planta-mes` con estado calculado por cada corte.

### F. Vista por planta / riesgo acumulado

Necesita:

- Planta.
- Total de riesgos asociados.
- Riesgos críticos.
- Riesgos críticos fuera de plan.
- Proyectos atrasados.
- Riesgos sin proyecto.
- Exposición residual total.
- Score total de prioridad ajustada.
- Focos prendidos.
- Eventos RAM/SRAM.
- Semáforo de planta.

Hoy se agrega en frontend con `split(Plantas)`. En real se recomienda una relación normalizada riesgo-planta.

### G. Tabla gerencial

Necesita:

- Planta.
- Marco sanitario.
- Estado final.
- Foco.
- Evento principal.
- Nivel de atención.
- Riesgo principal.
- Criticidad.
- Tipo de mitigación.
- Conteos de críticos/mayores.
- Atrasados/sin plan.
- Avance, plan y diferencia.
- Producto.
- Motivo del color.
- Último cambio relevante.
- Acción sugerida.
- Corte.
- Margen mensual.

Hoy se construye en frontend combinando plantas ejecutivas, riesgos filtrados e histórico. En producción conviene exponer una vista específica para tabla gerencial.

### H. Excel

Exporta las mismas columnas de la tabla gerencial:

- Planta, marco sanitario, estado, foco, evento principal, nivel de atención, riesgo principal, criticidad, tipo, críticos, mayores, atrasados, sin plan, avance, plan, diferencia vs plan, producto, acción sugerida, motivo, último cambio, corte y margen mensual.

Debe alimentarse de la misma vista que la tabla gerencial para evitar diferencias entre pantalla y descarga.

### I. PDF ejecutivo

Necesita:

- KPIs filtrados.
- Filtros activos.
- Top de prioridades por nivel de atención.
- Tabla resumida ejecutiva.
- Planta líder y riesgo principal.
- Producto cuando aplique.
- Nota de interpretación del semáforo/foco.

Debe usar el mismo dataset filtrado que tabla gerencial y ranking.

## 4. Relaciones simuladas actualmente

| Relación | Llave mock actual | Llave real requerida | Necesidad | Riesgo si no existe |
|---|---|---|---|---|
| Riesgo -> planta | Campo texto `Plantas`, separado por coma | `riesgo_id` + `plant_id` en tabla puente | Obligatoria | No se puede filtrar ni agregar por planta con trazabilidad |
| Planta -> posición fija | `plantId` | `plant_id` homologado | Obligatoria para mapa ejecutivo | La planta puede desaparecer o quedar mal ubicada |
| Planta -> margen | `plantId` en `PLANT_MONTHLY_MARGIN` | `plant_id` + mes en fuente financiera | Deseable alto | Tamaño de burbuja quedaría mock o fijo |
| Riesgo -> proyecto | Array embebido `proyectos_asociados` | `riesgo_id` + `project_id` | Obligatoria | No se explican atrasos ni acciones |
| Riesgo -> producto | `producto_asociado`, `productos_asociados` | `riesgo_id`/`project_id`/`event_id` + `product_id` | Obligatoria cuando riesgo/evento es por producto | Tooltip y reporte pierden contexto de producto |
| Evento -> riesgo | Array `eventos_detonadores` dentro del riesgo | `event_id` relacionado a `riesgo_id` o regla de atribución | Deseable/obligatoria según fuente | Puede prender foco en riesgo equivocado |
| Evento -> planta | `planta_homologada` o `plantId` | `event_id` + `plant_id` homologado | Obligatoria para foco de planta | El foco no debe prenderse automáticamente |
| Evento -> producto/lote | Campos embebidos | `event_id` + `product_id` + `lot_id` | Deseable alto | Se pierde causalidad RAM/SRAM/queja |
| Planta -> histórico mensual | `plantId` + escenario array | `plant_id` + `fecha_mes` | Obligatoria | No se puede mostrar tendencia real |
| Planta -> riesgo explicativo | `explainingRisks.riskCode` | `plant_id` + `risk_id` + corte | Obligatoria | Panel lateral no puede justificar color |
| Filtros -> datasets | Estado global frontend | Parámetros backend/vistas con misma semántica | Obligatoria | KPI, mapa, ranking y exportes pueden no cuadrar |

## 5. Campos fuente vs campos derivados

### Deben venir de fuentes reales o tablas base

- Riesgo: identificador, nombre, número, fecha/mes, vigencia, criticidad original.
- Planta: planta reportada, centro, sitio, razón social si aplica.
- Proyecto: nombre, tipo, clasificación, estado, avance real, plan, fecha objetivo, dueño.
- Producto: producto asociado, identificador, presentación, línea, planta, criticidad.
- Lote: lote asociado cuando el evento lo tenga.
- Evento: fecha, tipo, subtipo, descripción, estatus, severidad fuente, cierre, evidencia, producto, lote, planta atribuible.
- Quejas/RAM/SRAM/CCILE/crisis: campos mínimos para vigencia, atribución y severidad.
- Margen/ingresos por planta y mes si se decide conservar tamaño proporcional.
- Banderas oficiales de visualización: último mes visible y mostrar en visuales.

### Deben calcularse en capa semántica/backend

- Nivel de riesgo normalizado.
- Peso de criticidad.
- Gap contra plan.
- Tasas de atraso, completado, sin proyecto y en tiempo.
- Exposición residual.
- Score de prioridad base.
- Score de foco regulatorio.
- Score de prioridad ajustado.
- Color base apagado.
- Evento dominante.
- Foco prendido/apagado.
- Color final: Verde, Amarillo, Rojo, Amarillo prendido, Rojo prendido, Sin datos.
- Motivo del color.
- Acción sugerida.
- Nivel de atención.
- Ranking.
- Estado mensual por planta.
- Cambio contra mes anterior.
- KPIs filtrados.

### Deben mantenerse como catálogos

- Catálogo oficial de plantas.
- Homologación de nombres de planta.
- Catálogo de productos.
- Homologación de productos.
- Producto-planta-línea.
- Catálogo de eventos detonadores.
- Severidad por evento.
- Factor cluster/frecuencia.
- Estado semafórico oficial.
- Marco sanitario.
- Complejidad operativa.
- Posición fija del mapa.
- Margen/ingresos por planta.
- Tipo de planta.
- Área terapéutica.
- Criticidad de producto.

## 6. Brechas para migración a datos reales

| Dato requerido | Existe en mock | Fuente real esperada | Brecha | Prioridad |
|---|---:|---|---|---|
| `plant_id` estable | Sí | Catálogo oficial de plantas | Requiere homologar alias como LNO, F. Sólidas, Onco Inmuno | Alta |
| Relación riesgo-planta normalizada | Parcial | Riesgos/proyectos + tabla puente | Hoy es texto separado por coma | Alta |
| Avance real y plan mensual | Sí | Tabla proyectos/riesgos | Validar escala 0-1 vs 0-100 | Alta |
| Proyectos atrasados/sin plan | Sí | Tabla proyectos | Debe definirse regla de atraso y sin ruta | Alta |
| Producto asociado a riesgo | Sí mock | Proyecto, evento o catálogo producto-planta | Falta fuente dominante | Alta |
| Evento RAM/SRAM | Sí mock | Quejas/RAM/SRAM | Falta regla de vigencia, severidad y atribución | Alta |
| Evento CCILE | Sí mock | Quejas CCILE | Falta homologación a planta/producto | Alta |
| Casos de crisis | Sí mock | Fuente de crisis | Falta estatus y ventana de vigencia | Media/Alta |
| TracWise desviaciones/CAPA/OOS/FDE/RID | Simulado parcial | TracWise | Etapa 2; no bloquear MVP etapa 1 si se documenta | Media |
| NRT/factor cluster | Sí conceptual | Cálculo con eventos históricos | Requiere ventana temporal y definición de frecuencia | Alta para foco avanzado |
| Margen mensual por planta | Sí mock | Finanzas/BI comercial | Puede quedar mock temporalmente si se aprueba | Media |
| Posición fija del mapa | Sí | Catálogo visual aprobado | Requiere validación con negocio | Alta visual |
| Histórico estado planta-mes | Sí mock | Vista final planta-mes | Hoy se simula; debe calcularse por corte | Alta |
| Motivo del color | Sí derivado | Motor de reglas | Requiere reglas textuales aprobadas | Alta |
| Acción sugerida | Sí derivado | Motor de reglas | Requiere gobierno de umbrales | Alta |
| PDF/Excel filtrados | Sí | Vista tabla gerencial | Hoy se arman desde frontend | Media/Alta |

## 7. Modelo relacional mínimo requerido

No es SQL final. Es el modelo mínimo lógico para sostener el dashboard actual.

| Entidad | Propósito | Llave primaria | Llaves/relaciones | Campos mínimos | Visuales que alimenta |
|---|---|---|---|---|---|
| `dim_planta` | Planta oficial y homologación | `plant_id` | Alias, centro, unidad | nombre oficial, nombre visible, activo, tipo planta | Todos |
| `dim_planta_mapa_posicion` | Posición fija del mapa ejecutivo | `plant_id` | `plant_id` -> `dim_planta` | marco sanitario, complejidad, x, y, display_order | Mapa ejecutivo, histórico |
| `dim_producto` | Producto oficial | `product_id` | Planta/línea/área | nombre, presentación, área terapéutica, criticidad | Tooltips, ranking, reportes |
| `dim_lote` | Lote cuando aplique | `lot_id` | `product_id`, `plant_id` | lote, fecha fabricación/liberación si aplica | Eventos, trazabilidad |
| `dim_evento_detonador` | Catálogo de eventos | `event_type_id` | Severidad/ponderación | RAM, SRAM, CCILE, crisis, RID, desviación, OOS/FDE | Foco, color final |
| `dim_estado_semaforo` | Estados oficiales | `state_id` | N/A | verde, amarillo, rojo, amarillo prendido, rojo prendido, gris | Todos |
| `dim_severidad_evento` | Severidad y peso default | `severity_id` | `event_type_id` | baja, media, alta, peso, escala | Foco |
| `dim_cluster_factor` | Frecuencia/recurrencia | `cluster_rule_id` | `event_type_id` | ventana, umbral, factor | Foco avanzado |
| `fact_riesgo_proyecto_mes` | Base de riesgo/proyecto mensual | `risk_project_month_id` | `risk_id`, `project_id`, `plant_id`, `fecha_mes` | riesgo, criticidad, avance, plan, status, fechas | KPIs, mapa operativo, ranking |
| `bridge_riesgo_planta` | Riesgos con varias plantas | `risk_id` + `plant_id` + `fecha_mes` | Riesgo-planta | participación o atribución | Vista por planta |
| `bridge_riesgo_producto` | Riesgo/producto | `risk_id` + `product_id` | Riesgo-producto | fuente de atribución | Tooltips/reportes |
| `fact_evento_detonador` | Eventos reales | `event_id` | `plant_id`, `product_id`, `lot_id`, `event_type_id` | fecha, estatus, descripción, cierre, fuente | Foco, panel lateral |
| `fact_evento_score` | Score de evento por corte | `event_score_id` | `event_id`, `fecha_mes` | severidad, cluster, vigencia, peso total, NRT | Color final |
| `fact_estado_base_planta_mes` | Estado apagado por planta | `plant_id` + `fecha_mes` | Riesgos/proyectos | color base, conteos, motivo base | Mapa ejecutivo |
| `fact_estado_final_planta_mes` | Estado con foco | `plant_id` + `fecha_mes` | Base + eventos | color final, foco, evento dominante, acción | Mapa ejecutivo, histórico |
| `fact_margen_planta_mes` | Margen/ingresos mensual | `plant_id` + `fecha_mes` | Planta | margen, fuente, escala | Tamaño burbuja |
| `fact_riesgo_mes` | Riesgo agregado por mes | `risk_id` + `fecha_mes` | Riesgos/proyectos/eventos | score, semáforo, foco, acción | Ranking, mapa operativo |

## 8. Vistas finales necesarias para el dashboard

| Vista | Propósito | Granularidad | Campos mínimos | Filtros esperados | Fuente base |
|---|---|---|---|---|---|
| `vw_dashboard_kpis` | KPIs ejecutivos | Corte/filtros | conteos, avances, gap, foco, exposición | planta, estado, evento, criticidad, mes, año | Riesgos + eventos |
| `vw_dashboard_mapa_ejecutivo` | Mapa fijo por planta | planta-mes | planta, x/y, marco, complejidad, margen, estado final, foco, motivo, acción | planta, marco, estado, foco, evento, mes | Estado final planta |
| `vw_dashboard_mapa_operativo` | Burbujas por riesgo | riesgo-planta-mes o riesgo-mes | riesgo, planta, criticidad, gap, proyectos, semáforo, foco, score | filtros globales | Riesgos/proyectos/eventos |
| `vw_dashboard_ranking_riesgos` | Ranking accionable | riesgo-mes | riesgo, planta, score ajustado, acción, producto, evento | filtros globales | Riesgo mes |
| `vw_dashboard_tendencia_mensual` | Histórico planta | planta-mes | estado mensual, foco, score, motivo, evento, producto | planta, mes, año | Estado final planta |
| `vw_dashboard_riesgo_por_planta` | Resumen por planta | planta-mes | totales, críticos, atrasos, focos, score total | planta, marco, mes | Riesgo-planta |
| `vw_dashboard_tabla_gerencial` | Tabla y Excel | planta-mes + riesgo principal | columnas de ManagementRiskRow | filtros globales | Estado planta + ranking |
| `vw_dashboard_detalle_planta` | Panel lateral planta | planta-mes | motivo, riesgos explicativos, eventos, productos, proyectos | plant_id, mes | Estado planta + detalles |
| `vw_dashboard_detalle_riesgo` | Panel lateral riesgo | risk_id + mes | avance, plan, proyectos, foco, productos, acción | riesgo, planta, mes | Riesgo mes |
| `vw_dashboard_export_excel` | Exportación plana | igual tabla gerencial | columnas finales exportables | filtros globales | Tabla gerencial |
| `vw_dashboard_pdf_ejecutivo` | PDF imprimible | corte/filtros | KPIs, top prioridades, resumen ejecutivo | filtros globales | KPIs + tabla gerencial |

## 9. Reglas de negocio que deben migrarse a backend/datos

Reglas observadas actualmente en frontend/mock que deben centralizarse:

1. **Filtro de estado actual**: usar solo `es_ultimo_mes_visible_actual = 1` y `mostrar_en_visuales = 1`.
2. **Histórico**: usar `mostrar_en_visuales = 1` sin limitar al último mes.
3. **Normalización de criticidad**: Critico/Crítico -> Crítico, Mayor, Menor, Sin clasificar.
4. **Peso de criticidad**: Crítico=5, Mayor=3, Menor=1, Sin clasificar=0.
5. **Gap contra plan**: avance real menos avance planeado.
6. **Exposición residual**: peso de riesgo por avance pendiente.
7. **Score de prioridad base**: criticidad, avance pendiente, atraso y ausencia de proyecto.
8. **Color base apagado**: depende de criticidad, tipo contención/remediación, gap, atraso y ruta de mitigación.
9. **Evento detonador**: vigencia, severidad, cluster/frecuencia, atribución a planta/producto/lote y cierre.
10. **Foco prendido**: debe prender si existe detonador válido y vigente.
11. **Color final**: color base + evento dominante + severidad/frecuencia.
12. **Score de prioridad ajustado**: score base + efecto de foco/NRT.
13. **Acción sugerida**: reglas de escalamiento, recuperación, cierre documental o monitoreo.
14. **Motivo del color**: texto trazable generado desde reglas aprobadas.
15. **Estado mensual por planta**: cálculo por cada mes, no escenario visual.
16. **Nivel de atención para tabla gerencial**: debe venir del mismo score final que ranking y PDF.

Reglas que pueden permanecer en frontend:

- Formato visual, colores, tooltips, ordenamiento manual de tabla, paginación, búsqueda local y manejo de chips.
- Filtros de UI pueden existir en frontend, pero los resultados productivos deben poder recalcularse en backend para exportes y trazabilidad.

## 10. Etapa 1: MVP con fuentes disponibles

Con las fuentes previstas, la primera migración realista puede cubrir:

- Tabla de proyectos/riesgos/avance de mitigación.
- Quejas SRAM/RAM.
- Quejas CCILE.
- Casos de crisis.
- Catálogo oficial de plantas.
- Homologación de plantas.
- Catálogo mínimo de productos.
- Relación producto-planta si está disponible.
- Margen o ingresos por planta si existe una fuente aprobada.

Entregable posible en etapa 1:

- KPIs ejecutivos reales.
- Mapa operativo real por avance y plan.
- Ranking real por prioridad.
- Mapa ejecutivo por planta con color base real y foco por RAM/SRAM/CCILE/crisis.
- Histórico mensual por planta si existe corte mensual suficiente.
- Tabla gerencial, Excel y PDF con datos reales filtrados.

Lo que debe quedar documentado si falta:

- Si margen no está listo, mantener tamaño fijo o proxy aprobado temporal.
- Si producto no está siempre disponible, mostrar producto solo cuando la relación sea trazable.
- Si evento no puede atribuirse a planta/producto/lote, no debe prender foco automáticamente.

## 11. Etapa 2: enriquecimiento con TracWise

Fuentes a incorporar:

- Desviaciones.
- CAPA.
- OOS/FDE.
- Cierre RID.
- Eventos de calidad.
- Sistemas críticos.
- Recurrencias.
- Evidencia documental.

Mejoras esperadas:

- Foco por desviación recurrente.
- Foco por cierre RID fuera de tiempo.
- Identificación de clusters por planta/producto/línea.
- Mejor cálculo de NRT o nivel real de tensión regulatoria.
- Explicación más robusta del motivo del color.
- Mejor priorización de acciones sugeridas.
- Evidencia documental para auditoría.

Visuales que mejoran más con etapa 2:

- Histórico mensual por planta.
- Panel lateral de detalle.
- Ranking de riesgos.
- Tabla gerencial.
- PDF ejecutivo.
- Mapa ejecutivo por planta.

## 12. Catálogos requeridos

### Obligatorios para etapa 1

| Catálogo | Uso | Prioridad |
|---|---|---|
| Catálogo oficial de plantas | Joins, filtros, mapa, histórico | Alta |
| Homologación de nombres de planta | Convertir alias/fuentes a `plant_id` | Alta |
| Catálogo de eventos detonadores | RAM/SRAM/CCILE/crisis y pesos | Alta |
| Catálogo de severidad de evento | Calcular foco y color final | Alta |
| Catálogo de estado semafórico | Mantener escala oficial | Alta |
| Catálogo de tipo de mitigación | Contención/remediación | Alta |
| Catálogo de productos | Mostrar producto trazable | Alta |
| Homologación de productos | Unir eventos/riesgos/proyectos | Alta |
| Catálogo de posición fija del mapa | Mapa ejecutivo estable | Alta |
| Catálogo de marco sanitario | Nacional/Internacional | Alta |
| Catálogo de complejidad operativa | Baja/Media/Alta | Alta |

### Deseables para etapa 1

| Catálogo | Uso | Prioridad |
|---|---|---|
| Margen/ingresos por planta | Tamaño de burbuja | Media/Alta |
| Producto a planta/línea | Atribución más precisa | Media/Alta |
| Área terapéutica | Segmentación ejecutiva futura | Media |
| Criticidad de producto | Ajuste de severidad | Media |
| Tipo de planta | Lectura operacional | Media |

### Etapa 2

| Catálogo | Uso | Prioridad |
|---|---|---|
| Lotes | RAM/SRAM/quejas/desviaciones | Alta si eventos traen lote |
| Líneas por planta | Clusters y recurrencia | Alta |
| Sistemas críticos | HVAC, WFI, red fría, etc. | Alta |
| Factor cluster/frecuencia | Recurrencia y NRT | Alta |
| Estados de cierre documental | RID/CAPA/desviaciones | Alta |
| Catálogo de evidencia | Trazabilidad documental | Media/Alta |

## 13. Preguntas abiertas para el dueño de datos

1. ¿Cuál es la llave estable del riesgo y del proyecto?
2. ¿La relación riesgo-planta existe normalizada o solo viene como texto?
3. ¿Un riesgo puede tener múltiples plantas con diferentes niveles de atribución?
4. ¿Cuál fuente domina para planta si proyecto, riesgo y evento no coinciden?
5. ¿La escala de avance real y plan viene 0-1 o 0-100?
6. ¿Cómo se define oficialmente proyecto atrasado?
7. ¿Cómo se identifica un riesgo sin plan claro?
8. ¿Existe fecha de vigencia o ventana activa para RAM/SRAM/CCILE/crisis?
9. ¿Los eventos traen producto, lote y planta de forma confiable?
10. ¿Cómo se atribuye un evento a planta cuando solo trae producto o lote?
11. ¿Qué severidades oficiales existen para quejas/eventos?
12. ¿Qué ventana se usará para recurrencia o cluster?
13. ¿La vigencia de quejas cerradas será de 30 días u otra ventana?
14. ¿Qué fuente proveerá margen/ingresos por planta y con qué periodicidad?
15. ¿Se autoriza mostrar margen absoluto o solo tamaño relativo?
16. ¿Quién aprueba posición fija, marco sanitario y complejidad por planta?
17. ¿Qué eventos deben prender foco amarillo y cuáles rojo?
18. ¿Qué reglas de acción sugerida deben ser aprobadas por gerencia?
19. ¿Qué datos deben aparecer en PDF/Excel y cuáles son sensibles?
20. ¿Qué nivel de evidencia se necesita para auditoría regulatoria?

## 14. Recomendaciones de implementación

1. Crear primero una matriz de disponibilidad de datos reales contra este documento.
2. Homologar plantas antes de cualquier cálculo de foco o mapa ejecutivo.
3. Definir una llave única para riesgo, proyecto, planta, producto y evento.
4. Separar fuentes crudas, catálogos, hechos mensuales y vistas finales.
5. Migrar reglas críticas a backend o vistas semánticas: color, foco, score, acción, KPIs y tabla gerencial.
6. Mantener frontend como capa de experiencia, no como fuente de verdad de cálculo.
7. Construir etapa 1 con riesgos/proyectos + RAM/SRAM + CCILE + crisis antes de TracWise.
8. Permitir estados "Sin datos" cuando una relación no sea trazable; no forzar foco sin evidencia.
9. Versionar catálogos de ponderación, severidad, color final y acción sugerida.
10. Validar con negocio la lectura de cada visual usando datos reales pequeños antes de escalar al histórico completo.

## Conclusión

Para migrar el MVP a datos reales no basta con reemplazar los mocks por una tabla única. El monitor necesita una capa semántica que combine riesgos/proyectos, eventos detonadores, catálogos y reglas de priorización. La prioridad inmediata debe ser confirmar las llaves y relaciones obligatorias: riesgo-planta, riesgo-proyecto, evento-planta, evento-producto/lote y planta-mes. Con esas relaciones resueltas, el dashboard puede conservar sus KPIs, mapas, ranking, histórico, tabla gerencial, Excel y PDF sin degradar la lógica de negocio actual.
