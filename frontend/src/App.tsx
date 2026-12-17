import React from "react";
import Dashboard from "./Dashboard";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { LoginScreen } from "./components/auth/LoginScreen";

function AppContent() {
  const { isAuthenticated, authLoading, authError, clearAuthError } = useAuth();

  if (authLoading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)",
          color: "#ffffff",
          fontFamily: "'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
        }}
      >
        <div style={{ textAlign: "center" }}>
          <div
            style={{
              width: "44px",
              height: "44px",
              border: "4px solid rgba(255,255,255,0.15)",
              borderTopColor: "#38bdf8",
              borderRadius: "50%",
              animation: "spin 0.9s linear infinite",
              margin: "0 auto 16px",
            }}
          />
          <p style={{ margin: "0 0 4px", fontSize: "15px", fontWeight: 700, color: "#f8fafc" }}>
            Laboratorios PiSA
          </p>
          <p style={{ margin: 0, fontSize: "13px", color: "#94a3b8" }}>
            Verificando credenciales corporativas y permisos...
          </p>
          <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginScreen errorMessage={authError} onClearError={clearAuthError} />;
  }

  return <Dashboard />;
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
