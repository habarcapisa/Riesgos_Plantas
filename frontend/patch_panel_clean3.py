import sys

file_path = r'c:\Users\habarca\OneDrive - LABORATORIOS PISA S.A. DE C.V\Escritorio\IR\matriz-riesgos-plantas\matriz-riesgos-plantas 1\matriz-riesgos-plantas\frontend\src\components\n1\N1PlantDetailPanel.tsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

target = '''    if (isMerged && content) {
      finalContent = --- [  ] ---\\n;
    }

    if (groupedBlocks[category]) {
      groupedBlocks[category] += \\n\\n;
    } else {'''

replacement = '''    if (isMerged && content) {
      finalContent = "--- [ " + title + " ] ---\\n" + content;
    }

    if (groupedBlocks[category]) {
      groupedBlocks[category] += "\\n\\n" + finalContent;
    } else {'''

content = content.replace(target, replacement)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print('Done!')
