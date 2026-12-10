const fs = require('fs');
const path = require('path');

const cssPath = path.join(__dirname, 'src', 'styles.css');
let css = fs.readFileSync(cssPath, 'utf8');

css = css.replace(/\.active-filters-clear\s*\{[^}]*\}/, `.active-filters-clear {
  background: white;
  border: 1px solid var(--border-soft);
  color: var(--d4ia-gris-texto);
  justify-content: center;
  padding: 4px 10px;
  width: fit-content;
  font-size: 11px;
  border-radius: 999px;
}`);

css = css.replace(/\.active-filters-clear:hover\s*\{[^}]*\}/, `.active-filters-clear:hover {
  color: var(--d4ia-gris-obscuro);
  background: var(--bg-surface-2);
  border-color: var(--d4ia-gris-obscuro);
}`);

// Also fix active-filters-heading that says "Filtros activos"
css = css.replace(/\.active-filters-heading\s*\{[\s\S]*?\}/g, `.active-filters-heading {
  display: none; /* Hide the text "Filtros activos" since it's obvious */
}`);


fs.writeFileSync(cssPath, css);
console.log("CSS fixed clear filters button");
