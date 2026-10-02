with open('app/services/risk_map_service.py', 'r', encoding='utf-8') as f:
    text = f.read()

text = text.replace('    casos_crisis = category_by_key.get("casos_crisis") or _empty_category("Casos Crisis")\n', '')
text = text.replace('        "casosCrisisCategory": casos_crisis,\n', '')

with open('app/services/risk_map_service.py', 'w', encoding='utf-8') as f:
    f.write(text)
print('Updated backend risk_map_service!')
