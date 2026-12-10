import sys

file_path = r'c:\Users\habarca\OneDrive - LABORATORIOS PISA S.A. DE C.V\Escritorio\IR\matriz-riesgos-plantas\matriz-riesgos-plantas 1\matriz-riesgos-plantas\frontend\src\components\n1\N1RankingTable.tsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

target1 = 'const totalFrentes = (item.cantidad_casos_crisis || 0) + (item.cantidad_regulatorio || 0) + (item.cantidad_proyectos_estrategicos || 0) + (item.cantidad_riesgos_mara || 0);'
replacement1 = 'const totalFrentes = (item.cantidad_casos_crisis || 0) + (item.cantidad_regulatorio || 0) + (item.cantidad_proyectos_estrategicos || 0) + (item.cantidad_riesgos_mara || 0) + (item.cantidad_gmp_regulatorio || 0);'
content = content.replace(target1, replacement1)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print('Done ranking table!')
