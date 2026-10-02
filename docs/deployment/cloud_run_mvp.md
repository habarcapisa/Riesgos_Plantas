# Despliegue MVP en Cloud Run

## Arquitectura elegida

Para el MVP se eligio un solo servicio de Cloud Run:

```text
Cloud Run: matriz-riesgos-plantas-mvp
  FastAPI
    /health
    /api/risks/*
    /api/diagnostics/*
    frontend React/Vite compilado
```

Esta opcion entrega un solo link, evita problemas de CORS y conserva el backend como unica capa de acceso a BigQuery.

## Proyecto y region

- Proyecto GCP: `psa-intreg-aad`
- Region: `us-central1`
- Artifact Registry: `matriz-riesgos-plantas`
- Imagen: `us-central1-docker.pkg.dev/psa-intreg-aad/matriz-riesgos-plantas/matriz-riesgos-plantas-mvp:latest`
- Servicio Cloud Run: `matriz-riesgos-plantas-mvp`
- Service account runtime: `sa-matriz-riesgos-plantas-mvp@psa-intreg-aad.iam.gserviceaccount.com`

## Variables de entorno Cloud Run

```text
APP_MODE=prod
GCP_PROJECT_ID=psa-intreg-aad
BQ_PROJECT_ID=psa-intreg-aad
BQ_DATASET_GOLD=riesgos_plantas_gold
BQ_DATASET_SILVER=riesgos_plantas_silver
BQ_VIEW_MAPA_ACTUAL=vw_mapa_burbujas_plantas_actual
```

El frontend se compila con:

```text
VITE_API_BASE_URL=/
VITE_API_URL=/
VITE_APP_MODE=prod
VITE_USE_MOCKS=false
```

Esto hace que el navegador consuma rutas relativas del mismo Cloud Run, por ejemplo `/api/risks/executive-plant-map`.

## Secretos

No se deben copiar archivos `.env`, `.env.local` ni llaves JSON a la imagen.

El acceso a BigQuery debe resolverse por IAM usando la service account de Cloud Run.

## IAM minimo requerido

Rol a nivel proyecto:

```powershell
gcloud projects add-iam-policy-binding psa-intreg-aad `
  --member="serviceAccount:sa-matriz-riesgos-plantas-mvp@psa-intreg-aad.iam.gserviceaccount.com" `
  --role="roles/bigquery.jobUser"
```

Lectura de datasets usados por el runtime:

```powershell
bq add-iam-policy-binding `
  --member="serviceAccount:sa-matriz-riesgos-plantas-mvp@psa-intreg-aad.iam.gserviceaccount.com" `
  --role="roles/bigquery.dataViewer" `
  psa-intreg-aad:riesgos_plantas_gold

bq add-iam-policy-binding `
  --member="serviceAccount:sa-matriz-riesgos-plantas-mvp@psa-intreg-aad.iam.gserviceaccount.com" `
  --role="roles/bigquery.dataViewer" `
  psa-intreg-aad:riesgos_plantas_silver

bq add-iam-policy-binding `
  --member="serviceAccount:sa-matriz-riesgos-plantas-mvp@psa-intreg-aad.iam.gserviceaccount.com" `
  --role="roles/bigquery.dataViewer" `
  psa-intreg-aad:riesgos_plantas_bronze

bq add-iam-policy-binding `
  --member="serviceAccount:sa-matriz-riesgos-plantas-mvp@psa-intreg-aad.iam.gserviceaccount.com" `
  --role="roles/bigquery.dataViewer" `
  psa-intreg-aad:torre_de_control

bq add-iam-policy-binding `
  --member="serviceAccount:sa-matriz-riesgos-plantas-mvp@psa-intreg-aad.iam.gserviceaccount.com" `
  --role="roles/bigquery.dataViewer" `
  psa-intreg-aad:reporting_bd_tramites
