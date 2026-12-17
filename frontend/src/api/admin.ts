import type { UserProfile, RolePermissionMatrix } from "../context/AuthContext";
import type { AuditLogEntry } from "../types/auth";

const DEFAULT_API_BASE_URL = "http://localhost:8000";
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? import.meta.env.VITE_API_URL ?? DEFAULT_API_BASE_URL;

function getBaseUrl(): string {
  try {
    const url = new URL(API_BASE_URL);
    if (typeof window !== "undefined" && window.location) {
      const isLocalHost = ["localhost", "127.0.0.1"].includes(url.hostname);
      const isWindowLocalHost = ["localhost", "127.0.0.1"].includes(window.location.hostname);
      if (isLocalHost && !isWindowLocalHost) {
        url.hostname = window.location.hostname;
      }
    }
    return url.toString().replace(/\/$/, "");
  } catch {
    return API_BASE_URL.replace(/\/$/, "");
  }
}

const EFFECTIVE_URL = getBaseUrl();

export async function fetchAdminUsers(): Promise<UserProfile[]> {
  const res = await fetch(`${EFFECTIVE_URL}/api/admin/users`);
  if (!res.ok) {
    throw new Error(`Error al consultar usuarios: ${res.statusText}`);
  }
  const payload = await res.json();
  return payload.data || [];
}

export async function createAdminUser(
  user: Omit<UserProfile, "id" | "createdAt" | "updatedAt">,
  actorEmail: string
): Promise<UserProfile> {
  const res = await fetch(`${EFFECTIVE_URL}/api/admin/users`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-User-Email": actorEmail,
    },
    body: JSON.stringify(user),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.detail || `Error al crear usuario: ${res.statusText}`);
  }
  const payload = await res.json();
  return payload.data;
}

export async function updateAdminUser(
  userId: string,
  user: Partial<UserProfile>,
  actorEmail: string
): Promise<UserProfile> {
  const res = await fetch(`${EFFECTIVE_URL}/api/admin/users/${userId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      "X-User-Email": actorEmail,
    },
    body: JSON.stringify(user),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.detail || `Error al actualizar usuario: ${res.statusText}`);
  }
  const payload = await res.json();
  return payload.data;
}

export async function deleteAdminUser(userId: string, actorEmail: string): Promise<boolean> {
  const res = await fetch(`${EFFECTIVE_URL}/api/admin/users/${userId}`, {
    method: "DELETE",
    headers: {
      "X-User-Email": actorEmail,
    },
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.detail || `Error al eliminar usuario: ${res.statusText}`);
  }
  return true;
}

export async function fetchPermissionsMatrix(): Promise<RolePermissionMatrix> {
  const res = await fetch(`${EFFECTIVE_URL}/api/admin/permissions`);
  if (!res.ok) {
    throw new Error(`Error al consultar permisos: ${res.statusText}`);
  }
  const payload = await res.json();
  return payload.data || {};
}

export async function updateRolePermission(
  rol: string,
  permisoId: string,
  permitido: boolean,
  actorEmail: string
): Promise<boolean> {
  const res = await fetch(`${EFFECTIVE_URL}/api/admin/permissions`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      "X-User-Email": actorEmail,
    },
    body: JSON.stringify({ rol, permiso_id: permisoId, permitido }),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.detail || `Error al actualizar permiso: ${res.statusText}`);
  }
  return true;
}

export async function fetchAuditLogs(limit: number = 100): Promise<AuditLogEntry[]> {
  const res = await fetch(`${EFFECTIVE_URL}/api/admin/audit?limit=${limit}`);
  if (!res.ok) {
    throw new Error(`Error al consultar auditoría: ${res.statusText}`);
  }
  const payload = await res.json();
  return payload.data || [];
}

export async function logAuditEvent(
  actorEmail: string,
  accion: string,
  targetEmail?: string,
  detalle?: string
): Promise<boolean> {
  const res = await fetch(`${EFFECTIVE_URL}/api/admin/audit`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-User-Email": actorEmail,
    },
    body: JSON.stringify({ accion, target_email: targetEmail, detalle }),
  });
  if (!res.ok) {
    console.error("No se pudo registrar evento de auditoría en backend");
    return false;
  }
  return true;
}
