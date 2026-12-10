import React, { useEffect, useState } from 'react';
import { getCostoCalidad } from '../../api/risks';

interface Props {
  planta: string;
}

interface CncKpiItem {
  planta: string;
  cnc_real: string;
  cnc_proy: string;
  alerta_75: string;
  limite_menos_10: string;
  margen?: string;
  estatus: string;
  pct_participacion: string;
  cnc_real_num?: number;
  cnc_proy_num?: number;
  alerta_75_num?: number;
  limite_menos_10_num?: number;
  margen_num?: number;
}

export function CostoCalidadPanel({ planta }: Props) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showAllPlants, setShowAllPlants] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [infoButtonRect, setInfoButtonRect] = useState<{ top: number; left: number; right: number; bottom: number } | null>(null);

  useEffect(() => {
    setLoading(true);
    getCostoCalidad(planta)
      .then(res => {
        setData(res);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, [planta]);

  if (loading) {
    return (
      <div style={{ marginTop: '24px', borderTop: '2px dashed #e2e8f0', paddingTop: '20px', textAlign: 'center', color: '#64748b', fontSize: '13px' }}>
        Cargando indicadores de Costo de No Calidad...
      </div>
    );
  }

  if (!data) return null;

  const selectedKpi: CncKpiItem | null = data.selected_kpi || null;
  const allKpis: CncKpiItem[] = data.costo_no_calidad_kpis || [];

  const displayedKpis: CncKpiItem[] = showAllPlants 
    ? allKpis 
    : (selectedKpi ? [selectedKpi] : []);

  const renderEstatusBadge = (estatus: string) => {
    const s = (estatus || '').toLowerCase();
    if (s.includes('desv')) {
      return (
        <span style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          background: '#fef2f2',
          border: '1px solid #fecaca',
          color: '#dc2626',
          padding: '3px 10px',
          borderRadius: '9999px',
          fontSize: '12px',
          fontWeight: 700,
          lineHeight: 1
        }}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"/>
            <path d="m15 9-6 6"/>
            <path d="m9 9 6 6"/>
          </svg>
          Desv.
        </span>
      );
    }
    if (s.includes('alert')) {
      return (
        <span style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          background: '#fffbeb',
          border: '1px solid #fde68a',
          color: '#d97706',
          padding: '3px 10px',
          borderRadius: '9999px',
          fontSize: '12px',
          fontWeight: 700,
          lineHeight: 1
        }}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/>
            <line x1="12" y1="9" x2="12" y2="13"/>
            <line x1="12" y1="17" x2="12.01" y2="17"/>
          </svg>
          Alerta
        </span>
      );
    }
    return (
      <span style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        background: '#f0fdf4',
        border: '1px solid #bbf7d0',
        color: '#16a34a',
        padding: '3px 10px',
        borderRadius: '9999px',
        fontSize: '12px',
        fontWeight: 700,
        lineHeight: 1
      }}>
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="20 6 9 17 4 12"/>
        </svg>
        Cumple
      </span>
    );
  };

  const renderMargen = (item: CncKpiItem) => {
    const num = item.margen_num !== undefined 
      ? item.margen_num 
      : ((item.limite_menos_10_num || 0) - (item.cnc_real_num || 0));
    
    const isNegative = num < -0.01;
    const isPositive = num > 0.01;
    
    const color = isNegative ? '#dc2626' : (isPositive ? '#16a34a' : '#64748b');
    const bg = isNegative ? '#fef2f2' : (isPositive ? '#f0fdf4' : '#f8fafc');
    const border = isNegative ? '#fecaca' : (isPositive ? '#bbf7d0' : '#e2e8f0');

    let text = item.margen;
    if (!text) {
      const sign = num > 0 ? '+' : (num < 0 ? '-' : '');
      const absVal = Math.abs(num);
      if (absVal >= 1000000) {
        text = `${sign}$${(absVal / 1000000).toFixed(2)}M`;
      } else if (absVal >= 1000) {
        text = `${sign}$${(absVal / 1000).toFixed(1)}k`;
      } else {
        text = `${sign}$${absVal.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
      }
    }

    return (
      <span style={{
        display: 'inline-block',
        fontWeight: 800,
        color: color,
        padding: '2px 8px',
        borderRadius: '6px',
        background: bg,
        border: `1px solid ${border}`,
        fontSize: '12px',
        letterSpacing: '0.01em',
        whiteSpace: 'nowrap'
      }}>
        {text}
      </span>
    );
  };

  return (
    <div style={{ marginTop: '24px', borderTop: '2px dashed #e2e8f0', paddingTop: '24px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <h3 style={{ margin: 0, fontSize: '15px', color: '#1e293b', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700 }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: '#10b981' }}>
              <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
            </svg>
            COSTO DE NO CALIDAD
          </h3>

          <div style={{ display: 'inline-flex', alignItems: 'center' }}>
            <button
              type="button"
              onMouseEnter={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                setInfoButtonRect({ top: rect.top, left: rect.left, right: rect.right, bottom: rect.bottom });
                setShowInfo(true);
              }}
              onMouseLeave={() => setShowInfo(false)}
              onClick={(e) => {
                e.stopPropagation();
                const rect = e.currentTarget.getBoundingClientRect();
                setInfoButtonRect({ top: rect.top, left: rect.left, right: rect.right, bottom: rect.bottom });
                setShowInfo(!showInfo);
              }}
              aria-label="Información de columnas"
              style={{
                background: showInfo ? '#e0f2fe' : '#f1f5f9',
                border: '1px solid ' + (showInfo ? '#bae6fd' : '#cbd5e1'),
                color: showInfo ? '#0284c7' : '#64748b',
                width: '22px',
                height: '22px',
                borderRadius: '50%',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                padding: 0,
                fontSize: '12px',
                fontWeight: 700,
                transition: 'all 0.15s ease',
                boxShadow: '0 1px 2px rgba(0,0,0,0.04)'
              }}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"/>
                <line x1="12" y1="16" x2="12" y2="12"/>
                <line x1="12" y1="8" x2="12.01" y2="8"/>
              </svg>
            </button>

            {showInfo && infoButtonRect && (() => {
              const popWidth = 460;
              const popHeight = 250;
              const spaceBelow = window.innerHeight - infoButtonRect.bottom;
              const spaceAbove = infoButtonRect.top;
              const fitsBelow = spaceBelow >= 200 || spaceBelow >= spaceAbove;

              const topPos = fitsBelow
                ? Math.min(infoButtonRect.bottom + 6, window.innerHeight - Math.min(popHeight, window.innerHeight - 30))
                : Math.max(10, infoButtonRect.top - popHeight - 6);

              const leftPos = Math.max(12, Math.min(infoButtonRect.left - 10, window.innerWidth - popWidth - 16));

              return (
                <div 
                  onMouseEnter={() => setShowInfo(true)}
                  onMouseLeave={() => setShowInfo(false)}
                  className="custom-scrollbar"
                  style={{
                    position: 'fixed',
                    top: `${Math.max(10, topPos)}px`,
                    left: `${leftPos}px`,
                    width: `${popWidth}px`,
                    maxWidth: 'calc(100vw - 24px)',
                    maxHeight: 'min(360px, calc(100vh - 24px))',
                    overflowY: 'auto',
                    background: '#ffffff',
                    border: '1px solid #cbd5e1',
                    borderRadius: '10px',
                    boxShadow: '0 20px 25px -5px rgba(0,0,0,0.15), 0 8px 10px -6px rgba(0,0,0,0.1)',
                    padding: '12px 14px',
                    zIndex: 99999,
                    fontSize: '11.5px',
                    lineHeight: '1.4',
                    color: '#334155',
                    pointerEvents: 'auto'
                  }}
                >
                  <div style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: '6px', 
                    fontWeight: 800, 
                    color: '#0f172a', 
                    borderBottom: '1px solid #f1f5f9', 
                    paddingBottom: '6px', 
                    marginBottom: '8px',
                    fontSize: '12.5px'
                  }}>
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10"/>
                      <line x1="12" y1="16" x2="12" y2="12"/>
                      <line x1="12" y1="8" x2="12.01" y2="8"/>
                    </svg>
                    Significado de Columnas
                  </div>

                  <div style={{ 
                    display: 'grid', 
                    gridTemplateColumns: 'auto 1fr', 
                    columnGap: '10px', 
                    rowGap: '6px', 
                    alignItems: 'baseline' 
                  }}>
                    <span style={{ fontWeight: 800, color: '#0f172a', background: '#f1f5f9', padding: '1px 6px', borderRadius: '4px', fontSize: '10.5px', whiteSpace: 'nowrap' }}>
                      PLANTA:
                    </span>
                    <span>Nombre de la planta o unidad productiva.</span>

                    <span style={{ fontWeight: 800, color: '#0f172a', background: '#f1f5f9', padding: '1px 6px', borderRadius: '4px', fontSize: '10.5px', whiteSpace: 'nowrap' }}>
                      CNC REAL:
                    </span>
                    <span>Costo de No Calidad real acumulado.</span>

                    <span style={{ fontWeight: 800, color: '#0f172a', background: '#f1f5f9', padding: '1px 6px', borderRadius: '4px', fontSize: '10.5px', whiteSpace: 'nowrap' }}>
                      LÍMITE (-10%):
                    </span>
                    <span>Límite presupuestal de referencia (gasto del año anterior menos una reducción del 10%).</span>

                    <span style={{ fontWeight: 800, color: '#0f172a', background: '#f1f5f9', padding: '1px 6px', borderRadius: '4px', fontSize: '10.5px', whiteSpace: 'nowrap' }}>
                      MARGEN:
                    </span>
                    <span>Diferencia disponible (<code>Límite - CNC Real</code>). En verde (<code>+</code>) si hay margen; en rojo (<code>-</code>) si se superó.</span>

                    <span style={{ fontWeight: 800, color: '#0f172a', background: '#f1f5f9', padding: '1px 6px', borderRadius: '4px', fontSize: '10.5px', whiteSpace: 'nowrap' }}>
                      ESTATUS:
                    </span>
                    <span>Cumple (dentro del límite), Alerta (al 75% o más) o Desv. (superó el límite).</span>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>

        {allKpis.length > 1 && (
          <button
            type="button"
            onClick={() => setShowAllPlants(!showAllPlants)}
            style={{
              background: showAllPlants ? '#e2e8f0' : '#f8fafc',
              border: '1px solid #cbd5e1',
              borderRadius: '6px',
              padding: '5px 12px',
              fontSize: '12px',
              color: '#334155',
              cursor: 'pointer',
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
              transition: 'all 0.15s ease'
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: '#64748b' }}>
              <line x1="8" y1="6" x2="21" y2="6"/>
              <line x1="8" y1="12" x2="21" y2="12"/>
              <line x1="8" y1="18" x2="21" y2="18"/>
              <line x1="3" y1="6" x2="3.01" y2="6"/>
              <line x1="3" y1="12" x2="3.01" y2="12"/>
              <line x1="3" y1="18" x2="3.01" y2="18"/>
            </svg>
            {showAllPlants 
              ? (selectedKpi ? 'Ver solo esta planta' : 'Ocultar comparativo') 
              : `Ver todas las plantas (${allKpis.length})`}
          </button>
        )}
      </div>

      <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
        {!selectedKpi && displayedKpis.length === 0 ? (
          <div style={{ 
            textAlign: 'center', 
            color: '#64748b', 
            padding: '24px 16px', 
            fontSize: '13px', 
            background: 'white', 
            borderRadius: '8px', 
            border: '1px solid #e2e8f0' 
          }}>
            Sin registros de Costo de No Calidad
          </div>
        ) : (
          <div style={{ overflowX: 'auto', background: 'white', borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 1px 2px rgba(0,0,0,0.03)' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '12.5px' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#64748b', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  <th style={{ padding: '10px 14px', fontWeight: 700 }}>PLANTA</th>
                  <th style={{ padding: '10px 14px', textAlign: 'right', fontWeight: 700 }}>CNC REAL</th>
                  <th style={{ padding: '10px 14px', textAlign: 'right', fontWeight: 700 }}>LÍMITE (-10%)</th>
                  <th style={{ padding: '10px 14px', textAlign: 'right', fontWeight: 700 }}>MARGEN</th>
                  <th style={{ padding: '10px 14px', textAlign: 'center', fontWeight: 700 }}>ESTATUS</th>
                </tr>
              </thead>
              <tbody>
                {displayedKpis.map((item, idx) => {
                  const isSelected = selectedKpi && item.planta === selectedKpi.planta;
                  return (
                    <tr 
                      key={idx} 
                      style={{ 
                        borderBottom: idx < displayedKpis.length - 1 ? '1px solid #f1f5f9' : 'none',
                        background: isSelected && showAllPlants ? '#f0f9ff' : 'transparent',
                        transition: 'background 0.15s ease'
                      }}
                    >
                      <td style={{ padding: '12px 14px', fontWeight: 800, color: '#0f172a', whiteSpace: 'nowrap' }}>
                        {item.planta}
                      </td>
                      <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap' }}>
                        {item.cnc_real || '$0'}
                      </td>
                      <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 700, color: '#e11d48', whiteSpace: 'nowrap' }}>
                        {item.limite_menos_10 || '$0'}
                      </td>
                      <td style={{ padding: '12px 14px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                        {renderMargen(item)}
                      </td>
                      <td style={{ padding: '12px 14px', textAlign: 'center', whiteSpace: 'nowrap' }}>
                        {renderEstatusBadge(item.estatus)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div style={{ marginTop: '14px', display: 'flex', justifyContent: 'flex-end', alignItems: 'center' }}>
          <a
            href="https://costo-calidad-no-calidad-global.careapp.app/"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '12px',
              color: '#2563eb',
              textDecoration: 'none',
              fontWeight: 600,
              padding: '6px 12px',
              borderRadius: '6px',
              background: '#eff6ff',
              border: '1px solid #bfdbfe',
              boxShadow: '0 1px 2px rgba(37, 99, 235, 0.05)',
              transition: 'all 0.15s ease'
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.background = '#dbeafe';
              e.currentTarget.style.color = '#1d4ed8';
              e.currentTarget.style.borderColor = '#93c5fd';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.background = '#eff6ff';
              e.currentTarget.style.color = '#2563eb';
              e.currentTarget.style.borderColor = '#bfdbfe';
            }}
          >
            <span>Ver más detalles en Monitor de Costos de Calidad</span>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
              <polyline points="15 3 21 3 21 9"/>
              <line x1="10" y1="14" x2="21" y2="3"/>
            </svg>
          </a>
        </div>
      </div>
    </div>
  );
}
