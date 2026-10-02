cd C:\dev\matriz-riesgos-plantas

gcloud builds submit `
  --config infra/cloudbuild/cloudbuild.backend.yaml `
  .
