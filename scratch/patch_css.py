import codecs

file_path = r'c:\Users\habarca\OneDrive - LABORATORIOS PISA S.A. DE C.V\Escritorio\IR\matriz-riesgos-plantas\matriz-riesgos-plantas 1\matriz-riesgos-plantas\frontend\src\styles.css'

with codecs.open(file_path, 'r', 'utf-8') as f:
    content = f.read()

pulse_css = """
@keyframes textPulse {
  0% { text-shadow: 0 0 0 rgba(239, 68, 68, 0.8); }
  50% { text-shadow: 0 0 12px rgba(239, 68, 68, 0.6); }
  100% { text-shadow: 0 0 0 rgba(239, 68, 68, 0); }
}
.alert-text-pulse {
  animation: textPulse 1.5s infinite !important;
}
"""

if ".alert-text-pulse" not in content:
    content += pulse_css

with codecs.open(file_path, 'w', 'utf-8') as f:
    f.write(content)
