const fs = require('fs');
const path = require('path');

const cssPath = path.join(__dirname, 'src', 'styles.css');
let css = fs.readFileSync(cssPath, 'utf8');

// The gap is caused by .dashboard-main padding-top (16px) + .page-header.executive-header margin-bottom
// But wait, the space between the sidebar and the main content is dictated by padding in dashboard-main or sidebar
css += `
/* Reduce spacing between top filter bar and main content */
.dashboard-main {
  padding-top: 8px !important;
}

.sidebar.top-bar-filters {
  padding-bottom: 8px !important;
}
`;

fs.writeFileSync(cssPath, css);
console.log("CSS padding reduced between header and filters");
