import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from "react";
import {
  UserAccount,
  UserRole,
  PermissionId,
  RolePermissionsMatrix,
  DEFAULT_ROLE_PERMISSIONS,
  AuditLogEntry,
  AuditAction,
} from "../types/auth";
import {
  fetchAdminUsers,
  createAdminUser,
  updateAdminUser,
  deleteAdminUser,
  fetchPermissionsMatrix,
  updateRolePermission as apiUpdateRolePermission,
  fetchAuditLogs,
  logAuditEvent as apiLogAuditEvent,
} from "../api/admin";
import { getMicrosoftLoginUrl, verifySession, logoutSession, exchangeAuthCode } from "../api/auth";

export type UserProfile = {
  id: string;
  nombre: string;
  email: string;
  puesto?: string;
  rol: UserRole;
  estado: "ACTIVE" | "INACTIVE";
  alcanceTipo: "ALL" | "BUSINESS_UNIT" | "CUSTOM";
  unidadNegocio?: string | null;
  plantasPermitidas?: string[];
  createdAt?: string | null;
  updatedAt?: string | null;
};

export type RolePermissionMatrix = Record<string, Record<string, boolean>>;

const STORAGE_KEY_TOKEN = "pisa_mrp_session_token";
const STORAGE_KEY_PERMISSIONS = "pisa_mrp_role_permissions";
const STORAGE_KEY_USERS = "pisa_mrp_users_catalog";
const STORAGE_KEY_AUDIT = "pisa_mrp_audit_logs";
const STORAGE_KEY_CURRENT_USER = "pisa_mrp_current_user_id";

// Mapeos de backend a frontend
function mapBackendUserToFrontend(u: UserProfile): UserAccount {
  return {
    id: u.id || `usr-${u.email.split("@")[0]}`,
    name: u.nombre,
    email: u.email,
    puesto: u.puesto || "",
    role: u.rol,
    status: u.estado,
    scope: {
      type: u.alcanceTipo,
      businessUnit: u.unidadNegocio || undefined,
      allowedPlants: u.plantasPermitidas || [],
    },
    createdAt: u.createdAt || new Date().toISOString(),
    updatedAt: u.updatedAt || new Date().toISOString(),
  };
}

function mapFrontendUserToBackend(u: Partial<UserAccount>): Partial<UserProfile> {
  const result: Partial<UserProfile> = {};
  if (u.name !== undefined) result.nombre = u.name;
  if (u.email !== undefined) result.email = u.email;
  if (u.puesto !== undefined) result.puesto = u.puesto;
  if (u.role !== undefined) result.rol = u.role;
  if (u.status !== undefined) result.estado = u.status;
  if (u.scope !== undefined) {
    result.alcanceTipo = u.scope.type;
    result.unidadNegocio = u.scope.businessUnit || null;
    result.plantasPermitidas = u.scope.allowedPlants || [];
  }
  return result;
}

// Usuario inicial por defecto
const DEFAULT_ADMIN_USER: UserAccount = {
  id: "usr-habarca",
  name: "Héctor Abarca",
  email: "habarca@pisa.com.mx",
  puesto: "Administrador de Sistemas & Arquitectura DAIA",
  role: "ADMIN",
  status: "ACTIVE",
  scope: { type: "ALL" },
  createdAt: "2026-11-01T08:00:00.000Z",
  updatedAt: "2026-12-15T09:00:00.000Z",
};

