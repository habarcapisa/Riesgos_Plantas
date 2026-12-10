import codecs

file_path = r'c:\Users\habarca\OneDrive - LABORATORIOS PISA S.A. DE C.V\Escritorio\IR\matriz-riesgos-plantas\matriz-riesgos-plantas 1\matriz-riesgos-plantas\frontend\src\components\n1\CostoCalidadPanel.tsx'

with codecs.open(file_path, 'r', 'utf-8') as f:
    content = f.read()

# 1. Hacer los gráficos más grandes (cambiar height a 280px y outerRadius a 90)
content = content.replace("height: '200px'", "height: '280px'")
content = content.replace("outerRadius={60}", "outerRadius={90}")

# 2. Corregir la lógica de la etiqueta para que no quede "despegada"
# En lugar de usar un radio fijo afuera, la vamos a poner exactamente *adentro* o en el puro borde
# usando un radio menor.
custom_label_code_old = """
const renderCustomizedLabel = (props: any) => {
  const { cx, cy, midAngle, outerRadius, value } = props;
  if (!value || value === 0) return null;
  
  const RADIAN = Math.PI / 180;
  // Ajustamos el radio para que la etiqueta quede justo al borde del gráfico
  const radius = outerRadius + 15; 
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);
"""

custom_label_code_new = """
const renderCustomizedLabel = (props: any) => {
  const { cx, cy, midAngle, innerRadius, outerRadius, value, percent } = props;
  if (!value || value === 0) return null;
  
  const RADIAN = Math.PI / 180;
  // Para que queden bien, si el porcentaje es muy chiquito lo empujamos afuerita con una linea, 
  // pero si es grande lo metemos adentro del pastel. Por simplicidad, usemos el borde exterior.
  const radius = outerRadius + 20; 
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);
"""
content = content.replace(custom_label_code_old.strip(), custom_label_code_new.strip())

# Ah no, el usuario no quiere despegados. Vamos a usar labelLine=true y que Recharts haga su magia,
# que es la forma más madura de que no se empalmen los textos pequeños.
content = content.replace("label={renderCustomizedLabel} labelLine={false}", "label={renderCustomizedLabel} labelLine={true}")


with codecs.open(file_path, 'w', 'utf-8') as f:
    f.write(content)
