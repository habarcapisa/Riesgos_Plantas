const fs = require('fs');
const path = require('path');

const cssPath = path.join(__dirname, 'src', 'styles.css');
let css = fs.readFileSync(cssPath, 'utf8');

const rootRegex = /:root\s*\{([\s\S]*?)\}/;
css = css.replace(rootRegex, `:root {
  /* Tipografía */
  font-family: 'Roboto', Arial, sans-serif;
  
  /* Colorimetría - Principales */
  --d4ia-azul-click: #00AEEF;
  --d4ia-morado: #7B2CBF;
  --d4ia-gris-claro: #F3F4F6;
  --d4ia-gris-obscuro: #1F2937;
  --d4ia-gris-texto: #4B5563;
  --d4ia-fondo-oscuro: #111827; 

  /* Colorimetría - Complementarios (Estados) */
  --d4ia-azul-pisa: #004b87;
  --d4ia-exito-verde: #10B981;
  --d4ia-proceso-naranja: #F59E0B;
  --d4ia-error-rojo: #EF4444;

  /* Asignaciones Generales de la app */
  --bg-deep: var(--d4ia-gris-claro);
  --text-main: var(--d4ia-gris-obscuro);
  --text-secondary: var(--d4ia-gris-texto);
  --bg-surface-2: #ffffff;
  --border-soft: #e2e8f0;
  
  color: var(--text-main);
  background: var(--bg-deep);
}`);

css = css.replace(/\.app-shell\s*\{[\s\S]*?\}/g, `.app-shell {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--d4ia-gris-claro);
  color: var(--d4ia-gris-obscuro);
}`);

css = css.replace(/\.sidebar\s*\{[\s\S]*?\}/g, `.sidebar {
  width: 100%;
  background: #ffffff;
  color: var(--d4ia-gris-obscuro);
  padding: 16px 24px;
  border-bottom: 1px solid var(--border-soft);
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.05);
}`);

css = css.replace(/\.brand\s*\{[\s\S]*?\}/g, `.brand {
  display: flex;
  gap: 12px;
  align-items: center;
  margin-bottom: 0;
}`);

css = css.replace(/nav\s*\{[\s\S]*?\}/g, `nav {
  display: none;
}`);

css = css.replace(/\.kpi-card\s*\{[\s\S]*?\}/g, `.kpi-card {
  background: white;
  border-radius: 8px;
  padding: 18px;
  border: 1px solid var(--border-soft);
  border-left: 4px solid var(--d4ia-azul-click);
  box-shadow: 0 4px 6px rgba(0,0,0,0.02);
}`);

// Arreglar padding del main
css = css.replace(/\.main\s*\{[\s\S]*?\}/g, `.main {
  flex: 1;
  padding: 24px 32px;
  overflow: auto;
  max-width: 1600px;
  margin: 0 auto;
  width: 100%;
}`);

fs.writeFileSync(cssPath, css);


const tsxPath = path.join(__dirname, 'src', 'Dashboard.tsx');
let tsx = fs.readFileSync(tsxPath, 'utf8');

tsx = tsx.replace(/\{!filtersOpen && \([\s\S]*?\}\)/, ''); 
tsx = tsx.replace(/<aside className=\{`sidebar dashboard-sidebar[\s\S]*?<\/aside>/, `<aside className="sidebar top-bar-filters">
        <div className="brand">
          <img src={logoDaia} alt="DAIA Logo" className="brand-logo" style={{ height: '40px' }} />
        </div>
        <div className="top-filters-container" style={{ flex: 1, display: 'flex', justifyContent: 'flex-end' }}>
          <SidebarFilters
            activeFilters={activeFilters}
            filterOptions={filterOptions}
            filters={filters}
            kpis={kpis}
            activeFilterChips={activeFilterChips}
            onClear={clearAllFilters}
            onChange={updateGlobalFilters}
            onRemoveFilter={removeFilterChip}
          />
        </div>
      </aside>`);

fs.writeFileSync(tsxPath, tsx);

console.log("Refactorizacion basica aplicada.");
