from typing import Any, Dict, List, Optional
from fastapi import APIRouter, HTTPException, Header
from pydantic import BaseModel, EmailStr

from app.services import admin_service

router = APIRouter()


class UserCreateRequest(BaseModel):
    nombre: str
    email: str
    puesto: Optional[str] = ""
    rol: str = "LECTOR"
    estado: str = "ACTIVE"
    alcanceTipo: str = "ALL"
    unidadNegocio: Optional[str] = None
    plantasPermitidas: List[str] = []


class UserUpdateRequest(BaseModel):
    nombre: str
    email: str
    puesto: Optional[str] = ""
    rol: str = "LECTOR"
    estado: str = "ACTIVE"
    alcanceTipo: str = "ALL"
    unidadNegocio: Optional[str] = None
    plantasPermitidas: List[str] = []


class PermissionUpdateRequest(BaseModel):
    rol: str
    permiso_id: str
    permitido: bool


class AuditLogRequest(BaseModel):
    accion: str
    target_email: Optional[str] = None
    detalle: Optional[str] = None


@router.get("/users")
def list_users():
    """Obtiene la lista de usuarios y sus alcances desde BigQuery."""
    try:
        users = admin_service.get_all_users()
        return {"status": "success", "data": users}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/users")
def create_user(
    body: UserCreateRequest,
    x_user_email: Optional[str] = Header(default="habarca@pisa.com.mx"),
):
    """Crea un nuevo usuario en BigQuery y registra el evento de auditoría."""
    try:
        created = admin_service.create_user(body.model_dump(), actor_email=x_user_email or "habarca@pisa.com.mx")
        return {"status": "success", "data": created}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/users/{user_id}")
def update_user(
    user_id: str,
    body: UserUpdateRequest,
    x_user_email: Optional[str] = Header(default="habarca@pisa.com.mx"),
):
    """Actualiza un usuario en BigQuery y registra el evento en auditoría."""
    try:
        updated = admin_service.update_user(user_id, body.model_dump(), actor_email=x_user_email or "habarca@pisa.com.mx")
        return {"status": "success", "data": updated}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/users/{user_id}")
def delete_user(
    user_id: str,
    x_user_email: Optional[str] = Header(default="habarca@pisa.com.mx"),
):
    """Elimina un usuario en BigQuery y registra el evento en auditoría."""
    try:
        admin_service.delete_user(user_id, actor_email=x_user_email or "habarca@pisa.com.mx")
        return {"status": "success", "message": f"Usuario {user_id} eliminado exitosamente."}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/permissions")
def get_permissions():
    """Obtiene la matriz de roles y permisos desde BigQuery."""
    try:
        matrix = admin_service.get_permissions_matrix()
        return {"status": "success", "data": matrix}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/permissions")
def update_permission(
    body: PermissionUpdateRequest,
    x_user_email: Optional[str] = Header(default="habarca@pisa.com.mx"),
):
    """Actualiza una celda de la matriz de permisos en BigQuery."""
    try:
        admin_service.update_permission(
            rol=body.rol,
            permiso_id=body.permiso_id,
            permitido=body.permitido,
            actor_email=x_user_email or "habarca@pisa.com.mx",
        )
        return {"status": "success", "message": "Permiso actualizado correctamente."}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/audit")
def get_audit(limit: int = 100):
    """Obtiene los últimos eventos de auditoría desde BigQuery."""
    try:
        logs = admin_service.get_audit_logs(limit=limit)
        return {"status": "success", "data": logs}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/audit")
def add_audit_log(
    body: AuditLogRequest,
    x_user_email: Optional[str] = Header(default="habarca@pisa.com.mx"),
):
    """Registra un evento de auditoría arbitrario."""
    try:
        admin_service.log_audit_event(
            actor_email=x_user_email or "habarca@pisa.com.mx",
            accion=body.accion,
            target_email=body.target_email,
            detalle=body.detalle,
        )
        return {"status": "success", "message": "Evento registrado en auditoría."}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
