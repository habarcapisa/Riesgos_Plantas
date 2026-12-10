const fs = require('fs');
const path = require('path');

const cssPath = path.join(__dirname, 'src', 'styles.css');
let css = fs.readFileSync(cssPath, 'utf8');

css = css.replace(/\.active-filters-bar\s*\{[^}]*\}/, `.active-filters-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 0 1 auto;
}`);

fs.writeFileSync(cssPath, css);
console.log("CSS flex fixed for filters bar");
