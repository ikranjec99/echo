import { describe, expect, it } from 'vitest';
import {
  applyDraftErrorsToForm,
  buildRuleAction,
  buildRuleDraft,
  buildSavedRule,
  clearFieldValidity,
} from '../entrypoints/popup/rule-form';
import type { InterceptorRule } from '../types/rules';
import type { RuleValidationErrors } from '../lib/rule-validation';

function makeEditingRule(): InterceptorRule {
  return {
    id: 'rule-1',
    name: 'Old rule',
    enabled: true,
    urlPattern: '||old.example.com^',
    action: { type: 'redirect', targetUrl: 'https://old.example.com' },
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

describe('buildRuleAction', () => {
  it('builds a redirect action', () => {
    const formData = new FormData();
    formData.set('targetUrl', ' https://example.com ');

    expect(buildRuleAction(formData, 'redirect')).toEqual({
      type: 'redirect',
      targetUrl: 'https://example.com',
    });
  });

  it('builds a modifyQuery action from textareas', () => {
    const formData = new FormData();
    formData.set('addOrReplaceParams', 'env=staging\ndebug=true');
    formData.set('removeParams', 'utm_source\nutm_campaign');

    expect(buildRuleAction(formData, 'modifyQuery')).toEqual({
      type: 'modifyQuery',
      addOrReplaceParams: [
        { key: 'env', value: 'staging' },
        { key: 'debug', value: 'true' },
      ],
      removeParams: ['utm_source', 'utm_campaign'],
    });
  });

  it('builds request headers as set operations followed by remove operations', () => {
    const formData = new FormData();
    formData.set('setRequestHeaders', 'x-env: staging');
    formData.set('removeRequestHeaders', 'referer');

    expect(buildRuleAction(formData, 'modifyRequestHeaders')).toEqual({
      type: 'modifyRequestHeaders',
      requestHeaders: [
        { operation: 'set', header: 'x-env', value: 'staging' },
        { operation: 'remove', header: 'referer' },
      ],
    });
  });

  it('builds numeric delay and mock actions', () => {
    const delayForm = new FormData();
    delayForm.set('requestPattern', '*://api.example.com/*');
    delayForm.set('delayMs', '1000');

    expect(buildRuleAction(delayForm, 'delayRequest')).toEqual({
      type: 'delayRequest',
      requestPattern: '*://api.example.com/*',
      delayMs: 1000,
    });

    const mockForm = new FormData();
    mockForm.set('requestPattern', '*://api.example.com/users*');
    mockForm.set('statusCode', '404');
    mockForm.set('responseBody', '{"ok":false}');

    expect(buildRuleAction(mockForm, 'mockJsonResponse')).toEqual({
      type: 'mockJsonResponse',
      requestPattern: '*://api.example.com/users*',
      statusCode: 404,
      responseBody: '{"ok":false}',
    });
  });

  it('falls back to a block action', () => {
    expect(buildRuleAction(new FormData(), null)).toEqual({ type: 'block' });
    expect(buildRuleAction(new FormData(), 'block')).toEqual({
      type: 'block',
    });
  });
});

describe('buildRuleDraft', () => {
  it('forces <all_urls> for experimental page-simulation actions', () => {
    const formData = new FormData();
    formData.set('name', 'Delay API');
    formData.set('urlPattern', 'should be ignored');

    const draft = buildRuleDraft(formData, 'delayRequest');

    expect(draft.urlPattern).toBe('<all_urls>');
    expect(draft.enabled).toBe(true);
  });

  it('trims name and urlPattern for normal actions', () => {
    const formData = new FormData();
    formData.set('name', '  Block analytics  ');
    formData.set('urlPattern', '  ||analytics.example.com^  ');

    const draft = buildRuleDraft(formData, 'block');

    expect(draft.name).toBe('Block analytics');
    expect(draft.urlPattern).toBe('||analytics.example.com^');
  });

  it('keeps the enabled state when editing', () => {
    const formData = new FormData();
    formData.set('name', 'Renamed');
    formData.set('urlPattern', '||new.example.com^');

    const draft = buildRuleDraft(
      formData,
      'block',
      { ...makeEditingRule(), enabled: false },
    );

    expect(draft.enabled).toBe(false);
  });
});

describe('buildSavedRule', () => {
  it('creates a new rule with fresh ids and timestamps', () => {
    const draft = buildRuleDraft(
      (() => {
        const formData = new FormData();
        formData.set('name', 'New rule');
        formData.set('urlPattern', '||example.com^');

        return formData;
      })(),
      'block',
    );

    const saved = buildSavedRule(draft, undefined, '2026-01-02T00:00:00.000Z');

    expect(saved.id).toBeTruthy();
    expect(saved.createdAt).toBe('2026-01-02T00:00:00.000Z');
    expect(saved.updatedAt).toBe('2026-01-02T00:00:00.000Z');
    expect(saved.name).toBe('New rule');
  });

  it('updates an existing rule in place', () => {
    const editingRule = makeEditingRule();
    const draft = buildRuleDraft(
      (() => {
        const formData = new FormData();
        formData.set('name', 'Updated');
        formData.set('urlPattern', '||updated.example.com^');

        return formData;
      })(),
      'block',
      editingRule,
    );

    const saved = buildSavedRule(draft, editingRule, '2026-01-02T00:00:00.000Z');

    expect(saved.id).toBe('rule-1');
    expect(saved.createdAt).toBe('2026-01-01T00:00:00.000Z');
    expect(saved.updatedAt).toBe('2026-01-02T00:00:00.000Z');
    expect(saved.name).toBe('Updated');
  });
});

describe('applyDraftErrorsToForm', () => {
  it('sets custom validity messages on mapped fields', () => {
    const validityCalls: string[] = [];
    const nameInput = {
      setCustomValidity: (message: string) => validityCalls.push(`name:${message}`),
    };
    const queryParamInputs = [
      { setCustomValidity: (message: string) => validityCalls.push(`add:${message}`) },
      { setCustomValidity: (message: string) => validityCalls.push(`remove:${message}`) },
    ];
    let queryParamIndex = 0;
    const form = {
      elements: {
        namedItem: (name: string) => {
          if (name === 'name') {
            return nameInput;
          }

          if (name === 'addOrReplaceParams' || name === 'removeParams') {
            return queryParamInputs[queryParamIndex++];
          }

          return null;
        },
      },
    } as unknown as HTMLFormElement;

    const errors: RuleValidationErrors = {
      name: 'Enter a rule name.',
      queryParams: 'Add at least one parameter.',
    };

    applyDraftErrorsToForm(form, errors);

    expect(validityCalls).toEqual([
      'name:Enter a rule name.',
      'add:Add at least one parameter.',
      'remove:Add at least one parameter.',
    ]);
  });

  it('clears validity for fields without errors', () => {
    const validityCalls: string[] = [];
    const form = {
      elements: {
        namedItem: () => ({
          setCustomValidity: (message: string) => validityCalls.push(message),
        }),
      },
    } as unknown as HTMLFormElement;

    applyDraftErrorsToForm(form, {});

    expect(validityCalls.every((message) => message === '')).toBe(true);
    expect(validityCalls.length).toBeGreaterThan(0);
  });
});

describe('clearFieldValidity', () => {
  it('clears the custom validity message of the event target', () => {
    const messages: string[] = [];

    clearFieldValidity({
      currentTarget: {
        setCustomValidity: (message: string) => messages.push(message),
      } as unknown as HTMLInputElement,
    });

    expect(messages).toEqual(['']);
  });
});

