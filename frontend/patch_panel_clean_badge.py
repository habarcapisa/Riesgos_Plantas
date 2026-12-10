import sys

file_path = r'c:\Users\habarca\OneDrive - LABORATORIOS PISA S.A. DE C.V\Escritorio\IR\matriz-riesgos-plantas\matriz-riesgos-plantas 1\matriz-riesgos-plantas\frontend\src\components\n1\N1PlantDetailPanel.tsx'

clean_content = '''import React from "react";
import type { N1GeneralData } from "../../types/n1";

interface Props {
  plant: N1GeneralData | null;
}

export function N1PlantDetailPanel({ plant }: Props) {
  if (!plant) {
    return (
      <div style={{ background: "white", borderRadius: "12px", padding: "32px", textAlign: "center", color: "#64748b", border: "2px dashed #cbd5e1", marginTop: "24px" }}>
        <p style={{ margin: 0, fontSize: "15px", fontWeight: "500" }}>Haz clic en una burbuja de la grafica para ver la informacion detallada de la planta.</p>
      </div>
    );
  }

  const rawInfo = plant.informacion_general || "";
  const parts = rawInfo.split(/={5,}/);
  
  const groupedBlocks: Record<string, { content: string; count: number }> = {
    'ESTABLECIMIENTO': { content: '', count: 0 },
    'PRODUCTO': { content: '', count: 0 },
    'REGULATORIO': { content: '', count: 0 }
  };

  for (let i = 1; i < parts.length; i += 2) {
    const title = parts[i].trim();
    const content = parts[i + 1] ? parts[i + 1].trim() : "";
    if (!title) continue;

    const t = title.toLowerCase();
    
    let category = '';
    if (t.includes('establecimiento')) {
      category = 'ESTABLECIMIENTO';
    } else if (t.includes('producto') || t.includes('mara')) {
      category = 'PRODUCTO';
    } else if (t.includes('regulatorio')) {
      category = 'REGULATORIO';
    } else {
      category = title.toUpperCase();
    }

    if (groupedBlocks[category] === undefined) {
      groupedBlocks[category] = { content: '', count: 0 };
    }
    
    // Attempt to extract count from "Total de registros: X"
    let extractedCount = 0;
    const matches = content.match(/Total de registros:\s*(\d+)/gi);
    if (matches) {
      matches.forEach(m => {
        const num = parseInt(m.replace(/[^\d]/g, ''), 10);
        if (!isNaN(num)) extractedCount += num;
      });
    } else {
      // Fallback: count occurrences of "[X]"
      const fallbackMatches = content.match(/\[\d+\]/g);
      if (fallbackMatches) {
        extractedCount = fallbackMatches.length;
      }
    }

    const isMerged = category === 'PRODUCTO' && !t.includes('producto');
    let finalContent = content;
    
    if (isMerged && content) {
      finalContent = "--- [ " + title + " ] ---\\n" + content;
    }

    if (groupedBlocks[category].content) {
      groupedBlocks[category].content += "\\n\\n" + finalContent;
    } else {
      groupedBlocks[category].content = finalContent;
    }
    groupedBlocks[category].count += extractedCount;
  }

  const blocks: { title: string; content: string; count: number }[] = [];
  const order = ['ESTABLECIMIENTO', 'PRODUCTO', 'REGULATORIO'];
  
  order.forEach(key => {
    if (groupedBlocks[key] !== undefined && groupedBlocks[key].content !== '') {
      blocks.push({ title: key, content: groupedBlocks[key].content, count: groupedBlocks[key].count });
    } else if (groupedBlocks[key].content === '') {
       blocks.push({ title: key, content: '', count: 0 });
    }
  });

  Object.keys(groupedBlocks).forEach(key => {
    if (!order.includes(key) && groupedBlocks[key].content !== '') {
      blocks.push({ title: key, content: groupedBlocks[key].content, count: groupedBlocks[key].count });
    }
  });

  const getHeaderColor = (title: string) => {
    const t = title.toLowerCase();
    if (t.includes('establecimiento')) return { bg: '#e0f2fe', text: '#1e40af', border: '#bae6fd' };
    if (t.includes('producto') || t.includes('mara')) return { bg: '#fef08a', text: '#9a3412', border: '#fde047' };
    if (t.includes('regulatorio')) return { bg: '#fce7f3', text: '#9d174d', border: '#fbcfe8' };
    if (t.includes('crisis')) return { bg: '#fee2e2', text: '#991b1b', border: '#fecaca' };
    return { bg: '#f1f5f9', text: '#334155', border: '#e2e8f0' };
  };

  return (
    <div style={{ background: "white", borderRadius: "12px", padding: "24px", boxShadow: "0 1px 3px rgba(0,0,0,0.1)", border: "1px solid #e2e8f0", marginTop: "24px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "20px", borderBottom: "1px solid #e2e8f0", paddingBottom: "16px" }}>
        <h2 style={{ margin: 0, fontSize: "18px", color: "#1e293b", display: "flex", alignItems: "center", gap: "8px", fontWeight: 700 }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: "#3b82f6" }}><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/></svg>
          Panel de Detalle: {plant.planta}
        </h2>
        <span style={{ background: "#f1f5f9", padding: "6px 12px", borderRadius: "16px", fontSize: "13px", fontWeight: 600, color: "#475569", border: "1px solid #e2e8f0" }}>
          Nivel Critico: {plant.criticidad_final}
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
            return (
              <div key={idx} style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", overflow: "hidden", boxShadow: "0 1px 2px rgba(0,0,0,0.05)" }}>
                <div style={{ background: colors.bg, padding: "10px 16px", fontWeight: "bold", fontSize: "13px", color: colors.text, borderBottom: "1px solid " + colors.border, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                    {block.title}
                  </div>
                  <div style={{ background: "rgba(255,255,255,0.7)", padding: "2px 8px", borderRadius: "12px", fontSize: "12px", fontWeight: "800", color: colors.text, boxShadow: "0 1px 2px rgba(0,0,0,0.05)", border: "1px solid rgba(0,0,0,0.05)" }}>
                    {block.count}
                  </div>
                </div>
                <div className="custom-scrollbar" style={{ padding: "16px", fontSize: "12px", color: "#334155", whiteSpace: "pre-wrap", maxHeight: "350px", overflowY: "auto", lineHeight: "1.6" }}>
                  {block.content || "Sin registros"}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
'''

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(clean_content)
print('Done!')
