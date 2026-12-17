from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.api.admin import router as admin_router
from app.api.auth import router as auth_router
from app.api.diagnostics import router as diagnostics_router
from app.api.risks import router as risks_router
from app.core.settings import settings

FRONTEND_DIST_DIR = Path(__file__).resolve().parents[1] / "frontend_dist"
FRONTEND_INDEX = FRONTEND_DIST_DIR / "index.html"

# Inicialización de la API
app = FastAPI(
    title="Matriz de Riesgos Plantas API",
    version="0.1.0",
    description="API para Monitor de Riesgos en Plantas.",
)

# Configuración de seguridad y CORS (Permisos de red)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_origin_regex=settings.cors_origin_regex,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Es una ruta simple para comprobar si el servidor está vivo y qué vistas de BigQuery tiene configuradas. 
@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "matriz-riesgos-plantas-api",
        "mode": settings.app_mode,
        "executive_map_view": settings.executive_map_view_ref,
        "legacy_risk_views_configured": settings.legacy_risk_views_configured,
    }


#  Registro de Rutas del Negocio
app.include_router(auth_router, prefix="/api/auth", tags=["auth"])
app.include_router(risks_router, prefix="/api/risks", tags=["risks"])
app.include_router(admin_router, prefix="/api/admin", tags=["admin"])
app.include_router(diagnostics_router, prefix="/api/diagnostics", tags=["diagnostics"])

if FRONTEND_INDEX.exists():
    assets_dir = FRONTEND_DIST_DIR / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/", include_in_schema=False)
    def serve_frontend_index():
        return FileResponse(FRONTEND_INDEX)

    @app.get("/{full_path:path}", include_in_schema=False)
    def serve_frontend_app(full_path: str):
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="API route not found")

        requested_file = FRONTEND_DIST_DIR / full_path
        if requested_file.is_file():
            return FileResponse(requested_file)
        return FileResponse(FRONTEND_INDEX)
