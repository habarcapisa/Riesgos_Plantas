import os
import re

file_bubble = "frontend/src/components/n1/N1BubbleChart.tsx"
with open(file_bubble, "r", encoding="utf-8") as f:
    bubble_content = f.read()

target_pattern = r'<div style="display: flex; flex-direction: column; gap: 8px; margin-bottom: 12px; font-size: 11px;">.*?</div>\s*</div>\s*<div style="font-size: 11px; max-height: 200px;'

replacement_html = """<div style="font-size: 11px; color: #334155; margin-bottom: 12px; display: flex; flex-direction: column; gap: 8px;">
                <div>
                  <div style="font-size: 10px; font-weight: bold; color: #64748b; border-bottom: 1px dashed #cbd5e1; margin-bottom: 4px; padding-bottom: 2px;">ESTABLECIMIENTO</div>
                  <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
                    <div>Proy. Estratégicos: <b>${d.cantidad_proyectos_estrategicos || 0}</b></div>
                    <div>Casos Crisis: <b>${d.cantidad_casos_crisis || 0}</b></div>
                  </div>
                </div>
                
                <div>
                  <div style="font-size: 10px; font-weight: bold; color: #64748b; border-bottom: 1px dashed #cbd5e1; margin-bottom: 4px; padding-bottom: 2px;">PRODUCTO</div>
                  <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
                    <div>Riesgos MARA: <b>${d.cantidad_riesgos_mara || 0}</b></div>
                  </div>
                </div>

                <div>
                  <div style="font-size: 10px; font-weight: bold; color: #64748b; border-bottom: 1px dashed #cbd5e1; margin-bottom: 4px; padding-bottom: 2px;">REGULATORIO</div>
                  <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
                    <div>GMP Regulatorio: <b>${d.cantidad_gmp_regulatorio || 0}</b></div>
                    <div>Regulatorios: <b>${d.cantidad_regulatorio || 0}</b></div>
                  </div>
                </div>
              </div>

              <div style="font-size: 11px; max-height: 200px;"""

bubble_content = re.sub(target_pattern, replacement_html, bubble_content, flags=re.DOTALL)

with open(file_bubble, "w", encoding="utf-8") as f:
    f.write(bubble_content)
    
print("Tooltip design cleaned up")
