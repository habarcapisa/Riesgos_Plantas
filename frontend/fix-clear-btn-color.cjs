const fs = require('fs');
const path = require('path');

const cssPath = path.join(__dirname, 'src', 'styles.css');
let css = fs.readFileSync(cssPath, 'utf8');

// The issue is a duplicate .active-filters-clear rule with 'color: white' overriding our previous fix.
// Let's replace ALL instances of color: white in .active-filters-clear blocks.

css = css.replace(/\.active-filters-clear\s*\{([^}]*)\}/g, (match, inner) => {
    return `.active-filters-clear {${inner.replace(/color:\s*white;?/g, 'color: var(--d4ia-gris-texto);')}}`;
});

// Just in case, let's explicitly append an override at the very end of the file to ensure specificity.
css += `
/* Explicit override for the clear filters button */
.active-filters-bar .active-filters-clear {
  color: var(--d4ia-gris-texto) !important;
  background: white;
  border: 1px solid var(--border-soft);
}
.active-filters-bar .active-filters-clear:hover {
  color: var(--d4ia-gris-obscuro) !important;
  background: var(--bg-surface-2);
}
`;

fs.writeFileSync(cssPath, css);
console.log("CSS clear button text color fixed");
