import React, { useState, useMemo } from "react";
import {
  X,
  Users,
  KeyRound,
  History,
  ShieldCheck,
  UserPlus,
  Search,
  Edit2,
  Trash2,
  Power,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Building2,
  Globe2,
  MapPin,
  AlertTriangle,
  Info,
  Sliders,
  Filter
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import {
  UserAccount,
  UserRole,
  ROLES_CONFIG,
  PERMISSIONS_CATALOG,
  PermissionId,
  ScopeType,
  AuditAction
} from "../../types/auth";

interface AdminPanelModalProps {
  isOpen: boolean;
  onClose: () => void;
  allAvailablePlants?: string[];
  allAvailableUnits?: string[];
}

const DEFAULT_PLANTS_LIST = [
  "TLAJOMULCO",
  "SAN JERONIMO",
  "VALLE DE CORONA",
  "CHAPALA",
  "GUADALAJARA",
  "MEDIPRODUCTS",
  "SANTAS MARIAS",
  "CEI",
  "SURESTE",
  "CENTRO DE MEZCLAS NORTE",
  "ALMACEN CENTRAL",
];

const DEFAULT_UNITS_LIST = [
  "Farma",
  "Hospitalaria",
  "Biotecnología",
  "Centros de Mezclas",
  "Logística y Almacenes"
];

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  isOpen,
  onClose,
  allAvailablePlants = DEFAULT_PLANTS_LIST,
  allAvailableUnits = DEFAULT_UNITS_LIST
}) => {
  const {
    currentUser,
    users,
    rolePermissions,
    auditLogs,
    addUser,
    updateUser,
    deleteUser,
    toggleUserStatus,
    updateRolePermission,
    resetRolePermissions
  } = useAuth();

  const [activeTab, setActiveTab] = useState<"users" | "matrix" | "audit">("users");

  // Estados para búsqueda y filtrado
  const [userSearch, setUserSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("ALL");
  const [auditSearch, setAuditSearch] = useState("");
  const [auditActionFilter, setAuditActionFilter] = useState<string>("ALL");

  // Estado para modal de crear / editar usuario
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);

  // Formulario de usuario
  const [formName, setFormName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formPuesto, setFormPuesto] = useState("");
  const [formRole, setFormRole] = useState<UserRole>("GESTOR");
  const [formStatus, setFormStatus] = useState<"ACTIVE" | "INACTIVE">("ACTIVE");
  const [formScopeType, setFormScopeType] = useState<ScopeType>("ALL");
  const [formBusinessUnit, setFormBusinessUnit] = useState(allAvailableUnits[0] || "Farma");
  const [formAllowedPlants, setFormAllowedPlants] = useState<string[]>([]);
  const [plantFilterQuery, setPlantFilterQuery] = useState("");

  // Plantas únicas deduplicadas
  const plantOptions = useMemo(() => {
    const set = new Set([...allAvailablePlants, ...DEFAULT_PLANTS_LIST]);
    return Array.from(set).filter(Boolean).sort();
  }, [allAvailablePlants]);

  const unitOptions = useMemo(() => {
    const set = new Set([...allAvailableUnits, ...DEFAULT_UNITS_LIST]);
    return Array.from(set).filter(Boolean).sort();
  }, [allAvailableUnits]);

  // Filtrado de usuarios
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const matchSearch =
        u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
        u.email.toLowerCase().includes(userSearch.toLowerCase()) ||
        (u.puesto && u.puesto.toLowerCase().includes(userSearch.toLowerCase()));
      const matchRole = roleFilter === "ALL" || u.role === roleFilter;
      return matchSearch && matchRole;
    });
  }, [users, userSearch, roleFilter]);

  // Filtrado de auditoría
  const filteredAuditLogs = useMemo(() => {
    return auditLogs.filter((log) => {
      const matchSearch =
        log.detail.toLowerCase().includes(auditSearch.toLowerCase()) ||
        log.actorEmail.toLowerCase().includes(auditSearch.toLowerCase()) ||
        (log.targetEmail && log.targetEmail.toLowerCase().includes(auditSearch.toLowerCase()));
      const matchAction = auditActionFilter === "ALL" || log.action === auditActionFilter;
      return matchSearch && matchAction;
    });
  }, [auditLogs, auditSearch, auditActionFilter]);

  // Abrir modal de creación
  const handleOpenCreateUser = () => {
    setEditingUserId(null);
    setFormName("");
    setFormEmail("");
    setFormPuesto("");
    setFormRole("GESTOR");
    setFormStatus("ACTIVE");
    setFormScopeType("ALL");
    setFormBusinessUnit(unitOptions[0] || "Farma");
    setFormAllowedPlants([]);
    setPlantFilterQuery("");
    setUserModalOpen(true);
  };

  // Abrir modal de edición
  const handleOpenEditUser = (user: UserAccount) => {
    setEditingUserId(user.id);
    setFormName(user.name);
    setFormEmail(user.email);
    setFormPuesto(user.puesto || "");
    setFormRole(user.role);
    setFormStatus(user.status);
    setFormScopeType(user.scope?.type || "ALL");
    setFormBusinessUnit(user.scope?.businessUnit || unitOptions[0] || "Farma");
    setFormAllowedPlants(user.scope?.allowedPlants || []);
    setPlantFilterQuery("");
    setUserModalOpen(true);
  };

  // Guardar usuario
  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formEmail.trim()) {
      alert("Por favor complete el nombre y correo electrónico.");
      return;
    }

    const scopeData = {
      type: formScopeType,
      businessUnit: formScopeType === "BUSINESS_UNIT" ? formBusinessUnit : undefined,
      allowedPlants: formScopeType === "CUSTOM" ? formAllowedPlants : undefined,
    };

    if (formScopeType === "CUSTOM" && formAllowedPlants.length === 0) {
      alert("Debe seleccionar al menos una planta para el alcance personalizado.");
      return;
    }

    if (editingUserId) {
      updateUser(editingUserId, {
        name: formName.trim(),
        email: formEmail.trim().toLowerCase(),
        puesto: formPuesto.trim(),
        role: formRole,
        status: formStatus,
        scope: scopeData,
      });
    } else {
      addUser({
        name: formName.trim(),
        email: formEmail.trim().toLowerCase(),
        puesto: formPuesto.trim(),
        role: formRole,
        status: formStatus,
        scope: scopeData,
      });
    }

    setUserModalOpen(false);
  };

  // Toggle de selección de planta en el formulario
  const togglePlantSelection = (plantName: string) => {
    setFormAllowedPlants((prev) =>
      prev.includes(plantName) ? prev.filter((p) => p !== plantName) : [...prev, plantName]
    );
  };

  const selectAllPlants = () => {
    setFormAllowedPlants([...plantOptions]);
  };

  const clearAllPlants = () => {
    setFormAllowedPlants([]);
  };

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100vw",
        height: "100vh",
        backgroundColor: "rgba(15, 23, 42, 0.65)",
        backdropFilter: "blur(4px)",
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px",
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "1180px",
          height: "90vh",
          maxHeight: "860px",
          backgroundColor: "#ffffff",
          borderRadius: "16px",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(0,0,0,0.06)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* ENCABEZADO DEL MODAL */}
        <div
          style={{
            padding: "20px 28px",
            borderBottom: "1px solid #e2e8f0",
            backgroundColor: "#f8fafc",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: "42px",
                height: "42px",
                borderRadius: "10px",
                backgroundColor: "var(--d4ia-azul-click, #1e3a8a)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#ffffff",
              }}
            >
              <ShieldCheck size={24} />
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <h2 style={{ margin: 0, fontSize: "20px", fontWeight: "700", color: "#0f172a" }}>
                  Panel de Administración y Seguridad (RBAC)
                </h2>
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: "600",
                    padding: "2px 8px",
                    borderRadius: "12px",
                    backgroundColor: "#e0f2fe",
                    color: "#0369a1",
                    border: "1px solid #bae6fd",
                  }}
                >
                  Control Corporativo
                </span>
              </div>
              <p style={{ margin: "2px 0 0 0", fontSize: "13px", color: "#64748b" }}>
                Gestión de cuentas de colaboradores, alcances por planta y matriz de roles y permisos
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            style={{
              padding: "8px",
              borderRadius: "8px",
              border: "1px solid #e2e8f0",
              backgroundColor: "#ffffff",
              cursor: "pointer",
              color: "#64748b",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "all 0.15s",
            }}
            title="Cerrar panel"
          >
            <X size={18} />
          </button>
        </div>

        {/* NAVEGACIÓN POR PESTAÑAS */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            padding: "8px 28px",
            borderBottom: "1px solid #e2e8f0",
            backgroundColor: "#ffffff",
          }}
        >
          <button
            onClick={() => setActiveTab("users")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "10px 18px",
              borderRadius: "8px",
              border: "none",
              backgroundColor: activeTab === "users" ? "#eff6ff" : "transparent",
              color: activeTab === "users" ? "var(--d4ia-azul-click, #1e3a8a)" : "#64748b",
              fontWeight: activeTab === "users" ? "700" : "500",
              fontSize: "14px",
              cursor: "pointer",
              transition: "all 0.2s",
            }}
          >
            <Users size={18} />
            <span>Usuarios y Accesos</span>
            <span
              style={{
                fontSize: "11px",
                padding: "2px 6px",
                borderRadius: "10px",
                backgroundColor: activeTab === "users" ? "#dbeafe" : "#f1f5f9",
                color: activeTab === "users" ? "#1e40af" : "#475569",
              }}
            >
              {users.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("matrix")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "10px 18px",
              borderRadius: "8px",
              border: "none",
              backgroundColor: activeTab === "matrix" ? "#eff6ff" : "transparent",
              color: activeTab === "matrix" ? "var(--d4ia-azul-click, #1e3a8a)" : "#64748b",
              fontWeight: activeTab === "matrix" ? "700" : "500",
              fontSize: "14px",
              cursor: "pointer",
              transition: "all 0.2s",
            }}
          >
            <KeyRound size={18} />
            <span>Matriz de Roles y Permisos</span>
            <span
              style={{
                fontSize: "11px",
                padding: "2px 6px",
                borderRadius: "10px",
                backgroundColor: activeTab === "matrix" ? "#dbeafe" : "#f1f5f9",
                color: activeTab === "matrix" ? "#1e40af" : "#475569",
              }}
            >
              12 permisos
            </span>
          </button>

          <button
            onClick={() => setActiveTab("audit")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "10px 18px",
              borderRadius: "8px",
              border: "none",
              backgroundColor: activeTab === "audit" ? "#eff6ff" : "transparent",
              color: activeTab === "audit" ? "var(--d4ia-azul-click, #1e3a8a)" : "#64748b",
              fontWeight: activeTab === "audit" ? "700" : "500",
              fontSize: "14px",
              cursor: "pointer",
              transition: "all 0.2s",
            }}
          >
            <History size={18} />
            <span>Bitácora de Auditoría</span>
            <span
              style={{
                fontSize: "11px",
                padding: "2px 6px",
                borderRadius: "10px",
                backgroundColor: activeTab === "audit" ? "#dbeafe" : "#f1f5f9",
                color: activeTab === "audit" ? "#1e40af" : "#475569",
              }}
            >
              {auditLogs.length}
            </span>
          </button>
        </div>

        {/* CONTENIDO PRINCIPAL POR PESTAÑA */}
        <div style={{ flex: 1, overflowY: "auto", padding: "24px 28px", backgroundColor: "#f8fafc" }}>
          {/* ======================================================== */}
          {/* TAB 1: USUARIOS Y ACCESOS                                */}
          {/* ======================================================== */}
          {activeTab === "users" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
              {/* Barra Superior con Métricas y Botón Crear */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: "16px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "12px", flex: 1, minWidth: "280px" }}>
                  <div
                    style={{
                      position: "relative",
                      flex: 1,
                      maxWidth: "340px",
                    }}
                  >
                    <Search
                      size={16}
                      style={{
                        position: "absolute",
                        left: "12px",
                        top: "50%",
                        transform: "translateY(-50%)",
                        color: "#94a3b8",
                      }}
                    />
                    <input
                      type="text"
                      placeholder="Buscar por nombre, correo o puesto..."
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "8px 12px 8px 36px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                        outline: "none",
                        backgroundColor: "#ffffff",
                      }}
                    />
                  </div>

                  <select
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value)}
                    style={{
                      padding: "8px 12px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      backgroundColor: "#ffffff",
                      color: "#334155",
                      cursor: "pointer",
                      outline: "none",
                    }}
                  >
                    <option value="ALL">Todos los roles</option>
                    <option value="ADMIN">Administrador</option>
                    <option value="CALIDAD_CORP">Calidad Corp.</option>
                    <option value="GESTOR">Gestor</option>
                    <option value="LECTOR">Lector</option>
                  </select>
                </div>

                <button
                  onClick={handleOpenCreateUser}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    padding: "9px 18px",
                    borderRadius: "8px",
                    backgroundColor: "var(--d4ia-azul-click, #1e3a8a)",
                    color: "#ffffff",
                    border: "none",
                    fontSize: "13px",
                    fontWeight: "600",
                    cursor: "pointer",
                    boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
                    transition: "all 0.15s",
                  }}
                >
                  <UserPlus size={16} />
                  <span>Nuevo Usuario</span>
                </button>
              </div>

              {/* Tarjetas de Resumen Rápido */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                  gap: "12px",
                }}
              >
                {(["ADMIN", "CALIDAD_CORP", "GESTOR", "LECTOR"] as UserRole[]).map((r) => {
                  const count = users.filter((u) => u.role === r).length;
                  const cfg = ROLES_CONFIG[r];
                  return (
                    <div
                      key={r}
                      style={{
                        padding: "12px 16px",
                        backgroundColor: "#ffffff",
                        borderRadius: "10px",
                        border: "1px solid #e2e8f0",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                      }}
                    >
                      <div>
                        <div style={{ fontSize: "12px", fontWeight: "600", color: "#64748b" }}>{cfg.label}</div>
                        <div style={{ fontSize: "20px", fontWeight: "700", color: "#0f172a" }}>{count}</div>
                      </div>
                      <div
                        style={{
                          width: "10px",
                          height: "10px",
                          borderRadius: "50%",
                          backgroundColor: cfg.badgeColor,
                        }}
                      />
                    </div>
                  );
                })}
              </div>

              {/* Tabla de Usuarios */}
              <div
                style={{
                  backgroundColor: "#ffffff",
                  borderRadius: "12px",
                  border: "1px solid #e2e8f0",
                  overflow: "hidden",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
                }}
              >
                <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "13px" }}>
                  <thead>
                    <tr style={{ backgroundColor: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>
                      <th style={{ padding: "12px 16px", fontWeight: "600", color: "#475569" }}>Colaborador</th>
                      <th style={{ padding: "12px 16px", fontWeight: "600", color: "#475569" }}>Rol Asignado</th>
                      <th style={{ padding: "12px 16px", fontWeight: "600", color: "#475569" }}>Alcance / Visibilidad</th>
                      <th style={{ padding: "12px 16px", fontWeight: "600", color: "#475569" }}>Estado</th>
                      <th style={{ padding: "12px 16px", fontWeight: "600", color: "#475569", textAlign: "right" }}>
                        Acciones
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.length === 0 ? (
                      <tr>
                        <td colSpan={5} style={{ padding: "32px", textAlign: "center", color: "#64748b" }}>
                          No se encontraron usuarios con los criterios de búsqueda.
                        </td>
                      </tr>
                    ) : (
                      filteredUsers.map((user) => {
                        const roleCfg = ROLES_CONFIG[user.role];
                        const isSelf = user.id === currentUser.id;

                        return (
                          <tr
                            key={user.id}
                            style={{
                              borderBottom: "1px solid #f1f5f9",
                              backgroundColor: isSelf ? "#f0fdf4" : "transparent",
                            }}
                          >
                            <td style={{ padding: "12px 16px" }}>
                              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                <div
                                  style={{
                                    width: "34px",
                                    height: "34px",
                                    borderRadius: "50%",
                                    backgroundColor: isSelf ? "#15803d" : roleCfg.badgeColor,
                                    color: "#ffffff",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    fontWeight: "700",
                                    fontSize: "12px",
                                    flexShrink: 0,
                                  }}
                                >
                                  {user.name.charAt(0).toUpperCase()}
                                </div>
                                <div>
                                  <div style={{ fontWeight: "600", color: "#0f172a", display: "flex", alignItems: "center", gap: "6px" }}>
                                    <span>{user.name}</span>
                                    {isSelf && (
                                      <span
                                        style={{
                                          fontSize: "10px",
                                          padding: "1px 6px",
                                          borderRadius: "10px",
                                          backgroundColor: "#dcfce7",
                                          color: "#166534",
                                          fontWeight: "700",
                                        }}
                                      >
                                        Tú (Sesión actual)
                                      </span>
                                    )}
                                  </div>
                                  <div style={{ fontSize: "12px", color: "#64748b" }}>{user.email}</div>
                                  {user.puesto && (
                                    <div style={{ fontSize: "11px", color: "#94a3b8" }}>{user.puesto}</div>
                                  )}
                                </div>
                              </div>
                            </td>

                            <td style={{ padding: "12px 16px" }}>
                              <span
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "6px",
                                  padding: "4px 10px",
                                  borderRadius: "6px",
                                  backgroundColor: `${roleCfg.badgeColor}15`,
                                  color: roleCfg.badgeColor,
                                  fontWeight: "600",
                                  fontSize: "12px",
                                  border: `1px solid ${roleCfg.badgeColor}30`,
                                }}
                              >
                                <span
                                  style={{
                                    width: "6px",
                                    height: "6px",
                                    borderRadius: "50%",
                                    backgroundColor: roleCfg.badgeColor,
                                  }}
                                />
                                {roleCfg.label}
                              </span>
                            </td>

                            <td style={{ padding: "12px 16px" }}>
                              {user.scope?.type === "ALL" && (
                                <span
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "5px",
                                    padding: "4px 8px",
                                    borderRadius: "6px",
                                    backgroundColor: "#f0fdf4",
                                    color: "#166534",
                                    fontSize: "12px",
                                    fontWeight: "600",
                                    border: "1px solid #bbf7d0",
                                  }}
                                >
                                  <Globe2 size={13} />
                                  <span>Todas las plantas</span>
                                </span>
                              )}

                              {user.scope?.type === "BUSINESS_UNIT" && (
                                <span
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "5px",
                                    padding: "4px 8px",
                                    borderRadius: "6px",
                                    backgroundColor: "#f5f3ff",
                                    color: "#6b21a8",
                                    fontSize: "12px",
                                    fontWeight: "600",
                                    border: "1px solid #ddd6fe",
                                  }}
                                >
                                  <Building2 size={13} />
                                  <span>UN: {user.scope.businessUnit || "Farma"}</span>
                                </span>
                              )}

                              {user.scope?.type === "CUSTOM" && (
                                <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                                  <span
                                    style={{
                                      display: "inline-flex",
                                      alignItems: "center",
                                      gap: "5px",
                                      padding: "4px 8px",
                                      borderRadius: "6px",
                                      backgroundColor: "#eff6ff",
                                      color: "#1e40af",
                                      fontSize: "12px",
                                      fontWeight: "600",
                                      border: "1px solid #bfdbfe",
                                      width: "fit-content",
                                    }}
                                  >
                                    <MapPin size={13} />
                                    <span>{user.scope.allowedPlants?.length || 0} plantas asignadas</span>
                                  </span>
                                  {user.scope.allowedPlants && user.scope.allowedPlants.length > 0 && (
                                    <span style={{ fontSize: "11px", color: "#64748b" }}>
                                      {user.scope.allowedPlants.slice(0, 2).join(", ")}
                                      {user.scope.allowedPlants.length > 2
                                        ? ` (+${user.scope.allowedPlants.length - 2} más)`
                                        : ""}
                                    </span>
                                  )}
                                </div>
                              )}
                            </td>

                            <td style={{ padding: "12px 16px" }}>
                              <button
                                onClick={() => !isSelf && toggleUserStatus(user.id)}
                                disabled={isSelf}
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "5px",
                                  padding: "3px 8px",
                                  borderRadius: "12px",
                                  border: "none",
                                  backgroundColor: user.status === "ACTIVE" ? "#dcfce7" : "#fee2e2",
                                  color: user.status === "ACTIVE" ? "#15803d" : "#b91c1c",
                                  fontSize: "11px",
                                  fontWeight: "700",
                                  cursor: isSelf ? "default" : "pointer",
                                }}
                                title={isSelf ? "No puedes desactivar tu propio usuario" : "Click para cambiar estado"}
                              >
                                {user.status === "ACTIVE" ? (
                                  <>
                                    <CheckCircle2 size={12} />
                                    <span>Activo</span>
                                  </>
                                ) : (
                                  <>
                                    <XCircle size={12} />
                                    <span>Inactivo</span>
                                  </>
                                )}
                              </button>
                            </td>

                            <td style={{ padding: "12px 16px", textAlign: "right" }}>
                              <div style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                                <button
                                  onClick={() => handleOpenEditUser(user)}
                                  style={{
                                    padding: "6px",
                                    borderRadius: "6px",
                                    border: "1px solid #cbd5e1",
                                    backgroundColor: "#ffffff",
                                    color: "#475569",
                                    cursor: "pointer",
                                  }}
                                  title="Editar usuario y alcance"
                                >
                                  <Edit2 size={14} />
                                </button>
                                <button
                                  onClick={() => {
                                    if (confirm(`¿Estás seguro de eliminar al usuario ${user.name}?`)) {
                                      deleteUser(user.id);
                                    }
                                  }}
                                  disabled={isSelf}
                                  style={{
                                    padding: "6px",
                                    borderRadius: "6px",
                                    border: "1px solid #fecaca",
                                    backgroundColor: isSelf ? "#f1f5f9" : "#fff1f2",
                                    color: isSelf ? "#cbd5e1" : "#e11d48",
                                    cursor: isSelf ? "not-allowed" : "pointer",
                                  }}
                                  title={isSelf ? "No puedes eliminar tu cuenta activa" : "Eliminar usuario"}
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 2: MATRIZ DE ROLES Y PERMISOS                        */}
          {/* ======================================================== */}
          {activeTab === "matrix" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
              {/* Alerta Informativa */}
              <div
                style={{
                  padding: "16px 20px",
                  borderRadius: "10px",
                  backgroundColor: "#eff6ff",
                  border: "1px solid #bfdbfe",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: "12px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <Info size={20} style={{ color: "#1d4ed8", flexShrink: 0 }} />
                  <div>
                    <strong style={{ fontSize: "14px", color: "#1e3a8a" }}>
                      Matriz Dinámica de Autorización
                    </strong>
                    <p style={{ margin: "2px 0 0 0", fontSize: "12px", color: "#3b82f6" }}>
                      Los cambios en los permisos se aplican de manera inmediata y quedan registrados en la bitácora de auditoría.
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => {
                    if (confirm("¿Deseas restablecer la matriz de permisos a sus valores corporativos predeterminados?")) {
                      resetRolePermissions();
                    }
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    padding: "8px 14px",
                    borderRadius: "8px",
                    backgroundColor: "#ffffff",
                    border: "1px solid #cbd5e1",
                    color: "#475569",
                    fontSize: "12px",
                    fontWeight: "600",
                    cursor: "pointer",
                  }}
                >
                  <RotateCcw size={14} />
                  <span>Restablecer a defaults</span>
                </button>
              </div>

              {/* Matriz Interactiva de Permisos */}
              {(["Visualización", "Analítica y Reportes", "Administración y Seguridad"] as const).map((cat) => {
                const categoryPermissions = PERMISSIONS_CATALOG.filter((p) => p.category === cat);

                return (
                  <div
                    key={cat}
                    style={{
                      backgroundColor: "#ffffff",
                      borderRadius: "12px",
                      border: "1px solid #e2e8f0",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        padding: "12px 18px",
                        backgroundColor: "#f8fafc",
                        borderBottom: "1px solid #e2e8f0",
                        fontWeight: "700",
                        fontSize: "14px",
                        color: "#0f172a",
                      }}
                    >
                      {cat}
                    </div>

                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                      <thead>
                        <tr style={{ backgroundColor: "#ffffff", borderBottom: "1px solid #f1f5f9" }}>
                          <th style={{ padding: "10px 18px", textAlign: "left", color: "#64748b", fontWeight: "600", width: "42%" }}>
                            Funcionalidad / Permiso
                          </th>
                          {(["ADMIN", "CALIDAD_CORP", "GESTOR", "LECTOR"] as UserRole[]).map((r) => (
                            <th
                              key={r}
                              style={{
                                padding: "10px 14px",
                                textAlign: "center",
                                color: ROLES_CONFIG[r].badgeColor,
                                fontWeight: "700",
                                width: "14.5%",
                              }}
                            >
                              {ROLES_CONFIG[r].label}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {categoryPermissions.map((perm) => (
                          <tr key={perm.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                            <td style={{ padding: "12px 18px" }}>
                              <div style={{ fontWeight: "600", color: "#1e293b" }}>{perm.label}</div>
                              <div style={{ fontSize: "11px", color: "#64748b" }}>{perm.description}</div>
                            </td>

                            {(["ADMIN", "CALIDAD_CORP", "GESTOR", "LECTOR"] as UserRole[]).map((r) => {
                              const isAllowed = !!rolePermissions[r]?.[perm.id];
                              const isSuperAdminLocked = r === "ADMIN" && perm.id === "manage_roles";

                              return (
                                <td key={r} style={{ padding: "12px 14px", textAlign: "center" }}>
                                  <label
                                    style={{
                                      display: "inline-flex",
                                      alignItems: "center",
                                      justifyContent: "center",
                                      cursor: isSuperAdminLocked ? "not-allowed" : "pointer",
                                    }}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={isAllowed}
                                      disabled={isSuperAdminLocked}
                                      onChange={(e) => updateRolePermission(r, perm.id, e.target.checked)}
                                      style={{
                                        width: "18px",
                                        height: "18px",
                                        accentColor: "var(--d4ia-azul-click, #1e3a8a)",
                                        cursor: isSuperAdminLocked ? "not-allowed" : "pointer",
                                      }}
                                    />
                                  </label>
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                );
              })}
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 3: BITÁCORA DE AUDITORÍA                            */}
          {/* ======================================================== */}
          {activeTab === "audit" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
              {/* Barra de Filtros de Auditoría */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: "12px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "12px", flex: 1, minWidth: "280px" }}>
                  <div style={{ position: "relative", flex: 1, maxWidth: "340px" }}>
                    <Search
                      size={16}
                      style={{
                        position: "absolute",
                        left: "12px",
                        top: "50%",
                        transform: "translateY(-50%)",
                        color: "#94a3b8",
                      }}
                    />
                    <input
                      type="text"
                      placeholder="Buscar en bitácora por detalle o usuario..."
                      value={auditSearch}
                      onChange={(e) => setAuditSearch(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "8px 12px 8px 36px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                        outline: "none",
                        backgroundColor: "#ffffff",
                      }}
                    />
                  </div>

                  <select
                    value={auditActionFilter}
                    onChange={(e) => setAuditActionFilter(e.target.value)}
                    style={{
                      padding: "8px 12px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      backgroundColor: "#ffffff",
                      color: "#334155",
                      cursor: "pointer",
                      outline: "none",
                    }}
                  >
                    <option value="ALL">Todas las acciones</option>
                    <option value="CREAR_USUARIO">Creación de Usuario</option>
                    <option value="EDITAR_USUARIO">Edición de Usuario</option>
                    <option value="CAMBIO_ROL">Cambio de Rol</option>
                    <option value="ASIGNAR_ALCANCE">Asignación de Alcance</option>
                    <option value="MODIFICAR_MATRIZ">Modificación de Matriz</option>
                    <option value="ELIMINAR_USUARIO">Eliminación de Usuario</option>
                  </select>
                </div>

                <div style={{ fontSize: "12px", color: "#64748b", fontWeight: "600" }}>
                  {filteredAuditLogs.length} eventos registrados
                </div>
              </div>

              {/* Tabla de Eventos de Auditoría */}
              <div
                style={{
                  backgroundColor: "#ffffff",
                  borderRadius: "12px",
                  border: "1px solid #e2e8f0",
                  overflow: "hidden",
                }}
              >
                <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "13px" }}>
                  <thead>
                    <tr style={{ backgroundColor: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>
                      <th style={{ padding: "12px 16px", fontWeight: "600", color: "#475569", width: "18%" }}>
                        Fecha y Hora
                      </th>
                      <th style={{ padding: "12px 16px", fontWeight: "600", color: "#475569", width: "18%" }}>
                        Tipo de Acción
                      </th>
                      <th style={{ padding: "12px 16px", fontWeight: "600", color: "#475569", width: "20%" }}>
                        Responsable (Actor)
                      </th>
                      <th style={{ padding: "12px 16px", fontWeight: "600", color: "#475569", width: "44%" }}>
                        Detalle del Evento
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAuditLogs.length === 0 ? (
                      <tr>
                        <td colSpan={4} style={{ padding: "32px", textAlign: "center", color: "#64748b" }}>
                          No hay registros de auditoría que coincidan con los filtros.
                        </td>
                      </tr>
                    ) : (
                      filteredAuditLogs.map((log) => {
                        const dateFormatted = new Date(log.timestamp).toLocaleString("es-MX", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                        });

                        return (
                          <tr key={log.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                            <td style={{ padding: "12px 16px", color: "#64748b", fontSize: "12px", whiteSpace: "nowrap" }}>
                              {dateFormatted}
                            </td>

                            <td style={{ padding: "12px 16px" }}>
                              <span
                                style={{
                                  display: "inline-block",
                                  padding: "3px 8px",
                                  borderRadius: "6px",
                                  fontSize: "11px",
                                  fontWeight: "700",
                                  backgroundColor: getActionBadgeColor(log.action).bg,
                                  color: getActionBadgeColor(log.action).text,
                                  border: `1px solid ${getActionBadgeColor(log.action).border}`,
                                }}
                              >
                                {log.action.replace(/_/g, " ")}
                              </span>
                            </td>

                            <td style={{ padding: "12px 16px", fontWeight: "500", color: "#1e293b" }}>
                              {log.actorEmail}
                            </td>

                            <td style={{ padding: "12px 16px", color: "#334155" }}>
                              <div>{log.detail}</div>
                              {log.targetEmail && (
                                <div style={{ fontSize: "11px", color: "#94a3b8" }}>
                                  Usuario afectado: <strong>{log.targetEmail}</strong>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* MODAL SECUNDARIO: CREAR / EDITAR USUARIO */}
        {userModalOpen && (
          <div
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              width: "100vw",
              height: "100vh",
              backgroundColor: "rgba(15, 23, 42, 0.5)",
              zIndex: 10000,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "20px",
            }}
            onClick={() => setUserModalOpen(false)}
          >
            <div
              style={{
                width: "100%",
                maxWidth: "620px",
                maxHeight: "90vh",
                backgroundColor: "#ffffff",
                borderRadius: "14px",
                boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)",
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header Submodal */}
              <div
                style={{
                  padding: "16px 24px",
                  borderBottom: "1px solid #e2e8f0",
                  backgroundColor: "#f8fafc",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <h3 style={{ margin: 0, fontSize: "17px", fontWeight: "700", color: "#0f172a" }}>
                  {editingUserId ? "Editar Usuario y Alcance" : "Registrar Nuevo Usuario"}
                </h3>
                <button
                  onClick={() => setUserModalOpen(false)}
                  style={{
                    border: "none",
                    background: "none",
                    cursor: "pointer",
                    color: "#64748b",
                  }}
                >
                  <X size={18} />
                </button>
              </div>

              {/* Formulario */}
              <form onSubmit={handleSaveUser} style={{ padding: "20px 24px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "16px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#334155", marginBottom: "4px" }}>
                    Nombre Completo *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="ej. Dra. Claudia Morales"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      outline: "none",
                    }}
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                  <div>
                    <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#334155", marginBottom: "4px" }}>
                      Correo Electrónico *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="usuario@pisa.com.mx"
                      value={formEmail}
                      onChange={(e) => setFormEmail(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                        outline: "none",
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#334155", marginBottom: "4px" }}>
                      Puesto / Cargo
                    </label>
                    <input
                      type="text"
                      placeholder="ej. Gerente de Calidad Planta"
                      value={formPuesto}
                      onChange={(e) => setFormPuesto(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                        outline: "none",
                      }}
                    />
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                  <div>
                    <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#334155", marginBottom: "4px" }}>
                      Rol en el Sistema *
                    </label>
                    <select
                      value={formRole}
                      onChange={(e) => setFormRole(e.target.value as UserRole)}
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                        outline: "none",
                        backgroundColor: "#ffffff",
                        cursor: "pointer",
                      }}
                    >
                      <option value="ADMIN">Administrador</option>
                      <option value="CALIDAD_CORP">Calidad Corp.</option>
                      <option value="GESTOR">Gestor</option>
                      <option value="LECTOR">Lector</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#334155", marginBottom: "4px" }}>
                      Estado de la Cuenta
                    </label>
                    <select
                      value={formStatus}
                      onChange={(e) => setFormStatus(e.target.value as "ACTIVE" | "INACTIVE")}
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                        outline: "none",
                        backgroundColor: "#ffffff",
                        cursor: "pointer",
                      }}
                    >
                      <option value="ACTIVE">Activo</option>
                      <option value="INACTIVE">Inactivo / Bloqueado</option>
                    </select>
                  </div>
                </div>

                {/* SELECCIÓN DE ALCANCE / PLANTAS */}
                <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: "14px" }}>
                  <label style={{ display: "block", fontSize: "13px", fontWeight: "700", color: "#0f172a", marginBottom: "6px" }}>
                    Alcance de Visibilidad de Datos
                  </label>
                  <p style={{ margin: "0 0 10px 0", fontSize: "12px", color: "#64748b" }}>
                    Determina qué plantas o unidades de negocio podrá consultar este usuario en los tableros N1 y N2.
                  </p>

                  <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "12px" }}>
                    <label
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "10px",
                        padding: "10px 14px",
                        borderRadius: "8px",
                        border: formScopeType === "ALL" ? "2px solid #3b82f6" : "1px solid #e2e8f0",
                        backgroundColor: formScopeType === "ALL" ? "#eff6ff" : "#ffffff",
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="radio"
                        name="scopeType"
                        value="ALL"
                        checked={formScopeType === "ALL"}
                        onChange={() => setFormScopeType("ALL")}
                        style={{ accentColor: "#1e3a8a" }}
                      />
                      <div>
                        <strong style={{ fontSize: "13px", color: "#0f172a" }}>🌐 Todas las plantas (Acceso Global)</strong>
                        <div style={{ fontSize: "11px", color: "#64748b" }}>
                          El usuario podrá visualizar todas las plantas de todas las unidades operativas.
                        </div>
                      </div>
                    </label>

                    <label
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "10px",
                        padding: "10px 14px",
                        borderRadius: "8px",
                        border: formScopeType === "BUSINESS_UNIT" ? "2px solid #3b82f6" : "1px solid #e2e8f0",
                        backgroundColor: formScopeType === "BUSINESS_UNIT" ? "#eff6ff" : "#ffffff",
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="radio"
                        name="scopeType"
                        value="BUSINESS_UNIT"
                        checked={formScopeType === "BUSINESS_UNIT"}
                        onChange={() => setFormScopeType("BUSINESS_UNIT")}
                        style={{ accentColor: "#1e3a8a" }}
                      />
                      <div>
                        <strong style={{ fontSize: "13px", color: "#0f172a" }}>🏢 Por Unidad de Negocio</strong>
                        <div style={{ fontSize: "11px", color: "#64748b" }}>
                          Restringe la visualización exclusivamente a plantas de la unidad seleccionada.
                        </div>
                      </div>
                    </label>

                    {formScopeType === "BUSINESS_UNIT" && (
                      <div style={{ paddingLeft: "28px" }}>
                        <select
                          value={formBusinessUnit}
                          onChange={(e) => setFormBusinessUnit(e.target.value)}
                          style={{
                            width: "100%",
                            padding: "8px 12px",
                            borderRadius: "8px",
                            border: "1px solid #cbd5e1",
                            fontSize: "13px",
                            backgroundColor: "#ffffff",
                          }}
                        >
                          {unitOptions.map((unit) => (
                            <option key={unit} value={unit}>
                              {unit}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <label
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "10px",
                        padding: "10px 14px",
                        borderRadius: "8px",
                        border: formScopeType === "CUSTOM" ? "2px solid #3b82f6" : "1px solid #e2e8f0",
                        backgroundColor: formScopeType === "CUSTOM" ? "#eff6ff" : "#ffffff",
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="radio"
                        name="scopeType"
                        value="CUSTOM"
                        checked={formScopeType === "CUSTOM"}
                        onChange={() => setFormScopeType("CUSTOM")}
                        style={{ accentColor: "#1e3a8a" }}
                      />
                      <div>
                        <strong style={{ fontSize: "13px", color: "#0f172a" }}>📍 Plantas Específicas</strong>
                        <div style={{ fontSize: "11px", color: "#64748b" }}>
                          Selección granular de una o varias plantas autorizadas para este colaborador.
                        </div>
                      </div>
                    </label>

                    {formScopeType === "CUSTOM" && (
                      <div
                        style={{
                          padding: "12px",
                          borderRadius: "8px",
                          backgroundColor: "#f8fafc",
                          border: "1px solid #e2e8f0",
                          display: "flex",
                          flexDirection: "column",
                          gap: "10px",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
                          <input
                            type="text"
                            placeholder="Filtrar lista de plantas..."
                            value={plantFilterQuery}
                            onChange={(e) => setPlantFilterQuery(e.target.value)}
                            style={{
                              flex: 1,
                              padding: "6px 10px",
                              borderRadius: "6px",
                              border: "1px solid #cbd5e1",
                              fontSize: "12px",
                              outline: "none",
                            }}
                          />
                          <button
                            type="button"
                            onClick={selectAllPlants}
                            style={{
                              padding: "4px 8px",
                              fontSize: "11px",
                              borderRadius: "4px",
                              border: "1px solid #cbd5e1",
                              backgroundColor: "#ffffff",
                              cursor: "pointer",
                            }}
                          >
                            Seleccionar todas
                          </button>
                          <button
                            type="button"
                            onClick={clearAllPlants}
                            style={{
                              padding: "4px 8px",
                              fontSize: "11px",
                              borderRadius: "4px",
                              border: "1px solid #cbd5e1",
                              backgroundColor: "#ffffff",
                              cursor: "pointer",
                            }}
                          >
                            Limpiar
                          </button>
                        </div>

                        <div
                          style={{
                            maxHeight: "150px",
                            overflowY: "auto",
                            display: "grid",
                            gridTemplateColumns: "1fr 1fr",
                            gap: "6px",
                            padding: "4px",
                          }}
                        >
                          {plantOptions
                            .filter((p) => p.toLowerCase().includes(plantFilterQuery.toLowerCase()))
                            .map((p) => {
                              const checked = formAllowedPlants.includes(p);
                              return (
                                <label
                                  key={p}
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "6px",
                                    fontSize: "12px",
                                    padding: "4px 6px",
                                    borderRadius: "4px",
                                    backgroundColor: checked ? "#dbeafe" : "#ffffff",
                                    cursor: "pointer",
                                  }}
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => togglePlantSelection(p)}
                                    style={{ accentColor: "#1e3a8a" }}
                                  />
                                  <span style={{ color: checked ? "#1e40af" : "#334155", fontWeight: checked ? "600" : "400" }}>
                                    {p}
                                  </span>
                                </label>
                              );
                            })}
                        </div>
                        <div style={{ fontSize: "11px", color: "#64748b" }}>
                          {formAllowedPlants.length} planta(s) seleccionada(s)
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Botones de acción */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "flex-end",
                    gap: "10px",
                    borderTop: "1px solid #e2e8f0",
                    paddingTop: "14px",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setUserModalOpen(false)}
                    style={{
                      padding: "8px 16px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      backgroundColor: "#ffffff",
                      fontSize: "13px",
                      fontWeight: "600",
                      color: "#475569",
                      cursor: "pointer",
                    }}
                  >
                    Cancelar
                  </button>

                  <button
                    type="submit"
                    style={{
                      padding: "8px 20px",
                      borderRadius: "8px",
                      border: "none",
                      backgroundColor: "var(--d4ia-azul-click, #1e3a8a)",
                      fontSize: "13px",
                      fontWeight: "600",
                      color: "#ffffff",
                      cursor: "pointer",
                      boxShadow: "0 1px 2px rgba(0,0,0,0.1)",
                    }}
                  >
                    {editingUserId ? "Guardar Cambios" : "Crear Usuario"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

function getActionBadgeColor(action: AuditAction) {
  switch (action) {
    case "CREAR_USUARIO":
    case "ACTIVAR_USUARIO":
      return { bg: "#dcfce7", text: "#15803d", border: "#bbf7d0" };
    case "CAMBIO_ROL":
    case "ASIGNAR_ALCANCE":
      return { bg: "#eff6ff", text: "#1e40af", border: "#bfdbfe" };
    case "MODIFICAR_MATRIZ":
    case "RESTABLECER_MATRIZ":
      return { bg: "#fef3c7", text: "#b45309", border: "#fde68a" };
    case "ELIMINAR_USUARIO":
    case "DESACTIVAR_USUARIO":
      return { bg: "#fee2e2", text: "#b91c1c", border: "#fecaca" };
    case "INICIO_SESION":
    default:
      return { bg: "#f1f5f9", text: "#475569", border: "#cbd5e1" };
  }
}
