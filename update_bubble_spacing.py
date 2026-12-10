import os
import re

file_bubble = "frontend/src/components/n1/N1BubbleChart.tsx"
with open(file_bubble, "r", encoding="utf-8") as f:
    content = f.read()

target = r'<div style="display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 12px; padding-bottom: 8px; border-bottom: 1px solid #eee;">\s*<div><b>Ponderación Riesgo \(Y\):</b> \$\{d\.riesgo\}%</div>\s*<div><b>Riesgos Abiertos \(X\):</b> \$\{total\}</div>\s*</div>'
# Fallback for encoding mismatch
target2 = r'<div style="display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 12px; padding-bottom: 8px; border-bottom: 1px solid #eee;">\s*<div><b>Ponderaci.n Riesgo \(Y\):</b> \$\{d\.riesgo\}%</div>\s*<div><b>Riesgos Abiertos \(X\):</b> \$\{total\}</div>\s*</div>'

replacement = """<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; font-size: 12px; margin-bottom: 12px; padding-bottom: 8px; border-bottom: 1px solid #eee;">
                  <div><b>Ponderación Riesgo (Y):</b> ${d.riesgo}%</div>
                  <div style="text-align: right;"><b>Riesgos Abiertos (X):</b> ${total}</div>
                </div>"""

content = re.sub(target2, replacement, content)

with open(file_bubble, "w", encoding="utf-8") as f:
    f.write(content)

print("Tooltip top section spaced out.")
