import sys

file_path = r'c:\Users\habarca\OneDrive - LABORATORIOS PISA S.A. DE C.V\Escritorio\IR\matriz-riesgos-plantas\matriz-riesgos-plantas 1\matriz-riesgos-plantas\frontend\src\components\n1\N1BubbleChart.tsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# Update Props
target_props = 'interface Props {\n  data: N1GeneralData[];\n}'
replacement_props = 'interface Props {\n  data: N1GeneralData[];\n  onBubbleClick?: (plant: N1GeneralData) => void;\n}'
content = content.replace(target_props, replacement_props)

# Update Component signature
target_sig = 'export function N1BubbleChart({ data }: Props) {'
replacement_sig = 'export function N1BubbleChart({ data, onBubbleClick }: Props) {'
content = content.replace(target_sig, replacement_sig)

# Add onEvents in ECharts setup
target_render = '<ReactECharts option={option} style={{ height: "100%", width: "100%" }} opts={{ renderer: "canvas" }} />'
replacement_render = '''const onEvents = {
    'click': (params: any) => {
      if (params.data && params.data.raw) {
        onBubbleClick?.(params.data.raw);
      }
    }
  };

  return (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "white", borderRadius: "12px", padding: "20px", boxShadow: "0 1px 3px rgba(0,0,0,0.1)", border: "1px solid #e2e8f0" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <h2 style={{ fontSize: "16px", fontWeight: "600", color: "#1e293b", margin: 0 }}>Mapa de Criticidad General</h2>
        <div style={{ display: "flex", gap: "16px", fontSize: "13px", color: "#64748b", alignItems: "center", fontWeight: "500" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <div style={{ width: "12px", height: "12px", borderRadius: "50%", background: "#ef4444", boxShadow: "0 2px 4px rgba(239, 68, 68, 0.3)" }}></div>
            <span>Crítico</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <div style={{ width: "12px", height: "12px", borderRadius: "50%", background: "#f97316", boxShadow: "0 2px 4px rgba(249, 115, 22, 0.3)" }}></div>
            <span>Mayor</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <div style={{ width: "12px", height: "12px", borderRadius: "50%", background: "#eab308", boxShadow: "0 2px 4px rgba(234, 179, 8, 0.3)" }}></div>
            <span>Moderada</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <div style={{ width: "12px", height: "12px", borderRadius: "50%", background: "#4CAF50", boxShadow: "0 2px 4px rgba(76, 175, 80, 0.3)" }}></div>
            <span>Bajo</span>
          </div>
        </div>
      </div>
      <div style={{ flex: 1, minHeight: 0 }}>
        <ReactECharts option={option} onEvents={onEvents} style={{ height: "100%", width: "100%" }} opts={{ renderer: "canvas" }} />
      </div>
    </div>
  );'''

# Strip out the old return block to avoid duplication
import re
content = re.sub(r'return\s*\(\s*<div style=\{\{\s*width: "100%".*?</ReactECharts>.*?</div>\s*</div>\s*\);', '', content, flags=re.DOTALL)

# Insert the new return block
target_option_end = '    ]\n  };'
content = content.replace(target_option_end, target_option_end + '\n\n  ' + replacement_render)

# Add cursor pointer to bubbles
content = content.replace(
    'label: { show: true, formatter: "{b}", position: "top", fontSize: 12, fontWeight: "bold" },',
    'label: { show: true, formatter: "{b}", position: "top", fontSize: 12, fontWeight: "bold" }, cursor: "pointer",'
)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print('Done N1BubbleChart!')
