# Linaje medallion propuesto para Regulatorio

Fecha de auditoria: 2026-08-11

## Objetivo

Preparar una arquitectura de datos para que el anillo **Regulatorio** del mapa orbital pueda alimentarse con fuentes reales, sin mezclar todavia con SRAM ni con riesgos/proyectos.

## Granularidad objetivo

El contrato regulatorio debe alinearse al modelo actual del monitor:

- `unidad_negocio`
- `licencia_establecimiento`
- `unidad_operativa`
- `entidad_operativa_id`
- `entidad_operativa_nombre`
- `clasificacion = Regulatorio`
- `fecha_mes`

## Bronze propuesto

Las vistas Bronze serian espejos controlados de las fuentes necesarias. No deben transformar negocio; solo seleccionar columnas permitidas y documentar sensibilidad.

| Vista Bronze sugerida | Fuente | Granularidad | Proposito |
|---|---|---|---|
| `br_reg_tramite_registro` | `reporting_bd_tramites.VW_TRS_TRAMITE_REGISTRO` | Tramite de registro | Traer riesgo regulatorio, producto problema, controlado, prevencion, estatus, autorizacion y RIS. |
| `br_reg_registro_sanitario` | `reporting_bd_tramites.vw_rgs_registro_sanitario` | Registro sanitario | Traer vigencia, riesgo, controlado, internacional y fabricante. |
| `br_reg_establecimientos` | `reporting_bd_tramites.vw_establecimientos` | Documento de establecimiento | Traer licencias, cBPF, FDA y documentos de establecimiento. |
| `br_reg_tramites_establecimiento` | `reporting_bd_tramites.vw_est_tramites` | Tramite de establecimiento | Traer estatus y fechas de tramite de establecimiento. |
| `br_reg_prevenciones` | `reporting_bd_tramites.vw_est_prevenciones_seguimiento` | Prevencion/seguimiento | Traer fechas de prevencion, respuesta y estatus. |
| `br_reg_planificacion_tramites` | `reporting_bd_tramites.vw_pts_planificacion_tramites_sanitarios` | Plan de tramite | Traer fechas programadas, reprogramadas y reales. |
| `br_reg_catalogos` | Vistas de catalogos | Catalogo | Traer descripciones gobernadas de estatus/tipo/nivel. |

## Silver propuesto

Las vistas Silver deben normalizar, limpiar nombres tecnicos y evitar campos sensibles.

| Vista Silver sugerida | Entradas | Salida esperada |
|---|---|---|
| `vw_reg_tramites_normalizados` | Bronze tramites + catalogos | Tramite con estatus, fechas, riesgo regulatorio, producto problema, controlado, prevencion y RIS normalizado. |
| `vw_reg_registros_sanitarios_normalizados` | Bronze registros | Registro con vigencia, dias a vencimiento, banderas regulatorias y hashes de producto si aplica. |
| `vw_reg_licencias_normalizadas` | Bronze establecimientos | Licencias sanitarias y documentos de establecimiento normalizados. |
| `vw_reg_prevenciones_normalizadas` | Bronze prevenciones | Prevencion abierta/cerrada, respuesta pendiente y fechas. |
| `vw_reg_planificacion_normalizada` | Bronze planificacion | Compromisos vencidos, reprogramados y sin ingreso real. |
| `vw_reg_relacion_entidad_operativa_candidata` | Licencia-planta antecedente + puente futuro | Relacion entre clave regulatoria y entidad operativa con confianza. |
| `vw_reg_riesgos_base` | Silver normalizadas | Riesgos regulatorios atomicos con severidad preliminar. |

## Gold propuesto

| Vista Gold sugerida | Granularidad | Proposito |
|---|---|---|
| `vw_reg_estado_entidad_mes` | `entidad_operativa_id`, `fecha_mes` | Estado regulatorio mensual por entidad operativa. |
| `vw_reg_riesgos_por_entidad` | `entidad_operativa_id`, `riesgo_regulatorio_id` | Detalle para tooltip y panel lateral. |
| `vw_reg_anillo_mapa` | `unidad_operativa`, `licencia_establecimiento`, `fecha_mes` | Contrato directo para el anillo Regulatorio. |
| `vw_reg_resumen_ejecutivo` | `fecha_mes` | KPIs regulatorios para direccion. |

## Integracion al mapa orbital

- Centro: Establecimiento.
- Anillo 1: Producto.
- Anillo 2: Regulatorio.

Regla visual propuesta para una fase posterior:

- Color por mayor `nivel_de_riesgo` regulatorio vigente.
- Foco por nuevo riesgo regulatorio solo si se define una regla temporal aprobada.
- Gris cuando no exista fuente, relacion suficiente o validacion funcional.

## Dependencias antes de crear vistas productivas

1. Validar severidades con Regulatorio.
2. Validar puente con entidad operativa.
3. Definir si licencia sanitaria sin vigencia nula significa sin vencimiento o dato faltante.
4. Definir catalogo de estatus COFEPRIS critico/no favorable.
5. Definir umbral de dias contra RIS.
6. Confirmar si controlado es riesgo o segmento.

## SQL relacionado

- `sql/analysis/regulatorio/07_propuesta_linaje_medallion_regulatorio.sql`
