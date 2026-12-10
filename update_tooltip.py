import os

file_bubble = "frontend/src/components/n1/N1BubbleChart.tsx"
with open(file_bubble, "r", encoding="utf-8") as f:
    bubble_content = f.read()

bubble_content = bubble_content.replace('<b>Total Frentes (X):</b>', '<b>Riesgos Abiertos (X):</b>')

with open(file_bubble, "w", encoding="utf-8") as f:
    f.write(bubble_content)
    
print("Tooltip updated")
