export const APP_MODE = String(import.meta.env.VITE_APP_MODE ?? "mock").trim().toLowerCase();

export const isMockMode = ["mock", "local", "dev", "development"].includes(APP_MODE);
export const isProdMode = ["prod", "production", "real"].includes(APP_MODE) || !isMockMode;

export const DATA_MODE_LABEL = isProdMode ? "Datos reales" : "Modo mock";

export function assertNoMockInProd(source?: string) {
  if (isProdMode && source === "mock") {
    throw new Error("La API regresó datos mock en modo productivo. Se bloqueó la visualización.");
  }
}
