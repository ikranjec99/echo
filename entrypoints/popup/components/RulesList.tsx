import type { InterceptorRule } from '../../../types/rules';
import { RuleCard } from './RuleCard';

export function RulesList({
  rules,
  onToggle,
  onEdit,
  onDuplicate,
  onDelete,
  onClearFilters,
}: {
  rules: InterceptorRule[];
  onToggle: (ruleId: string, enabled: boolean) => void;
  onEdit: (ruleId: string) => void;
  onDuplicate: (rule: InterceptorRule) => void;
  onDelete: (rule: InterceptorRule) => void;
  onClearFilters: () => void;
}) {
  if (rules.length === 0) {
    return (
      <div className="no-filter-results">
        <strong>No matching rules</strong>
        <span>Try a different search or category.</span>
        <button type="button" onClick={onClearFilters}>
          Clear filters
        </button>
      </div>
    );
  }

  return (
    <ul className="rule-list">
      {rules.map((rule) => (
        <RuleCard
          key={rule.id}
          rule={rule}
          onToggle={onToggle}
          onEdit={onEdit}
          onDuplicate={onDuplicate}
          onDelete={onDelete}
        />
      ))}
    </ul>
  );
}
