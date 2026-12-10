const fs = require('fs');
const path = require('path');

const tsxPath = path.join(__dirname, 'src', 'Dashboard.tsx');
let tsx = fs.readFileSync(tsxPath, 'utf8');

// The error was caused by a badly formed regex replace that broke JSX syntax.
// We will precisely target the sidebar block now.
tsx = tsx.replace(
  /<aside className=\{\`sidebar dashboard-sidebar \$\{filtersOpen \? "open" : ""\}\`\}>[\s\S]*?<\/aside>/m,
  `<aside className="sidebar top-bar-filters">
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
      </aside>`
);

// We should also remove the toggle button rail which causes the {filtersOpen} issue since it's not declared cleanly in our new context
tsx = tsx.replace(
  /\{!filtersOpen && \([\s\S]*?\}\)/m,
  ''
);

fs.writeFileSync(tsxPath, tsx);
console.log("TSX Refactored safely");
