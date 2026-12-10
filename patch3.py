import os
import re

file_panel = "frontend/src/components/n1/N1PlantDetailPanel.tsx"
with open(file_panel, "r", encoding="utf-8") as f:
    panel_content = f.read()

panel_content = re.sub(r'Estrat[^\w]gicos', 'Estratégicos', panel_content)

with open(file_panel, "w", encoding="utf-8") as f:
    f.write(panel_content)
    
print("Regex patch applied for Estratégicos")
