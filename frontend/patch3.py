import sys
import re

file_path = r'c:\Users\habarca\OneDrive - LABORATORIOS PISA S.A. DE C.V\Escritorio\IR\matriz-riesgos-plantas\matriz-riesgos-plantas 1\matriz-riesgos-plantas\frontend\src\Dashboard.tsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# Find the select block
select_pattern = re.compile(r'\s*<div style=\{\{ display: \'flex\', alignItems: \'center\' \}\}>\s*<select[\s\S]*?</select>\s*</div>')
match = select_pattern.search(content)

if match:
    select_block = match.group(0)
    # Remove from current location
    content = content[:match.start()] + content[match.end():]
    
    # Clean up gap in top-filters-container if it's there
    content = content.replace(
        '<div className="top-filters-container" style={{ flex: 1, display: \'flex\', justifyContent: \'flex-end\', gap: \'16px\' }}>',
        '<div className="top-filters-container" style={{ flex: 1, display: \'flex\', justifyContent: \'flex-end\' }}>'
    )
    
    # Insert after level-switcher
    target_insert = '            </button>\n          </div>'
    
    if target_insert in content:
        content = content.replace(target_insert, target_insert + '\n' + select_block)
        with open(file_path, 'w', encoding='utf-8') as f:
            f.write(content)
        print("Done!")
    else:
        print("Could not find target_insert")
else:
    print("Could not find select_block")
