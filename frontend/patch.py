import sys

file_path = r'c:\Users\habarca\OneDrive - LABORATORIOS PISA S.A. DE C.V\Escritorio\IR\matriz-riesgos-plantas\matriz-riesgos-plantas 1\matriz-riesgos-plantas\frontend\src\Dashboard.tsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

target = 'const cutLabel = useMemo(() => buildCutLabel(executivePlants), [executivePlants]);'
replacement = target + '\n\n  const filteredN1GeneralData = useMemo(() => {\n    if (!filters.unidad_operativa) return n1GeneralData;\n    return n1GeneralData.filter(d => d.unidad_operativa === filters.unidad_operativa);\n  }, [n1GeneralData, filters.unidad_operativa]);\n'
content = content.replace(target, replacement)

target2 = '<N1BubbleChart data={n1GeneralData} />'
replacement2 = '<N1BubbleChart data={filteredN1GeneralData} />'
content = content.replace(target2, replacement2)

target3 = '<N1RankingTable data={n1GeneralData} />'
replacement3 = '<N1RankingTable data={filteredN1GeneralData} />'
content = content.replace(target3, replacement3)

target4 = '<div className="top-filters-container" style={{ flex: 1, display: \'flex\', justifyContent: \'flex-end\' }}>'
replacement4 = '''<div className="top-filters-container" style={{ flex: 1, display: 'flex', justifyContent: 'flex-end', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <select 
              style={{ padding: "8px 12px", borderRadius: "8px", border: "1px solid var(--border-soft)", background: "white", color: "var(--d4ia-gris-texto)", fontSize: "13px", outline: "none", minWidth: "200px", cursor: "pointer", fontWeight: "500", boxShadow: "0 1px 2px rgba(0,0,0,0.02)" }}
              value={filters.unidad_operativa || ""}
              onChange={(e) => updateGlobalFilters({ unidad_operativa: e.target.value })}
            >
              <option value="">Todas las unid. operativas</option>
              {filterOptions.unidadesOperativas.map((uo) => {
                const val = typeof uo === 'string' ? uo : uo.value;
                const label = typeof uo === 'string' ? uo : uo.label;
                return <option key={val} value={val}>{label}</option>;
              })}
            </select>
          </div>'''
content = content.replace(target4, replacement4)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print('Done!')
