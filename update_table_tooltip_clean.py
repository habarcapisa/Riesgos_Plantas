import os
import re

file_table = "frontend/src/components/n1/N1RankingTable.tsx"
with open(file_table, "r", encoding="utf-8") as f:
    content = f.read()

# Pattern to remove the header divs in the table tooltip
pattern = r'<div style=\{\{ fontWeight: \'bold\', fontSize: \'14px\', marginBottom: \'8px\', borderBottom: \'1px solid #ccc\', paddingBottom: \'4px\' \}\}>\s*\{d\.planta\}.*?</div>\s*<div style=\{\{ display: \'flex\', justifyContent: \'space-between\', fontSize: \'12px\', marginBottom: \'12px\', paddingBottom: \'8px\', borderBottom: \'1px solid #eee\' \}\}>\s*<div><b>Ponderación Riesgo \(Y\):</b> \{d\.riesgo\}%</div>\s*<div><b>Riesgos Abiertos \(X\):</b> \{total\}</div>\s*</div>'

content = re.sub(pattern, '', content, flags=re.DOTALL)

with open(file_table, "w", encoding="utf-8") as f:
    f.write(content)

print("Redundant info removed from table tooltip.")
