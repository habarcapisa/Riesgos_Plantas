with open('src/components/reports/ManagementDataTab.tsx', 'r', encoding='utf-8') as f:
    text = f.read()

text = text.replace(', "Casos Crisis"] as const;', '] as const;')
text = text.replace(', "Casos Crisis"];', '];')
text = text.replace('        categorySummaryForPdf(plant, "Casos Crisis", Infinity),\n', '')

with open('src/components/reports/ManagementDataTab.tsx', 'w', encoding='utf-8') as f:
    f.write(text)
print('Updated frontend PDF generator!')
