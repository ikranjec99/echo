export function RulesToolbar({
  rulesCount,
  filteredCount,
  filtersActive,
  filtersOpen,
  onToggleFilters,
  onClear,
}: {
  rulesCount: number;
  filteredCount: number;
  filtersActive: boolean;
  filtersOpen: boolean;
  onToggleFilters: () => void;
  onClear: () => void;
}) {
  return (
    <div className="section-heading">
      <h2 id="rules-title">Rules</h2>
      <div className="spotlight-shell">
        <button
          className={`spotlight-search ${filtersOpen ? 'is-open' : ''} ${filtersActive ? 'has-filters' : ''} ${filtersOpen || filtersActive ? 'has-clear' : ''}`}
          type="button"
          aria-expanded={filtersOpen}
          aria-controls="rule-filters"
          onClick={onToggleFilters}
        >
          <svg aria-hidden="true" viewBox="0 0 20 20">
            <circle cx="8.5" cy="8.5" r="5.25" />
            <path d="m12.5 12.5 4 4" />
          </svg>
          <span>Search rules</span>
          {filtersActive && (
            <span className="search-active-dot" aria-hidden="true" />
          )}
        </button>
        {(filtersOpen || filtersActive) && (
          <button
            className="spotlight-clear"
            type="button"
            aria-label="Clear search and close filters"
            onClick={onClear}
          >
            ×
          </button>
        )}
      </div>
      <span className="rule-count">
        {filtersActive ? `${filteredCount}/${rulesCount}` : rulesCount}
      </span>
    </div>
  );
}
