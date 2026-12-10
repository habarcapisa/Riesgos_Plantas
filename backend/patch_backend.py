import sys

file_path = r'c:\Users\habarca\OneDrive - LABORATORIOS PISA S.A. DE C.V\Escritorio\IR\matriz-riesgos-plantas\matriz-riesgos-plantas 1\matriz-riesgos-plantas\backend\app\services\n1_general_service.py'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

target = 'cantidad_riesgos_mara,'
replacement = 'cantidad_riesgos_mara,\n            cantidad_gmp_regulatorio,'
content = content.replace(target, replacement)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print('Done backend!')
