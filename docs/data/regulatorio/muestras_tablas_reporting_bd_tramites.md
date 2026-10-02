# Muestras seguras de reporting_bd_tramites

Fecha de auditoria: 2026-08-11

## Politica de muestra

Las muestras no exponen correos, responsables, usuarios, domicilios completos, comentarios, observaciones, nombres de producto ni texto libre sensible. Los identificadores documentales se muestran como hash corto.

Campo sensible detectado; no exponer en visuales.

## `VW_TRS_TRAMITE_REGISTRO`

Total filas: 3,434.

Campos principales seguros:

- `TRS_ID` como hash.
- `TRS_FECHA_INGRESO`
- `TRS_FECHA_AUTORIZACION`
- `TRS_RIESGO`
- `TRS_RIESGO_REGULATORIO`
- `TRS_PRODUCTO_PROBLEMA`
- `TRS_CONTROLADO`
- `TRS_TRAMITES_PRIORITARIO`
- `TRS_FECHA_PREVENCION`
- `TRS_ESTATUS_COFEPRIS`
- `TRS_DIFERENCIA_DE_DIAS_CONTRA_RIS`

Muestra segura:

| tramite_hash | fecha_ingreso | riesgo | riesgo_regulatorio | producto_problema | controlado | tiene_prevencion | autorizado |
|---|---|---|---|---|---|---|---|
| `184097a88a9b` | 2026-06-12 | false | false | false | false | false | true |
| `ab04a0144aaf` | 2026-06-12 | false | false | false | false | false | true |
| `8da11e8a75ed` | 2026-06-10 | false | false | false | false | false | true |
| `ed893e02d0d3` | 2026-06-10 | false | false | false | false | false | true |
| `125c53fdf1e7` | 2026-06-10 | false | false | false | false | false | false |

Interpretacion funcional:

Esta vista es la fuente principal para riesgos por tramite. Permite medir riesgo regulatorio, producto problema, controlado, prioridad, prevencion, autorizacion y atraso contra RIS.

Campos a validar con negocio:

- Significado exacto de `TRS_RIESGO`.
- Significado exacto de `TRS_RIESGO_REGULATORIO`.
- Umbral de `TRS_DIFERENCIA_DE_DIAS_CONTRA_RIS`.
- Si `TRS_CONTROLADO` es riesgo o solo segmentacion.

## `vw_rgs_registro_sanitario`

Total filas: 584.

Muestra segura:

| registro_hash | expedicion | vigencia | riesgo | controlado | internacional | cambio_titularidad |
|---|---|---|---|---|---|---|
| `6208ef0f7750` | 2024-06-13 | 2036-07-16 | false | false | false | false |
| `e3d6c4d4599e` | 2026-07-07 | 2036-07-07 | false | false | false | false |
| `e52d08747b9d` | 2026-07-03 | 2036-07-03 | false | false | false | false |
| `f1607c19a0f9` | 2026-07-03 | 2036-07-03 | false | false | false | false |
| `25dac95b8f59` | 2026-07-03 | 2036-07-03 | false | true | false | false |

Interpretacion funcional:

Esta vista mide riesgo por registro sanitario, vigencia, controlado, internacional y cambio de titularidad. El nombre comercial y registro SSA deben manejarse con cautela en visuales.

Campos a validar:

- Si registro controlado debe subir severidad.
- Si internacional implica lectura distinta del marco sanitario.
- Si cambio de titularidad es riesgo o seguimiento.

## `vw_establecimientos`

Total filas: 12,312.

Muestra segura filtrada a licencia sanitaria:

| establecimiento_hash | documento | fecha_emision | fecha_vigencia | planta_activa |
|---|---|---|---|---|
| `5f9c4ab08cac` | Licencia sanitaria | 2021-12-06 | null | true |
| `48449a14a4ff` | Licencia sanitaria | 2024-03-08 | null | true |
| `6b51d431df5d` | Licencia sanitaria | 2012-01-05 | null | true |
| `0b918943df09` | Licencia sanitaria | 2024-06-05 | null | true |
| `da4ea2a5506f` | Licencia sanitaria | 2024-07-25 | null | true |

Interpretacion funcional:

La vista es clave para documentos de establecimiento, pero las licencias sanitarias muestran vigencia nula en el corte revisado. No se debe calcular vencimiento de licencia hasta validar la regla.

Campos sensibles:

- `EST_Domicilio`: no exponer en visuales.
- Responsable: no exponer.

## `vw_est_tramites`

Total filas: 299.

Interpretacion funcional:

Contiene tramites de establecimiento, fechas de ingreso, dictamen, emision, vigencia y estatus. Sus comentarios y descripcion detallada deben mantenerse fuera de muestras publicas.

Senales de riesgo:

- Tramite sin dictamen.
- Tramite sin emision.
- Fecha tentativa vencida.
- Estatus COFEPRIS no favorable, si Regulatorio define catalogo critico.

## `vw_est_prevenciones_seguimiento`

Total filas: 805.

Interpretacion funcional:

Permite medir prevencion abierta, respuesta interna pendiente, respuesta de autoridad pendiente y falta de estatus COFEPRIS.

Senales observadas:

- 246 prevenciones sin respuesta interna.
- 235 prevenciones sin respuesta de autoridad.
- 75 registros con bandera de aplica prevencion.

## `vw_pts_planificacion_tramites_sanitarios`

Total filas: 23,796.

Muestra segura:

| plan_hash | riesgo | fecha_programada | fecha_reprogramada | fecha_real | tiene_registro |
|---|---|---|---|---|---|
| `2fca346db656` | false | 2026-07-24 | null | null | true |
| `670671cd9740` | false | 2026-07-24 | null | null | true |
| `86e501496586` | false | 2026-07-24 | null | null | true |
| `41cfc0d1f2d1` | false | 2026-07-24 | null | null | true |
| `71ee45a3c0db` | false | 2026-07-24 | null | null | true |

Interpretacion funcional:

La planeacion puede alimentar compromisos regulatorios vencidos. Sin embargo, `PTS_ID` no es unico: se observaron 23,717 duplicados sobre 23,796 filas, por lo que se requiere llave compuesta antes de productivizar.

## `vw_relacion_titular_planta_establecimiento`

Total filas: 15.

Interpretacion funcional:

Vista antecedente que relaciona licencia sanitaria con planta monitor por evidencia y confianza. Es el punto mas cercano al puente regulatorio-operativo, pero debe mantenerse como candidata hasta validacion funcional.

Cobertura:

- 11 licencias.
- 14 plantas monitor.
- 13 relaciones con confianza Alta.
- 2 relaciones con confianza Media Alta.
