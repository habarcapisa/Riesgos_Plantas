import os
import re

file_bubble = "frontend/src/components/n1/N1BubbleChart.tsx"
with open(file_bubble, "r", encoding="utf-8") as f:
    bubble_content = f.read()

# Using regex to replace the tooltip div safely without dealing with exact encoding matches
pattern = r'(<div><b>Total Frentes \(X\):</b> \$\{total\}</div>\s*<div><b>Casos Crisis:</b> \$\{d\.cantidad_casos_crisis \|\| 0\}</div>\s*<div><b>Regulatorios:</b> \$\{d\.cantidad_regulatorio \|\| 0\}</div>\s*<div><b>Proy\. Estrat[^<]+:</b> \$\{d\.cantidad_proyectos_estrategicos \|\| 0\}</div>\s*<div><b>Riesgos MARA:</b> \$\{d\.cantidad_riesgos_mara \|\| 0\}</div>)'

replacement = r'''<div><b>Total Frentes (X):</b> ${total}</div>
                <div><b>Casos Crisis:</b> ${d.cantidad_casos_crisis || 0}</div>
                <div><b>Proy. Estratégicos:</b> ${d.cantidad_proyectos_estrategicos || 0}</div>
                <div><b>GMP Regulatorio:</b> ${d.cantidad_gmp_regulatorio || 0}</div>
                <div><b>Regulatorios:</b> ${d.cantidad_regulatorio || 0}</div>
                <div><b>Riesgos MARA:</b> ${d.cantidad_riesgos_mara || 0}</div>'''

bubble_content = re.sub(pattern, replacement, bubble_content)

# Fix any stray EstratǸgicos in Panel
file_panel = "frontend/src/components/n1/N1PlantDetailPanel.tsx"
with open(file_panel, "r", encoding="utf-8") as f:
    panel_content = f.read()

panel_content = panel_content.replace("EstratǸgicos", "Estratégicos")
with open(file_panel, "w", encoding="utf-8") as f:
    f.write(panel_content)

with open(file_bubble, "w", encoding="utf-8") as f:
    f.write(bubble_content)
    
print("Regex patch applied")
