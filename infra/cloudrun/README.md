# Cloud Run MVP

Esta carpeta contiene el despliegue MVP de un solo servicio para el Monitor de Riesgos en Plantas.

## Archivos

- `cloudbuild.mvp.yaml`: construye y publica la imagen Docker unica.
- `deploy_mvp.ps1`: crea o reutiliza Artifact Registry, crea o reutiliza la service account, ejecuta Cloud Build y despliega Cloud Run.

## Uso

```powershell
cd C:\dev\matriz-riesgos-plantas
.\infra\cloudrun\deploy_mvp.ps1
```

## Servicio esperado

- Cloud Run: `matriz-riesgos-plantas-mvp`
- Region: `us-central1`
- Imagen: `us-central1-docker.pkg.dev/psa-intreg-aad/matriz-riesgos-plantas/matriz-riesgos-plantas-mvp:latest`

## Reautenticacion

Si `gcloud` pide reautenticacion:

```powershell
gcloud auth login
gcloud auth application-default login
gcloud config set project psa-intreg-aad
```

## Logs

```powershell
gcloud run services logs read matriz-riesgos-plantas-mvp `
  --region=us-central1 `
  --project=psa-intreg-aad `
  --limit=100
```
