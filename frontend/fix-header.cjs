const fs = require('fs');
const path = require('path');

const cssPath = path.join(__dirname, 'src', 'styles.css');
let css = fs.readFileSync(cssPath, 'utf8');

css += `
/* Override and clean up executive header to be minimalist */
.page-header.executive-header {
  background: white !important;
  border: 1px solid var(--border-soft) !important;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.03) !important;
  display: flex !important;
  flex-direction: row !important;
  justify-content: space-between !important;
}

.page-header.executive-header::before,
.page-header.executive-header::after {
  display: none !important;
}
`;

fs.writeFileSync(cssPath, css);
console.log("CSS fixed executive header minimalist");
