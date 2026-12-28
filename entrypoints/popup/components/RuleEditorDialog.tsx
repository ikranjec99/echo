import type { FormEvent, RefObject } from 'react';
import type { InterceptorRule, RuleActionType } from '../../../types/rules';
import {
  ACTION_OPTIONS,
  getActionOption,
  isExperimentalActionType,
  isPageScriptActionType,
} from '../action-metadata';
import { clearFieldValidity } from '../rule-form';
import { ActionFields } from './ActionFields';
import { Field } from './Field';

export function RuleEditorDialog({
  dialogRef,
  editingRuleId,
  editingRule,
  actionType,
  userScriptsAvailable,
  onSelectActionType,
  onSubmit,
  onClose,
}: {
  dialogRef: RefObject<HTMLDialogElement | null>;
  editingRuleId: string | null;
  editingRule?: InterceptorRule;
  actionType: RuleActionType | null;
  userScriptsAvailable: boolean | null;
  onSelectActionType: (actionType: RuleActionType | null) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onClose: () => void;
}) {
  const selectedOption = actionType ? getActionOption(actionType) : undefined;
  const isPageScript = isPageScriptActionType(actionType);
  const isExperimental = isExperimentalActionType(actionType);

  return (
    <dialog className="rule-dialog" ref={dialogRef}>
      <form
        key={`${editingRuleId ?? 'new-rule'}-${actionType ?? 'choose'}`}
        method="dialog"
        onSubmit={onSubmit}
      >
        <div className="dialog-heading">
          <div>
            <p className="eyebrow">Rule editor</p>
            <h2>
              {actionType
                ? editingRule
                  ? 'Edit rule'
                  : 'Configure rule'
                : 'Choose interceptor type'}
            </h2>
          </div>
          <button
            className="icon-button"
            type="button"
            aria-label="Close rule editor"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        {!actionType ? (
          <>
            <p className="action-picker-intro">
              What should Echo do when a request matches?
            </p>
            <div className="action-grid">
              {ACTION_OPTIONS.map((option) => (
                <button
                  className={`action-card action-card-${option.type}`}
                  key={option.type}
                  type="button"
                  onClick={() => onSelectActionType(option.type)}
                >
                  <span className="action-card-top">
                    <span className="action-icon" aria-hidden="true">
                      {option.icon}
                    </span>
                    {option.experimental && (
                      <span className="experimental-badge">Experimental</span>
                    )}
                  </span>
                  <strong>{option.title}</strong>
                  <span>{option.description}</span>
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <button
              className={`selected-action selected-action-${actionType}`}
              type="button"
              onClick={() => onSelectActionType(null)}
            >
              <span className="selected-action-icon" aria-hidden="true">
                {selectedOption?.icon}
              </span>
              <span>
                <small>Interceptor type</small>
                <strong>{selectedOption?.title}</strong>
              </span>
              {isExperimental && (
                <span className="experimental-badge">Experimental</span>
              )}
              <span className="change-action">Change</span>
            </button>

            <Field label="Name">
              <input
                name="name"
                placeholder="Give this rule a clear name"
                defaultValue={editingRule?.name}
                autoComplete="off"
                required
                onInput={clearFieldValidity}
              />
            </Field>

            {!isExperimental && (
              <Field
                label={isPageScript ? 'Page match pattern' : 'URL pattern'}
                hint={
                  isPageScript
                    ? 'Uses browser extension match-pattern syntax.'
                    : 'Uses Chrome URL filter syntax.'
                }
              >
                <input
                  name="urlPattern"
                  placeholder={
                    isPageScript
                      ? '*://*.example.com/*'
                      : '||analytics.example.com^'
                  }
                  defaultValue={editingRule?.urlPattern}
                  autoComplete="off"
                  required
                  onInput={clearFieldValidity}
                />
              </Field>
            )}

            <ActionFields
              actionType={actionType}
              editingRule={editingRule}
              userScriptsAvailable={userScriptsAvailable}
            />

            <div className="dialog-actions">
              <button
                className="secondary-button"
                type="button"
                onClick={onClose}
              >
                Cancel
              </button>
              <button
                className="primary-button"
                type="submit"
                disabled={
                  actionType === 'injectJavaScript' &&
                  userScriptsAvailable !== true
                }
              >
                {editingRule ? 'Save changes' : 'Save rule'}
              </button>
            </div>
          </>
        )}
      </form>
    </dialog>
  );
}
