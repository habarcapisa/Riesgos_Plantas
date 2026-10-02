# Debug frontend-backend con datos reales

Fecha de revision: 2026-07-21

## Sintoma

La interfaz del Monitor de Riesgos en Plantas mostraba:

- KPIs: Failed to fetch
- Riesgos: Failed to fetch
- Mapa ejecutivo: Failed to fetch
- Historico: Failed to fetch

El backend si respondia con datos reales desde BigQuery para los endpoints ejecutivos principales, pero el navegador no podia consumirlos correctamente.

## Causa raiz encontrada

Se detectaron dos puntos de riesgo en la conexion local:

1. El frontend debe apuntar a la IP local actual del equipo, no a una IP anterior ni a una URL relativa del puerto 5173.
2. El backend activo debia reiniciarse despues de actualizar `backend/.env`, porque CORS se carga al arrancar FastAPI. Antes del reinicio, el origen `http://10.11.146.132:5173` no quedaba permitido aunque ya estuviera escrito en el archivo `.env`.

Adicionalmente, el cliente del frontend trataba cualquier fallo de red como `Failed to fetch`, sin explicar si el problema era backend apagado, CORS, BigQuery o una fuente real pendiente.

## Variables finales esperadas

Frontend:

```text
VITE_API_BASE_URL=http://10.11.146.132:8000
VITE_APP_MODE=prod
```

Backend:

```text
APP_MODE=prod
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173,http://10.11.146.132:5173
```

La lista real de `CORS_ORIGINS` puede incluir IPs anteriores para pruebas locales, pero debe contener la IP actual desde la que se comparte Vite. Ademas, FastAPI permite por regex origenes de red privada solo en puertos `5173` y `3000`, para evitar que un cambio de IP por VPN rompa la demo local.

## Contrato de respuesta final

Los endpoints de riesgos deben regresar un envelope como:

```json
{
  "data": [],
  "source": "bigquery",
  "mode": "prod",
  "status": "success"
}
```

Valores esperados:

- `source=bigquery`: datos reales permitidos.
- `source=mock`: bloqueado en modo `prod`.
- `status=success`: el visual puede pintar datos.
- `status=empty`: no hay registros reales para el corte; no es error de red.
- `status=pending_real_source`: la fuente real de ese visual aun no esta conectada; no debe romper el dashboard.
- `status=error`: debe mostrarse como error controlado.

## Endpoints validados

Validar con:

```powershell
$base = "http://10.11.146.132:8000"
Invoke-RestMethod "$base/health"
Invoke-RestMethod "$base/api/risks/kpis"
Invoke-RestMethod "$base/api/risks/executive-plant-map"
Invoke-RestMethod "$base/api/risks/plant-priority-ranking"
Invoke-RestMethod "$base/api/risks/state-distribution"
Invoke-RestMethod "$base/api/risks/sram-focus-summary"
Invoke-RestMethod "$base/api/risks/current?limit=5"
Invoke-RestMethod "$base/api/risks/plant-history"
```

Resultado esperado al momento de esta revision:

- `/api/risks/kpis`: `source=bigquery`, `status=success`.
- `/api/risks/executive-plant-map`: `source=bigquery`, `status=success`, 14 plantas.
- `/api/risks/plant-priority-ranking`: `source=bigquery`, `status=success`, 14 plantas.
- `/api/risks/state-distribution`: `source=bigquery`, `status=success`.
- `/api/risks/sram-focus-summary`: `source=bigquery`, `status=success`.
- `/api/risks/current?limit=5`: `status=pending_real_source`, 0 filas.
- `/api/risks/plant-history`: `status=pending_real_source`, 0 filas.

## Como reiniciar despues de cambiar .env

Vite y FastAPI cargan variables de entorno al arrancar. Despues de modificar `.env.local` o `.env`, reiniciar ambos procesos.

Backend:

```powershell
cd C:\dev\matriz-riesgos-plantas\backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Frontend:

```powershell
cd C:\dev\matriz-riesgos-plantas\frontend
npm run dev -- --host 0.0.0.0
```

URL para compartir:

```text
http://10.11.146.132:5173
```

## Validacion en navegador

Al abrir `http://10.11.146.132:5173`:

- No debe aparecer el banner global `Failed to fetch`.
- El mapa ejecutivo debe mostrar 14 plantas.
- Las plantas con fuente real sin datos suficientes deben verse como `Sin datos`, no como error.
- Los endpoints pendientes no deben ocultar los endpoints que si tienen datos reales.
- No debe aparecer ningun dato mock en modo `prod`.
