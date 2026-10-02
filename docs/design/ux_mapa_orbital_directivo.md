# UX del mapa orbital directivo

## Objetivo

El mapa ejecutivo debe permitir que dirección identifique rápido qué planta requiere atención, en qué dimensión ocurre el riesgo y qué información es contexto. La lectura prioriza lenguaje ejecutivo y evita explicar la mecánica visual con términos técnicos.

## Lectura del marcador orbital

Cada planta se representa por capas:

| Capa | Significado |
|---|---|
| Centro | Establecimiento |
| Anillo 1 | Producto |
| Anillo 2 | Regulatorio |

El color indica el nivel de atención:

| Color | Lectura ejecutiva |
|---|---|
| Verde | Sin riesgo relevante vigente |
| Amarillo | Riesgo mayor bajo seguimiento |
| Rojo | Riesgo crítico vigente |
| Gris | Sin datos o pendiente de fuente |
| Amarillo prendido | Riesgo nuevo con atención de seguimiento |
| Rojo prendido | Riesgo nuevo crítico o planta ya en rojo |

El halo u onda se usa como señal visual de riesgo nuevo que requiere atención. No se describe como foco prendido o apagado en la interfaz.

## Lenguaje Directivo

Se sustituyeron frases técnicas por textos de lectura rápida:

| Antes | Ahora |
|---|---|
| Foco prendido | Riesgo nuevo |
| Foco apagado | Sin riesgo nuevo |
| Sin ondas / Con ondas | Sin riesgo nuevo / Riesgo nuevo |
| Evento color / base color | Nivel de atención |
| Regulatorio sin fuente real | Pendiente de fuente regulatoria |

## Tooltips Ejecutivos

El tooltip del mapa responde:

- Planta.
- Nivel de atención.
- Capa afectada: Establecimiento, Producto o Regulatorio.
- Motivo resumido.
- Riesgos nuevos.
- Contexto SRAM.
- Acción sugerida.

Los textos largos de reglas se compactan para evitar repetir la fecha de corte o la mecánica del foco.

## Panel De Detalle

El panel lateral abre con un resumen ejecutivo de planta:

- Planta.
- Unidad de negocio.
- Nivel de atención general.
- Categoría principal en riesgo.
- Motivo principal.
- Acción sugerida.

Después se muestran secciones por capa:

- Riesgos de establecimiento.
- Riesgos de producto.
- Riesgos regulatorios.

Los detalles extensos quedan en acordeones:

- Ver riesgos relevantes.
- Ver contexto SRAM.
- Ver mitigación de planta.
- Ver riesgos nuevos.
- Ver notas de dato.

## SRAM Como Contexto

Las SRAM se agrupan dentro de Riesgos de establecimiento como contexto de farmacovigilancia/calidad. Se muestran totales, vigentes, producto principal, última fecha y casos ejemplo permitidos.

SRAM no se presenta como causa principal del foco ni reemplaza la regla vigente de riesgo nuevo.

## Filtros Globales

Los filtros mantienen una sola fuente de verdad. Las cards, leyenda y chips aplican filtros globales al dashboard. La etiqueta visible para el filtro de foco se cambió a Riesgo nuevo, aunque el campo interno conserva su nombre técnico para no romper el contrato existente.

## Validaciones Realizadas

- Leyenda orbital actualizada.
- Tooltip del mapa reescrito con lectura por capas.
- Halo/onda reforzado solo para estados con riesgo nuevo.
- Panel lateral reorganizado con resumen y acordeones.
- Textos visibles de foco/ondas reemplazados por riesgo nuevo.
- Build frontend ejecutado correctamente.
