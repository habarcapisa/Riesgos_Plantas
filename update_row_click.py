import os
import re

file_table = "frontend/src/components/n1/N1RankingTable.tsx"
with open(file_table, "r", encoding="utf-8") as f:
    table_content = f.read()

# Update Props
target_props = """interface Props {
  data: N1GeneralData[];
}"""
replacement_props = """interface Props {
  data: N1GeneralData[];
  onRowClick?: (plant: N1GeneralData) => void;
}"""
table_content = table_content.replace(target_props, replacement_props)

# Update function signature
target_sig = """export function N1RankingTable({ data }: Props) {"""
replacement_sig = """export function N1RankingTable({ data, onRowClick }: Props) {"""
table_content = table_content.replace(target_sig, replacement_sig)

# Update row onClick and hover styles
# Find <tr key={item.planta} style={{ borderBottom: "1px solid #f1f5f9" }}>
target_tr = """                  return (
                    <tr key={item.planta} style={{ borderBottom: "1px solid #f1f5f9" }}>"""

replacement_tr = """                  return (
                    <tr 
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
                    >"""
table_content = table_content.replace(target_tr, replacement_tr)

with open(file_table, "w", encoding="utf-8") as f:
    f.write(table_content)


file_dashboard = "frontend/src/Dashboard.tsx"
with open(file_dashboard, "r", encoding="utf-8") as f:
    dashboard_content = f.read()

target_dash = """<N1RankingTable data={filteredN1GeneralData} />"""
replacement_dash = """<N1RankingTable data={filteredN1GeneralData} onRowClick={setSelectedN1Plant} />"""
dashboard_content = dashboard_content.replace(target_dash, replacement_dash)

with open(file_dashboard, "w", encoding="utf-8") as f:
    f.write(dashboard_content)

print("Row click implemented.")
