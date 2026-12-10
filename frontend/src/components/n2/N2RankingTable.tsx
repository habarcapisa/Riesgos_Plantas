import { N2RiskData } from "../../types/n2";

interface N2RankingTableProps {
  data: N2RiskData[];
}

export function N2RankingTable({ data }: N2RankingTableProps) {
  const dataSafe = data || [];
  // Filtrar plantas sin fecha de caducidad
  const tableData = dataSafe.filter(item => item && !item.fecha_caducidad);

  // Ordenar primero por impacto financiero, luego por nivel_riesgo
  const getRiskWeight = (nivel: string) => {
    if (!nivel) return 0;
    const norm = nivel.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    if (norm === 'critico' || norm === 'rojo') return 3;
    if (norm === 'mayor' || norm === 'alto' || norm === 'naranja') return 2;
    if (norm === 'menor' || norm === 'moderado' || norm === 'bajo' || norm === 'verde' || norm === 'amarillo') return 1;
    return 0;
  };

  const sortedData = [...tableData].sort((a, b) => {
    const impA = a.impacto_financiero || 0;
    const impB = b.impacto_financiero || 0;
    
    // 1. Mayor impacto primero
    if (impA !== impB) {
      return impB - impA;
    }
    
    // 2. Si el impacto es igual (ej. ambos son N/D o 0), mayor riesgo primero
    const weightA = getRiskWeight(a.nivel_riesgo);
    const weightB = getRiskWeight(b.nivel_riesgo);
    if (weightA !== weightB) {
      return weightB - weightA;
    }

    // 3. Plantas con nombre van antes que "Sin Planta" (null o vacío)
    const hasPlantaA = Boolean(a.planta && a.planta.trim());
    const hasPlantaB = Boolean(b.planta && b.planta.trim());
    if (hasPlantaA !== hasPlantaB) {
      return hasPlantaA ? -1 : 1;
    }

    // 4. Orden alfabético por planta
    const cmpPlanta = (a.planta || '').localeCompare(b.planta || '', 'es', { sensitivity: 'base' });
    if (cmpPlanta !== 0) return cmpPlanta;

    // 5. Orden alfabético por riesgo
    return (a.riesgo || '').localeCompare(b.riesgo || '', 'es', { sensitivity: 'base' });
  });

  const getRiskBadgeColor = (nivel: string) => {
    if (!nivel) return { bg: '#f1f5f9', color: '#475569' };
    const norm = nivel.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    switch (norm) {
      case 'rojo':
      case 'critico':
        return { bg: '#fee2e2', color: '#b91c1c' };
      case 'naranja':
      case 'mayor':
      case 'alto':
        return { bg: '#ffedd5', color: '#c2410c' };
      case 'amarillo':
      case 'moderado':
        return { bg: '#fef9c3', color: '#b45309' };
      case 'verde':
      case 'menor':
      case 'bajo':
        return { bg: '#dcfce7', color: '#15803d' };
      default: return { bg: '#f1f5f9', color: '#475569' };
    }
  };

  return (
    <div style={{ background: "white", borderRadius: "12px", border: "1px solid var(--border-soft)", boxShadow: "0 2px 8px rgba(0,0,0,0.04)", overflow: "hidden", marginTop: "24px" }}>
      <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border-soft)", background: "var(--bg-surface)" }}>
        <h3 style={{ margin: 0, fontSize: "16px", color: "var(--text-main)" }}>Ranking de proyectos sin fecha de caducidad</h3>
      </div>
      <div style={{ overflowX: "auto" }}>
        {sortedData.length === 0 ? (
          <div style={{ padding: "40px", textAlign: "center", color: "var(--d4ia-gris-texto)" }}>
            No hay proyectos sin fecha de caducidad que cumplan con los filtros actuales.
          </div>
        ) : (
        <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
          <thead>
            <tr style={{ background: "var(--bg-deep)", color: "var(--d4ia-gris-texto)", fontSize: "12px", textTransform: "uppercase" }}>
              <th style={{ padding: "12px 20px", fontWeight: "600" }}>Planta</th>
              <th style={{ padding: "12px 20px", fontWeight: "600" }}>Nivel de Riesgo</th>
              <th style={{ padding: '12px 20px', fontWeight: '600' }}>Riesgo</th>
              <th style={{ padding: '12px 20px', fontWeight: '600' }}>Riesgo de Negocio</th>
              <th style={{ padding: "12px 20px", fontWeight: "600" }}>Impacto Financiero</th>
            </tr>
          </thead>
          <tbody>
            {sortedData.map((item, index) => {
              const badgeStyle = getRiskBadgeColor(item.nivel_riesgo || '');
              const impacto = item.impacto_financiero != null ? `$${item.impacto_financiero.toLocaleString()}` : "N/D";
              return (
                <tr key={`${item.planta || 'planta'}-${index}`} style={{ borderBottom: "1px solid var(--border-soft)", background: index % 2 === 0 ? "white" : "var(--bg-surface-2)" }}>
                  <td style={{ padding: "14px 20px", fontWeight: "500", color: "var(--text-main)" }}>
                    {item.planta || "Sin Planta"}
                  </td>
                  <td style={{ padding: "14px 20px" }}>
                    <span style={{ 
                      background: badgeStyle.bg, 
                      color: badgeStyle.color, 
                      padding: "4px 10px", 
                      borderRadius: "12px", 
                      fontSize: "12px", 
                      fontWeight: "700" 
                    }}>
                      {item.nivel_riesgo || "N/A"}
                    </span>
                  </td>
                  <td style={{ padding: "14px 20px", color: "var(--text-main)" }}>{item.riesgo || "N/D"}</td>
                  <td style={{ padding: "14px 20px", color: "var(--text-main)" }}>{item.riesgo_de_negocio || "N/D"}</td>
                  <td style={{ padding: "14px 20px", color: "var(--text-main)", fontWeight: "500" }}>
                    {impacto}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        )}
      </div>
    </div>
  );
}


