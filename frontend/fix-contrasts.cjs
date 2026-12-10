const fs = require('fs');
const path = require('path');

const cssPath = path.join(__dirname, 'src', 'styles.css');
let css = fs.readFileSync(cssPath, 'utf8');

// The original CSS has many hardcoded rgba() values meant for a dark theme background, making them invisible in light mode.
// We'll search and replace these values to use the new variables, specifically for backgrounds and borders.

const replacements = [
  // Buttons and active states
  {
    regex: /rgba\(70,\s*198,\s*248,\s*0\.0[0-9]*\)/g,
    replacement: 'var(--d4ia-azul-click)'
  },
  {
    regex: /rgba\(70,\s*198,\s*248,\s*0\.[1-9][0-9]*\)/g,
    replacement: 'var(--d4ia-azul-click)'
  },
  {
    regex: /color:\s*rgba\(217,\s*245,\s*255,\s*0\.[0-9]*\)/g,
    replacement: 'color: white'
  },
  {
    regex: /color:\s*#d9f5ff/g,
    replacement: 'color: white'
  },
  {
    regex: /color:\s*#bdeeff/g,
    replacement: 'color: white'
  },
  // Ensure primary text color applies over these elements
  {
    regex: /color:\s*rgba\(245,\s*247,\s*251,\s*0\.[0-9]*\)/g,
    replacement: 'color: white'
  },
  // Update buttons to contrast properly
  {
    regex: /\.secondary-button \{[^}]*\}/,
    replacement: `.secondary-button {
  background: white;
  color: var(--d4ia-gris-obscuro);
  border: 1px solid var(--border-soft);
  border-radius: 8px;
  padding: 6px 14px;
}`
  },
  {
    regex: /\.primary-button \{[^}]*\}/,
    replacement: `.primary-button {
  background: var(--d4ia-azul-pisa);
  color: white;
  border: none;
  border-radius: 8px;
  padding: 6px 14px;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}`
  },
  {
    regex: /\.active-filter-chip \{[^}]*\}/,
    replacement: `.active-filter-chip {
  background: white;
  border: 1px solid var(--border-soft);
  color: var(--d4ia-gris-obscuro);
  max-width: 100%;
  padding: 4px 10px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
}`
  },
  {
    regex: /\.active-filters-heading small \{[^}]*\}/,
    replacement: `.active-filters-heading small {
  align-items: center;
  background: var(--d4ia-azul-click);
  color: white;
  border-radius: 999px;
  padding: 2px 8px;
  display: inline-flex;
}`
  },
  {
    regex: /\.kpi-accordion-action \{[^}]*\}/,
    replacement: `.kpi-accordion-action {
  align-items: center;
  background: var(--d4ia-azul-click);
  color: white;
  border: none;
  border-radius: 999px;
  display: inline-flex;
  flex: 0 0 auto;
  font-size: 12px;
  font-weight: 700;
  gap: 7px;
  padding: 6px 12px;
}`
  },
  {
    regex: /\.kpi-accordion \{[^}]*\}/,
    replacement: `.kpi-accordion {
  background: white;
  border: 1px solid var(--border-soft);
  border-radius: 12px;
  padding: 12px;
}`
  },
  {
    regex: /\.kpi-accordion-header \{[^}]*\}/,
    replacement: `.kpi-accordion-header {
  align-items: center;
  background: transparent;
  border: none;
  color: var(--text-main);
  cursor: pointer;
  display: flex;
  gap: 14px;
  justify-content: space-between;
  padding: 4px;
  text-align: left;
  width: 100%;
}`
  },
  {
    regex: /\.active-filter-pill \{[^}]*\}/,
    replacement: `.active-filter-pill {
  display: none;
}`
  }
];

replacements.forEach(({regex, replacement}) => {
  css = css.replace(regex, replacement);
});

fs.writeFileSync(cssPath, css);
console.log("CSS contrasts refactored");
