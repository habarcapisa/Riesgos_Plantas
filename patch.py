import os
import re

file_panel = "frontend/src/components/n1/N1PlantDetailPanel.tsx"
with open(file_panel, "r", encoding="utf-8") as f:
    panel_content = f.read()

# Fix encoding
panel_content = panel_content.replace("EstratǸgicos", "Estratégicos")
panel_content = panel_content.replace("Estrat\u01f8gicos", "Estratégicos")

# Replace subBlocks init
target_subBlocks = """  const subBlocks: Record<string, { content: string; count: number }> = {
    'Proyectos Estratégicos': { content: '', count: 0 },
    'Casos Crisis': { content: '', count: 0 },
    'Riesgos MARA': { content: '', count: 0 },
    'GMP Regulatorio': { content: '', count: 0 },
    'Regulatorio': { content: '', count: 0 }
  };"""

replacement_subBlocks = """  const subBlocks: Record<string, { content: string; count: number }> = {
    'Establecimiento': { content: '', count: 0 },
    'Proyectos Estratégicos': { content: '', count: 0 },
    'Casos Crisis': { content: '', count: 0 },
    'Producto': { content: '', count: 0 },
    'Riesgos MARA': { content: '', count: 0 },
    'GMP Regulatorio': { content: '', count: 0 },
    'Regulatorio': { content: '', count: 0 }
  };"""
panel_content = panel_content.replace(target_subBlocks, replacement_subBlocks)

# Replace t.includes mappings
target_mapping = """    let subCategory = '';
    if (t.includes('proyectos estrat')) subCategory = 'Proyectos Estratégicos';
    else if (t.includes('crisis')) subCategory = 'Casos Crisis';
    else if (t.includes('mara')) subCategory = 'Riesgos MARA';
    else if (t.includes('gmp regulatorio')) subCategory = 'GMP Regulatorio';
    else if (t.includes('regulatorio')) subCategory = 'Regulatorio';
    else subCategory = title; // fallback"""

replacement_mapping = """    let subCategory = '';
    if (t.includes('proyectos estrat')) subCategory = 'Proyectos Estratégicos';
    else if (t.includes('crisis')) subCategory = 'Casos Crisis';
    else if (t.includes('mara')) subCategory = 'Riesgos MARA';
    else if (t.includes('gmp regulatorio')) subCategory = 'GMP Regulatorio';
    else if (t.includes('regulatorio')) subCategory = 'Regulatorio';
    else if (t.includes('establecimiento')) subCategory = 'Establecimiento';
    else if (t.includes('producto')) subCategory = 'Producto';
    else subCategory = title; // fallback"""
panel_content = panel_content.replace(target_mapping, replacement_mapping)


target_grouped = """  const groupedBlocks: Record<string, { content: string; count: number }> = {
    'ESTABLECIMIENTO': buildSection(['Proyectos Estratégicos', 'Casos Crisis']),
    'PRODUCTO': buildSection(['Riesgos MARA']),
    'REGULATORIO': buildSection(['GMP Regulatorio', 'Regulatorio'])
  };"""

replacement_grouped = """  const groupedBlocks: Record<string, { content: string; count: number }> = {
    'ESTABLECIMIENTO': buildSection(['Establecimiento', 'Proyectos Estratégicos', 'Casos Crisis']),
    'PRODUCTO': buildSection(['Producto', 'Riesgos MARA']),
    'REGULATORIO': buildSection(['GMP Regulatorio', 'Regulatorio'])
  };"""
panel_content = panel_content.replace(target_grouped, replacement_grouped)

with open(file_panel, "w", encoding="utf-8") as f:
    f.write(panel_content)
    
file_bubble = "frontend/src/components/n1/N1BubbleChart.tsx"
with open(file_bubble, "r", encoding="utf-8") as f:
    bubble_content = f.read()

# Fix tooltip format
target_tooltip = """              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 12px; font-size: 12px;">
                <div><b>Ponderación Riesgo (Y):</b> ${d.riesgo}%</div>
                <div><b>Total Frentes (X):</b> ${total}</div>
                <div><b>Casos Crisis:</b> ${d.cantidad_casos_crisis || 0}</div>
                <div><b>Regulatorios:</b> ${d.cantidad_regulatorio || 0}</div>
                <div><b>Proy. Estratégicos:</b> ${d.cantidad_proyectos_estrategicos || 0}</div>
                <div><b>Riesgos MARA:</b> ${d.cantidad_riesgos_mara || 0}</div>
              </div>"""

replacement_tooltip = """              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 12px; font-size: 12px;">
                <div><b>Ponderación Riesgo (Y):</b> ${d.riesgo}%</div>
                <div><b>Total Frentes (X):</b> ${total}</div>
                <div><b>Casos Crisis:</b> ${d.cantidad_casos_crisis || 0}</div>
                <div><b>Proy. Estratégicos:</b> ${d.cantidad_proyectos_estrategicos || 0}</div>
                <div><b>GMP Regulatorio:</b> ${d.cantidad_gmp_regulatorio || 0}</div>
                <div><b>Regulatorios:</b> ${d.cantidad_regulatorio || 0}</div>
                <div><b>Riesgos MARA:</b> ${d.cantidad_riesgos_mara || 0}</div>
              </div>"""
bubble_content = bubble_content.replace(target_tooltip, replacement_tooltip)

with open(file_bubble, "w", encoding="utf-8") as f:
    f.write(bubble_content)
    
print("Patch applied")
