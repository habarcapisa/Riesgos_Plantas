# Contrato del anillo Regulatorio

Fecha de auditoria: 2026-08-11
Actualizacion de integracion: 2026-08-21

## Objetivo

Definir el contrato que la vista Gold regulatoria entrega al backend/frontend para pintar el anillo **Regulatorio** del mapa orbital.

La primera integracion usa la tabla de riesgos regulatorios de establecimientos y distribuye los riesgos a nivel planta cuando una licencia sanitaria contiene varias plantas.

## Clasificacion fija

`Regulatorio`

## Campos minimos

| Campo | Tipo sugerido | Obligatorio | Descripcion |
|---|---|---|---|
| `unidad_negocio` | STRING | Si | Unidad de negocio homologada. |
| `licencia_sanitaria` | STRING | Deseable | Licencia fuente; puede ocultarse o hashearse si negocio lo considera sensible. |
| `establecimiento` | STRING | Deseable | Nombre corto de establecimiento, sin domicilio. |
| `licencia_establecimiento` | STRING | Si | Agrupador regulatorio para lectura ejecutiva. |
| `unidad_operativa` | STRING | Si | Unidad operativa visible del monitor. |
| `entidad_operativa_id` | STRING | Si | ID final para unir con el mapa. |
| `entidad_operativa_nombre` | STRING | Si | Nombre visible de la entidad operativa. |
| `clasificacion` | STRING | Si | Valor fijo `Regulatorio`. |
| `fecha_mes` | DATE | Si | Corte mensual. |
| `riesgo_regulatorio_id` | STRING | Si | ID atomico del riesgo regulatorio. |
| `riesgo_regulatorio` | STRING | Si | Descripcion ejecutiva del riesgo. |
| `segmento_regulatorio` | STRING | Si | Registro, licencia, tramite, prevencion, controlado, producto problema o planeacion. |
| `nivel_de_riesgo` | STRING | Si | Critico, Mayor, Menor o Sin nivel asignado. |
| `estado_regulatorio` | STRING | Si | `green`, `yellow`, `red`, `yellow_on`, `red_on` o `gray`. |
| `total_riesgos_regulatorios` | INT64 | Si | Conteo total de riesgos regulatorios asociados. |
| `total_riesgos_nuevos_regulatorios` | INT64 | Deseable | Conteo de riesgos nuevos si se aprueba regla temporal. |
| `fecha_evento_regulatorio` | DATE | Deseable | Fecha de evento, ingreso, prevencion o captura. |
| `fecha_vencimiento` | DATE | Deseable | Fecha de vigencia o compromiso. |
| `dias_a_vencimiento` | INT64 | Deseable | Dias a vencimiento; negativo si ya vencio. |
| `motivo_color_final` | STRING | Si | Explicacion de negocio del color. |
| `accion_sugerida` | STRING | Si | Accion sugerida para seguimiento. |
| `fuente_tabla` | STRING | Si | Vista origen principal. |
| `fecha_actualizacion_fuente` | TIMESTAMP | Si | Frescura de la fuente. |
| `confianza_relacion` | STRING | Si | Alta, Media, Baja o Pendiente. |

## Lectura del anillo

| Situacion | Estado esperado |
|---|---|
| Riesgo regulatorio Critico vigente | Rojo prendido |
| Riesgo regulatorio Alto vigente | Rojo |
| Riesgo regulatorio Moderado vigente | Amarillo |
| Riesgo regulatorio Bajo vigente | Verde |
| Sin relacion confiable o sin fuente | Gris |

## Integracion con mapa orbital

- Segundo anillo: Regulatorio.
- Color: mayor `nivel_de_riesgo` regulatorio vigente.
- Tooltip: debe mostrar segmento, motivo, fecha, fuente y confianza.
- Panel lateral: debe listar riesgos regulatorios principales, acciones sugeridas y limitaciones de datos.
- No mostrar domicilios, correos, responsables, usuarios, comentarios libres ni nombres sensibles sin validacion.

## Acciones sugeridas preliminares

| Condicion | Accion sugerida |
|---|---|
| Registro vencido | Escalar revision regulatoria del registro. |
| Registro por vencer <= 90 dias | Confirmar plan de renovacion. |
| Tramite con prevencion | Revisar respuesta y fecha limite. |
| Tramite excede RIS | Validar causa de atraso y siguiente accion. |
| Producto problema | Confirmar impacto en producto y estatus regulatorio. |
| Falta de relacion con entidad operativa | Validar puente regulatorio-operativo. |

## Pendientes

- Aprobar severidades.
- Validar umbrales de vencimiento.
- Definir catalogo de estatus COFEPRIS critico.
- Construir o aprobar puente `dim_regulatorio_entidad_operativa_bridge`.
- Confirmar tratamiento de licencias sin vigencia capturada.
