import sys

file_path = r'c:\Users\habarca\OneDrive - LABORATORIOS PISA S.A. DE C.V\Escritorio\IR\matriz-riesgos-plantas\matriz-riesgos-plantas 1\matriz-riesgos-plantas\frontend\src\components\n1\N1PlantDetailPanel.tsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

target = '''  const groupedBlocks: Record<string, { content: string; count: number }> = {
    'ESTABLECIMIENTO': { content: '', count: 0 },
    'PRODUCTO': { content: '', count: 0 },
    'REGULATORIO': { content: '', count: 0 }
  };

  for (let i = 1; i < parts.length; i += 2) {
    const title = parts[i].trim();
    const content = parts[i + 1] ? parts[i + 1].trim() : "";
    if (!title) continue;

    const t = title.toLowerCase();
    
    let category = '';
    if (t.includes('establecimiento')) {
      category = 'ESTABLECIMIENTO';
    } else if (t.includes('producto') || t.includes('mara')) {
      category = 'PRODUCTO';
    } else if (t.includes('regulatorio')) {
      category = 'REGULATORIO';
    } else {
      category = title.toUpperCase();
    }

    if (groupedBlocks[category] === undefined) {
      groupedBlocks[category] = { content: '', count: 0 };
    }
    
    // Attempt to extract count from "Total de registros: X"
    let extractedCount = 0;
    const matches = content.match(/Total de registros:\s*(\d+)/gi);
    if (matches) {
      matches.forEach(m => {
        const num = parseInt(m.replace(/[^\d]/g, ''), 10);
        if (!isNaN(num)) extractedCount += num;
      });
    } else {
      // Fallback: count occurrences of "[X]"
      const fallbackMatches = content.match(/\[\d+\]/g);
      if (fallbackMatches) {
        extractedCount = fallbackMatches.length;
      }
    }

    const isMerged = category === 'PRODUCTO' && !t.includes('producto');
    let finalContent = content;
    
    if (isMerged && content) {
      finalContent = "--- [ " + title + " ] ---\\n" + content;
    }

    if (groupedBlocks[category].content) {
      groupedBlocks[category].content += "\\n\\n" + finalContent;
    } else {
      groupedBlocks[category].content = finalContent;
    }
    groupedBlocks[category].count += extractedCount;
  }'''

replacement = '''  const subBlocks: Record<string, { content: string; count: number }> = {
    'Proyectos Estratégicos': { content: '', count: 0 },
    'Casos Crisis': { content: '', count: 0 },
    'Riesgos MARA': { content: '', count: 0 },
    'GMP Regulatorio': { content: '', count: 0 },
    'Regulatorio': { content: '', count: 0 }
  };

  for (let i = 1; i < parts.length; i += 2) {
    const title = parts[i].trim();
    const content = parts[i + 1] ? parts[i + 1].trim() : "";
    if (!title) continue;

    const t = title.toLowerCase();
    
    let subCategory = '';
    if (t.includes('proyectos estrat')) subCategory = 'Proyectos Estratégicos';
    else if (t.includes('crisis')) subCategory = 'Casos Crisis';
    else if (t.includes('mara')) subCategory = 'Riesgos MARA';
    else if (t.includes('gmp regulatorio')) subCategory = 'GMP Regulatorio';
    else if (t.includes('regulatorio')) subCategory = 'Regulatorio';
    else subCategory = title; // fallback

    if (subBlocks[subCategory] === undefined) {
      subBlocks[subCategory] = { content: '', count: 0 };
    }
    
    let extractedCount = 0;
    const matches = content.match(/Total de registros:\s*(\d+)/gi);
    if (matches) {
      matches.forEach(m => {
        const num = parseInt(m.replace(/[^\\d]/g, ''), 10);
        if (!isNaN(num)) extractedCount += num;
      });
    } else {
      const fallbackMatches = content.match(/\[\d+\]/g);
      if (fallbackMatches) {
        extractedCount = fallbackMatches.length;
      }
    }

    if (subBlocks[subCategory].content) {
      subBlocks[subCategory].content += "\\n\\n" + content;
    } else {
      subBlocks[subCategory].content = content;
    }
    subBlocks[subCategory].count += extractedCount;
  }

  const buildSection = (subCats: string[]) => {
    let combinedContent = '';
    let combinedCount = 0;
    subCats.forEach(cat => {
      if (subBlocks[cat] && subBlocks[cat].content) {
        if (combinedContent) combinedContent += "\\n\\n";
        combinedContent += "--- [ " + cat + " ] ---\\n" + subBlocks[cat].content;
        combinedCount += subBlocks[cat].count;
      }
    });
    return { content: combinedContent, count: combinedCount };
  };

  const groupedBlocks: Record<string, { content: string; count: number }> = {
    'ESTABLECIMIENTO': buildSection(['Proyectos Estratégicos', 'Casos Crisis']),
    'PRODUCTO': buildSection(['Riesgos MARA']),
    'REGULATORIO': buildSection(['GMP Regulatorio', 'Regulatorio'])
  };
'''

content = content.replace(target, replacement)
with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print('Done panel grouping!')
