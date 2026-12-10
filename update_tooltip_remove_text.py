import re

file_bubble = "frontend/src/components/n1/N1BubbleChart.tsx"
with open(file_bubble, "r", encoding="utf-8") as f:
    content = f.read()

# Remove the specific div that renders infoGeneral
pattern_div = r'<div style="font-size: 11px; max-height: 200px; overflow-y: auto; background: #f8fafc; padding: 8px; border-radius: 4px; border: 1px solid #e2e8f0;">\s*\$\{infoGeneral\}\s*</div>'
content = re.sub(pattern_div, '', content, flags=re.DOTALL)

# Optionally, remove the let infoGeneral = ... lines
pattern_var = r'let infoGeneral = d\.informacion_general \|\| "Sin información adicional";\s*infoGeneral = infoGeneral\.replace\(/\\n/g, \'<br/>\'\);\s*'
# Be careful with encoding/special chars (informacin -> información), so I'll just match a simpler regex:
pattern_var_safe = r'let infoGeneral = d\.informacion_general[^;]+;\s*infoGeneral = infoGeneral\.replace\(/\\n/g, \'<br/>\'\);'
content = re.sub(pattern_var_safe, '', content, flags=re.DOTALL)

with open(file_bubble, "w", encoding="utf-8") as f:
    f.write(content)

print("infoGeneral removed from tooltip")
