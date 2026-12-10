import codecs
file_path = r'c:\Users\habarca\OneDrive - LABORATORIOS PISA S.A. DE C.V\Escritorio\IR\matriz-riesgos-plantas\matriz-riesgos-plantas 1\matriz-riesgos-plantas\frontend\src\components\n1\N1PlantDetailPanel.tsx'

with codecs.open(file_path, 'r', 'utf-8') as f:
    content = f.read()

helper_function = """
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

# Replace all occurrences of the helper block with a single empty string
content = content.replace(helper_function, "")

# Then insert exactly one back before the return
content = content.replace("  return (\r\n    <div", helper_function + "\n  return (\r\n    <div")
content = content.replace("  return (\n    <div", helper_function + "\n  return (\n    <div")

with codecs.open(file_path, 'w', 'utf-8') as f:
    f.write(content)
