import React, { useState, useEffect } from "react";
import type { N1GeneralData } from "../../types/n1";
import { CostoCalidadPanel } from "./CostoCalidadPanel";

interface Props {
  plant: N1GeneralData | null;
}

interface SourceDetail {
  name: string;
  content: string;
  count: number;
}

interface SectionBlock {
  title: string;
  sources: SourceDetail[];
  totalCount: number;
}

export function N1PlantDetailPanel({ plant }: Props) {
  const [activeFilters, setActiveFilters] = useState<Record<string, string | null>>({});

  useEffect(() => {
    setActiveFilters({});
  }, [plant?.planta]);

  if (!plant) {
    return (
      <div style={{ background: "white", borderRadius: "12px", padding: "32px", textAlign: "center", color: "#64748b", border: "2px dashed #cbd5e1", marginTop: "24px" }}>
        <p style={{ margin: 0, fontSize: "15px", fontWeight: "500" }}>Haz clic en una de las plantas para ver la informacion detallada.</p>
      </div>
    );
  }

  const rawInfo = plant.informacion_general || "";
  const parts = rawInfo.split(/={5,}/);
  
  const subBlocks: Record<string, { content: string; count: number }> = {
    'Establecimiento': { content: '', count: 0 },
    'Proyectos Estratégicos': { content: '', count: 0 },
    'Casos Crisis': { content: '', count: 0 },
    'Producto': { content: '', count: 0 },
    'Riesgos MARA': { content: '', count: 0 },
    'GMP Regulatorio': { content: '', count: 0 },
    'Regulatorio': { content: '', count: 0 }
  };

  for (let i = 1; i < parts.length; i += 2) {
    const title = parts[i].trim();
    const content = parts[i + 1] ? parts[i + 1].trim() : "";
    if (!title) continue;

    const t = title.toLowerCase();
    
    let subCategory = '';
    if (t.includes('proyectos estrat')) subCategory = 'Proyectos Estratégicos';
    else if (t.includes('crisis')) subCategory = 'Casos Crisis';
    else if (t.includes('mara')) subCategory = 'Riesgos MARA';
    else if (t.includes('gmp regulatorio')) subCategory = 'GMP Regulatorio';
    else if (t.includes('regulatorio')) subCategory = 'Regulatorio';
    else if (t.includes('establecimiento')) subCategory = 'Establecimiento';
    else if (t.includes('producto')) subCategory = 'Producto';
    else subCategory = title; // fallback

    if (subBlocks[subCategory] === undefined) {
      subBlocks[subCategory] = { content: '', count: 0 };
    }
    
    let extractedCount = 0;
    const matches = content.match(/Total de registros:\s*(\d+)/gi);
    if (matches) {
      matches.forEach(m => {
        const num = parseInt(m.replace(/[^\d]/g, ''), 10);
        if (!isNaN(num)) extractedCount += num;
      });
    } else {
      const fallbackMatches = content.match(/\[\d+\]/g);
      if (fallbackMatches) {
        extractedCount = fallbackMatches.length;
      }
    }

    if (subBlocks[subCategory].content) {
      subBlocks[subCategory].content += "\n\n" + content;
    } else {
      subBlocks[subCategory].content = content;
    }
    subBlocks[subCategory].count += extractedCount;
  }

  const buildSection = (title: string, subCats: string[]): SectionBlock => {
    const sources: SourceDetail[] = [];
    let totalCount = 0;
    subCats.forEach(cat => {
      if (subBlocks[cat] && subBlocks[cat].content) {
        sources.push({
          name: cat,
          content: subBlocks[cat].content,
          count: subBlocks[cat].count
        });
        totalCount += subBlocks[cat].count;
      }
    });
    return { title, sources, totalCount };
  };

  const groupedBlocks: Record<string, SectionBlock> = {
    'ESTABLECIMIENTO': buildSection('ESTABLECIMIENTO', ['Establecimiento', 'Proyectos Estratégicos', 'Casos Crisis']),
    'PRODUCTO': buildSection('PRODUCTO', ['Producto', 'Riesgos MARA']),
    'REGULATORIO': buildSection('REGULATORIO', ['GMP Regulatorio', 'Regulatorio'])
  };

  const blocks: SectionBlock[] = [];
  const order = ['ESTABLECIMIENTO', 'PRODUCTO', 'REGULATORIO'];
  
  order.forEach(key => {
    if (groupedBlocks[key] !== undefined) {
      blocks.push(groupedBlocks[key]);
    }
  });

  Object.keys(groupedBlocks).forEach(key => {
    if (!order.includes(key)) {
      blocks.push(groupedBlocks[key]);
    }
  });

  const getHeaderColor = (_title?: string) => {
    return { bg: '#e0f2fe', text: '#1e40af', border: '#bae6fd' };
  };

  const handleFilterToggle = (sectionTitle: string, sourceName: string | null) => {
    setActiveFilters(prev => ({
      ...prev,
      [sectionTitle]: prev[sectionTitle] === sourceName ? null : sourceName
    }));
  };




  const renderFormattedText = (text: string) => {
    if (!text) return "Sin registros";
    
    let currentSubSection = "";

    return text.split('\n').map((line, i) => {
      const sectionMatch = line.match(/^---\s*\[(.*?)\]\s*---/);
      if (sectionMatch) {
        currentSubSection = sectionMatch[1].trim();
      }

      // Intentamos separar por el primer ':' que encontremos
      const match = line.match(/^([^:]+):(.*)$/);
      if (match && !line.startsWith('---') && !line.startsWith('[')) {
        const propName = match[1].trim();
        const propValue = match[2];
        
        let valueColor = "inherit";
        if (propName === 'Efecto' && currentSubSection === 'GMP Regulatorio') {
          const val = propValue.trim();
          if (val !== 'No se identifican riesgos' && val !== 'Sin riesgos') {
            valueColor = "#ef4444"; // Un color rojo agradable
          }
        }

        return (
          <React.Fragment key={i}>
            <strong>{match[1]}:</strong><span style={{ color: valueColor, fontWeight: valueColor !== 'inherit' ? 'bold' : 'normal' }}>{propValue}</span>
            <br />
          </React.Fragment>
        );
      }
      return (
        <React.Fragment key={i}>
          {line}
          <br />
        </React.Fragment>
      );
    });
  };

  return (
    <div style={{ background: "white", borderRadius: "12px", padding: "24px", boxShadow: "0 1px 3px rgba(0,0,0,0.1)", border: "1px solid #e2e8f0", marginTop: "24px" }}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "12px", marginBottom: "20px", borderBottom: "1px solid #e2e8f0", paddingBottom: "16px" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          <h2 style={{ margin: 0, fontSize: "18px", color: "#1e293b", display: "flex", alignItems: "center", gap: "8px", fontWeight: 700 }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: "#3b82f6" }}><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/></svg>
            Panel de Detalle: {plant.planta}
          </h2>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", alignItems: "center", fontSize: "12.5px" }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", color: "#334155", background: "#f8fafc", border: "1px solid #e2e8f0", padding: "4px 10px", borderRadius: "8px" }}>
              <span style={{ fontSize: "14px" }}>🏭</span>
              <span style={{ color: "#64748b", fontWeight: 600 }}>Director Planta:</span>
              <strong style={{ color: plant.director_planta && plant.director_planta !== "Sin especificar" ? "#0f172a" : "#94a3b8" }}>
                {plant.director_planta || "Sin especificar"}
              </strong>
            </div>
            <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", color: "#334155", background: "#f8fafc", border: "1px solid #e2e8f0", padding: "4px 10px", borderRadius: "8px" }}>
              <span style={{ fontSize: "14px" }}>🛡️</span>
              <span style={{ color: "#64748b", fontWeight: 600 }}>Director Calidad:</span>
              <strong style={{ color: plant.director_calidad && plant.director_calidad !== "Sin especificar" ? "#0f172a" : "#94a3b8" }}>
                {plant.director_calidad || "Sin especificar"}
              </strong>
            </div>
          </div>
        </div>

        <span style={{ background: "#f1f5f9", padding: "6px 14px", borderRadius: "16px", fontSize: "13px", fontWeight: 600, color: "#475569", border: "1px solid #e2e8f0" }}>
          Criticidad: {plant.criticidad_final}
        </span>
      </div>

      {blocks.length === 0 ? (
        <div style={{ padding: "20px", textAlign: "center", color: "#94a3b8", fontSize: "14px" }}>
          No se encontro informacion estructurada para esta planta.
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "24px", alignItems: "start" }}>
          {blocks.map((block, idx) => {
            const colors = getHeaderColor(block.title);
            const activeFilter = activeFilters[block.title] || null;

            let displayedContent = "";

            if (block.sources.length === 0) {
              displayedContent = "";
            } else if (activeFilter) {
              const filteredSrc = block.sources.find(s => s.name === activeFilter);
              if (filteredSrc) {
                displayedContent = `--- [ ${filteredSrc.name} ] ---\n${filteredSrc.content}`;
              }
            } else {
              displayedContent = block.sources
                .map(s => `--- [ ${s.name} ] ---\n${s.content}`)
                .join("\n\n");
            }

            return (
              <div key={idx} style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", overflow: "hidden", boxShadow: "0 1px 2px rgba(0,0,0,0.05)" }}>
                <div style={{ background: colors.bg, padding: "10px 16px", fontWeight: "bold", fontSize: "13px", color: colors.text, borderBottom: "1px solid " + colors.border, display: "flex", alignItems: "center" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                    {block.title}
                  </div>
                </div>

                {/* Sub-header with interactive Pills / Cards (Opción A) */}
                {block.sources.length > 0 && (
                  <div style={{
                    padding: "8px 12px",
                    background: "#ffffff",
                    borderBottom: "1px solid #e2e8f0",
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "6px",
                    alignItems: "center"
                  }}>
                    {block.sources.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleFilterToggle(block.title, null)}
                        style={{
                          background: activeFilter === null ? "#0284c7" : "#f8fafc",
                          color: activeFilter === null ? "#ffffff" : "#475569",
                          border: activeFilter === null ? "1px solid #0284c7" : "1px solid #cbd5e1",
                          borderRadius: "9999px",
                          padding: "3px 10px",
                          fontSize: "11px",
                          fontWeight: 700,
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "5px",
                          boxShadow: activeFilter === null ? "0 1px 2px rgba(2,132,199,0.3)" : "none",
                          transition: "all 0.15s ease"
                        }}
                      >
                        <span>Todos</span>
                        <span style={{
                          background: activeFilter === null ? "rgba(255,255,255,0.25)" : "#e2e8f0",
                          color: activeFilter === null ? "#ffffff" : "#334155",
                          padding: "1px 6px",
                          borderRadius: "9999px",
                          fontSize: "10.5px",
                          fontWeight: 800
                        }}>
                          {block.totalCount}
                        </span>
                      </button>
                    )}

                    {block.sources.map(src => {
                      const isSelected = activeFilter === src.name;
                      return (
                        <button
                          key={src.name}
                          type="button"
                          onClick={() => handleFilterToggle(block.title, isSelected ? null : src.name)}
                          style={{
                            background: isSelected ? "#0284c7" : "#f8fafc",
                            color: isSelected ? "#ffffff" : "#334155",
                            border: isSelected ? "1px solid #0284c7" : "1px solid #cbd5e1",
                            borderRadius: "9999px",
                            padding: "3px 10px",
                            fontSize: "11px",
                            fontWeight: 700,
                            cursor: "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "5px",
                            boxShadow: isSelected ? "0 1px 2px rgba(2,132,199,0.3)" : "0 1px 2px rgba(0,0,0,0.02)",
                            transition: "all 0.15s ease"
                          }}
                        >
                          <span>{src.name}</span>
                          <span style={{
                            background: isSelected ? "rgba(255,255,255,0.25)" : "#e2e8f0",
                            color: isSelected ? "#ffffff" : "#334155",
                            padding: "1px 6px",
                            borderRadius: "9999px",
                            fontSize: "10.5px",
                            fontWeight: 800
                          }}>
                            {src.count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="custom-scrollbar" style={{ padding: "16px", fontSize: "12px", color: "#334155", whiteSpace: "pre-wrap", maxHeight: "350px", overflowY: "auto", lineHeight: "1.6" }}>
                  {renderFormattedText(displayedContent)}
                </div>
              </div>
            );
          })}
        </div>
      )}
      <CostoCalidadPanel planta={plant.planta} />
    </div>
  );
}
