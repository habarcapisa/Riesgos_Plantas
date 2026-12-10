const fs = require('fs');
const path = require('path');

const cssPath = path.join(__dirname, 'src', 'styles.css');
let css = fs.readFileSync(cssPath, 'utf8');

// Modificar estilos de sidebar-filter-panel y elementos internos para ser horizontal
css = css.replace(/\.sidebar-filter-panel\s*\{[\s\S]*?\}/g, `.sidebar-filter-panel {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 16px;
  width: 100%;
}`);

css = css.replace(/\.sidebar-filter-heading\s*\{[\s\S]*?\}/g, `.sidebar-filter-heading {
  display: none; /* Ocultar el título de filtros en la barra superior */
}`);

css = css.replace(/\.sidebar-filter-metrics\s*\{[\s\S]*?\}/g, `.sidebar-filter-metrics {
  display: none; /* Ocultar métricas pequeñas si ya tenemos KPIs grandes */
}`);

css = css.replace(/\.sidebar-filter-group\s*\{[\s\S]*?\}/g, `.sidebar-filter-group {
  position: relative;
  display: inline-block;
}
.sidebar-filter-group summary {
  padding: 8px 16px;
  background: var(--bg-surface-2);
  border: 1px solid var(--border-soft);
  border-radius: 8px;
  cursor: pointer;
  font-weight: 500;
  user-select: none;
  list-style: none;
}
.sidebar-filter-group[open] .sidebar-filter-fields {
  display: grid;
  position: absolute;
  top: 100%;
  left: 0;
  background: white;
  border: 1px solid var(--border-soft);
  box-shadow: 0 4px 12px rgba(0,0,0,0.1);
  padding: 16px;
  border-radius: 8px;
  z-index: 100;
  min-width: 250px;
  gap: 12px;
}`);

// Ajustar ActiveFiltersBar
css = css.replace(/\.active-filters-bar\s*\{[\s\S]*?\}/g, `.active-filters-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
}`);
css = css.replace(/\.active-filter-chips\s*\{[\s\S]*?\}/g, `.active-filter-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}`);

fs.writeFileSync(cssPath, css);
console.log("Sidebar CSS refactored");
