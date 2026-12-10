import sys
import re

file_path = r'c:\Users\habarca\OneDrive - LABORATORIOS PISA S.A. DE C.V\Escritorio\IR\matriz-riesgos-plantas\matriz-riesgos-plantas 1\matriz-riesgos-plantas\frontend\src\Dashboard.tsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# Add import
import_statement = 'import { N1PlantDetailPanel } from "./components/n1/N1PlantDetailPanel";\n'
if 'N1PlantDetailPanel' not in content:
    content = content.replace('import { N1RankingTable } from "./components/n1/N1RankingTable";', 
                             'import { N1RankingTable } from "./components/n1/N1RankingTable";\n' + import_statement)

# Add state
state_statement = '  const [selectedN1Plant, setSelectedN1Plant] = useState<N1GeneralData | null>(null);\n'
if 'selectedN1Plant' not in content:
    content = content.replace('  const [n1GeneralData, setN1GeneralData] = useState<N1GeneralData[]>([]);',
                             '  const [n1GeneralData, setN1GeneralData] = useState<N1GeneralData[]>([]);\n' + state_statement)

# Update layout height from 70vh to 55vh, and add onBubbleClick
target_layout = '''          <div style={{ display: "flex", gap: "24px", height: "70vh", minHeight: "600px", marginBottom: "24px" }}>
            <div style={{ flex: "0 0 65%", minWidth: 0, height: "100%" }}>
              <N1BubbleChart data={filteredN1GeneralData} />
            </div>
            <div style={{ flex: "1", minWidth: 0, height: "100%" }}>
              <N1RankingTable data={filteredN1GeneralData} />
            </div>
          </div>'''

replacement_layout = '''          <div style={{ display: "flex", gap: "24px", height: "55vh", minHeight: "500px", marginBottom: "24px" }}>
            <div style={{ flex: "0 0 65%", minWidth: 0, height: "100%" }}>
              <N1BubbleChart data={filteredN1GeneralData} onBubbleClick={setSelectedN1Plant} />
            </div>
            <div style={{ flex: "1", minWidth: 0, height: "100%" }}>
              <N1RankingTable data={filteredN1GeneralData} />
            </div>
          </div>
          <N1PlantDetailPanel plant={selectedN1Plant} />'''

if 'onBubbleClick={setSelectedN1Plant}' not in content:
    content = content.replace(target_layout, replacement_layout)
    # in case the indentation is slightly different:
    content = re.sub(
        r'<div style=\{\{\s*display:\s*"flex",\s*gap:\s*"24px",\s*height:\s*"70vh".*?<N1RankingTable data=\{filteredN1GeneralData\}\s*/>\s*</div>\s*</div>',
        replacement_layout,
        content,
        flags=re.DOTALL
    )

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print('Done Dashboard!')
