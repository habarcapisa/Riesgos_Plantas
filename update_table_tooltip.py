import os
import re

file_table = "frontend/src/components/n1/N1RankingTable.tsx"
with open(file_table, "r", encoding="utf-8") as f:
    content = f.read()

# Replace React import to include useState
content = content.replace('import React from "react";', 'import React, { useState } from "react";')

# Inject state inside N1RankingTable
target_init = r'export function N1RankingTable\(\{ data, onRowClick \}: Props\) \{'
replacement_init = r'''export function N1RankingTable({ data, onRowClick }: Props) {
  const [hoveredPlant, setHoveredPlant] = useState<N1GeneralData | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });'''
content = re.sub(target_init, replacement_init, content)

# Inject mouse handlers on row
target_row = r'''                      onMouseEnter=\{\(e\) => \{
                        if \(onRowClick\) e\.currentTarget\.style\.backgroundColor = "#f8fafc";
                      \}\}
                      onMouseLeave=\{\(e\) => \{
                        if \(onRowClick\) e\.currentTarget\.style\.backgroundColor = "transparent";
                      \}\}'''

replacement_row = r'''                      onMouseEnter={(e) => {
                        if (onRowClick) e.currentTarget.style.backgroundColor = "#f8fafc";
                        setHoveredPlant(item);
                      }}
                      onMouseMove={(e) => {
                        setMousePos({ x: e.clientX, y: e.clientY });
                      }}
                      onMouseLeave={(e) => {
                        if (onRowClick) e.currentTarget.style.backgroundColor = "transparent";
                        setHoveredPlant(null);
                      }}'''
content = re.sub(target_row, replacement_row, content)

# Inject tooltip markup at the end before </>, after </div>
tooltip_markup = r'''      {hoveredPlant && (
        <div style={{
          position: 'fixed',
          top: mousePos.y + 15,
          left: mousePos.x + 15,
          backgroundColor: 'white',
          padding: '12px',
          borderRadius: '8px',
          boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
          zIndex: 9999,
          border: '1px solid #e2e8f0',
          pointerEvents: 'none',
          minWidth: '280px'
        }}>
          {(() => {
            const d = hoveredPlant;
            const total = (d.cantidad_casos_crisis || 0) + (d.cantidad_regulatorio || 0) + (d.cantidad_proyectos_estrategicos || 0) + (d.cantidad_riesgos_mara || 0) + (d.cantidad_gmp_regulatorio || 0);
            return (
              <>
                <div style={{ fontWeight: 'bold', fontSize: '14px', marginBottom: '8px', borderBottom: '1px solid #ccc', paddingBottom: '4px' }}>
                  {d.planta} <span style={{ fontWeight: 'normal', color: '#666', fontSize: '12px' }}>({d.criticidad_final})</span>
                </div>
                
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '12px', paddingBottom: '8px', borderBottom: '1px solid #eee' }}>
                  <div><b>Ponderación Riesgo (Y):</b> {d.riesgo}%</div>
                  <div><b>Riesgos Abiertos (X):</b> {total}</div>
                </div>
  
                <div style={{ fontSize: '11px', color: '#334155', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div>
                    <div style={{ fontSize: '10px', fontWeight: 'bold', color: '#64748b', borderBottom: '1px dashed #cbd5e1', marginBottom: '4px', paddingBottom: '2px' }}>ESTABLECIMIENTO</div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                      <div>Proy. Estratégicos: {d.cantidad_proyectos_estrategicos || 0}</div>
                      <div>Casos Crisis: {d.cantidad_casos_crisis || 0}</div>
                    </div>
                  </div>
                  
                  <div>
                    <div style={{ fontSize: '10px', fontWeight: 'bold', color: '#64748b', borderBottom: '1px dashed #cbd5e1', marginBottom: '4px', paddingBottom: '2px' }}>PRODUCTO</div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                      <div>Riesgos MARA: {d.cantidad_riesgos_mara || 0}</div>
                    </div>
                  </div>
  
                  <div>
                    <div style={{ fontSize: '10px', fontWeight: 'bold', color: '#64748b', borderBottom: '1px dashed #cbd5e1', marginBottom: '4px', paddingBottom: '2px' }}>REGULATORIO</div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                      <div>GMP Regulatorio: {d.cantidad_gmp_regulatorio || 0}</div>
                      <div>Regulatorios: {d.cantidad_regulatorio || 0}</div>
                    </div>
                  </div>
                </div>
              </>
            );
          })()}
        </div>
      )}
    </>
  );'''

target_end = r'    </>\s*\);\s*\}'
content = re.sub(target_end, tooltip_markup + '\n}', content)

with open(file_table, "w", encoding="utf-8") as f:
    f.write(content)

print("Tooltip added to table successfully.")
