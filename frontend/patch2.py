import sys

file_path = r'c:\Users\habarca\OneDrive - LABORATORIOS PISA S.A. DE C.V\Escritorio\IR\matriz-riesgos-plantas\matriz-riesgos-plantas 1\matriz-riesgos-plantas\frontend\src\Dashboard.tsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

content = content.replace('{filterOptions.unidadesOperativas.map((uo) => {', '{filterOptions.unidadesOperativas.map((uo: any) => {')

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print('Done!')
