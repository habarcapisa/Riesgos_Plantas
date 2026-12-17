import urllib.parse
from typing import Optional
from fastapi import APIRouter, HTTPException, Query, Request, status
from fastapi.responses import HTMLResponse, RedirectResponse
from pydantic import BaseModel

from app.core.settings import settings
from app.services.admin_service import get_permissions_matrix, get_user_by_email, log_audit_event
from app.services.auth_service import (
    authenticate_and_authorize_user,
    exchange_code_for_user_info,
    get_microsoft_auth_url,
    verify_session_token,
)

router = APIRouter()


class VerifyTokenRequest(BaseModel):
    token: str


class LogoutRequest(BaseModel):
    email: Optional[str] = None


class ExchangeCodeRequest(BaseModel):
    code: str
    redirect_uri: Optional[str] = None


@router.post("/exchange-code")
def exchange_code(payload: ExchangeCodeRequest):
    """
    Canjea el código de autorización devuelto al frontend por un token de sesión.
    """
    redirect_uri = payload.redirect_uri or settings.default_redirect_uri
    try:
        user_info = exchange_code_for_user_info(code=payload.code, redirect_uri=redirect_uri)
        auth_result = authenticate_and_authorize_user(
            email=user_info["email"],
            display_name=user_info["displayName"]
        )
        return auth_result
    except PermissionError as pe:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(pe))
    except Exception as ex:
        print(f"[AUTH ERROR] Error al canjear código: {ex}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error durante el proceso de autenticación: {str(ex)}"
        )


@router.get("/login-url")
def get_login_url(
    request: Request,
    redirect_uri: Optional[str] = Query(None),
):
    """
    Retorna la URL de autorización de Microsoft Entra ID.
    Si no se envía redirect_uri, detecta automáticamente si es local o producción.
    """
    if not redirect_uri:
        host = request.headers.get("host", "")
        if "localhost" in host or "127.0.0.1" in host:
            redirect_uri = settings.local_redirect_uri
        else:
            redirect_uri = settings.default_redirect_uri

    auth_url = get_microsoft_auth_url(redirect_uri=redirect_uri)
    return {
        "authUrl": auth_url,
        "redirectUri": redirect_uri,
    }


@router.get("/callback")
def oauth_callback(
    request: Request,
    code: Optional[str] = Query(None),
    error: Optional[str] = Query(None),
    error_description: Optional[str] = Query(None),
    state: Optional[str] = Query(None),
):
    """
    Callback al que Microsoft redirige tras la autenticación del usuario.
    Canjea el código, valida permisos en BigQuery y redirige al frontend.
    """
    host = request.headers.get("host", "")
    is_local = "localhost" in host or "127.0.0.1" in host
    frontend_base = "http://localhost:5180" if is_local else "https://riesgos-plantas.careapp.app"
    redirect_uri = settings.local_redirect_uri if is_local else settings.default_redirect_uri

    if error:
        err_msg = error_description or error
        encoded_err = urllib.parse.quote(err_msg)
        return RedirectResponse(url=f"{frontend_base}/?auth_error={encoded_err}")

    if not code:
        encoded_err = urllib.parse.quote("No se recibió código de autorización de Microsoft.")
        return RedirectResponse(url=f"{frontend_base}/?auth_error={encoded_err}")

    try:
        # 1. Obtener correo y perfil desde Microsoft Graph
        user_info = exchange_code_for_user_info(code=code, redirect_uri=redirect_uri)
        email = user_info["email"]
        display_name = user_info["displayName"]

        # 2. Validar usuario en BigQuery y generar sesión
        auth_result = authenticate_and_authorize_user(email=email, display_name=display_name)
        session_token = auth_result["sessionToken"]

        # 3. Redirigir al frontend con el token de sesión
        return RedirectResponse(url=f"{frontend_base}/?auth_token={session_token}")

    except PermissionError as pe:
        # Acceso denegado (usuario no registrado o inactivo en BigQuery)
        encoded_err = urllib.parse.quote(str(pe))
        return RedirectResponse(url=f"{frontend_base}/?auth_error={encoded_err}")
    except Exception as ex:
        # Error técnico en el flujo
        print(f"[AUTH ERROR] Error en callback de autenticación: {ex}")
        encoded_err = urllib.parse.quote(f"Error durante el proceso de autenticación: {str(ex)}")
        return RedirectResponse(url=f"{frontend_base}/?auth_error={encoded_err}")


@router.post("/verify-session")
def verify_session(payload: VerifyTokenRequest):
    """
    Verifica un token de sesión JWT activo y refresca la información del usuario desde BigQuery.
    """
    decoded = verify_session_token(payload.token)
    if not decoded:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token de sesión inválido o expirado.",
        )

    email = decoded.get("email", "").strip().lower()
    user_record = get_user_by_email(email)

    if not user_record or user_record.get("estado") != "ACTIVE":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="El usuario ha sido desactivado o eliminado del sistema.",
        )

    perms_matrix = get_permissions_matrix()
    user_perms = perms_matrix.get(user_record["rol"], {})

    return {
        "valid": True,
        "user": user_record,
        "permissions": user_perms,
    }


@router.post("/logout")
def logout(payload: LogoutRequest):
    """Registra la salida del usuario en la bitácora de auditoría."""
    if payload.email:
        log_audit_event(
            actor_email=payload.email.strip().lower(),
            accion="LOGOUT",
            target_email=payload.email.strip().lower(),
            detalle="Cierre de sesión seguro.",
        )
    return {"status": "ok", "message": "Sesión finalizada exitosamente."}
