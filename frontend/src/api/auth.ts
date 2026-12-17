import type { UserProfile, RolePermissionMatrix } from "../context/AuthContext";

const DEFAULT_API_BASE_URL = "http://localhost:8011";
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

export interface LoginUrlResponse {
  authUrl: string;
  redirectUri: string;
}

export interface VerifySessionResponse {
  valid: boolean;
  user: UserProfile;
  permissions: Record<string, boolean>;
}

export interface AuthResultResponse {
  sessionToken: string;
  user: UserProfile;
  permissions: Record<string, boolean>;
}

export async function getMicrosoftLoginUrl(): Promise<LoginUrlResponse> {
  const isLocal = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
  const redirectUri = isLocal
    ? `http://localhost:8011/api/auth/callback`
    : `https://riesgos-plantas.careapp.app/`;

  const res = await fetch(`${EFFECTIVE_URL}/api/auth/login-url?redirect_uri=${encodeURIComponent(redirectUri)}`);
  if (!res.ok) {
    throw new Error(`Error al obtener URL de login: ${res.statusText}`);
  }
  return res.json();
}

export async function exchangeAuthCode(code: string, redirectUri?: string): Promise<AuthResultResponse> {
  const isLocal = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
  const effectiveRedirectUri = redirectUri || (isLocal ? `http://localhost:8011/api/auth/callback` : `https://riesgos-plantas.careapp.app/`);

  const res = await fetch(`${EFFECTIVE_URL}/api/auth/exchange-code`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code, redirect_uri: effectiveRedirectUri }),
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.detail || `Error al canjear código: ${res.statusText}`);
  }
  return res.json();
}

export async function verifySession(token: string): Promise<VerifySessionResponse> {
  const res = await fetch(`${EFFECTIVE_URL}/api/auth/verify-session`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token }),
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.detail || `Sesión no válida: ${res.statusText}`);
  }
  return res.json();
}

export async function logoutSession(email?: string): Promise<void> {
  try {
    await fetch(`${EFFECTIVE_URL}/api/auth/logout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
  } catch (err) {
    console.warn("Error al notificar logout al backend:", err);
  }
}
