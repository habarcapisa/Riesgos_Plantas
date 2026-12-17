import uuid
from datetime import datetime
from typing import Any, Dict, List, Optional
from google.cloud import bigquery
from app.core.settings import settings
from app.db.bigquery_client import get_bigquery_client

DATASET_REF = f"`{settings.bq_project_id}.{settings.bq_dataset_gold}`"
TABLE_USERS = f"`{settings.bq_project_id}.{settings.bq_dataset_gold}.adm_usuarios_alcances`"
TABLE_PERMS = f"`{settings.bq_project_id}.{settings.bq_dataset_gold}.adm_matriz_roles_permisos`"
TABLE_AUDIT = f"`{settings.bq_project_id}.{settings.bq_dataset_gold}.adm_bitacora_auditoria_rbac`"


def _get_client() -> bigquery.Client:
    return get_bigquery_client()


def log_audit_event(
    actor_email: str,
    accion: str,
    target_email: Optional[str] = None,
    detalle: Optional[str] = None,
):
    """Inserta de manera inmutable un evento en la bitácora de auditoría."""
    client = _get_client()
    event_id = f"aud-{uuid.uuid4().hex[:12]}"
    
    query = f"""
    INSERT INTO {TABLE_AUDIT} (id, timestamp, actor_email, accion, target_email, detalle)
    VALUES (@id, CURRENT_TIMESTAMP(), @actor_email, @accion, @target_email, @detalle)
    """
    job_config = bigquery.QueryJobConfig(
        query_parameters=[
            bigquery.ScalarQueryParameter("id", "STRING", event_id),
            bigquery.ScalarQueryParameter("actor_email", "STRING", actor_email),
            bigquery.ScalarQueryParameter("accion", "STRING", accion),
            bigquery.ScalarQueryParameter("target_email", "STRING", target_email or ""),
            bigquery.ScalarQueryParameter("detalle", "STRING", detalle or ""),
        ]
    )
    try:
        client.query(query, job_config=job_config).result()
    except Exception as e:
        print(f"[ERROR] No se pudo escribir en la bitácora de auditoría BigQuery: {e}")


def get_user_by_email(email: str) -> Optional[Dict[str, Any]]:
    client = _get_client()
    query = f"""
    SELECT id, nombre, email, puesto, rol, estado, alcance_tipo, unidad_negocio, plantas_permitidas, created_at, updated_at
    FROM {TABLE_USERS}
    WHERE LOWER(email) = @email
    LIMIT 1
    """
    job_config = bigquery.QueryJobConfig(
        query_parameters=[
            bigquery.ScalarQueryParameter("email", "STRING", email.strip().lower()),
        ]
    )
    try:
        rows = list(client.query(query, job_config=job_config).result())
        if not rows:
            return None
        r = rows[0]
        return {
            "id": r.id,
            "nombre": r.nombre,
            "email": r.email,
            "puesto": r.puesto or "",
            "rol": r.rol,
            "estado": r.estado,
            "alcanceTipo": r.alcance_tipo,
            "unidadNegocio": r.unidad_negocio,
            "plantasPermitidas": list(r.plantas_permitidas) if r.plantas_permitidas else [],
            "createdAt": r.created_at.isoformat() if r.created_at else None,
            "updatedAt": r.updated_at.isoformat() if r.updated_at else None,
        }
    except Exception as e:
        print(f"[ERROR] Error al consultar usuario por email en BigQuery: {e}")
        return None


def get_all_users() -> List[Dict[str, Any]]:
    client = _get_client()
    query = f"""
    SELECT id, nombre, email, puesto, rol, estado, alcance_tipo, unidad_negocio, plantas_permitidas, created_at, updated_at
    FROM {TABLE_USERS}
    ORDER BY created_at ASC
    """
    try:
        rows = list(client.query(query).result())
        users = []
        for r in rows:
            users.append({
                "id": r.id,
                "nombre": r.nombre,
                "email": r.email,
                "puesto": r.puesto or "",
                "rol": r.rol,
                "estado": r.estado,
                "alcanceTipo": r.alcance_tipo,
                "unidadNegocio": r.unidad_negocio,
                "plantasPermitidas": list(r.plantas_permitidas) if r.plantas_permitidas else [],
                "createdAt": r.created_at.isoformat() if r.created_at else None,
                "updatedAt": r.updated_at.isoformat() if r.updated_at else None,
            })
        return users
    except Exception as e:
        print(f"[ERROR] Error al consultar usuarios en BigQuery: {e}")
        return []


