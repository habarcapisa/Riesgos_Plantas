import os
import re

file_table = "frontend/src/components/n1/N1RankingTable.tsx"
with open(file_table, "r", encoding="utf-8") as f:
    table_content = f.read()

pattern = r'(<tr key=\{item\.planta\} style=\{\{ borderBottom: "1px solid #f1f5f9" \}\}>)'

replacement = r'''<tr 
                      key={item.planta} 
                      onClick={() => onRowClick?.(item)}
                      style={{ 
                        borderBottom: "1px solid #f1f5f9", 
                        cursor: onRowClick ? "pointer" : "default",
                        transition: "background-color 0.2s"
                      }}
                      onMouseEnter={(e) => {
                        if (onRowClick) e.currentTarget.style.backgroundColor = "#f8fafc";
                      }}
                      onMouseLeave={(e) => {
                        if (onRowClick) e.currentTarget.style.backgroundColor = "transparent";
                      }}
                    >'''

table_content = re.sub(pattern, replacement, table_content)

with open(file_table, "w", encoding="utf-8") as f:
    f.write(table_content)

print("Row click regex applied.")
