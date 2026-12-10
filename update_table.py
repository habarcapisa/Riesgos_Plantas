import os

file_table = "frontend/src/components/n1/N1RankingTable.tsx"
with open(file_table, "r", encoding="utf-8") as f:
    content = f.read()

content = content.replace('>Total Frentes</th>', '>Riesgos Abiertos</th>')

with open(file_table, "w", encoding="utf-8") as f:
    f.write(content)
