from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.diagnostics import router as diagnostics_router
from app.api.risks import router as risks_router
from app.core.settings import settings

app = FastAPI(
    title="Matriz de Riesgos Plantas API",
    version="0.1.0",
    description="API para Monitor de Riesgos en Plantas.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_origin_regex=settings.cors_origin_regex,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "matriz-riesgos-plantas-api",
        "mode": settings.app_mode,
        "executive_map_view": settings.executive_map_view_ref,
        "legacy_risk_views_configured": settings.legacy_risk_views_configured,
    }

app.include_router(risks_router, prefix="/api/risks", tags=["risks"])
app.include_router(diagnostics_router, prefix="/api/diagnostics", tags=["diagnostics"])
