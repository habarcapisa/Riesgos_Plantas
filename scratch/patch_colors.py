import codecs
import re

file_path = r'c:\Users\habarca\OneDrive - LABORATORIOS PISA S.A. DE C.V\Escritorio\IR\matriz-riesgos-plantas\matriz-riesgos-plantas 1\matriz-riesgos-plantas\frontend\src\components\n1\CostoCalidadPanel.tsx'

with codecs.open(file_path, 'r', 'utf-8') as f:
    content = f.read()

# Add MATERIAL_COLORS map
if 'const MATERIAL_COLORS' not in content:
    content = content.replace("const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];", "const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];\n\nconst MATERIAL_COLORS: Record<string, string> = {\n  'Insumos': '#3b82f6',\n  'PT': '#10b981',\n  'Semielaborados': '#f59e0b'\n};")


# Replace fill color in monto pie
content = re.sub(
    r'<Cell key={`cell-monto-\$\{index\}`} fill={COLORS\[index % COLORS\.length\]} />',
    r'<Cell key={`cell-monto-${index}`} fill={MATERIAL_COLORS[entry.name] || COLORS[index % COLORS.length]} />',
    content
)

# Replace fill color in meta pie
content = re.sub(
    r'<Cell key={`cell-meta-\$\{index\}`} fill={COLORS\[\(index \+ 2\) % COLORS\.length\]} />',
    r'<Cell key={`cell-meta-${index}`} fill={MATERIAL_COLORS[entry.name] || COLORS[index % COLORS.length]} />',
    content
)

# Hide $0 labels
content = content.replace(
    "label={({ value }) => new Intl.NumberFormat('es-MX', { notation: 'compact', style: 'currency', currency: 'MXN' }).format(value)}",
    "label={({ value }) => value > 0 ? new Intl.NumberFormat('es-MX', { notation: 'compact', style: 'currency', currency: 'MXN' }).format(value) : ''}"
)


with codecs.open(file_path, 'w', 'utf-8') as f:
    f.write(content)
