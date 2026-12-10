import codecs

file_path = r'c:\Users\habarca\OneDrive - LABORATORIOS PISA S.A. DE C.V\Escritorio\IR\matriz-riesgos-plantas\matriz-riesgos-plantas 1\matriz-riesgos-plantas\frontend\src\components\n1\N1PlantDetailPanel.tsx'

with codecs.open(file_path, 'r', 'utf-8') as f:
    content = f.read()

old_func = """
  const renderFormattedText = (text: string) => {
    if (!text) return "Sin registros";
    return text.split('\\n').map((line, i) => {
      // Intentamos separar por el primer ':' que encontremos
      const match = line.match(/^([^:]+):(.*)$/);
      if (match && !line.startsWith('---') && !line.startsWith('[')) {
        return (
          <React.Fragment key={i}>
            <strong>{match[1]}:</strong>{match[2]}
            <br />
          </React.Fragment>
        );
      }
      return (
        <React.Fragment key={i}>
          {line}
          <br />
        </React.Fragment>
      );
    });
  };
"""

new_func = """
  const renderFormattedText = (text: string) => {
    if (!text) return "Sin registros";
    
    let currentSubSection = "";

    return text.split('\\n').map((line, i) => {
      const sectionMatch = line.match(/^---\\s*\\[(.*?)\\]\\s*---/);
      if (sectionMatch) {
        currentSubSection = sectionMatch[1].trim();
      }

      // Intentamos separar por el primer ':' que encontremos
      const match = line.match(/^([^:]+):(.*)$/);
      if (match && !line.startsWith('---') && !line.startsWith('[')) {
        const propName = match[1].trim();
        const propValue = match[2];
        
        let valueColor = "inherit";
        if (propName === 'Efecto' && currentSubSection === 'GMP Regulatorio') {
          if (propValue.trim() !== 'No se identifican riesgos') {
            valueColor = "#ef4444"; // Un color rojo agradable
          }
        }

        return (
          <React.Fragment key={i}>
            <strong>{match[1]}:</strong><span style={{ color: valueColor, fontWeight: valueColor !== 'inherit' ? 'bold' : 'normal' }}>{propValue}</span>
            <br />
          </React.Fragment>
        );
      }
      return (
        <React.Fragment key={i}>
          {line}
          <br />
        </React.Fragment>
      );
    });
  };
"""

content = content.replace(old_func.strip(), new_func.strip())

with codecs.open(file_path, 'w', 'utf-8') as f:
    f.write(content)
