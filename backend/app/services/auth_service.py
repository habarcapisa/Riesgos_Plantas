import json
import os
import time
import urllib.parse
from datetime import datetime, timedelta
from typing import Any, Dict, Optional

import jwt
import requests
from google.cloud import secretmanager

from app.core.settings import settings
from app.services.admin_service import get_permissions_matrix, get_user_by_email, log_audit_event

_cached_secret: Optional[Dict[str, str]] = None
_secret_cached_at: float = 0


def get_oauth_credentials() -> Dict[str, str]:
    """
    Obtiene las credenciales de Microsoft Entra ID desde GCP Secret Manager o variables de entorno.
    """
    global _cached_secret, _secret_cached_at
    now = time.time()
    if _cached_secret and (now - _secret_cached_at < 300) and _cached_secret.get("client_secret"):
        return _cached_secret

    client_secret = os.environ.get("MS_CLIENT_SECRET") or os.environ.get("VALUE_SECRET") or settings.ms_client_secret
    tenant_id = os.environ.get("MS_TENANT_ID") or settings.ms_tenant_id or "c69af4b4-d53d-465a-bdcf-7041701dc879"
    client_id = os.environ.get("MS_CLIENT_ID") or settings.ms_client_id or "e9b05834-91d6-40ff-a12d-ff7889826f3f"

    try:
        client = secretmanager.SecretManagerServiceClient()
        name = settings.secret_manager_resource_id
        response = client.access_secret_version(request={"name": name}, timeout=8.0)
        payload = response.payload.data.decode("UTF-8")
        data = json.loads(payload)
        tenant_id = data.get("tenant_id") or tenant_id
        client_id = data.get("client_id") or client_id
        client_secret = data.get("value_secret") or data.get("client_secret") or client_secret
    except Exception as e:
        print(f"[AUTH SECRET MANAGER NOTICE] No se pudo leer directamente de Secret Manager ({e}). Usando configuración por defecto/entorno.")

    creds = {
        "tenant_id": tenant_id,
        "client_id": client_id,
        "client_secret": client_secret,
    }
    _cached_secret = creds
    _secret_cached_at = now
    return creds


def get_microsoft_auth_url(redirect_uri: str, state: str = "state") -> str:
    """Genera la URL de autorización para el inicio de sesión con Microsoft Entra ID."""
    creds = get_oauth_credentials()
    tenant_id = creds["tenant_id"]
    client_id = creds["client_id"]

    base_url = f"https://login.microsoftonline.com/{tenant_id}/oauth2/v2.0/authorize"
    params = {
        "client_id": client_id,
        "response_type": "code",
        "redirect_uri": redirect_uri,
        "response_mode": "query",
        "scope": "openid profile email User.Read",
        "state": state,
    }
    return f"{base_url}?{urllib.parse.urlencode(params)}"


def exchange_code_for_user_info(code: str, redirect_uri: str) -> Dict[str, Any]:
    """
    Canjea el código de autorización por un access token de Microsoft y
    consulta Microsoft Graph (/v1.0/me) para obtener el perfil del usuario.
    """
    creds = get_oauth_credentials()
    tenant_id = creds["tenant_id"]
    client_id = creds["client_id"]
    client_secret = creds["client_secret"]

    token_url = f"https://login.microsoftonline.com/{tenant_id}/oauth2/v2.0/token"
    token_data = {
        "client_id": client_id,
        "client_secret": client_secret,
        "code": code,
        "redirect_uri": redirect_uri,
        "grant_type": "authorization_code",
        "scope": "openid profile email User.Read",
    }

    resp = requests.post(token_url, data=token_data, timeout=10)
    if not resp.ok:
        raise ValueError(f"Error al canjear token con Microsoft: {resp.text}")

    token_res = resp.json()
    access_token = token_res.get("access_token")
    if not access_token:
        raise ValueError("No se recibió access_token de Microsoft.")

    # Consultar Microsoft Graph
    graph_url = "https://graph.microsoft.com/v1.0/me"
    graph_headers = {"Authorization": f"Bearer {access_token}"}
    graph_resp = requests.get(graph_url, headers=graph_headers, timeout=10)
    if not graph_resp.ok:
        raise ValueError(f"Error al consultar perfil en Microsoft Graph: {graph_resp.text}")

    profile = graph_resp.json()
    email = profile.get("mail") or profile.get("userPrincipalName") or ""
    return {
        "email": email.strip().lower(),
        "displayName": profile.get("displayName") or "",
        "jobTitle": profile.get("jobTitle") or "",
        "id": profile.get("id") or "",
    }


def authenticate_and_authorize_user(email: str, display_name: str = "") -> Dict[str, Any]:
    """
    Valida el usuario autenticado contra la tabla de usuarios de BigQuery (RBAC).
    Si el usuario no está registrado o no está activo, lanza excepción y audita el intento.
    """
    norm_email = email.strip().lower()
    user_record = get_user_by_email(norm_email)

    if not user_record:
        log_audit_event(
            actor_email=norm_email,
            accion="LOGIN_FAILED_UNAUTHORIZED",
            target_email=norm_email,
            detalle="Intento de inicio de sesión con Microsoft denegado: Usuario no registrado en la base de datos.",
        )
        raise PermissionError(
            f"El correo corporativo '{norm_email}' no está dado de alta en la plataforma. "
            "Por favor contacta al Administrador de Calidad y Riesgos para solicitar tu acceso."
        )

    if user_record.get("estado") != "ACTIVE":
        log_audit_event(
            actor_email=norm_email,
            accion="LOGIN_FAILED_INACTIVE",
            target_email=norm_email,
            detalle=f"Intento de inicio de sesión denegado: Estado del usuario es '{user_record.get('estado')}'.",
        )
        raise PermissionError(
            f"La cuenta asociada a '{norm_email}' se encuentra desactivada. Contacta al Administrador."
        )

    # Registro de éxito en la bitácora de auditoría
    log_audit_event(
        actor_email=norm_email,
        accion="LOGIN_SUCCESS",
        target_email=norm_email,
        detalle=f"Inicio de sesión exitoso vía Microsoft Entra ID. Rol: {user_record.get('rol')}.",
    )

    # Generación de token JWT de sesión
    payload = {
        "sub": user_record["id"],
        "email": user_record["email"],
        "nombre": user_record["nombre"] or display_name,
        "rol": user_record["rol"],
        "puesto": user_record.get("puesto", ""),
        "alcanceTipo": user_record.get("alcanceTipo", "ALL"),
        "unidadNegocio": user_record.get("unidadNegocio"),
        "plantasPermitidas": user_record.get("plantasPermitidas", []),
        "exp": datetime.utcnow() + timedelta(minutes=settings.jwt_expire_minutes),
        "iat": datetime.utcnow(),
    }

    session_token = jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)

    perms_matrix = get_permissions_matrix()
    user_permissions = perms_matrix.get(user_record["rol"], {})

    return {
        "sessionToken": session_token,
        "user": user_record,
        "permissions": user_permissions,
    }


def verify_session_token(token: str) -> Optional[Dict[str, Any]]:
    """Verifica y decodifica un token JWT de sesión."""
    try:
        decoded = jwt.decode(token, settings.jwt_secret_key, algorithms=[settings.jwt_algorithm])
        return decoded
    except Exception:
        return None
