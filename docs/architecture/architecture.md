# Arquitectura

## Flujo

BigQuery
-> Vistas semÃ¡nticas
-> FastAPI
-> React/Vite
-> Usuario

## Backend

FastAPI con endpoints REST.

## Frontend

React + Vite + TypeScript.

## Datos

Modo mock primero. BigQuery despuÃ©s.

## Deploy

Cloud Run para backend y frontend.
Cloud Build para CI/CD.

## Seguridad

- .env local.
- Secret Manager en producciÃ³n.
- Service account con permisos mÃ­nimos.
- No hardcodear credenciales.
