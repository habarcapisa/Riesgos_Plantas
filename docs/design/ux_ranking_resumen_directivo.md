# UX de resumen directivo, ranking y carga por planta

Fecha de revisión: 2026-07-30

## Objetivo

Reducir ruido visual y mejorar la lectura directiva del dashboard sin cambiar reglas de negocio, colores oficiales, foco por riesgo nuevo ni filtros globales.

## Resumen ejecutivo

La ficha lateral del mapa se compactó para que funcione como lectura rápida de la planta seleccionada.

Estructura visible:

| Elemento | Lectura para usuario |
|---|---|
| Planta | Planta seleccionada en el mapa |
| Atención | Prioridad alta, bajo seguimiento, sin atención prioritaria o sin datos |
| Frente principal | Establecimiento, Producto o Regulatorio |
| Motivo principal | Riesgo crítico vigente, riesgo mayor bajo seguimiento, riesgo nuevo o fuente pendiente |
| Acción | Siguiente paso sugerido para revisión |

Las métricas secundarias quedan como chips o en secciones desplegables para no competir con el mapa.

## Riesgos que requieren revisión

La sección conserva el objetivo de priorizar la acción, pero ahora muestra una explicación breve del criterio:

`Ordenado por prioridad: criticidad, avance pendiente, atrasos y riesgos nuevos.`

Regla de lectura:

| Posición en la lista | Significado |
|---|---|
| Primeros lugares | Requieren revisión antes por mayor nivel de atención |
| Estado rojo o rojo prendido | Riesgo de atención alta |
| Riesgo nuevo | La planta/riesgo tiene una señal reciente que prende foco |
| Atrasados o sin ruta | Hay carga operativa que debe recuperarse o aclararse |

Cada tarjeta evita párrafos largos. La explicación queda reducida a una frase principal y chips de soporte.

## Carga de atención por planta

La sección antes llamada `Riesgo acumulado por planta` se renombró a:

`Carga de atención por planta`

Este nombre describe mejor el propósito: no busca declarar un riesgo residual formal, sino priorizar plantas que concentran señales de gestión.

Lectura:

| Dato visible | Qué significa |
|---|---|
| Color | Estado final oficial de la planta |
| Atención | Score interno de priorización para ordenar la lista |
| Críticos | Riesgos críticos vigentes en la planta |
| Atrasados | Proyectos o acciones fuera de tiempo |
| Nuevos | Riesgos nuevos que prenden foco |
| Barra | Proporción relativa frente a la planta con mayor carga |

El tooltip del título explica que el ranking combina color final, riesgos críticos, atrasos, riesgos sin ruta, riesgos nuevos y carga de proyectos.

## Textos directivos usados

Se sustituyeron textos repetitivos o demasiado técnicos por frases cortas:

| Antes | Ahora |
|---|---|
| Foco apagado | Sin riesgos nuevos |
| Foco prendido por... | Riesgo nuevo |
| Existe al menos un riesgo crítico vigente en la categoría | Riesgo crítico vigente |
| Sin riesgos nuevos posteriores al 31/01/2026 | Sin riesgos nuevos |
| Pendiente de conexión a fuente regulatoria | Pendiente de fuente regulatoria |

La fecha de corte del riesgo nuevo queda documentada en reglas de negocio y tooltips especializados, pero no se repite en cada tarjeta para evitar saturación visual.

## Criterio de éxito

Un gerente debe poder entender en menos de 30 segundos:

- qué planta está más cargada,
- qué riesgo o planta debe revisar primero,
- por qué está priorizada,
- si la atención viene de criticidad, atraso o riesgo nuevo,
- cuál es la acción sugerida.

