const fs = require('fs');
const path = require('path');

const cssPath = path.join(__dirname, 'src', 'styles.css');
let css = fs.readFileSync(cssPath, 'utf8');

// Replace the previous fix
css = css.replace(/\/\* Reduce spacing between top filter bar and main content \*\/[\s\S]*?padding-bottom: 8px !important;\n\}/, `/* Reduce spacing between top filter bar and main content */
.dashboard-main {
  padding-top: 4px !important;
}

.sidebar.top-bar-filters {
  padding-bottom: 4px !important;
}`);

fs.writeFileSync(cssPath, css);
console.log("CSS padding reduced further");
