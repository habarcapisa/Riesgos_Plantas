import codecs
file_path = r'c:\Users\habarca\OneDrive - LABORATORIOS PISA S.A. DE C.V\Escritorio\IR\matriz-riesgos-plantas\matriz-riesgos-plantas 1\matriz-riesgos-plantas\frontend\src\components\n1\N1Cuadrante.tsx'
with codecs.open(file_path, 'r', 'utf-8') as f:
    content = f.read()

import re
# The issue is there are empty lines before {title}
pattern = re.compile(r'<h3 className=\{isAlert \? "alert-pill-pulse" : ""\} style=\{\{.*?\}\}>\s*\{title\}\s*</h3>', re.DOTALL)
new_h3 = '<h3 className={isAlert ? "alert-text-pulse" : ""} style={{ margin: 0, fontSize: "16px", fontWeight: "800", color: accentColor, display: "inline-block" }}>{title}</h3>'

content = pattern.sub(new_h3, content)

with codecs.open(file_path, 'w', 'utf-8') as f:
    f.write(content)
