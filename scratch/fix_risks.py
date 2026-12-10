import codecs
file_path = r'c:\Users\habarca\OneDrive - LABORATORIOS PISA S.A. DE C.V\Escritorio\IR\matriz-riesgos-plantas\matriz-riesgos-plantas 1\matriz-riesgos-plantas\frontend\src\api\risks.ts'

with codecs.open(file_path, 'r', 'utf-8') as f:
    content = f.read()

content = content.replace("export unction getCostoCalidad(planta: string) {\r\n  return getJson<any>('/api/risks/costo-calidad?planta=');\r\n}\r\n\r\nexport unction getN1GeneralMap() {", "export function getCostoCalidad(planta: string) {\r\n  return getJson<any>(`/api/risks/costo-calidad?planta=${encodeURIComponent(planta)}`);\r\n}\r\n\r\nexport function getN1GeneralMap() {")

content = content.replace("export unction getCostoCalidad(planta: string) {\n  return getJson<any>('/api/risks/costo-calidad?planta=');\n}\n\nexport unction getN1GeneralMap() {", "export function getCostoCalidad(planta: string) {\n  return getJson<any>(`/api/risks/costo-calidad?planta=${encodeURIComponent(planta)}`);\n}\n\nexport function getN1GeneralMap() {")


with codecs.open(file_path, 'w', 'utf-8') as f:
    f.write(content)
