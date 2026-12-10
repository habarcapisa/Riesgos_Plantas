import codecs

file_path = r'c:\Users\habarca\OneDrive - LABORATORIOS PISA S.A. DE C.V\Escritorio\IR\matriz-riesgos-plantas\matriz-riesgos-plantas 1\matriz-riesgos-plantas\frontend\src\components\n1\N1Cuadrante.tsx'

with codecs.open(file_path, 'r', 'utf-8') as f:
    content = f.read()

target = '<div style={{ width: "8px", height: "8px", borderRadius: "50%", background: accentColor, flexShrink: 0 }}></div>'
content = content.replace(target, '')

with codecs.open(file_path, 'w', 'utf-8') as f:
    f.write(content)
