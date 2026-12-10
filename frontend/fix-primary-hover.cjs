const fs = require('fs');
const path = require('path');

const cssPath = path.join(__dirname, 'src', 'styles.css');
let css = fs.readFileSync(cssPath, 'utf8');

// Add hover effect for .primary-button
if (!css.includes('.primary-button:hover')) {
  css += `
.primary-button {
  transition: all var(--transition-fast);
  cursor: pointer;
}
.primary-button:hover {
  background: var(--d4ia-azul-click);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  transform: translateY(-1px);
}
.primary-button:active {
  transform: translateY(0);
}
`;
}

fs.writeFileSync(cssPath, css);
console.log("CSS primary button hover effect added");
