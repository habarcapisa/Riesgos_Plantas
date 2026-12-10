import codecs, re
file_path = r'c:\Users\habarca\OneDrive - LABORATORIOS PISA S.A. DE C.V\Escritorio\IR\matriz-riesgos-plantas\matriz-riesgos-plantas 1\matriz-riesgos-plantas\frontend\src\components\n1\N1PlantDetailPanel.tsx'

with codecs.open(file_path, 'r', 'utf-8') as f:
    content = f.read()

content = content.replace('import type { N1GeneralData } from "../../types/n1";', 'import type { N1GeneralData } from "../../types/n1";\nimport { CostoCalidadPanel } from "./CostoCalidadPanel";')

content = content.replace('      )}\r\n    </div>', '      )}\r\n      <CostoCalidadPanel planta={plant.planta} />\r\n    </div>')
content = content.replace('      )}\n    </div>', '      )}\n      <CostoCalidadPanel planta={plant.planta} />\n    </div>')

with codecs.open(file_path, 'w', 'utf-8') as f:
    f.write(content)