def create_user(user_data: Dict[str, Any], actor_email: str) -> Dict[str, Any]:
    client = _get_client()
    user_id = user_data.get("id") or f"usr-{uuid.uuid4().hex[:8]}"
    nombre = user_data.get("nombre", "").strip()
    email = user_data.get("email", "").strip().lower()
    puesto = user_data.get("puesto", "").strip()
    rol = user_data.get("rol", "LECTOR")
    estado = user_data.get("estado", "ACTIVE")
    alcance_tipo = user_data.get("alcanceTipo", "ALL")
    unidad_negocio = user_data.get("unidadNegocio") or None
    plantas_permitidas = user_data.get("plantasPermitidas", [])

    query = f"""
    INSERT INTO {TABLE_USERS} (
        id, nombre, email, puesto, rol, estado, alcance_tipo, unidad_negocio, plantas_permitidas, created_at, updated_at
    ) VALUES (
        @id, @nombre, @email, @puesto, @rol, @estado, @alcance_tipo, @unidad_negocio, @plantas_permitidas, CURRENT_TIMESTAMP(), CURRENT_TIMESTAMP()
    )
    """
    job_config = bigquery.QueryJobConfig(
        query_parameters=[
            bigquery.ScalarQueryParameter("id", "STRING", user_id),
            bigquery.ScalarQueryParameter("nombre", "STRING", nombre),
            bigquery.ScalarQueryParameter("email", "STRING", email),
            bigquery.ScalarQueryParameter("puesto", "STRING", puesto),
            bigquery.ScalarQueryParameter("rol", "STRING", rol),
            bigquery.ScalarQueryParameter("estado", "STRING", estado),
            bigquery.ScalarQueryParameter("alcance_tipo", "STRING", alcance_tipo),
            bigquery.ScalarQueryParameter("unidad_negocio", "STRING", unidad_negocio),
            bigquery.ArrayQueryParameter("plantas_permitidas", "STRING", plantas_permitidas),
        ]
    )
    client.query(query, job_config=job_config).result()

    log_audit_event(
        actor_email=actor_email,
        accion="CREATE_USER",
        target_email=email,
        detalle=f"Usuario creado con Rol '{rol}', Alcance '{alcance_tipo}', Estado '{estado}'."
    )

    return {
        "id": user_id,
        "nombre": nombre,
        "email": email,
        "puesto": puesto,
        "rol": rol,
        "estado": estado,
        "alcanceTipo": alcance_tipo,
        "unidadNegocio": unidad_negocio,
        "plantasPermitidas": plantas_permitidas,
    }


def update_user(user_id: str, user_data: Dict[str, Any], actor_email: str) -> Dict[str, Any]:
    client = _get_client()
    nombre = user_data.get("nombre", "").strip()
    puesto = user_data.get("puesto", "").strip()
    rol = user_data.get("rol", "LECTOR")
    estado = user_data.get("estado", "ACTIVE")
    alcance_tipo = user_data.get("alcanceTipo", "ALL")
    unidad_negocio = user_data.get("unidadNegocio") or None
    plantas_permitidas = user_data.get("plantasPermitidas", [])
    email = user_data.get("email", "").strip().lower()

    query = f"""
    UPDATE {TABLE_USERS}
    SET nombre = @nombre,
        puesto = @puesto,
        rol = @rol,
        estado = @estado,
        alcance_tipo = @alcance_tipo,
        unidad_negocio = @unidad_negocio,
        plantas_permitidas = @plantas_permitidas,
        updated_at = CURRENT_TIMESTAMP()
    WHERE id = @id
    """
    job_config = bigquery.QueryJobConfig(
        query_parameters=[
            bigquery.ScalarQueryParameter("id", "STRING", user_id),
            bigquery.ScalarQueryParameter("nombre", "STRING", nombre),
            bigquery.ScalarQueryParameter("puesto", "STRING", puesto),
            bigquery.ScalarQueryParameter("rol", "STRING", rol),
            bigquery.ScalarQueryParameter("estado", "STRING", estado),
            bigquery.ScalarQueryParameter("alcance_tipo", "STRING", alcance_tipo),
            bigquery.ScalarQueryParameter("unidad_negocio", "STRING", unidad_negocio),
            bigquery.ArrayQueryParameter("plantas_permitidas", "STRING", plantas_permitidas),
        ]
    )
    client.query(query, job_config=job_config).result()

    log_audit_event(
        actor_email=actor_email,
        accion="UPDATE_USER",
        target_email=email,
        detalle=f"Actualización de usuario '{user_id}': Rol={rol}, Alcance={alcance_tipo}, Estado={estado}."
    )

    return {
        "id": user_id,
        "nombre": nombre,
        "email": email,
        "puesto": puesto,
        "rol": rol,
        "estado": estado,
        "alcanceTipo": alcance_tipo,
        "unidadNegocio": unidad_negocio,
        "plantasPermitidas": plantas_permitidas,
    }


