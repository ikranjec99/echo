import { browser } from 'wxt/browser';
import { isInterceptorRule } from './rule-schema';
import type { InterceptorRule } from '../types/rules';

const RULES_STORAGE_KEY = 'rules';

export type RuleStorageArea = {
  get(key: string): Promise<Record<string, unknown>>;
  set(items: Record<string, unknown>): Promise<void>;
};

export type RuleStorage = {
  list(): Promise<InterceptorRule[]>;
  remove(ruleId: string): Promise<void>;
  save(rule: InterceptorRule): Promise<void>;
};

/**
 * Creates a typed store for interceptor rules on a browser storage area.
 * Stored values are untrusted: anything that fails the rule schema check
 * is treated as missing and never surfaced to the UI.
 */
export function createRuleStorage(
  storageArea: RuleStorageArea = browser.storage.local,
): RuleStorage {
  async function list(): Promise<InterceptorRule[]> {
    const stored = await storageArea.get(RULES_STORAGE_KEY);
    const rules = stored[RULES_STORAGE_KEY];

    return Array.isArray(rules) ? rules.filter(isInterceptorRule) : [];
  }

  async function save(rule: InterceptorRule): Promise<void> {
    const rules = await list();
    const existingIndex = rules.findIndex(({ id }) => id === rule.id);

    if (existingIndex === -1) {
      rules.push(rule);
    } else {
      rules[existingIndex] = rule;
    }

    await storageArea.set({ [RULES_STORAGE_KEY]: rules });
  }

  async function remove(ruleId: string): Promise<void> {
    const rules = await list();
    const remainingRules = rules.filter(({ id }) => id !== ruleId);

    await storageArea.set({ [RULES_STORAGE_KEY]: remainingRules });
  }

  return { list, remove, save };
}
