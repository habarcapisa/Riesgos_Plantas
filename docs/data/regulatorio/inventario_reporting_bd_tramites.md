# Inventario de reporting_bd_tramites para anillo Regulatorio

Fecha de auditoria: 2026-08-11

Dataset analizado:

`psa-intreg-aad.reporting_bd_tramites`

## Objetivo

Identificar que vistas del dataset de tramites pueden alimentar el segundo anillo del mapa orbital: **Regulatorio**.

Esta auditoria no crea vistas productivas, no modifica fuentes y no conecta todavia el frontend. El entregable deja una base tecnica para decidir el linaje Bronze, Silver y Gold en una fase posterior.

## Resultado ejecutivo

Se detectaron **58 vistas** en el dataset. La primera fase regulatoria debe enfocarse en las vistas que ya contienen fechas, estatus, vigencias, banderas de riesgo, prevenciones, registros sanitarios y relacion documentada con licencia/planta.

## Vistas priorizadas

| Vista | Filas | Dominio | Prioridad | Razon |
|---|---:|---|---|---|
| `VW_TRS_TRAMITE_REGISTRO` | 3,434 | Tramites | Alta | Vista extendida con riesgo regulatorio, producto problema, controlado, prevencion, estatus COFEPRIS y dias contra RIS. |
| `vw_trs_tramite_registro` | 3,434 | Tramites | Alta | Vista compacta de tramites; util para contrato, pero no trae todos los campos de dias contra RIS. |
| `vw_rgs_registro_sanitario` | 584 | Registros sanitarios | Alta | Contiene vigencia, riesgo, controlado, internacional, cambio de titularidad, producto y planta fabricante. |
| `vw_establecimientos` | 12,312 | Establecimientos/licencias | Alta | Contiene documentos de establecimiento: licencia sanitaria, cBPF, registro FDA y fechas de emision/vigencia. |
| `vw_est_tramites` | 299 | Tramites de establecimiento | Alta | Contiene tramites de establecimiento, estatus, fechas de ingreso, dictamen, emision y vigencia. |
| `vw_pts_planificacion_tramites_sanitarios` | 23,796 | Planeacion | Alta | Contiene fecha programada, reprogramada y real de ingreso; permite medir compromisos vencidos. |
| `vw_est_prevenciones_seguimiento` | 805 | Prevenciones | Alta | Contiene fechas de prevencion, respuesta y estatus COFEPRIS. |
| `vw_licencias_sanitarias_plantas` | 11 | Licencia-planta | Alta | Vista antecedente que resume licencias sanitarias y plantas monitor sugeridas. |
| `vw_relacion_titular_planta_establecimiento` | 15 | Relacion licencia-planta | Alta | Vista antecedente con evidencia y confianza de match licencia-planta. |
| `vw_plt_planta` | 18 | Catalogo de planta fabricante | Media | Catalogo fuente para planta fabricante; no cruzar directo con `vw_establecimientos.Id_Planta`. |
| `vw_ttr_titular` | 10 | Titular | Media | Contexto regulatorio; no debe exponerse como dato principal sin validacion. |
| Catalogos `vw_etr_*`, `vw_etre_*`, `vw_tpt_*`, `vw_ndr_*`, `vw_mdr_*` | Variable | Catalogos | Media | Soportan descripcion de estatus, tipo, nivel y motivo. |

## Senales preliminares detectadas

| Senal | Conteo observado | Fuente |
|---|---:|---|
| Tramites con riesgo regulatorio | 240 | `VW_TRS_TRAMITE_REGISTRO` |
| Tramites con producto problema | 127 | `VW_TRS_TRAMITE_REGISTRO` |
| Tramites controlados | 131 | `VW_TRS_TRAMITE_REGISTRO` |
| Tramites prioritarios | 42 | `VW_TRS_TRAMITE_REGISTRO` |
| Tramites con prevencion | 494 | `VW_TRS_TRAMITE_REGISTRO` |
| Tramites abiertos sin autorizacion | 517 | `VW_TRS_TRAMITE_REGISTRO` |
| Tramites que exceden dias contra RIS | 2,426 | `VW_TRS_TRAMITE_REGISTRO` |
| Registros sanitarios vencidos | 61 | `vw_rgs_registro_sanitario` |
| Registros por vencer a 90 dias | 4 | `vw_rgs_registro_sanitario` |
| Registros por vencer a 180 dias | 11 | `vw_rgs_registro_sanitario` |
| Licencias sanitarias | 1,672 | `vw_establecimientos` |
| Licencias sin fecha de vigencia | 1,672 | `vw_establecimientos` |
| Planes vencidos sin ingreso real | 21,288 | `vw_pts_planificacion_tramites_sanitarios` |
| Prevenciones sin respuesta interna | 246 | `vw_est_prevenciones_seguimiento` |

## Observaciones importantes

- La vista `VW_TRS_TRAMITE_REGISTRO` es mas amplia que `vw_trs_tramite_registro`; para medir exceso contra RIS se debe usar la vista extendida.
- `vw_establecimientos.EST_Id` no es llave unica por si sola: se repite por tipo de documento. Para licencias se debe usar una llave documental compuesta.
- `vw_pts_planificacion_tramites_sanitarios.PTS_ID` tambien se repite; requiere llave compuesta o analisis de granularidad antes de productivizar.
- Las licencias sanitarias no tienen `EST_Fecha_vigencia` capturada en la muestra actual; no se puede calcular vencimiento de licencia hasta confirmar regla funcional.

## SQL relacionado

- `sql/analysis/regulatorio/00_inventario_reporting_bd_tramites.sql`
- `sql/analysis/regulatorio/01_diccionario_columnas_reporting_bd_tramites.sql`
- `sql/analysis/regulatorio/02_clasificacion_tablas_dominio.sql`
