import codecs
file_path = r'c:\Users\habarca\OneDrive - LABORATORIOS PISA S.A. DE C.V\Escritorio\IR\matriz-riesgos-plantas\matriz-riesgos-plantas 1\matriz-riesgos-plantas\frontend\src\components\n1\CostoCalidadPanel.tsx'

with codecs.open(file_path, 'r', 'utf-8') as f:
    content = f.read()

replacement1 = """
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie 
                      data={data.costo_no_calidad_monto} 
                      cx="50%" 
                      cy="50%" 
                      outerRadius={60} 
                      fill="#8884d8" 
                      dataKey="value" 
                      nameKey="name"
                      label={({ value }) => new Intl.NumberFormat('es-MX', { notation: 'compact', style: 'currency', currency: 'MXN' }).format(value)}
                      labelLine={false}
                    >
"""

content = content.replace(
    '<Pie data={data.costo_no_calidad_monto} cx="50%" cy="50%" outerRadius={60} fill="#8884d8" dataKey="value" nameKey="name">',
    '<Pie data={data.costo_no_calidad_monto} cx="50%" cy="50%" outerRadius={60} fill="#8884d8" dataKey="value" nameKey="name" label={({ value }) => new Intl.NumberFormat(\'es-MX\', { notation: \'compact\', style: \'currency\', currency: \'MXN\' }).format(value)} labelLine={false}>'
)

content = content.replace(
    '<Pie data={data.costo_no_calidad_meta} cx="50%" cy="50%" outerRadius={60} fill="#82ca9d" dataKey="value" nameKey="name">',
    '<Pie data={data.costo_no_calidad_meta} cx="50%" cy="50%" outerRadius={60} fill="#82ca9d" dataKey="value" nameKey="name" label={({ value }) => new Intl.NumberFormat(\'es-MX\', { notation: \'compact\', style: \'currency\', currency: \'MXN\' }).format(value)} labelLine={false}>'
)

with codecs.open(file_path, 'w', 'utf-8') as f:
    f.write(content)
