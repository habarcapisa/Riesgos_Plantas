import codecs
import re

file_path = r'c:\Users\habarca\OneDrive - LABORATORIOS PISA S.A. DE C.V\Escritorio\IR\matriz-riesgos-plantas\matriz-riesgos-plantas 1\matriz-riesgos-plantas\frontend\src\components\n1\CostoCalidadPanel.tsx'

with codecs.open(file_path, 'r', 'utf-8') as f:
    content = f.read()

custom_label_code = """
const renderCustomizedLabel = (props: any) => {
  const { cx, cy, midAngle, outerRadius, value } = props;
  if (!value || value === 0) return null;
  
  const RADIAN = Math.PI / 180;
  // Ajustamos el radio para que la etiqueta quede justo al borde del gráfico
  const radius = outerRadius + 15; 
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);
  
  const formattedValue = new Intl.NumberFormat('es-MX', { notation: 'compact', style: 'currency', currency: 'MXN' }).format(value);

  return (
    <text 
      x={x} 
      y={y} 
      fill={props.fill || "#475569"} 
      textAnchor={x > cx ? 'start' : 'end'} 
      dominantBaseline="central" 
      fontSize="12px" 
      fontWeight="700"
    >
      {formattedValue}
    </text>
  );
};

export function CostoCalidadPanel
"""

if "const renderCustomizedLabel" not in content:
    content = content.replace("export function CostoCalidadPanel", custom_label_code.strip())

# Replace both inline labels with the new custom renderer
content = re.sub(
    r"label=\{[^}]+\}\s*labelLine=\{false\}",
    "label={renderCustomizedLabel} labelLine={false}",
    content
)

with codecs.open(file_path, 'w', 'utf-8') as f:
    f.write(content)
