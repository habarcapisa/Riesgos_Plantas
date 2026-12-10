import os
import re

file_table = "frontend/src/components/n1/N1RankingTable.tsx"
with open(file_table, "r", encoding="utf-8") as f:
    content = f.read()

# Add ReactECharts import
import_echarts = "import ReactECharts from 'echarts-for-react';"
if import_echarts not in content:
    content = content.replace('import type { N1GeneralData } from "../../types/n1";', 'import type { N1GeneralData } from "../../types/n1";\nimport ReactECharts from "echarts-for-react";')


# Add a state for hoveredTendencia
target_state = 'const [mousePos, setMousePos] = useState({ x: 0, y: 0 });'
replacement_state = '''const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [hoveredTendencia, setHoveredTendencia] = useState<N1GeneralData | null>(null);'''
content = content.replace(target_state, replacement_state)

# Add onMouseEnter and Leave to the Tendencia TD
target_td = r'<td style=\{\{ padding: "8px 6px", textAlign: "center" \}\}>'
replacement_td = r'''<td 
                        style={{ padding: "8px 6px", textAlign: "center", position: "relative" }}
                        onMouseEnter={(e) => {
                          e.stopPropagation();
                          setHoveredTendencia(item);
                          setHoveredPlant(null); // Hide the other tooltip
                        }}
                        onMouseLeave={(e) => {
                          e.stopPropagation();
                          setHoveredTendencia(null);
                          setHoveredPlant(item); // Restore row tooltip
                        }}
                      >'''
content = re.sub(target_td, replacement_td, content)

# Inject the tendency tooltip markup
target_tooltip = r'\{hoveredPlant && \('
replacement_tooltip = r'''{hoveredTendencia && hoveredTendencia.historia && hoveredTendencia.historia.length > 0 && (
        <div style={{
          position: 'fixed',
          top: mousePos.y + 15,
          left: mousePos.x + 15,
          backgroundColor: 'white',
          padding: '12px',
          borderRadius: '8px',
          boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
          zIndex: 10000,
          border: '1px solid #e2e8f0',
          pointerEvents: 'none',
          width: '280px',
          height: '180px'
        }}>
          <div style={{ fontSize: '12px', fontWeight: 'bold', color: '#1e293b', marginBottom: '8px', textAlign: 'center' }}>
            Evolución de Riesgo: {hoveredTendencia.planta}
          </div>
          <ReactECharts
            option={{
              grid: { top: 10, bottom: 20, left: 30, right: 10 },
              xAxis: {
                type: 'category',
                data: hoveredTendencia.historia.map(h => {
                  const d = new Date(h.fecha);
                  return `${d.getDate()}/${d.getMonth()+1}`;
                }),
                axisLabel: { fontSize: 9, color: '#64748b' },
                axisLine: { lineStyle: { color: '#cbd5e1' } }
              },
              yAxis: {
                type: 'value',
                min: 0,
                max: 100,
                axisLabel: { formatter: '{value}%', fontSize: 9, color: '#64748b' },
                splitLine: { lineStyle: { type: 'dashed', color: '#f1f5f9' } }
              },
              series: [{
                data: hoveredTendencia.historia.map(h => h.riesgo),
                type: 'line',
                smooth: true,
                symbol: 'circle',
                symbolSize: 6,
                itemStyle: { color: '#3b82f6' },
                lineStyle: { width: 3, color: '#3b82f6' },
                areaStyle: {
                  color: {
                    type: 'linear',
                    x: 0, y: 0, x2: 0, y2: 1,
                    colorStops: [
                      { offset: 0, color: 'rgba(59, 130, 246, 0.4)' },
                      { offset: 1, color: 'rgba(59, 130, 246, 0.05)' }
                    ]
                  }
                }
              }],
              tooltip: { show: false } // We are already inside a tooltip
            }}
            style={{ height: '140px', width: '100%' }}
          />
        </div>
      )}
      {hoveredPlant && ('''

content = re.sub(target_tooltip, replacement_tooltip, content)

with open(file_table, "w", encoding="utf-8") as f:
    f.write(content)

print("Tendencia sparkline tooltip added.")
