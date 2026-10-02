export type RiskMapMode = "executive" | "operational";

interface Props {
  value: RiskMapMode;
  onChange: (value: RiskMapMode) => void;
}

export function RiskMapSwitcher({ value, onChange }: Props) {
  return (
    <div aria-label="Tipo de mapa" className="map-switcher" role="tablist">
      <button
        aria-selected={value === "executive"}
        className={value === "executive" ? "active" : ""}
        onClick={() => onChange("executive")}
        role="tab"
        type="button"
      >
        Mapa ejecutivo por planta
      </button>
      <button
        aria-selected={value === "operational"}
        className={value === "operational" ? "active" : ""}
        onClick={() => onChange("operational")}
        role="tab"
        type="button"
      >
        Mapa operativo por avance
      </button>
    </div>
  );
}