interface AuthContextType {
  currentUser: UserAccount;
  users: UserAccount[];
  rolePermissions: RolePermissionsMatrix;
  auditLogs: AuditLogEntry[];
  isLoadingRbac: boolean;
  isAuthenticated: boolean;
  authLoading: boolean;
  authError: string | null;
  clearAuthError: () => void;
  loginWithMicrosoft: () => Promise<void>;
  logout: () => void;
  hasPermission: (permissionId: PermissionId) => boolean;
  isPlantInScope: (plantName: string, businessUnit?: string) => boolean;
  addUser: (userData: Omit<UserAccount, "id" | "createdAt" | "updatedAt">) => Promise<void>;
  updateUser: (userId: string, data: Partial<UserAccount>) => Promise<void>;
  deleteUser: (userId: string) => Promise<void>;
  toggleUserStatus: (userId: string) => Promise<void>;
  updateRolePermission: (role: UserRole, permissionId: PermissionId, allowed: boolean) => Promise<void>;
  resetRolePermissions: () => void;
  logAuditEvent: (action: AuditAction, detail: string, targetEmail?: string) => void;
  switchDevRole: (role: UserRole) => void;
  switchDevUser: (userId: string) => void;
  reloadRbacData: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isLoadingRbac, setIsLoadingRbac] = useState<boolean>(true);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);

  // 1. Carga de Usuarios
  const [users, setUsers] = useState<UserAccount[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_USERS);
      if (saved) return JSON.parse(saved);
    } catch {}
    return [DEFAULT_ADMIN_USER];
  });

  // 2. Carga de Usuario Activo
  const [currentUserId, setCurrentUserId] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_CURRENT_USER);
      if (saved) return saved;
    } catch {}
    return "usr-habarca";
  });

  const currentUser = useMemo(() => {
    return users.find((u) => u.id === currentUserId) || users[0] || DEFAULT_ADMIN_USER;
  }, [users, currentUserId]);

  // 3. Carga de Matriz de Permisos
  const [rolePermissions, setRolePermissions] = useState<RolePermissionsMatrix>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_PERMISSIONS);
      if (saved) return JSON.parse(saved);
    } catch {}
    return DEFAULT_ROLE_PERMISSIONS;
  });

  // 4. Carga de Bitácora de Auditoría
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_AUDIT);
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  });

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  // Función para recargar todo de BigQuery
  const reloadRbacData = useCallback(async () => {
    try {
      setIsLoadingRbac(true);
      const [bqUsers, bqPerms, bqAudit] = await Promise.all([
        fetchAdminUsers().catch((err) => {
          console.warn("No se pudieron cargar usuarios de BigQuery:", err);
          return null;
        }),
        fetchPermissionsMatrix().catch((err) => {
          console.warn("No se pudo cargar matriz de permisos de BigQuery:", err);
          return null;
        }),
        fetchAuditLogs().catch((err) => {
          console.warn("No se pudo cargar auditoría de BigQuery:", err);
          return null;
        }),
      ]);

      if (bqUsers && bqUsers.length > 0) {
        const mapped = bqUsers.map(mapBackendUserToFrontend);
        setUsers(mapped);
      }

      if (bqPerms && Object.keys(bqPerms).length > 0) {
        const merged: RolePermissionsMatrix = { ...DEFAULT_ROLE_PERMISSIONS };
        for (const [role, perms] of Object.entries(bqPerms)) {
          if (role in merged) {
            merged[role as UserRole] = {
              ...merged[role as UserRole],
              ...(perms as Record<PermissionId, boolean>),
            };
          }
        }
        setRolePermissions(merged);
      }

      if (bqAudit && bqAudit.length > 0) {
        setAuditLogs(
          bqAudit.map((a: any) => ({
            id: a.id,
            timestamp: a.timestamp,
            actorEmail: a.actorEmail,
            action: a.accion as AuditAction,
            targetEmail: a.targetEmail || undefined,
            detail: a.detalle || "",
          }))
        );
      }
    } finally {
      setIsLoadingRbac(false);
    }
  }, []);

  // Flujo de Verificación e Inicio de Sesión OAuth
  useEffect(() => {
    async function initAuth() {
      try {
        setAuthLoading(true);

        // 1. Verificar si hay un código, token o error en la URL (retorno de OAuth)
        const urlParams = new URLSearchParams(window.location.search);
        const urlCode = urlParams.get("code");
        const urlToken = urlParams.get("auth_token") || urlParams.get("token");
        const urlError = urlParams.get("auth_error") || urlParams.get("error");

        if (urlError) {
          setAuthError(decodeURIComponent(urlError));
          // Limpiar URL sin recargar
          window.history.replaceState({}, document.title, window.location.pathname);
          setIsAuthenticated(false);
          setAuthLoading(false);
          return;
        }

        // Si Microsoft redirige a la raíz con ?code=...
        if (urlCode) {
          try {
            const isLocal = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
            const effectiveRedirectUri = isLocal
              ? `http://localhost:8011/api/auth/callback`
              : `https://riesgos-plantas.careapp.app/`;
            const authResult = await exchangeAuthCode(urlCode, effectiveRedirectUri);
            if (authResult && authResult.sessionToken && authResult.user) {
              localStorage.setItem(STORAGE_KEY_TOKEN, authResult.sessionToken);
              window.history.replaceState({}, document.title, window.location.pathname);
              const activeUser = mapBackendUserToFrontend(authResult.user);
              setCurrentUserId(activeUser.id);
              setUsers((prev) => {
                const exists = prev.some((u) => u.email.toLowerCase() === activeUser.email.toLowerCase());
                if (exists) {
                  return prev.map((u) => (u.email.toLowerCase() === activeUser.email.toLowerCase() ? activeUser : u));
                }
                return [activeUser, ...prev];
              });
              setIsAuthenticated(true);
              setAuthError(null);
              await reloadRbacData();
              return;
            }
          } catch (codeErr: any) {
            console.error("Error al canjear código de autorización:", codeErr);
            window.history.replaceState({}, document.title, window.location.pathname);
            setAuthError(codeErr.message || "Error al autenticar con Microsoft.");
            setIsAuthenticated(false);
            setAuthLoading(false);
            return;
          }
        }

        let tokenToVerify = urlToken;

        if (urlToken) {
          localStorage.setItem(STORAGE_KEY_TOKEN, urlToken);
          // Limpiar parámetro de la URL
          window.history.replaceState({}, document.title, window.location.pathname);
        } else {
          tokenToVerify = localStorage.getItem(STORAGE_KEY_TOKEN);
        }

        if (tokenToVerify) {
          try {
            const sessionData = await verifySession(tokenToVerify);
            if (sessionData && sessionData.valid && sessionData.user) {
              const activeUser = mapBackendUserToFrontend(sessionData.user);
              setCurrentUserId(activeUser.id);
              setUsers((prev) => {
                const exists = prev.some((u) => u.email.toLowerCase() === activeUser.email.toLowerCase());
                if (exists) {
                  return prev.map((u) => (u.email.toLowerCase() === activeUser.email.toLowerCase() ? activeUser : u));
                }
                return [activeUser, ...prev];
              });
              setIsAuthenticated(true);
              setAuthError(null);
              await reloadRbacData();
              return;
            }
          } catch (sessionErr: any) {
            console.warn("Sesión expirada o no válida:", sessionErr);
            localStorage.removeItem(STORAGE_KEY_TOKEN);
            setAuthError(sessionErr.message || "Tu sesión ha expirado. Por favor inicia sesión nuevamente.");
            setIsAuthenticated(false);
          }
        } else {
          setIsAuthenticated(false);
        }
      } catch (err: any) {
        console.error("Error al inicializar autenticación:", err);
        setAuthError(err.message || "Error al verificar la sesión.");
        setIsAuthenticated(false);
      } finally {
        setAuthLoading(false);
      }
    }

    initAuth();
  }, [reloadRbacData]);

  const loginWithMicrosoft = async () => {
    try {
      setAuthLoading(true);
      setAuthError(null);
      const res = await getMicrosoftLoginUrl();
      if (res && res.authUrl) {
        window.location.href = res.authUrl;
      } else {
        throw new Error("No se pudo obtener la URL de inicio de sesión de Microsoft.");
      }
    } catch (err: any) {
      console.error("Error al iniciar sesión con Microsoft:", err);
      setAuthError(err.message || "Error al conectar con Microsoft Entra ID.");
      setAuthLoading(false);
    }
  };

  const logout = () => {
    const userEmail = currentUser?.email;
    localStorage.removeItem(STORAGE_KEY_TOKEN);
    setIsAuthenticated(false);
    setAuthError(null);
    logoutSession(userEmail);
  };

  // Persistir en localStorage como fallback offline/caché rápida
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(users));
    } catch {}
  }, [users]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_CURRENT_USER, currentUserId);
    } catch {}
  }, [currentUserId]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_PERMISSIONS, JSON.stringify(rolePermissions));
    } catch {}
  }, [rolePermissions]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_AUDIT, JSON.stringify(auditLogs));
    } catch {}
  }, [auditLogs]);

  // Función de registro en auditoría local y remota
  const logAuditEvent = (action: AuditAction, detail: string, targetEmail?: string) => {
    const newEntry: AuditLogEntry = {
      id: `aud-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      timestamp: new Date().toISOString(),
      actorEmail: currentUser.email,
      action,
      targetEmail,
      detail,
    };
    setAuditLogs((prev) => [newEntry, ...prev]);

    // Enviar a BigQuery en background
    apiLogAuditEvent(currentUser.email, action, targetEmail, detail).catch((err) => {
      console.warn("Fallo al escribir en bitácora remota:", err);
    });
  };

  // Verificación de permiso
  const hasPermission = (permissionId: PermissionId): boolean => {
    const role = currentUser.role;
    const permissionsForRole = rolePermissions[role];
    if (!permissionsForRole) return false;
    return !!permissionsForRole[permissionId];
  };

  // Verificación de alcance de planta
  const isPlantInScope = (plantName: string, businessUnit?: string): boolean => {
    const scope = currentUser.scope;
    if (!scope || scope.type === "ALL") return true;

    if (scope.type === "BUSINESS_UNIT") {
      if (!scope.businessUnit) return true;
      if (!businessUnit) return true;
      return businessUnit.toLowerCase().trim() === scope.businessUnit.toLowerCase().trim();
    }

    if (scope.type === "CUSTOM" && scope.allowedPlants && scope.allowedPlants.length > 0) {
      const normalizedPlant = plantName.toUpperCase().trim();
      return scope.allowedPlants.some((p) => p.toUpperCase().trim() === normalizedPlant);
    }

    return true;
  };

  // Acciones de usuarios con persistencia en BigQuery
  const addUser = async (userData: Omit<UserAccount, "id" | "createdAt" | "updatedAt">) => {
    const now = new Date().toISOString();
    const tempId = `usr-${Date.now()}`;
    const newUser: UserAccount = {
      ...userData,
      id: tempId,
      createdAt: now,
      updatedAt: now,
    };

    // Actualización optimista local
    setUsers((prev) => [newUser, ...prev]);

    // Persistir en BigQuery
    try {
      const backendPayload = mapFrontendUserToBackend(newUser) as any;
      const created = await createAdminUser(backendPayload, currentUser.email);
      if (created && created.id) {
        setUsers((prev) =>
          prev.map((u) => (u.id === tempId ? mapBackendUserToFrontend(created) : u))
        );
      }
      // Refrescar bitácora
      const logs = await fetchAuditLogs().catch(() => null);
      if (logs) {
        setAuditLogs(
          logs.map((a: any) => ({
            id: a.id,
            timestamp: a.timestamp,
            actorEmail: a.actorEmail,
            action: a.accion as AuditAction,
            targetEmail: a.targetEmail || undefined,
            detail: a.detalle || "",
          }))
        );
      }
    } catch (error) {
      console.error("Error al persistir usuario en BigQuery:", error);
    }
  };

  const updateUser = async (userId: string, data: Partial<UserAccount>) => {
    const target = users.find((u) => u.id === userId);
    if (!target) return;

    // Actualización optimista
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, ...data, updatedAt: new Date().toISOString() } : u))
    );

    // Persistir en BigQuery
    try {
      const backendPayload = mapFrontendUserToBackend({ ...target, ...data }) as any;
      await updateAdminUser(userId, backendPayload, currentUser.email);

      // Refrescar bitácora
      const logs = await fetchAuditLogs().catch(() => null);
      if (logs) {
        setAuditLogs(
          logs.map((a: any) => ({
            id: a.id,
            timestamp: a.timestamp,
            actorEmail: a.actorEmail,
            action: a.accion as AuditAction,
            targetEmail: a.targetEmail || undefined,
            detail: a.detalle || "",
          }))
        );
      }
    } catch (error) {
      console.error("Error al actualizar usuario en BigQuery:", error);
    }
  };

  const deleteUser = async (userId: string) => {
    const target = users.find((u) => u.id === userId);
    if (!target) return;
    if (target.id === currentUser.id) {
      alert("No puedes eliminar tu propio usuario activo.");
      return;
    }

    // Actualización optimista
    setUsers((prev) => prev.filter((u) => u.id !== userId));

    // Persistir en BigQuery
    try {
      await deleteAdminUser(userId, currentUser.email);
      // Refrescar bitácora
      const logs = await fetchAuditLogs().catch(() => null);
      if (logs) {
        setAuditLogs(
          logs.map((a: any) => ({
            id: a.id,
            timestamp: a.timestamp,
            actorEmail: a.actorEmail,
            action: a.accion as AuditAction,
            targetEmail: a.targetEmail || undefined,
            detail: a.detalle || "",
          }))
        );
      }
    } catch (error) {
      console.error("Error al eliminar usuario en BigQuery:", error);
    }
  };

  const toggleUserStatus = async (userId: string) => {
    const target = users.find((u) => u.id === userId);
    if (!target) return;
    const newStatus = target.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    await updateUser(userId, { status: newStatus });
  };

  // Acciones de permisos con persistencia en BigQuery
  const updateRolePermission = async (role: UserRole, permissionId: PermissionId, allowed: boolean) => {
    setRolePermissions((prev) => ({
      ...prev,
      [role]: {
        ...prev[role],
        [permissionId]: allowed,
      },
    }));

    // Persistir en BigQuery
    try {
      await apiUpdateRolePermission(role, permissionId, allowed, currentUser.email);
      // Refrescar bitácora
      const logs = await fetchAuditLogs().catch(() => null);
      if (logs) {
        setAuditLogs(
          logs.map((a: any) => ({
            id: a.id,
            timestamp: a.timestamp,
            actorEmail: a.actorEmail,
            action: a.accion as AuditAction,
            targetEmail: a.targetEmail || undefined,
            detail: a.detalle || "",
          }))
        );
      }
    } catch (error) {
      console.error("Error al actualizar permiso en BigQuery:", error);
    }
  };

  const resetRolePermissions = () => {
    setRolePermissions(DEFAULT_ROLE_PERMISSIONS);
    logAuditEvent(
      "RESTABLECER_MATRIZ",
      "Se restableció la matriz de roles y permisos a sus valores predeterminados corporativos."
    );
  };

  // Conmutadores para pruebas en modo desarrollo
  const switchDevRole = (role: UserRole) => {
    const match = users.find((u) => u.role === role);
    if (match) {
      setCurrentUserId(match.id);
    } else {
      updateUser(currentUser.id, { role });
    }
  };

  const switchDevUser = (userId: string) => {
    setCurrentUserId(userId);
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        users,
        rolePermissions,
        auditLogs,
        isLoadingRbac,
        isAuthenticated,
        authLoading,
        authError,
        clearAuthError,
        loginWithMicrosoft,
        logout,
        hasPermission,
        isPlantInScope,
        addUser,
        updateUser,
        deleteUser,
        toggleUserStatus,
        updateRolePermission,
        resetRolePermissions,
        logAuditEvent,
        switchDevRole,
        switchDevUser,
        reloadRbacData,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth debe ser usado dentro de un AuthProvider");
  }
  return context;
};
