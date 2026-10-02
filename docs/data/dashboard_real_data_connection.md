# Conexion real del dashboard ejecutivo

## Fuente gold conectada

El dashboard usa la vista gold:

`psa-intreg-aad.riesgos_plantas_gold.vw_mapa_burbujas_plantas_actual`

Esta vista es la fuente real para el corte actual por planta. La app mantiene dos modos:

- `APP_MODE=mock`: usa datos dummy para desarrollo local.
- `APP_MODE=prod`: consulta BigQuery y no debe mezclar mocks de forma silenciosa.

## Visuales conectados a datos reales

Con la vista gold actual ya se alimentan:

- Mapa ejecutivo fijo por planta.
- KPIs ejecutivos iniciales.
- Conteos por estado final.
- Focos prendidos.
- Total SRAM y SRAM validas atribuibles a planta.
- Plantas con datos y plantas sin datos.
- Ranking de plantas que requieren revision.
- Riesgo acumulado por planta.
- Filtros por planta, marco sanitario, estado final y foco.
- Panel de detalle de planta.
- Tabla gerencial cuando se construye desde el mapa ejecutivo.

## Visuales con fuente real pendiente

Estas secciones no deben inventar datos cuando `APP_MODE=prod`:

- Historico mensual por planta: requiere una vista gold historica por planta, mes y estado.
- Mapa operativo por avance a nivel riesgo/proyecto: requiere vista real de riesgos/proyectos agregados o detalle legacy configurado.
- Ranking de riesgos individuales: requiere vista real a nivel riesgo con score de prioridad, avance, plan y proyecto.
- Tendencia mensual contra plan: requiere vista historica real de avance/plan/gap.

En modo `prod`, si esas fuentes no estan disponibles, la UI debe mostrar un estado vacio controlado.

## Endpoints

- `GET /api/risks/executive-plant-map`
- `GET /api/risks/kpis`
- `GET /api/risks/plant-priority-ranking`
- `GET /api/risks/state-distribution`
- `GET /api/risks/sram-focus-summary`
- `GET /api/risks/dashboard-summary`
- `GET /api/diagnostics/bigquery/executive-map-sample`
- `GET /api/diagnostics/bigquery/dashboard-data-sample`

## Reglas de normalizacion

- `estado_final` nulo o no reconocido se normaliza como `gray`.
- `foco_prendido` nulo se normaliza como `false`.
- `total_sram` nulo se normaliza como `0`.
- `total_sram_validas` nulo se normaliza como `0`.
- `margen_mensual` nulo se conserva como no disponible.
- Si `fecha_mes`, `base_color` y `estado_final` no tienen dato suficiente, la planta se marca como sin datos.
- Si faltan coordenadas, la UI usa la posicion estable del catalogo visual, sin modificar datos fuente.

## Regla de estado final

La lectura visual conserva dos capas:

1. Color base apagado por riesgos/proyectos: verde, amarillo, rojo o sin datos.
2. Foco prendido por evento detonador valido.

Estados finales:

- `green`: Verde.
- `yellow`: Amarillo.
- `red`: Rojo.
- `yellow_on`: Amarillo prendido.
- `red_on`: Rojo prendido.
- `gray`: Sin datos.

No se usan naranja, rosa, magenta o morado como categorias de riesgo.

## Foco SRAM

Por ahora, el foco real se prende por SRAM solo cuando el evento:

- esta clasificado como SRAM/Farmacovigilancia,
- esta vigente,
- esta homologado a planta,
- es atribuible a planta.

SRAM sin planta homologada no prende foco automatico.

## Nota de gobierno

No se ejecuto `MERGE` de alias ni se modifico `dim_planta_alias`. La homologacion adicional queda pendiente con el experto tecnico de operaciones.

## Variables usadas

Backend:

- `APP_MODE`
- `BQ_PROJECT_ID`
- `BQ_DATASET_GOLD`
- `BQ_VIEW_MAPA_ACTUAL`

Frontend:

- `VITE_API_BASE_URL`
- `VITE_APP_MODE`
