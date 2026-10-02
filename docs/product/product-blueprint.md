# Product Blueprint â€” Cockpit de DesempeÃ±o de Riesgos en Plantas

## Objetivo

Reducir exposiciÃ³n operativa, regulatoria y de calidad mediante seguimiento ejecutivo de riesgos priorizados.

## MÃ³dulos

1. Resumen ejecutivo.
2. Mapa de burbujas.
3. Ranking accionable.
4. Vista por planta.
5. Detalle de riesgo.
6. HistÃ³rico.
7. Centro de acciÃ³n.

## Visuales obligatorias

### Mapa de burbujas

- X: peso_nivel_riesgo.
- Y: gap_vs_plan.
- TamaÃ±o: total_proyectos.
- Color: semaforo_riesgo.
- Label: riesgo_ordenado.

### Ranking accionable

Ordenado por score_prioridad DESC.

## KPIs

- Total riesgos visibles.
- Riesgos crÃ­ticos.
- CrÃ­ticos fuera de plan.
- Avance promedio.
- Gap promedio.
- Proyectos atrasados.
- Riesgos sin proyecto.
- ExposiciÃ³n residual total.

## OKR

Objetivo:
Reducir la exposiciÃ³n operativa, regulatoria y de calidad en plantas mediante seguimiento ejecutivo y oportuno de los riesgos priorizados.

Key Results:
1. 90% de riesgos crÃ­ticos visibles en tiempo o completados.
2. Menos de 10% de proyectos atrasados en riesgos crÃ­ticos.
3. Cero riesgos crÃ­ticos sin proyecto.
4. Incremento mensual del avance ponderado en riesgos crÃ­ticos.
5. 100% de riesgos crÃ­ticos con gap menor a -15 pp escalados.
## Capa Ejecutiva Principal

La nueva propuesta se integra como capa ejecutiva principal sobre el modelo operativo existente. No sustituye la matriz operativa, el ranking accionable, los KPIs ni la lógica de mitigación contra plan.

La primera lectura del producto debe ser el mapa ejecutivo fijo por planta:

- Posición fija por planta, sin depender de filtros dinámicos.
- Separación visual entre Nacional e Internacional.
- Tamaño de burbuja por ingresos relativos.
- Color por estado oficial de riesgo: Verde, Amarillo, Rojo, Amarillo prendido, Rojo prendido y Gris.
- Ondas únicamente cuando existe foco prendido por evento detonador.
- Panel de detalle para explicar el motivo del color.

El mapa operativo anterior se conserva como vista alternativa bajo el nombre `Mapa operativo por avance`. Su función sigue siendo explicar avance real, plan, diferencia vs plan, proyectos atrasados, riesgos sin proyecto y prioridad operativa.

El histórico principal se presenta como una lista ejecutiva de tendencias mensuales por planta. Cada punto usa la misma escala oficial de colores, muestra ondas cuando el foco está prendido y abre un tooltip con el motivo del color, eventos detonadores y acción sugerida. El gráfico mensual de avance vs plan permanece como complemento operativo.
