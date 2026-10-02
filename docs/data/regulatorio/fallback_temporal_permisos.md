# Fallback Temporal: Permisos de Fuente Regulatoria / SRAM

## Contexto del Incidente
El acceso a la vista `vw_case` en el proyecto `psa-sga-dfn-aad` (utilizada por el flujo regulatorio / SRAM) fue revocado temporalmente. Esto provocaba un error `403 Forbidden` al intentar consultar la vista consolidada `vw_estado_evento_sram_planta_mes` y, en consecuencia, bloqueaba la ejecución de la vista productiva de la capa Gold `vw_mapa_burbujas_plantas_actual`. 

Debido a que BigQuery aborta transacciones completas si un nodo del linaje carece de permisos, esto tiraba los endpoints de mapas, KPIs y ranking en el backend, dejando el monitor inoperativo.

## Solución Implementada
Para cumplir con los requerimientos de mantener estable el contrato con el frontend, cargar los datos reales del resto de las plantas y no modificar vistas productivas SQL de forma permanente, se implementó una **solución mixta (Backend Fallback + Vista Temporal)**:

1. **Creación de Vista Temporal (Stub)**: 
   Se creó una vista temporal en BigQuery llamada `psa-intreg-aad.riesgos_plantas_gold.vw_anillo_regulatorio_temporal_sin_datos`. Esta vista simula la estructura de SRAM devolviendo valores nulos/cero y el mensaje `"Fuente Regulatoria temporalmente no disponible"`.
   
2. **Fallback Controlado en el Backend**: 
   En `backend/app/services/risk_map_service.py`, se implementó una intercepción específica para la excepción `Forbidden`. Cuando ocurre el error asociado a `vw_case` o `sram`, el backend:
   - Omite consultar la vista inalcanzable.
   - Construye dinámicamente una consulta de fallback usando los archivos SQL (cargados en memoria a través de `fallback_queries.py`).
   - Sustituye la dependencia de SRAM por la vista temporal stub creada, permitiendo la recolección exitosa del resto de los datos (Establecimiento y Producto).

3. **Consolidación en `fallback_queries.py`**:
   Para evitar leer el sistema de archivos del contenedor de Docker en producción y no tocar Dockerfiles, se introdujo un script local `generate_fallback.py` que volcó el SQL de respaldo modificado dentro del módulo Python `fallback_queries.py`.

## Impacto
- **Mapa Ejecutivo / KPIs**: Carga exitosamente. Los datos de "Establecimiento" y "Producto" son 100% reales.
- **Regulatorio**: Se muestra en color gris (sin datos), indicando al ejecutivo que la información está en modo *fallback*.
- **Linaje BigQuery Seguro**: Las vistas productivas en BigQuery como `vw_mapa_burbujas_plantas_actual` y `vw_estado_final_planta_mes` permanecen intactas. 

## Procedimiento de Recuperación (Rollback)
Una vez que se restablezcan los permisos de BigQuery en la cuenta de servicio o rol asociado a `vw_case`:

1. El backend ya no caerá en el bloque `except Forbidden:` y ejecutará automáticamente la consulta original de forma transparente, trayendo nuevamente la data Regulatoria en tiempo real. **No se requiere redespliegue.**
2. Opcionalmente, se puede limpiar la vista temporal en BigQuery:
   ```sql
   DROP VIEW `psa-intreg-aad.riesgos_plantas_gold.vw_anillo_regulatorio_temporal_sin_datos`;
   ```
3. Opcionalmente, para limpieza de código técnico, se puede borrar el bloque `except Forbidden` y eliminar el archivo `fallback_queries.py`.
