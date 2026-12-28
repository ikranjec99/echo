import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { useStore } from 'zustand';
import { duplicateRule } from '../../lib/rule-duplication';
import { validateRuleDraft } from '../../lib/rule-validation';
import type { InterceptorRule } from '../../types/rules';
import { AppHeader } from './components/AppHeader';
import { BackupActions } from './components/BackupActions';
import { InterceptionControl } from './components/InterceptionControl';
import { RuleEditorDialog } from './components/RuleEditorDialog';
import { RuleFilters } from './components/RuleFilters';
import { RulesList } from './components/RulesList';
import { RulesToolbar } from './components/RulesToolbar';
import { editorStore } from './editor-store';
import { interceptionStore } from './interception-store';
import { rulesStore } from './rules-store';
import {
  applyDraftErrorsToForm,
  buildRuleDraft,
  buildSavedRule,
} from './rule-form';
import {
  filterRules,
  isSearchActive,
  type RuleCategoryFilter,
} from './rule-search';
import { useRuleBackup } from './use-rule-backup';
import { useUserScriptsAvailability } from './use-user-scripts';

export default function App() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const rulesScrollRef = useRef<HTMLDivElement>(null);
  const [selectedActionType, setSelectedActionType] = useState<
    InterceptorRule['action']['type'] | null
  >(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [ruleSearch, setRuleSearch] = useState('');
  const [ruleCategory, setRuleCategory] = useState<RuleCategoryFilter>(
    'all',
  );
  const { closeEditor, createRule, editingRuleId, editRule } =
    useStore(editorStore);
  const {
    errorMessage,
    loadRules,
    removeRule,
    rules,
    saveRule,
    status,
    toggleRule,
  } = useStore(rulesStore);
  const {
    enabled: interceptionEnabled,
    errorMessage: interceptionErrorMessage,
    loadEnabled: loadInterceptionEnabled,
    setEnabled: setInterceptionEnabled,
    status: interceptionStatus,
  } = useStore(interceptionStore);
  const editingRule = rules.find(({ id }) => id === editingRuleId);
  const filtersActive =
    isSearchActive(ruleSearch) || ruleCategory !== 'all';
  const filteredRules = filterRules(rules, ruleSearch, ruleCategory);
  const userScriptsAvailable = useUserScriptsAvailability(selectedActionType);
  const backup = useRuleBackup(rules, saveRule);

  useEffect(() => {
    void loadRules();
    void loadInterceptionEnabled();
  }, [loadInterceptionEnabled, loadRules]);

  function openRuleDialog() {
    createRule();
    setSelectedActionType(null);
    dialogRef.current?.showModal();
  }

  function closeRuleDialog() {
    dialogRef.current?.close();
    closeEditor();
    setSelectedActionType(null);
  }

  function openEditDialog(ruleId: string) {
    const rule = rules.find(({ id }) => id === ruleId);
    editRule(ruleId);
    setSelectedActionType(rule?.action.type ?? 'block');
    dialogRef.current?.showModal();
  }

  async function handleDelete(rule: InterceptorRule) {
    const confirmed = window.confirm(
      `Delete “${rule.name}”? This cannot be undone.`,
    );

    if (confirmed) {
      await removeRule(rule.id);
    }
  }

  async function handleDuplicate(rule: InterceptorRule) {
    const copiedRule = duplicateRule(rule);

    await saveRule(copiedRule);

    if (rulesStore.getState().status !== 'error') {
      editRule(copiedRule.id);
      setSelectedActionType(copiedRule.action.type);
      dialogRef.current?.showModal();
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;
    const draft = buildRuleDraft(
      new FormData(form),
      selectedActionType,
      editingRule,
    );
    applyDraftErrorsToForm(form, validateRuleDraft(draft));

    if (!form.reportValidity()) {
      return;
    }

    await saveRule(
      buildSavedRule(draft, editingRule, new Date().toISOString()),
    );

    if (rulesStore.getState().status === 'error') {
      return;
    }

    form.reset();
    closeRuleDialog();
  }

  function clearRuleFilters() {
    setRuleSearch('');
    setRuleCategory('all');
  }

  function toggleRuleFilters() {
    setFiltersOpen((open) => {
      const nextOpen = !open;

      if (nextOpen) {
        rulesScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      }

      return nextOpen;
    });
  }

  return (
    <main className="popup">
      <div className="popup-fixed">
        <AppHeader hasRules={rules.length > 0} onAddRule={openRuleDialog} />

        <InterceptionControl
          enabled={interceptionEnabled}
          isLoading={interceptionStatus === 'loading'}
          onToggle={(enabled) => void setInterceptionEnabled(enabled)}
        />

        <BackupActions
          hasRules={rules.length > 0}
          onExport={backup.exportRules}
          onImport={(file) => void backup.importRules(file)}
        />

        {rules.length > 0 && (
          <RulesToolbar
            rulesCount={rules.length}
            filteredCount={filteredRules.length}
            filtersActive={filtersActive}
            filtersOpen={filtersOpen}
            onToggleFilters={toggleRuleFilters}
            onClear={() => {
              clearRuleFilters();
              setFiltersOpen(false);
            }}
          />
        )}
      </div>

      <div className="rules-scroll" ref={rulesScrollRef}>
        {backup.message && (
          <p className="backup-message" role="status">
            {backup.message}
          </p>
        )}

        {backup.error && (
          <p className="error-banner" role="alert">
            {backup.error}
          </p>
        )}

        {(errorMessage || interceptionErrorMessage) && (
          <p className="error-banner" role="alert">
            {errorMessage || interceptionErrorMessage}
          </p>
        )}

        {status === 'loading' && <p className="loading-state">Loading rules…</p>}

        {status !== 'loading' && rules.length === 0 && (
          <section className="empty-state" aria-labelledby="empty-state-title">
            <h2 id="empty-state-title">No rules yet</h2>
            <p>Create your first rule to block or redirect a request.</p>
            <button className="primary-button" type="button" onClick={openRuleDialog}>
              Add rule
            </button>
          </section>
        )}

        {rules.length > 0 && (
          <section aria-labelledby="rules-title">
            {filtersOpen && (
              <RuleFilters
                search={ruleSearch}
                category={ruleCategory}
                filtersActive={filtersActive}
                onSearchChange={setRuleSearch}
                onCategoryChange={setRuleCategory}
                onClear={clearRuleFilters}
              />
            )}

            <RulesList
              rules={filteredRules}
              onToggle={(ruleId, enabled) => void toggleRule(ruleId, enabled)}
              onEdit={openEditDialog}
              onDuplicate={(rule) => void handleDuplicate(rule)}
              onDelete={(rule) => void handleDelete(rule)}
              onClearFilters={clearRuleFilters}
            />
          </section>
        )}
      </div>

      <RuleEditorDialog
        dialogRef={dialogRef}
        editingRuleId={editingRuleId}
        editingRule={editingRule}
        actionType={selectedActionType}
        userScriptsAvailable={userScriptsAvailable}
        onSelectActionType={setSelectedActionType}
        onSubmit={(event) => void handleSubmit(event)}
        onClose={closeRuleDialog}
      />
    </main>
  );
}
