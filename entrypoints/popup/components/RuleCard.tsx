import type { InterceptorRule } from '../../../types/rules';
import {
  ACTION_LABELS,
  getRuleActionSummary,
  isExperimentalActionType,
} from '../action-metadata';

export function RuleCard({
  rule,
  onToggle,
  onEdit,
  onDuplicate,
  onDelete,
}: {
  rule: InterceptorRule;
  onToggle: (ruleId: string, enabled: boolean) => void;
  onEdit: (ruleId: string) => void;
  onDuplicate: (rule: InterceptorRule) => void;
  onDelete: (rule: InterceptorRule) => void;
}) {
  const summary = getRuleActionSummary(rule);
  const isExperimental = isExperimentalActionType(rule.action.type);

  return (
    <li className="rule-card" key={rule.id}>
      <div className="rule-copy">
        <div className="rule-title-row">
          <h3 title={rule.name}>{rule.name}</h3>
        </div>
        <div className="rule-badge-row">
          <span className={`rule-type rule-type-${rule.action.type}`}>
            {ACTION_LABELS[rule.action.type]}
          </span>
          {isExperimental && (
            <span className="experimental-badge">Experimental</span>
          )}
        </div>
        {!isExperimental && <code>{rule.urlPattern}</code>}
        {summary && <p className="redirect-target">{summary}</p>}
      </div>

      <div className="rule-controls">
        <label className="switch">
          <span className="sr-only">
            {rule.enabled ? 'Disable' : 'Enable'} {rule.name}
          </span>
          <span
            className={`switch-status ${rule.enabled ? 'is-enabled' : ''}`}
            aria-hidden="true"
          >
            {rule.enabled ? 'Enabled' : 'Disabled'}
          </span>
          <input
            type="checkbox"
            checked={rule.enabled}
            onChange={(event) => onToggle(rule.id, event.currentTarget.checked)}
          />
          <span className="switch-track" aria-hidden="true" />
        </label>

        <div className="rule-actions">
          <button
            className="rule-action-button edit-button"
            type="button"
            aria-label={`Edit ${rule.name}`}
            title="Edit rule"
            onClick={() => onEdit(rule.id)}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
            </svg>
          </button>
          <button
            className="rule-action-button duplicate-button"
            type="button"
            aria-label={`Duplicate ${rule.name}`}
            title="Duplicate rule"
            onClick={() => onDuplicate(rule)}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="8" y="8" width="11" height="11" rx="2" />
              <path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" />
            </svg>
          </button>
          <button
            className="rule-action-button delete-button"
            type="button"
            aria-label={`Delete ${rule.name}`}
            title="Delete rule"
            onClick={() => onDelete(rule)}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 6h18" />
              <path d="M8 6V4h8v2" />
              <path d="M19 6l-1 14H6L5 6" />
              <path d="M10 11v5M14 11v5" />
            </svg>
          </button>
        </div>
      </div>
    </li>
  );
}
