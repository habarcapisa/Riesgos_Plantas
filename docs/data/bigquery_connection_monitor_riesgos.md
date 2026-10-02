# Conexion BigQuery - Monitor de Riesgos en Plantas

## Alcance

Esta primera conexion real alimenta el `Mapa ejecutivo por planta` desde la vista gold gobernada del monitor. No sustituye el modo mock ni cambia las reglas visuales existentes; solo permite que el endpoint del mapa use datos reales cuando `APP_MODE=prod`.

## Vista gold usada

`psa-intreg-aad.riesgos_plantas_gold.vw_mapa_burbujas_plantas_actual`

El proyecto y dataset se configuran por variables de entorno:

| Variable | Valor esperado |
|---|---|
| `APP_MODE` | `mock` o `prod` |
| `GCP_PROJECT_ID` | `psa-intreg-aad` |
| `BQ_PROJECT_ID` | `psa-intreg-aad` |
| `BQ_DATASET_GOLD` | `riesgos_plantas_gold` |
| `BQ_VIEW_MAPA_ACTUAL` | `vw_mapa_burbujas_plantas_actual` |

## Endpoint backend

`GET /api/risks/executive-plant-map`

Alias conservado por compatibilidad:

`GET /api/risks/executive-map`

Endpoint de diagnostico:

`GET /api/diagnostics/bigquery/executive-map-sample`

## Contrato frontend

Cada planta se entrega normalizada para que el frontend conserve el mismo contrato visual que ya usa en modo mock:

| Campo frontend | Origen esperado en gold |
|---|---|
| `plantId` | `plant_id` |
| `plantName` | `planta` |
| `fechaMes` | `fecha_mes` |
| `marcoSanitario` | `marco_sanitario` |
| `complexityBand` | `complexity_band` |
| `x`, `y` | coordenadas fijas del mapa |
| `bubbleSize`, `revenueSize` | `bubble_size`, `revenue_size` |
| `margenMensual` | `margen_mensual` |
| `baseColor` | `base_color` |
| `focusOn` | `foco_prendido` |
| `eventColor` | `evento_color` |
| `state` / `calculatedState` | `estado_final` |
| `totalSram` | `total_sram` |
| `totalSramValidas` | `total_sram_validas` |
| `totalRiesgos` | `total_riesgos` |
| `riesgosCriticos` | `riesgos_criticos` |
| `riesgosMayores` | `riesgos_mayores` |
| `proyectosAtrasados` | `proyectos_atrasados` |
| `proyectosSinProyecto` | `proyectos_sin_proyecto` |
| `avanceReal` | `avance_real` |
| `avancePlan` | `avance_plan` |
| `diferenciaVsPlan` | `diferencia_vs_plan` |
| `motivoEvento` | `motivo_evento` |
| `motivoColorFinal` | `motivo_color_final` |
| `accionSugerida` | `accion_sugerida` |
| `hasData` | `has_data` |

Si la vista usa variantes de nombre, el backend las mapea al contrato anterior sin exponer `SELECT *`.

## Reglas de fallback

- Si `APP_MODE=mock`, el mapa conserva los datos dummy.
- Si `APP_MODE=prod`, el endpoint consulta BigQuery y no devuelve datos mock silenciosamente.
- Si una coordenada viene nula, el backend usa el catalogo fijo local como fallback estable y registra warning.
- Si una planta no tiene datos del corte, se muestra `Sin datos` (`gray`) sin romper mapa, tooltip ni panel.
- Si `estado_final` viene nulo, el estado visual se normaliza a `gray`.
- Si `foco_prendido` viene nulo, se interpreta como `false`.
- Si `total_sram` o `total_sram_validas` vienen nulos, se interpretan como `0`.

## Reglas visuales preservadas

- Color base apagado: `green`, `yellow`, `red`, `gray`.
- Foco prendido por SRAM vigente, homologada y atribuible a planta.
- Estado final: `green`, `yellow`, `red`, `yellow_on`, `red_on`, `gray`.
- No se usa naranja, magenta, rosa o morado como categoria de riesgo.
- Las ondas visuales solo representan foco prendido.

## Pendientes gobernados

- No ejecutar `MERGE` de alias pendientes sin validacion de negocio.
- No modificar `dim_planta_alias` en esta iteracion.
- Homologacion adicional de SRAM pendiente con experto tecnico de operaciones.
- La conexion del detalle de riesgos, historico real, tabla gerencial completa, Excel y PDF podra migrarse despues usando el mismo patron de contrato backend.