```

Si las vistas estan autorizadas en BigQuery, puede bastar con `riesgos_plantas_gold`. Si algun endpoint de detalle consulta Silver o tablas fuente, los datasets anteriores tambien deben estar permitidos.

## Autenticacion local requerida

Si `gcloud` muestra `Reauthentication required`, ejecutar:

```powershell
gcloud auth login
gcloud auth application-default login
gcloud config set project psa-intreg-aad
```

## Build y deploy

Desde la raiz del proyecto:

```powershell
cd C:\dev\matriz-riesgos-plantas
.\infra\cloudrun\deploy_mvp.ps1
```

Si la politica corporativa no permite link publico:

```powershell
.\infra\cloudrun\deploy_mvp.ps1 -NoAllowUnauthenticated
```

## Comandos manuales equivalentes

Crear Artifact Registry si no existe:

```powershell
gcloud artifacts repositories create matriz-riesgos-plantas `
  --repository-format=docker `
  --location=us-central1 `
  --description="Docker images for Matriz Riesgos Plantas MVP" `
  --project=psa-intreg-aad
```

Construir y publicar imagen con Cloud Build:

```powershell
gcloud builds submit C:\dev\matriz-riesgos-plantas `
  --config=C:\dev\matriz-riesgos-plantas\infra\cloudrun\cloudbuild.mvp.yaml `
  --substitutions="_IMAGE=us-central1-docker.pkg.dev/psa-intreg-aad/matriz-riesgos-plantas/matriz-riesgos-plantas-mvp:latest" `
  --project=psa-intreg-aad
```

Desplegar Cloud Run:

```powershell
gcloud run deploy matriz-riesgos-plantas-mvp `
  --image=us-central1-docker.pkg.dev/psa-intreg-aad/matriz-riesgos-plantas/matriz-riesgos-plantas-mvp:latest `
  --region=us-central1 `
  --project=psa-intreg-aad `
  --platform=managed `
  --service-account=sa-matriz-riesgos-plantas-mvp@psa-intreg-aad.iam.gserviceaccount.com `
  --allow-unauthenticated `
  --memory=1Gi `
  --cpu=1 `
  --timeout=300 `
  --set-env-vars="APP_MODE=prod,GCP_PROJECT_ID=psa-intreg-aad,BQ_PROJECT_ID=psa-intreg-aad,BQ_DATASET_GOLD=riesgos_plantas_gold,BQ_DATASET_SILVER=riesgos_plantas_silver,BQ_VIEW_MAPA_ACTUAL=vw_mapa_burbujas_plantas_actual"
```

## Validacion

```powershell
$url = gcloud run services describe matriz-riesgos-plantas-mvp `
  --region=us-central1 `
  --project=psa-intreg-aad `
  --format="value(status.url)"

Invoke-RestMethod "$url/health"
Invoke-RestMethod "$url/api/risks/dashboard-summary"
Invoke-RestMethod "$url/api/risks/executive-plant-map"
Invoke-RestMethod "$url/api/risks/plant-priority-ranking"
Invoke-RestMethod "$url/api/risks/filters"
```

Abrir `$url` en navegador y validar:

- La app carga sin pantalla blanca.
- No aparece error de backend desconectado.
- `APP_MODE` reporta `prod`.
- Las respuestas declaran `source=bigquery`.
- Establecimiento, Producto y Regulatorio muestran datos reales.
- No se reactivan mocks.

## Logs

```powershell
gcloud run services logs read matriz-riesgos-plantas-mvp `
  --region=us-central1 `
  --project=psa-intreg-aad `
  --limit=100
```

## Rollback

Listar revisiones:

```powershell
gcloud run revisions list `
  --service=matriz-riesgos-plantas-mvp `
  --region=us-central1 `
  --project=psa-intreg-aad
```

Enviar trafico a una revision anterior:

```powershell
gcloud run services update-traffic matriz-riesgos-plantas-mvp `
  --to-revisions=REVISION_NAME=100 `
  --region=us-central1 `
  --project=psa-intreg-aad
```

## Limitaciones MVP

- Un solo contenedor combina frontend y backend para simplificar el acceso.
- No se configuran secretos porque el runtime debe usar IAM.
- La disponibilidad final depende de permisos IAM, politicas corporativas de Cloud Run y acceso a BigQuery.
- El despliegue no modifica BigQuery ni vistas SQL.
