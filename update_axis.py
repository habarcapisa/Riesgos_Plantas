import os

file_bubble = "frontend/src/components/n1/N1BubbleChart.tsx"
with open(file_bubble, "r", encoding="utf-8") as f:
    bubble_content = f.read()

bubble_content = bubble_content.replace('name: "Volumen Total de Frentes Abiertos",', 'name: "Volumen de Riesgos Abiertos",')

with open(file_bubble, "w", encoding="utf-8") as f:
    f.write(bubble_content)
    
print("X-axis title updated")
