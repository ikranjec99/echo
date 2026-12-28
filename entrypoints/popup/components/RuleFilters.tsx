import { ACTION_LABELS, ACTION_OPTIONS } from '../action-metadata';
import type { RuleCategoryFilter } from '../rule-search';

export function RuleFilters({
  search,
  category,
  filtersActive,
  onSearchChange,
  onCategoryChange,
  onClear,
}: {
  search: string;
  category: RuleCategoryFilter;
  filtersActive: boolean;
  onSearchChange: (search: string) => void;
  onCategoryChange: (category: RuleCategoryFilter) => void;
  onClear: () => void;
}) {
  return (
    <div className="rule-filters" id="rule-filters">
      <label className="filter-search">
        <span className="sr-only">Search rules</span>
        <input
          type="search"
          value={search}
          placeholder="Search name, URL, or value…"
          onChange={(event) => onSearchChange(event.currentTarget.value)}
        />
      </label>

      <div className="filter-chips" aria-label="Filter by interceptor type">
        <button
          className={category === 'all' ? 'is-selected' : ''}
          type="button"
          onClick={() => onCategoryChange('all')}
        >
          All
        </button>
        {ACTION_OPTIONS.map((option) => (
          <button
            className={category === option.type ? 'is-selected' : ''}
            key={option.type}
            type="button"
            onClick={() => onCategoryChange(option.type)}
          >
            {ACTION_LABELS[option.type]}
          </button>
        ))}
      </div>

      {filtersActive && (
        <button className="clear-filters" type="button" onClick={onClear}>
          Clear filters
        </button>
      )}
    </div>
  );
}
