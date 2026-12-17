export type UserRole = "ADMIN" | "CALIDAD_CORP" | "GESTOR" | "LECTOR";

export interface RoleConfig {
  id: UserRole;
  label: string;
  description: string;
  badgeColor: string;
}

export const ROLES_CONFIG: Record<UserRole, RoleConfig> = {
  ADMIN: {
    id: "ADMIN",
    label: "Administrador",
    description: "Acceso total, configuración de roles, usuarios y auditoría",
    badgeColor: "#1e3a8a", // navy/blue
  },
  CALIDAD_CORP: {
    id: "CALIDAD_CORP",
    label: "Calidad Corp.",
    description: "Visión corporativa completa, reportes y Costo de No Calidad",
    badgeColor: "#0284c7", // sky blue
  },
  GESTOR: {
    id: "GESTOR",
    label: "Gestor",
    description: "Gestión operativa de plantas y proyectos (sin datos financieros de CNC)",
    badgeColor: "#059669", // emerald
  },
  LECTOR: {
    id: "LECTOR",
    label: "Lector",
    description: "Consulta y visualización general (sin exportaciones ni datos financieros)",
    badgeColor: "#64748b", // slate gray
  },
};

export type PermissionId =
  | "view_n1_map"
  | "view_n2_map"
  | "view_ranking"
  | "view_risk_details"
  | "view_kpis"
  | "view_costo_calidad"
  | "view_projects"
  | "export_pdf"
  | "manage_users"
  | "manage_roles"
  | "assign_scopes"
  | "view_audit_log";

export interface PermissionDefinition {
  id: PermissionId;
  label: string;
  category: "Visualización" | "Analítica y Reportes" | "Administración y Seguridad";
  description: string;
}

export const PERMISSIONS_CATALOG: PermissionDefinition[] = [
  {
    id: "view_n1_map",
    label: "Mapa de riesgos N1",
    category: "Visualización",
    description: "Visualizar el mapa general multi-planta de severidad vs frecuencia",
  },
  {
    id: "view_n2_map",
    label: "Mapa de riesgos N2",
    category: "Visualización",
    description: "Visualizar el mapa táctico por proyectos y sistemas críticos",
  },
  {
    id: "view_ranking",
    label: "Ranking de riesgos",
    category: "Visualización",
    description: "Consultar la tabla de jerarquización y ordenamiento de plantas",
  },
  {
    id: "view_risk_details",
    label: "Detalle de riesgos",
    category: "Visualización",
    description: "Inspeccionar causas, categorías y matrices detalladas de cada planta",
  },
  {
    id: "view_kpis",
    label: "Indicadores y KPIs",
    category: "Analítica y Reportes",
    description: "Consultar tarjetas ejecutivas de avance, atrasos y focos regulatorios",
  },
  {
    id: "view_costo_calidad",
    label: "Costo de No Calidad (CNC)",
    category: "Analítica y Reportes",
    description: "Acceso a datos financieros de impacto, pérdidas y costos de no calidad",
  },
  {
    id: "view_projects",
    label: "Consultar proyectos y avances",
    category: "Analítica y Reportes",
    description: "Ver iniciativas N2, planes de mitigación y avance real vs plan",
  },
  {
    id: "export_pdf",
    label: "Exportar PDF ejecutivo",
    category: "Analítica y Reportes",
    description: "Descargar paquetes ejecutivos oficiales en formato PDF",
  },
  {
    id: "manage_users",
    label: "Administrar usuarios",
    category: "Administración y Seguridad",
    description: "Crear, editar, activar y revocar accesos de colaboradores",
  },
  {
    id: "manage_roles",
    label: "Configurar roles y permisos",
    category: "Administración y Seguridad",
    description: "Modificar la matriz de permisos para cada perfil del sistema",
  },
  {
    id: "assign_scopes",
    label: "Asignar alcances / plantas",
    category: "Administración y Seguridad",
    description: "Definir qué plantas o unidades de negocio puede ver cada usuario",
  },
  {
    id: "view_audit_log",
    label: "Consultar auditoría de accesos",
    category: "Administración y Seguridad",
    description: "Visualizar la bitácora inmutable de cambios y asignaciones de permisos",
  },
];

export type RolePermissionsMatrix = Record<UserRole, Record<PermissionId, boolean>>;

export const DEFAULT_ROLE_PERMISSIONS: RolePermissionsMatrix = {
  ADMIN: {
    view_n1_map: true,
    view_n2_map: true,
    view_ranking: true,
    view_risk_details: true,
    view_kpis: true,
    view_costo_calidad: true,
    view_projects: true,
    export_pdf: true,
    manage_users: true,
    manage_roles: true,
    assign_scopes: true,
    view_audit_log: true,
  },
  CALIDAD_CORP: {
    view_n1_map: true,
    view_n2_map: true,
    view_ranking: true,
    view_risk_details: true,
    view_kpis: true,
    view_costo_calidad: true,
    view_projects: true,
    export_pdf: true,
    manage_users: false,
    manage_roles: false,
    assign_scopes: false,
    view_audit_log: false,
  },
  GESTOR: {
    view_n1_map: true,
    view_n2_map: true,
    view_ranking: true,
    view_risk_details: true,
    view_kpis: true,
    view_costo_calidad: false,
    view_projects: true,
    export_pdf: true,
    manage_users: false,
    manage_roles: false,
    assign_scopes: false,
    view_audit_log: false,
  },
  LECTOR: {
    view_n1_map: true,
    view_n2_map: true,
    view_ranking: true,
    view_risk_details: true,
    view_kpis: true,
    view_costo_calidad: false,
    view_projects: true,
    export_pdf: false,
    manage_users: false,
    manage_roles: false,
    assign_scopes: false,
    view_audit_log: false,
  },
};

export type ScopeType = "ALL" | "BUSINESS_UNIT" | "CUSTOM";

export interface UserPlantScope {
  type: ScopeType;
  businessUnit?: string;
  allowedPlants?: string[]; // Nombres o IDs de plantas permitidas
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: "ACTIVE" | "INACTIVE";
  scope: UserPlantScope;
  puesto?: string;
  createdAt: string;
  updatedAt: string;
}

export type AuditAction =
  | "CREAR_USUARIO"
  | "EDITAR_USUARIO"
  | "DESACTIVAR_USUARIO"
  | "ACTIVAR_USUARIO"
  | "ELIMINAR_USUARIO"
  | "CAMBIO_ROL"
  | "ASIGNAR_ALCANCE"
  | "MODIFICAR_MATRIZ"
  | "RESTABLECER_MATRIZ"
  | "INICIO_SESION";

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorEmail: string;
  action: AuditAction;
  targetEmail?: string;
  detail: string;
}
