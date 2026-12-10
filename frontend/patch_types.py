import sys

file_path = r'c:\Users\habarca\OneDrive - LABORATORIOS PISA S.A. DE C.V\Escritorio\IR\matriz-riesgos-plantas\matriz-riesgos-plantas 1\matriz-riesgos-plantas\frontend\src\types\n1.ts'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

target = 'cantidad_riesgos_mara?: number;'
replacement = 'cantidad_riesgos_mara?: number;\n  cantidad_gmp_regulatorio?: number;'
content = content.replace(target, replacement)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print('Done types!')
