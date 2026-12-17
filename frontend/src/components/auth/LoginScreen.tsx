import React, { useState } from "react";
import { Shield, AlertCircle, Lock, Building2, CheckCircle2 } from "lucide-react";
import { getMicrosoftLoginUrl } from "../../api/auth";

interface LoginScreenProps {
  errorMessage?: string | null;
  onClearError?: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ errorMessage, onClearError }) => {
  const [loading, setLoading] = useState(false);
  const [internalError, setInternalError] = useState<string | null>(null);

  const displayError = errorMessage || internalError;

  const handleMicrosoftLogin = async () => {
    try {
      setLoading(true);
      if (onClearError) onClearError();
      setInternalError(null);

      const res = await getMicrosoftLoginUrl();
      if (res && res.authUrl) {
        window.location.href = res.authUrl;
      } else {
        throw new Error("No se pudo obtener la URL de autenticación.");
      }
    } catch (err: any) {
      console.error("Error al iniciar flujo Microsoft:", err);
      setInternalError(err.message || "Error al conectar con el servidor de autenticación.");
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)",
        padding: "24px",
        fontFamily: "'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "460px",
          background: "#ffffff",
          borderRadius: "20px",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(255, 255, 255, 0.1)",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Top Header Banner */}
        <div
          style={{
            background: "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)",
            padding: "32px 28px 24px",
            color: "#ffffff",
            textAlign: "center",
            position: "relative",
          }}
        >
          <div
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "14px",
              background: "rgba(255, 255, 255, 0.15)",
              backdropFilter: "blur(8px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto 16px",
              border: "1px solid rgba(255, 255, 255, 0.25)",
            }}
          >
            <Shield size={30} color="#ffffff" strokeWidth={2.2} />
          </div>

          <p
            style={{
              margin: "0 0 4px",
              fontSize: "12px",
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "1.2px",
              color: "#e0f2fe",
            }}
          >
            Laboratorios PiSA
          </p>

          <h1
            style={{
              margin: 0,
              fontSize: "22px",
              fontWeight: 800,
              letterSpacing: "-0.02em",
              lineHeight: 1.25,
            }}
          >
            Matriz de Riesgos en Plantas
          </h1>

          <p
            style={{
              margin: "8px 0 0",
              fontSize: "13px",
              color: "#bae6fd",
              lineHeight: 1.4,
            }}
          >
            Gobernanza Corporativa y Gestión Integral de Riesgos
          </p>
        </div>

        {/* Content Body */}
        <div style={{ padding: "32px 28px" }}>
          {/* Error Message Alert */}
          {displayError && (
            <div
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: "10px",
                background: "#fef2f2",
                border: "1px solid #fecaca",
                padding: "14px 16px",
                borderRadius: "12px",
                marginBottom: "20px",
                color: "#991b1b",
                fontSize: "13px",
                lineHeight: "1.45",
              }}
            >
              <AlertCircle size={20} color="#dc2626" style={{ flexShrink: 0, marginTop: "2px" }} />
              <div>
                <strong style={{ display: "block", marginBottom: "2px", fontWeight: 700 }}>
                  Acceso Denegado
                </strong>
                <span>{displayError}</span>
              </div>
            </div>
          )}

          <p
            style={{
              fontSize: "13.5px",
              color: "#475569",
              lineHeight: "1.5",
              margin: "0 0 24px",
              textAlign: "center",
            }}
          >
            Inicia sesión con tu cuenta corporativa de <strong>Microsoft Entra ID</strong> para acceder a los tableros e información estratégica.
          </p>

          {/* Microsoft Login Button */}
          <button
            onClick={handleMicrosoftLogin}
            disabled={loading}
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "12px",
              padding: "14px 20px",
              borderRadius: "12px",
              background: "#2f2f2f",
              color: "#ffffff",
              fontSize: "14.5px",
              fontWeight: 600,
              border: "1px solid #1f1f1f",
              cursor: loading ? "not-allowed" : "pointer",
              boxShadow: "0 4px 14px rgba(0, 0, 0, 0.15)",
              transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
              opacity: loading ? 0.75 : 1,
            }}
            onMouseEnter={(e) => {
              if (!loading) e.currentTarget.style.background = "#1a1a1a";
            }}
            onMouseLeave={(e) => {
              if (!loading) e.currentTarget.style.background = "#2f2f2f";
            }}
          >
            {loading ? (
              <>
                <div
                  style={{
                    width: "18px",
                    height: "18px",
                    border: "2px solid rgba(255, 255, 255, 0.3)",
                    borderTopColor: "#ffffff",
                    borderRadius: "50%",
                    animation: "spin 0.8s linear infinite",
                  }}
                />
                <span>Conectando con Microsoft...</span>
              </>
            ) : (
              <>
                {/* Microsoft 4-Color Logo */}
                <svg width="20" height="20" viewBox="0 0 21 21" fill="none">
                  <path d="M1 1h9v9H1z" fill="#f25022" />
                  <path d="M11 1h9v9h-9z" fill="#7fba00" />
                  <path d="M1 11h9v9H1z" fill="#00a4ef" />
                  <path d="M11 11h9v9h-9z" fill="#ffb900" />
                </svg>
                <span>Iniciar sesión con Microsoft</span>
              </>
            )}
          </button>

          {/* Security & Access Notice */}
          <div
            style={{
              marginTop: "28px",
              paddingTop: "20px",
              borderTop: "1px solid #f1f5f9",
              display: "flex",
              flexDirection: "column",
              gap: "10px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "#64748b", fontSize: "12px" }}>
              <Lock size={15} color="#94a3b8" />
              <span>Autenticación federada segura con tu correo <strong>@pisa.com.mx</strong></span>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "#64748b", fontSize: "12px" }}>
              <Building2 size={15} color="#94a3b8" />
              <span>Acceso restringido a usuarios dados de alta por el Administrador</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            background: "#f8fafc",
            padding: "14px 28px",
            borderTop: "1px solid #e2e8f0",
            textAlign: "center",
            fontSize: "11.5px",
            color: "#94a3b8",
          }}
        >
          © 2026 Laboratorios PiSA S.A. de C.V. • Todos los derechos reservados
        </div>
      </div>
    </div>
  );
};