def delete_user(user_id: str, actor_email: str) -> bool:
    client = _get_client()
    # First get user info for audit
    get_q = f"SELECT email FROM {TABLE_USERS} WHERE id = @id"
    job_cfg = bigquery.QueryJobConfig(
        query_parameters=[bigquery.ScalarQueryParameter("id", "STRING", user_id)]
    )
    rows = list(client.query(get_q, job_config=job_cfg).result())
    target_email = rows[0].email if rows else "desconocido"

    query = f"DELETE FROM {TABLE_USERS} WHERE id = @id"
    client.query(query, job_config=job_cfg).result()

    log_audit_event(
        actor_email=actor_email,
        accion="DELETE_USER",
        target_email=target_email,
        detalle=f"Eliminación permanente del usuario con ID '{user_id}'."
    )
    return True


def get_permissions_matrix() -> Dict[str, Dict[str, bool]]:
    client = _get_client()
    query = f"""
    SELECT rol, permiso_id, permitido
    FROM {TABLE_PERMS}
    """
    matrix: Dict[str, Dict[str, bool]] = {
        "ADMIN": {},
        "CALIDAD_CORP": {},
        "GESTOR": {},
        "LECTOR": {},
    }
    try:
        rows = list(client.query(query).result())
        for r in rows:
            if r.rol not in matrix:
                matrix[r.rol] = {}
            matrix[r.rol][r.permiso_id] = bool(r.permitido)
        return matrix
    except Exception as e:
        print(f"[ERROR] Error al consultar matriz de permisos en BigQuery: {e}")
        return matrix


def update_permission(rol: str, permiso_id: str, permitido: bool, actor_email: str) -> bool:
    client = _get_client()
    
    # Check if row exists
    check_q = f"SELECT COUNT(1) as cnt FROM {TABLE_PERMS} WHERE rol = @rol AND permiso_id = @permiso_id"
    job_cfg = bigquery.QueryJobConfig(
        query_parameters=[
            bigquery.ScalarQueryParameter("rol", "STRING", rol),
            bigquery.ScalarQueryParameter("permiso_id", "STRING", permiso_id),
        ]
    )
    res = list(client.query(check_q, job_config=job_cfg).result())
    
    if res and res[0].cnt > 0:
        query = f"""
        UPDATE {TABLE_PERMS}
        SET permitido = @permitido, updated_at = CURRENT_TIMESTAMP()
        WHERE rol = @rol AND permiso_id = @permiso_id
        """
    else:
        query = f"""
        INSERT INTO {TABLE_PERMS} (rol, permiso_id, permitido, updated_at)
        VALUES (@rol, @permiso_id, @permitido, CURRENT_TIMESTAMP())
        """

    update_cfg = bigquery.QueryJobConfig(
        query_parameters=[
            bigquery.ScalarQueryParameter("rol", "STRING", rol),
            bigquery.ScalarQueryParameter("permiso_id", "STRING", permiso_id),
            bigquery.ScalarQueryParameter("permitido", "BOOL", permitido),
        ]
    )
    client.query(query, job_config=update_cfg).result()

    log_audit_event(
        actor_email=actor_email,
        accion="UPDATE_PERMISSION",
        target_email=rol,
        detalle=f"Modificado permiso '{permiso_id}' para el rol '{rol}' a {permitido}."
    )
    return True


def get_audit_logs(limit: int = 100) -> List[Dict[str, Any]]:
    client = _get_client()
    query = f"""
    SELECT id, timestamp, actor_email, accion, target_email, detalle
    FROM {TABLE_AUDIT}
    ORDER BY timestamp DESC
    LIMIT @limit
    """
    job_config = bigquery.QueryJobConfig(
        query_parameters=[
            bigquery.ScalarQueryParameter("limit", "INT64", limit),
        ]
    )
    try:
        rows = list(client.query(query, job_config=job_config).result())
        logs = []
        for r in rows:
            logs.append({
                "id": r.id,
                "timestamp": r.timestamp.isoformat() if r.timestamp else datetime.utcnow().isoformat(),
                "actorEmail": r.actor_email,
                "accion": r.accion,
                "targetEmail": r.target_email,
                "detalle": r.detalle,
            })
        return logs
    except Exception as e:
        print(f"[ERROR] Error al consultar bitácora de auditoría en BigQuery: {e}")
        return []
