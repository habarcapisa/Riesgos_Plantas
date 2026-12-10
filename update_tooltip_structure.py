import os
import re

file_bubble = "frontend/src/components/n1/N1BubbleChart.tsx"
with open(file_bubble, "r", encoding="utf-8") as f:
    bubble_content = f.read()

# Replace the tooltip HTML directly
target_tooltip_html = """          return `
            <div style="max-width: 400px; white-space: normal;">
              <div style="font-weight: bold; font-size: 14px; margin-bottom: 8px; border-bottom: 1px solid #ccc; padding-bottom: 4px;">
                ${d.planta} <span style="font-weight: normal; color: #666; font-size: 12px;">(${d.criticidad_final})</span>
              </div>
              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 12px; font-size: 12px;">
                <div><b>Ponderación Riesgo (Y):</b> ${d.riesgo}%</div>
                <div><b>Riesgos Abiertos (X):</b> ${total}</div>
                <div><b>Casos Crisis:</b> ${d.cantidad_casos_crisis || 0}</div>
                <div><b>Proy. Estratégicos:</b> ${d.cantidad_proyectos_estrategicos || 0}</div>
                <div><b>GMP Regulatorio:</b> ${d.cantidad_gmp_regulatorio || 0}</div>
                <div><b>Regulatorios:</b> ${d.cantidad_regulatorio || 0}</div>
                <div><b>Riesgos MARA:</b> ${d.cantidad_riesgos_mara || 0}</div>
              </div>
              <div style="font-size: 11px; max-height: 250px; overflow-y: auto; background: #f8fafc; padding: 8px; border-radius: 4px;">
                ${infoGeneral}
              </div>
            </div>
          `;"""

replacement_tooltip_html = """          return `
            <div style="max-width: 400px; white-space: normal;">
              <div style="font-weight: bold; font-size: 14px; margin-bottom: 8px; border-bottom: 1px solid #ccc; padding-bottom: 4px;">
                ${d.planta} <span style="font-weight: normal; color: #666; font-size: 12px;">(${d.criticidad_final})</span>
              </div>
              
              <div style="display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 12px; padding-bottom: 8px; border-bottom: 1px solid #eee;">
                <div><b>Ponderación Riesgo (Y):</b> ${d.riesgo}%</div>
                <div><b>Riesgos Abiertos (X):</b> ${total}</div>
              </div>

              <div style="display: flex; flex-direction: column; gap: 8px; margin-bottom: 12px; font-size: 11px;">
                <div style="background: #f1f5f9; padding: 6px; border-radius: 4px; border-left: 3px solid #3b82f6;">
                  <div style="font-weight: 700; color: #1e40af; margin-bottom: 4px;">ESTABLECIMIENTO</div>
                  <div style="display: flex; justify-content: space-between; margin-bottom: 2px;">
                    <span>Proy. Estratégicos:</span> <b>${d.cantidad_proyectos_estrategicos || 0}</b>
                  </div>
                  <div style="display: flex; justify-content: space-between;">
                    <span>Casos Crisis:</span> <b>${d.cantidad_casos_crisis || 0}</b>
                  </div>
                </div>

                <div style="background: #fefce8; padding: 6px; border-radius: 4px; border-left: 3px solid #eab308;">
                  <div style="font-weight: 700; color: #9a3412; margin-bottom: 4px;">PRODUCTO</div>
                  <div style="display: flex; justify-content: space-between;">
                    <span>Riesgos MARA:</span> <b>${d.cantidad_riesgos_mara || 0}</b>
                  </div>
                </div>

                <div style="background: #fdf2f8; padding: 6px; border-radius: 4px; border-left: 3px solid #ec4899;">
                  <div style="font-weight: 700; color: #9d174d; margin-bottom: 4px;">REGULATORIO</div>
                  <div style="display: flex; justify-content: space-between; margin-bottom: 2px;">
                    <span>GMP Regulatorio:</span> <b>${d.cantidad_gmp_regulatorio || 0}</b>
                  </div>
                  <div style="display: flex; justify-content: space-between;">
                    <span>Regulatorio:</span> <b>${d.cantidad_regulatorio || 0}</b>
                  </div>
                </div>
              </div>

              <div style="font-size: 11px; max-height: 200px; overflow-y: auto; background: #f8fafc; padding: 8px; border-radius: 4px; border: 1px solid #e2e8f0;">
                ${infoGeneral}
              </div>
            </div>
          `;"""

if target_tooltip_html in bubble_content:
    bubble_content = bubble_content.replace(target_tooltip_html, replacement_tooltip_html)
else:
    # Use regex if exact match fails due to indentation
    pattern = r'return `\s*<div style="max-width: 400px; white-space: normal;">.*?</div>\s*</div>\s*`;'
    bubble_content = re.sub(pattern, replacement_tooltip_html.strip(), bubble_content, flags=re.DOTALL)


with open(file_bubble, "w", encoding="utf-8") as f:
    f.write(bubble_content)
    
print("Tooltip restructured")
