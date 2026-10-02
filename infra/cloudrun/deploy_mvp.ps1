param(
  [string]$ProjectId = "psa-intreg-aad",
  [string]$Region = "us-central1",
  [string]$Repository = "matriz-riesgos-plantas",
  [string]$ImageName = "matriz-riesgos-plantas-mvp",
  [string]$ServiceName = "matriz-riesgos-plantas-mvp",
  [string]$ServiceAccountName = "sa-matriz-riesgos-plantas-mvp",
  [switch]$NoAllowUnauthenticated
)

$ErrorActionPreference = "Stop"

function Require-Command($CommandName) {
  if (-not (Get-Command $CommandName -ErrorAction SilentlyContinue)) {
    throw "No se encontro el comando requerido: $CommandName"
  }
}

Require-Command "gcloud"

$Root = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$CloudBuildConfig = Join-Path $PSScriptRoot "cloudbuild.mvp.yaml"
$Image = "$Region-docker.pkg.dev/$ProjectId/$Repository/$ImageName`:latest"
$ServiceAccountEmail = "$ServiceAccountName@$ProjectId.iam.gserviceaccount.com"

Write-Host "Proyecto: $ProjectId"
Write-Host "Region: $Region"
Write-Host "Imagen: $Image"
Write-Host "Servicio Cloud Run: $ServiceName"
Write-Host "Service account: $ServiceAccountEmail"

gcloud auth list

$repoExists = $true
try {
  gcloud artifacts repositories describe $Repository --location $Region --project $ProjectId | Out-Null
} catch {
  $repoExists = $false
}

if (-not $repoExists) {
  gcloud artifacts repositories create $Repository `
    --repository-format=docker `
    --location=$Region `
    --description="Docker images for Matriz Riesgos Plantas MVP" `
    --project=$ProjectId
}

$saExists = $true
try {
  gcloud iam service-accounts describe $ServiceAccountEmail --project=$ProjectId | Out-Null
} catch {
  $saExists = $false
}

if (-not $saExists) {
  gcloud iam service-accounts create $ServiceAccountName `
    --project=$ProjectId `
    --display-name="SA Matriz Riesgos Plantas MVP"
}

gcloud builds submit $Root `
  --config=$CloudBuildConfig `
  --substitutions="_IMAGE=$Image" `
  --project=$ProjectId

$authFlag = if ($NoAllowUnauthenticated) { "--no-allow-unauthenticated" } else { "--allow-unauthenticated" }

gcloud run deploy $ServiceName `
  --image=$Image `
  --region=$Region `
  --project=$ProjectId `
  --platform=managed `
  --service-account=$ServiceAccountEmail `
  $authFlag `
  --memory=1Gi `
  --cpu=1 `
  --timeout=300 `
  --set-env-vars="APP_MODE=prod,GCP_PROJECT_ID=$ProjectId,BQ_PROJECT_ID=$ProjectId,BQ_DATASET_GOLD=riesgos_plantas_gold,BQ_DATASET_SILVER=riesgos_plantas_silver,BQ_VIEW_MAPA_ACTUAL=vw_mapa_burbujas_plantas_actual"

$Url = gcloud run services describe $ServiceName `
  --region=$Region `
  --project=$ProjectId `
  --format="value(status.url)"

Write-Host ""
Write-Host "URL Cloud Run:"
Write-Host $Url
Write-Host ""
Write-Host "Validacion rapida:"
Write-Host "curl $Url/health"
Write-Host "curl $Url/api/risks/dashboard-summary"
Write-Host "curl $Url/api/risks/executive-plant-map"
