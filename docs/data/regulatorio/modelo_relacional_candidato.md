# Modelo relacional candidato para Regulatorio

Fecha de auditoria: 2026-08-11

## Principio

El modelo regulatorio debe relacionar tramites, registros, licencias y establecimientos con la entidad operativa del monitor sin asumir que los IDs de catalogos distintos son equivalentes.

La relacion debe construirse con evidencia, porcentaje de match y confianza.

## Entidades principales detectadas

| Entidad | Vista candidata | Granularidad esperada | Uso para el anillo |
|---|---|---|---|
| Tramite de registro | `VW_TRS_TRAMITE_REGISTRO` | Un tramite de registro | Riesgo regulatorio, producto problema, prevencion, controlado, estatus, autorizacion y dias contra RIS. |
| Registro sanitario | `vw_rgs_registro_sanitario` | Un registro sanitario | Vigencia, producto, planta fabricante, controlado, riesgo, internacional y cambio de titularidad. |
| Establecimiento | `vw_establecimientos` | Documento por establecimiento | Licencia sanitaria y documentos regulatorios de establecimiento. |
| Licencia sanitaria | `vw_establecimientos` filtrada por `EST_Documento_Tramite = 'Licencia sanitaria'` | Documento/licencia | Agrupador regulatorio por licencia. |
| Producto | `vw_rgs_registro_sanitario` y `VW_TRS_TRAMITE_REGISTRO` | Producto/registro | Contexto de producto; no exponer nombres sensibles sin validacion. |
| Titular | `vw_ttr_titular` y campos de registro | Titular | Contexto regulatorio; no usar como visual principal. |
| Prevencion/seguimiento | `vw_est_prevenciones_seguimiento` | Evento de prevencion | Riesgo por prevencion abierta o sin respuesta. |
| Planeacion de tramites | `vw_pts_planificacion_tramites_sanitarios` | Plan de ingreso por tramite/registro | Riesgo por compromiso vencido o reprogramacion. |
| Catalogos | `vw_etr_*`, `vw_etre_*`, `vw_tpt_*`, `vw_ndr_*`, `vw_mdr_*` | Catalogo | Homologar estatus, tipo, nivel y motivo. |

## Llaves candidatas

| Vista | Llave primaria candidata | Nulos | Duplicados observados | Confianza | Comentario |
|---|---|---:|---:|---|---|
| `VW_TRS_TRAMITE_REGISTRO` | `TRS_ID` | 0 | 0 | Alta | Llave tecnica consistente para tramite de registro. |
| `vw_rgs_registro_sanitario` | `rgs_id` | 0 | 0 | Alta | Llave tecnica consistente para registro sanitario. |
| `vw_establecimientos` | `EST_Id` | 0 | 12,231 | Baja sola | No es unica por si sola; usar llave compuesta con documento/tramite. |
| `vw_est_tramites` | `est_id` | 0 | 1 | Media | Requiere revisar duplicado antes de productivizar. |
| `vw_pts_planificacion_tramites_sanitarios` | `PTS_ID` | 0 | 23,717 | Baja sola | PTS_ID no representa una fila unica; requiere llave compuesta. |
| `vw_relacion_titular_planta_establecimiento` | `licencia_sanitaria + planta_fabricante_id + plant_id_monitor_sugerido` | 0 reportado | 0 esperado | Alta/Media | Es vista antecedente con score y confianza de match. |

## Relaciones candidatas

| Relacion | Tabla origen | Campo origen | Tabla destino | Campo destino | Tipo esperado | Evidencia | Confianza | Pendiente de validar |
|---|---|---|---|---|---|---|---|---|
| Tramite a registro sanitario | `VW_TRS_TRAMITE_REGISTRO` | `RGS_ID` | `vw_rgs_registro_sanitario` | `rgs_id` | N:1 | SQL `05_relaciones_candidatas.sql`, bloque 1. | Alta si match es alto | Confirmar si todo tramite debe tener registro. |
| Tramite a estatus operativo | `VW_TRS_TRAMITE_REGISTRO` | `ETR_ID` | `vw_etr_estatus_tramite` | `etr_id` | N:1 | SQL `05_relaciones_candidatas.sql`, bloque 2. | Media/Alta | Validar catalogo vigente. |
| Tramite a estatus regulatorio | `VW_TRS_TRAMITE_REGISTRO` | `ETRE_ID` | `vw_etre_estatus_tramite_regulatorio` | `etre_id` | N:1 | SQL `05_relaciones_candidatas.sql`, bloque 3. | Media/Alta | Validar significado de cada estatus. |
| Registro a planta fabricante | `vw_rgs_registro_sanitario` | `plt_id_fabricante` | `vw_plt_planta` | `plt_id` | N:1 | SQL `05_relaciones_candidatas.sql`, bloque 4. | Alta dentro del dominio de registros | No equivale automaticamente a planta monitor. |
| Tramite establecimiento a establecimiento | `vw_est_tramites` | `est_establecimiento` | `vw_establecimientos` | `EST_Id` | N:1 candidato | SQL `05_relaciones_candidatas.sql`, bloque 5. | Media | Revisar duplicidad de `EST_Id`. |
| Licencia a planta monitor | `vw_relacion_titular_planta_establecimiento` | `licencia_sanitaria` | `riesgos_plantas_silver.dim_planta` | `plant_id` sugerido | N:M | 15 relaciones, 11 licencias, 14 plantas monitor, 13 alta y 2 media_alta. | Alta/Media | Validar funcionalmente agrupacion de licencias. |
| ID de planta directo | `vw_establecimientos` | `Id_Planta` | `vw_plt_planta` | `plt_id` | No recomendado | SQL bloque 7 demuestra nombres distintos para mismo ID. | Baja | No usar directo. |

## Relacion con entidad operativa del monitor

Campos objetivo del monitor:

- `unidad_negocio`
- `licencia_establecimiento`
- `unidad_operativa`
- `entidad_operativa_id`
- `entidad_operativa_nombre`

La fuente regulatoria no entrega todos estos campos en forma gobernada. Por eso se recomienda una tabla puente futura:

`dim_regulatorio_entidad_operativa_bridge`

Campos sugeridos:

| Campo | Uso |
|---|---|
| `fuente_regulatoria` | Vista origen de la clave. |
| `clave_regulatoria` | Clave tecnica o documental de origen. |
| `tipo_clave_regulatoria` | licencia, registro, tramite, establecimiento o planta fuente. |
| `licencia_sanitaria` | Licencia asociada. |
| `establecimiento` | Establecimiento sin domicilio visible. |
| `unidad_negocio` | Unidad homologada para el monitor. |
| `unidad_operativa` | Unidad operativa visible. |
| `entidad_operativa_id` | ID final de union con mapa. |
| `confianza_match` | Alta, Media, Baja o Pendiente. |
| `criterio_match` | Regla usada para asociar. |
| `activo` | Relacion vigente. |
| `comentario` | Validacion funcional. |

No crear esta tabla hasta que Regulatorio valide la relacion.

## Evidencia SQL

- `sql/analysis/regulatorio/05_relaciones_candidatas.sql`
- `sql/quality/validar_relacion_titular_planta_establecimiento.sql`
- `sql/analysis/tramites_coincidencias_licencia_plantas.sql`
