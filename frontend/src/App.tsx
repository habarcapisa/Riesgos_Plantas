import { useEffect, useState } from "react";
import { getBubbleData, getByPlant, getHistory, getKpis, getPriorityRisks } from "./api/risks";
import Dashboard from "./Dashboard";
import { KpiCard } from "./components/KpiCard";
import { BubbleRiskChart } from "./components/charts/BubbleRiskChart";
import { PriorityRiskTable } from "./components/PriorityRiskTable";
import type { BubbleRiskPoint, HistoryPoint, KpiResponse, PlantSummary, RiskRecord } from "./types/risk";

function LegacyApp() {
  const [kpis, setKpis] = useState<KpiResponse | null>(null);
  const [bubble, setBubble] = useState<BubbleRiskPoint[]>([]);
  const [priority, setPriority] = useState<RiskRecord[]>([]);
  const [plants, setPlants] = useState<PlantSummary[]>([]);
  const [history, setHistory] = useState<HistoryPoint[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      getKpis(),
      getBubbleData(),
      getPriorityRisks(),
      getByPlant(),
      getHistory()
    ])
      .then(([kpiData, bubbleData, priorityData, plantData, historyData]) => {
        setKpis(kpiData);
        setBubble(bubbleData);
        setPriority(priorityData);
        setPlants(plantData);
        setHistory(historyData);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "No se pudo cargar la información.");
      });
  }, []);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">MR</div>
          <div>
            <strong>Matriz Riesgos</strong>
            <span>Plantas</span>
          </div>
        </div>

        <nav>
          <a className="active">Resumen ejecutivo</a>
          <a>Mapa de burbujas</a>
          <a>Ranking accionable</a>
          <a>Vista por planta</a>
          <a>Histórico</a>
          <a>Detalle</a>
        </nav>
      </aside>

      <main className="main">
        <header className="page-header">
          <div>
            <p className="eyebrow">Monitor de Riesgos en Plantas</p>
            <h1>Resumen ejecutivo</h1>
            <p className="subtitle">
              Estado actual de riesgos visibles, avance de mitigación y prioridades de intervención.
            </p>
          </div>
          <div className="date-pill">Mes actual visible</div>
        </header>

        {error && <div className="error-banner">{error}</div>}

        <section className="kpi-grid">
          <KpiCard title="Riesgos visibles" value={kpis?.total_riesgos_visibles} />
          <KpiCard title="Riesgos críticos" value={kpis?.riesgos_criticos} tone="danger" />
          <KpiCard title="Críticos fuera de plan" value={kpis?.riesgos_criticos_fuera_de_plan} tone="danger" />
          <KpiCard title="Avance promedio" value={formatPercent(kpis?.avance_promedio)} />
          <KpiCard title="Gap vs plan" value={formatPercent(kpis?.gap_promedio_vs_plan)} />
          <KpiCard title="Proyectos atrasados" value={kpis?.proyectos_atrasados} tone="warning" />
          <KpiCard title="Sin proyecto" value={kpis?.proyectos_sin_proyecto} tone="warning" />
          <KpiCard title="Exposición residual" value={round(kpis?.exposicion_residual_total)} />
        </section>

        <section className="content-grid">
          <div className="panel panel-large">
            <div className="panel-header">
              <div>
                <h2>Mapa de burbujas</h2>
                <p>Severidad vs gap contra plan. Tamaño = total de proyectos.</p>
              </div>
            </div>
            <BubbleRiskChart data={bubble} />
          </div>

          <div className="panel">
            <div className="panel-header">
              <div>
                <h2>Top riesgos que requieren intervención</h2>
                <p>Ordenado por nivel de atención.</p>
              </div>
            </div>
            <PriorityRiskTable data={priority} />
          </div>
        </section>

        <section className="panel plant-panel">
          <div className="panel-header">
            <div>
              <h2>Vista por planta</h2>
              <p>Ranking por nivel de atención total.</p>
            </div>
          </div>

          <div className="plant-grid">
            {plants.map((plant, index) => (
              <div className="plant-card" key={`${plant.planta}-${index}`}>
                <strong>{plant.planta}</strong>
                <span>Riesgos: {plant.total_riesgos}</span>
                <span>Críticos: {plant.riesgos_criticos}</span>
                <span>Atrasados: {plant.proyectos_atrasados}</span>
                <span>Sin proyecto: {plant.proyectos_sin_proyecto}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="panel trend-panel">
          <div className="panel-header">
            <div>
              <h2>Histórico mensual</h2>
              <p>Avance, plan y gap promedio para revisión ejecutiva.</p>
            </div>
          </div>

          <div className="trend-grid">
            {history.map((point) => (
              <div className="trend-item" key={point.fecha_mes}>
                <strong>{point.mes}</strong>
                <span>Avance {formatPercent(point.avance_promedio)}</span>
                <span>Plan {formatPercent(point.plan_promedio)}</span>
                <span>Gap {formatPercent(point.gap_promedio)}</span>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

function formatPercent(value?: number | null) {
  if (value === null || value === undefined) return "N/D";
  return `${Math.round(value * 100)}%`;
}

function round(value?: number | null) {
  if (value === null || value === undefined) return "N/D";
  return Math.round(value * 100) / 100;
}

export default Dashboard;
