const fs = require('fs');
const path = require('path');

const cssPath = path.join(__dirname, 'src', 'styles.css');
let css = fs.readFileSync(cssPath, 'utf8');

// Hide the "Sin filtros adicionales." text
css = css.replace(/\.active-filters-empty\s*\{[^}]*\}/, `.active-filters-empty {
  display: none;
}`);

fs.writeFileSync(cssPath, css);
console.log("CSS hidden empty filters text");
