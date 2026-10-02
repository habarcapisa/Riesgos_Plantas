# Hallazgos regulatorios candidatos por planta

**Producto:** Monitor de Riesgos en Plantas  
**Fecha:** 12 de agosto de 2026  
**Documento de trabajo para familiarizacion y validacion con Regulatorio.**

## 1. Objetivo

Este documento muestra los hallazgos regulatorios candidatos agrupados por planta o unidad operativa. La finalidad es que el cliente regulatorio pueda reconocer sus datos, familiarizarse con la lectura propuesta y validar que senales tienen valor para el anillo Regulatorio del monitor.

Los hallazgos no son reglas oficiales. Son senales candidatas que requieren validacion funcional antes de mostrarse como riesgo en el dashboard.

## 2. Como leer la tabla

- **Registros:** registros sanitarios asociados a la planta por evidencia regulatoria.
- **Registros vencidos:** registros con fecha de vigencia menor a la fecha actual.
- **Por vencer 180d:** registros con vigencia dentro de los siguientes 180 dias.
- **Riesgo reg.:** tramites marcados con bandera de riesgo regulatorio.
- **Producto problema:** tramites asociados a producto problema.
- **Prevenciones:** tramites con prevencion registrada.
- **Exceden RIS:** tramites con dias por encima del tiempo esperado contra RIS.
- **Prioridad candidata:** lectura preliminar para ordenar la revision, no es severidad oficial.

## 3. Resumen por planta

| Planta | Confianza relacion | Licencias | Registros | Registros vencidos | Por vencer 180d | Riesgo reg. | Producto problema | Prevenciones | Exceden RIS | Prioridad candidata |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| FORMAS_SOLIDAS | ALTA | 1 | 171 | 31 | 1 | 113 | 67 | 202 | 693 | Alta |
| CALLE_7 | ALTA | 1 | 239 | 13 | 6 | 39 | 28 | 117 | 810 | Alta |
| MAQ | ALTA | 1 | 37 | 4 | 0 | 37 | 11 | 38 | 155 | Media |
| LIQUIDOS | ALTA | 1 | 49 | 4 | 0 | 9 | 4 | 34 | 244 | Media |
| LIOFILIZADOS_NO_ONCO | ALTA | 1 | 15 | 0 | 0 | 3 | 9 | 19 | 73 | Media |
| CEFALOS | ALTA | 1 | 21 | 1 | 1 | 2 | 0 | 10 | 108 | Media |
| PENICILINICOS_INYECTABLES | ALTA | 1 | 10 | 1 | 0 | 12 | 0 | 19 | 53 | Media |
| BIOTEC | ALTA | 1 | 13 | 5 | 1 | 9 | 5 | 9 | 40 | Media |
| ELECTROLIT | MEDIA_ALTA | 1 | 4 | 0 | 0 | 4 | 0 | 14 | 59 | Media |
| AMSA | ALTA | 1 | 10 | 0 | 2 | 6 | 0 | 4 | 46 | Media |
| ONCO_INMUNO | ALTA | 1 | 3 | 0 | 0 | 2 | 0 | 5 | 14 | Baja |
| HORMONALES | ALTA | 1 | 1 | 1 | 0 | 1 | 2 | 1 | 2 | Baja |
| PENICILINICOS_ORALES | ALTA | 1 | 2 | 1 | 0 | 0 | 0 | 0 | 3 | Baja |
| AISSA | MEDIA_ALTA | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | Sin senales en esta fuente |

## 4. Lectura ejecutiva por grupo

### Plantas con mayor concentracion de senales

| Planta | Lectura candidata | Validacion requerida |
|---|---|---|
| FORMAS_SOLIDAS | Concentra registros vencidos, tramites con riesgo regulatorio, producto problema, prevenciones y exceso contra RIS. | Confirmar si la concentracion debe detonar prioridad ejecutiva y que senales pesan mas. |
| CALLE_7 | Tiene alto volumen de registros y la mayor cantidad de tramites que exceden RIS. | Definir umbrales para exceso contra RIS y confirmar si aplica por tipo de tramite. |

