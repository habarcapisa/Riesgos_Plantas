const fs = require('fs');
const path = require('path');

const cssPath = path.join(__dirname, 'src', 'styles.css');
let css = fs.readFileSync(cssPath, 'utf8');

// Replace the hiding of ::before/::after with the gradient bar logic
css = css.replace(/\.page-header\.executive-header::before,[\s\S]*?display: none !important;\n\}/, `
.page-header.executive-header {
  position: relative !important;
  overflow: hidden !important;
}

.page-header.executive-header::before {
  content: "" !important;
  display: block !important;
  position: absolute !important;
  top: 0 !important;
  left: 0 !important;
  right: 0 !important;
  height: 4px !important;
  background: linear-gradient(90deg, var(--d4ia-azul-click), var(--d4ia-morado)) !important;
  z-index: 10 !important;
}

.page-header.executive-header::after {
  display: none !important;
}
`);

fs.writeFileSync(cssPath, css);
console.log("CSS top gradient line added to header");
