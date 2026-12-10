import sys

file_path = r'c:\Users\habarca\OneDrive - LABORATORIOS PISA S.A. DE C.V\Escritorio\IR\matriz-riesgos-plantas\matriz-riesgos-plantas 1\matriz-riesgos-plantas\frontend\src\Dashboard.tsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# Fix the JSX expressions issue in Dashboard
if '          <N1PlantDetailPanel plant={selectedN1Plant} />' in content:
    # Need to wrap in a fragment if it's outside the main parent
    # Let's check where N1PlantDetailPanel is placed
    content = content.replace(
        '''          <div style={{ display: "flex", gap: "24px", height: "55vh", minHeight: "500px", marginBottom: "24px" }}>
            <div style={{ flex: "0 0 65%", minWidth: 0, height: "100%" }}>
              <N1BubbleChart data={filteredN1GeneralData} onBubbleClick={setSelectedN1Plant} />
            </div>
            <div style={{ flex: "1", minWidth: 0, height: "100%" }}>
              <N1RankingTable data={filteredN1GeneralData} />
            </div>
          </div>
          <N1PlantDetailPanel plant={selectedN1Plant} />''',
        '''          <>
            <div style={{ display: "flex", gap: "24px", height: "55vh", minHeight: "500px", marginBottom: "24px" }}>
              <div style={{ flex: "0 0 65%", minWidth: 0, height: "100%" }}>
                <N1BubbleChart data={filteredN1GeneralData} onBubbleClick={setSelectedN1Plant} />
              </div>
              <div style={{ flex: "1", minWidth: 0, height: "100%" }}>
                <N1RankingTable data={filteredN1GeneralData} />
              </div>
            </div>
            <N1PlantDetailPanel plant={selectedN1Plant} />
          </>'''
    )

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print('Done!')
