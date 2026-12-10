import codecs
import re

file_path = r'c:\Users\habarca\OneDrive - LABORATORIOS PISA S.A. DE C.V\Escritorio\IR\matriz-riesgos-plantas\matriz-riesgos-plantas 1\matriz-riesgos-plantas\frontend\src\components\n1\N1Cuadrante.tsx'

with codecs.open(file_path, 'r', 'utf-8') as f:
    content = f.read()

# Original h3 style:
#           <h3 className={isAlert ? "alert-pill-pulse" : ""} style={{ 
#             margin: 0, 
#             fontSize: "14px", 
#             fontWeight: "700", 
#             color: accentColor,
#             background: pillBg,
#             padding: "4px 12px",
#             borderRadius: "16px",
#             border: `1px solid ${accentColor}40`,
#             boxShadow: `0 0 10px ${accentColor}30`,
#             display: "inline-block"
#           }}>

# Remove the pill styles
new_h3 = """          <h3 className={isAlert ? "alert-text-pulse" : ""} style={{ 
            margin: 0, 
            fontSize: "15px", 
            fontWeight: "700", 
            color: accentColor,
            display: "inline-block"
          }}>"""

content = re.sub(r'<h3 className=\{isAlert \? "alert-pill-pulse" : ""\} style=\{\{[^}]+\}\}>', new_h3, content)

with codecs.open(file_path, 'w', 'utf-8') as f:
    f.write(content)