### Plantas con senales medias

| Planta | Lectura candidata | Validacion requerida |
|---|---|---|
| MAQ | Presenta registros vencidos, riesgo regulatorio y prevenciones. | Confirmar si debe tratarse como seguimiento prioritario o monitoreo. |
| LIQUIDOS | Tiene volumen relevante de tramites que exceden RIS y algunas senales de riesgo regulatorio. | Validar si el exceso contra RIS es atribuible a planta o a proceso regulatorio. |
| LIOFILIZADOS_NO_ONCO | Presenta producto problema y prevenciones, aunque sin registros vencidos. | Confirmar si producto problema debe elevar severidad. |
| CEFALOS | Tiene registro vencido, registro por vencer y tramites que exceden RIS. | Validar umbrales y si el registro vencido sigue operativo. |
| PENICILINICOS_INYECTABLES | Tiene riesgo regulatorio y prevenciones con volumen moderado. | Confirmar si requiere seguimiento ejecutivo por categoria sanitaria. |
| BIOTEC | Presenta registros vencidos, riesgo regulatorio y producto problema. | Confirmar severidad de registros vencidos y producto problema. |
| ELECTROLIT | Tiene relacion regulatoria con confianza media alta y tramites que exceden RIS. | Validar relacion con licencia/planta antes de usarlo como regla oficial. |
| AMSA | Tiene registros por vencer, riesgo regulatorio y exceso contra RIS. | Confirmar si debe aparecer como seguimiento preventivo. |

### Plantas con baja senal o informacion pendiente

| Planta | Lectura candidata | Validacion requerida |
|---|---|---|
| ONCO_INMUNO | Presenta bajo volumen de senales en esta fuente. | Validar si existen fuentes regulatorias adicionales. |
| HORMONALES | Bajo volumen, pero con un registro vencido y producto problema. | Confirmar si la planta debe permanecer en el alcance del monitor. |
| PENICILINICOS_ORALES | Bajo volumen, con un registro vencido. | Confirmar si el registro vencido sigue activo. |
| AISSA | No se observaron registros o tramites asociados en esta lectura, aunque existe licencia relacionada. | Validar si falta informacion o si no hay senales regulatorias vigentes. |

## 5. Decisiones que necesita tomar Regulatorio

| Tema | Decision requerida |
|---|---|
| Registros vencidos | Confirmar si todo registro vencido debe ser Critico o si depende de producto activo. |
| Registros por vencer | Definir umbrales de alerta: 90 dias, 180 dias u otro periodo. |
| Producto problema | Confirmar si siempre debe elevar severidad o solo bajo ciertos estatus. |
| Exceso contra RIS | Definir umbral de atraso y si se mide por tipo de tramite. |
| Prevenciones | Confirmar si cuentan solo abiertas, cerradas recientes o historicas. |
| Tramites controlados | Confirmar si son riesgo o solo segmento de analisis. |
| Relacion planta/licencia | Validar relacion por planta antes de activar colores oficiales. |
| Plantas con baja informacion | Confirmar si falta fuente o si no existen senales regulatorias vigentes. |

## 6. Recomendacion para primera sesion

Se recomienda revisar primero las plantas con mayor concentracion de senales: `FORMAS_SOLIDAS` y `CALLE_7`. Despues revisar las plantas con senales medias para definir que hallazgos realmente agregan valor ejecutivo.

La sesion debe cerrar con:

1. Lista de senales aprobadas.
2. Severidad por senal.
3. Umbral de alerta.
4. Accion esperada.
5. Plantas o relaciones que requieren validacion adicional.

## 7. Nota de cautela

Los conteos dependen de la relacion regulatoria disponible entre licencias, plantas, registros y tramites. No deben interpretarse como riesgo oficial hasta que Regulatorio valide la relacion y la regla de negocio.
