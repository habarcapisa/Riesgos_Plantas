import sys

file_path = r'c:\Users\habarca\OneDrive - LABORATORIOS PISA S.A. DE C.V\Escritorio\IR\matriz-riesgos-plantas\matriz-riesgos-plantas 1\matriz-riesgos-plantas\frontend\src\components\n1\N1BubbleChart.tsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

target1 = 'const x = (item.cantidad_casos_crisis || 0) + (item.cantidad_regulatorio || 0) + (item.cantidad_proyectos_estrategicos || 0) + (item.cantidad_riesgos_mara || 0);'
replacement1 = 'const x = (item.cantidad_casos_crisis || 0) + (item.cantidad_regulatorio || 0) + (item.cantidad_proyectos_estrategicos || 0) + (item.cantidad_riesgos_mara || 0) + (item.cantidad_gmp_regulatorio || 0);'
content = content.replace(target1, replacement1)

target2 = 'const total = (d.cantidad_casos_crisis || 0) + (d.cantidad_regulatorio || 0) + (d.cantidad_proyectos_estrategicos || 0) + (d.cantidad_riesgos_mara || 0);'
replacement2 = 'const total = (d.cantidad_casos_crisis || 0) + (d.cantidad_regulatorio || 0) + (d.cantidad_proyectos_estrategicos || 0) + (d.cantidad_riesgos_mara || 0) + (d.cantidad_gmp_regulatorio || 0);'
content = content.replace(target2, replacement2)

target3 = '<div><b>Riesgos MARA:</b> </div>'
replacement3 = '<div><b>Riesgos MARA:</b> </div>\n              <div><b>GMP Regulatorio:</b> </div>'
content = content.replace(target3, replacement3)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print('Done chart!')
