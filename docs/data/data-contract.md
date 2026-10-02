# Contrato De Datos Del MVP

## Alcance

Este contrato describe la estructura mínima para operar el MVP en modo mock y preparar la migración a BigQuery. No define tablas reales ni credenciales. Todos los nombres productivos deben venir de variables de entorno.

## Fuentes Lógicas

| Fuente lógica | Propósito | Estado |
|---|---|---|
| Matriz de riesgos agrupada | Riesgo, avance, plan, proyectos y mes visible | Existente como placeholder |
| Eventos detonadores | RAM, SRAM, quejas, crisis, CCILE, recurrencias y cierres RID | Mock / futuro BigQuery |
| Catálogo fijo de plantas | Posición, marco sanitario, complejidad y tamaño | Mock / futuro BigQuery |

## Endpoints Mínimos

| Endpoint | Uso |
|---|---|
| `/health` | Verificar backend |
| `/api/risks/current` | Riesgos visibles del corte actual |
| `/api/risks/kpis` | KPI cards |
| `/api/risks/bubble` | Mapa operativo por avance |
| `/api/risks/priority` | Ranking accionable |
| `/api/risks/by-plant` | Métricas operativas por planta |
| `/api/risks/history` | Histórico operativo mensual |
| `/api/risks/executive-map` | Mapa ejecutivo fijo por planta |
| `/api/risks/operational-map` | Alias explícito del mapa operativo |
| `/api/risks/plant-history` | Histórico mensual de estado por planta |
| `/api/risks/plant-detail/{plant_id}` | Motivo del color y detalle ejecutivo |

## Campos Clave Para Mapa Ejecutivo

| Campo | Descripción |
|---|---|
| `plantId` | Identificador estable |
| `plantName` | Nombre visible |
| `marcoSanitario` | Nacional o Internacional |
| `complexityBand` | Complejidad operativa relativa |
| `x` | Posición fija X |
| `y` | Posición fija Y |
| `revenueSize` | Tamaño relativo |
| `hasData` | Permite estado gris |
| `hasActiveMajorContainmentOrRemediationRisk` | Riesgo mayor vigente |
| `hasActiveCriticalContainmentOrRemediationRisk` | Riesgo crítico vigente |
| `hasActiveTriggerEvent` | Existe evento detonador activo |
| `maxTriggerWeight` | Ponderación máxima del detonador |
| `calculatedState` | Estado oficial: green, yellow, red, yellow_on, red_on, gray |
| `calculatedStateLabel` | Etiqueta visible |
| `reasonSummary` | Motivo del color en lenguaje de negocio |
| `actionSuggestion` | Acción sugerida |

## Reglas De Calidad

- Estado actual operativo filtra `es_ultimo_mes_visible_actual = 1` y `mostrar_en_visuales = 1`.
- Histórico operativo filtra `mostrar_en_visuales = 1` sin limitar a último mes.
- La normalización de riesgo debe conservar Crítico, Mayor, Menor y Sin clasificar.
- El mapa ejecutivo no inventa probabilidad o impacto.
- El foco no reemplaza el riesgo base; solo prende o intensifica la lectura ejecutiva.
- La app no modifica datos fuente.

## Variables De Entorno Futuras

- `APP_MODE=mock|bigquery`
- `GCP_PROJECT_ID`
- `BQ_DATASET_ID`
- `BQ_TABLE_RIESGOS_AGRUPADA`
- `BQ_TABLE_RIESGOS_SILVER`
- `BQ_TABLE_EVENTOS_DETONADORES`
- `BQ_TABLE_PLANTAS_POSICION`
- `BQ_VIEW_ACTUAL`
- `BQ_VIEW_HISTORICO`

## Supuestos Vigentes

- Ingresos relativos de plantas son mock hasta validar una fuente autorizada.
- Eventos detonadores son mock en esta iteración.
- La escala de avance se maneja como 0 a 1 en el MVP.
- La posición fija es de diseño ejecutivo y no implica una medición cuantitativa completa de probabilidad o impacto.
