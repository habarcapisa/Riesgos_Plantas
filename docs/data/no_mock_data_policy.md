# Politica no-mock para modo real

## Objetivo

En modo productivo o real, el Monitor de Riesgos en Plantas no debe mostrar datos mock, dummy, demo o simulados. Si la informacion real no esta disponible, la aplicacion debe mostrar error o estado vacio controlado.

## Modos de ejecucion

Backend:

- `APP_MODE=mock`: habilita datos mock solo para desarrollo local.
- `APP_MODE=prod`, `APP_MODE=real` o cualquier modo no mock: obliga consulta a BigQuery.

Frontend:

- `VITE_APP_MODE=mock`: permite desarrollo local contra datos mock expuestos por la API.
- `VITE_APP_MODE=prod` o `VITE_APP_MODE=real`: bloquea respuestas con `source: "mock"`.

## Donde viven los mocks

Los mocks del backend permanecen en:

- `backend/app/services/mock_data.py`

Ese archivo solo debe cargarse mediante la funcion protegida de `risk_service.py`, que llama a `assert_mock_allowed`. Si `APP_MODE` no es mock, la carga de mocks se bloquea.

## Regla de fuente

Todos los endpoints usados por el dashboard deben declarar:

- `source: "bigquery"` en modo real.
- `source: "mock"` solo en modo mock.
- `mode`: modo activo del backend.
- `status`: `success`, `empty` o `pending_real_source`.

El frontend valida `source`. En modo real, si la API devuelve `source: "mock"` o no declara fuente en `/api/risks`, se bloquea la visualizacion.

## Si BigQuery falla

En modo real:

- No se usan mocks como respaldo.
- Backend responde error controlado: `No fue posible cargar datos reales desde BigQuery.`
- Frontend muestra error controlado y no pinta datos demo.

## Si BigQuery regresa vacio

En modo real:

- No se usan mocks.
- La UI muestra mensajes como:
  - `Sin datos reales disponibles para el corte actual.`
  - `Este visual aun no tiene una fuente real configurada.`

## Defaults permitidos en modo real

Solo se permiten defaults visuales para evitar que la UI truene:

- estado nulo: `gray` / `Sin datos`.
- foco nulo: `false`.
- conteos nulos: `0`.
- tamano de burbuja nulo: tamano visual minimo.
- coordenadas nulas: posicion visual estable del mapa.

Estos defaults no deben sustituir valores de negocio como margen, accion sugerida, producto, riesgo o proyecto.

## Visuales conectados a datos reales

Con la vista `psa-intreg-aad.riesgos_plantas_gold.vw_mapa_burbujas_plantas_actual`:

- Mapa ejecutivo por planta.
- KPIs iniciales.
- Ranking de plantas que requieren revision.
- Distribucion por estado.
- Focos SRAM.
- Plantas sin datos.
- Resumen por planta.
- Panel de detalle por planta.

## Visuales pendientes de fuente real

Estos visuales no muestran mock en modo real:

- Historico mensual por planta.
- Avance mensual contra plan.
- Mapa operativo por riesgo/proyecto cuando no hay vista legacy real.
- Ranking de riesgos individuales cuando no hay vista legacy real.

En modo real muestran estado vacio o `pending_real_source`.

## Gobierno

No se ejecuta `MERGE` de alias, no se modifica `dim_planta_alias` y no se crean objetos BigQuery desde la app para esta politica.
