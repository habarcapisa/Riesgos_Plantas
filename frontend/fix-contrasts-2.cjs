const fs = require('fs');
const path = require('path');

const cssPath = path.join(__dirname, 'src', 'styles.css');
let css = fs.readFileSync(cssPath, 'utf8');

// There are many text colors currently styled as light transparent rgba for the dark mode. 
// We will replace them with our explicit gray text variables for the light mode.

const textReplacements = [
  {
    regex: /color:\s*rgba\(169,\s*180,\s*198,\s*0\.[0-9]+\)/g,
    replacement: 'color: var(--d4ia-gris-texto)'
  },
  {
    regex: /color:\s*rgba\(220,\s*229,\s*244,\s*0\.[0-9]+\)/g,
    replacement: 'color: var(--d4ia-gris-obscuro)'
  },
  {
    regex: /color:\s*rgba\(255,\s*255,\s*255,\s*0\.[0-9]+\)/g,
    replacement: 'color: var(--d4ia-gris-obscuro)'
  },
  {
    regex: /color:\s*#f5f7fb/g,
    replacement: 'color: white'
  },
  {
    regex: /color:\s*white/g,
    replacement: 'color: white'
  },
  {
    regex: /background:\s*rgba\(255,\s*255,\s*255,\s*0\.[0-9]+\)/g,
    replacement: 'background: white'
  },
  {
    regex: /background:\s*rgba\(11,\s*17,\s*27,\s*0\.[0-9]+\)/g,
    replacement: 'background: white'
  },
  {
    regex: /background:\s*rgba\(6,\s*11,\s*18,\s*0\.[0-9]+\)/g,
    replacement: 'background: var(--d4ia-gris-claro)'
  },
  {
    regex: /border:\s*1px solid rgba\(255,\s*255,\s*255,\s*0\.[0-9]+\)/g,
    replacement: 'border: 1px solid var(--border-soft)'
  }
];

textReplacements.forEach(({regex, replacement}) => {
  css = css.replace(regex, replacement);
});

fs.writeFileSync(cssPath, css);
console.log("CSS text and background contrasts updated for light mode");
