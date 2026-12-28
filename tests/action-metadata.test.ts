import { describe, expect, it } from 'vitest';
import {
  ACTION_LABELS,
  ACTION_OPTIONS,
  getActionOption,
  getRuleActionSummary,
  isExperimentalActionType,
  isPageScriptActionType,
} from '../entrypoints/popup/action-metadata';
import type { InterceptorRule, RuleActionType } from '../types/rules';

function makeRule(action: InterceptorRule['action']): InterceptorRule {
  return {
    id: 'rule-1',
    name: 'Rule',
    enabled: true,
    urlPattern: '||example.com^',
    action,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

describe('ACTION_LABELS', () => {
  it('has a label for every action type', () => {
    const actionTypes = ACTION_OPTIONS.map(({ type }) => type);

    for (const actionType of actionTypes) {
      expect(ACTION_LABELS[actionType]).toBeTruthy();
    }
  });

  it('covers every type in the RuleActionType union', () => {
    const labels = Object.keys(ACTION_LABELS) as RuleActionType[];

    expect(labels).toHaveLength(9);
    expect(new Set(labels).size).toBe(9);
  });
});

describe('ACTION_OPTIONS', () => {
  it('marks delay and mock JSON as experimental', () => {
    const experimental = ACTION_OPTIONS.filter(
      ({ experimental: isExperimental }) => isExperimental,
    ).map(({ type }) => type);

    expect(experimental).toEqual(['delayRequest', 'mockJsonResponse']);
  });
});

describe('isExperimentalActionType', () => {
  it('is true for experimental types only', () => {
    expect(isExperimentalActionType('delayRequest')).toBe(true);
    expect(isExperimentalActionType('mockJsonResponse')).toBe(true);
    expect(isExperimentalActionType('block')).toBe(false);
    expect(isExperimentalActionType(null)).toBe(false);
  });
});

describe('isPageScriptActionType', () => {
  it('is true for CSS and JavaScript injection only', () => {
    expect(isPageScriptActionType('injectCss')).toBe(true);
    expect(isPageScriptActionType('injectJavaScript')).toBe(true);
    expect(isPageScriptActionType('block')).toBe(false);
    expect(isPageScriptActionType('delayRequest')).toBe(false);
    expect(isPageScriptActionType(null)).toBe(false);
  });
});

describe('getActionOption', () => {
  it('finds options by type', () => {
    expect(getActionOption('redirect')?.title).toBe('Redirect request');
    expect(getActionOption('block')?.icon).toBe('⊘');
  });
});

describe('getRuleActionSummary', () => {
  it('is empty for block rules', () => {
    expect(getRuleActionSummary(makeRule({ type: 'block' }))).toBe('');
  });

  it('summarizes redirects', () => {
    expect(
      getRuleActionSummary(
        makeRule({ type: 'redirect', targetUrl: 'https://example.com' }),
      ),
    ).toBe('→ https://example.com');
  });

  it('counts query operations', () => {
    expect(
      getRuleActionSummary(
        makeRule({
          type: 'modifyQuery',
          addOrReplaceParams: [{ key: 'a', value: '1' }],
          removeParams: ['b', 'c'],
        }),
      ),
    ).toBe('1 set · 2 removed');
  });

  it('counts header operations', () => {
    expect(
      getRuleActionSummary(
        makeRule({
          type: 'modifyRequestHeaders',
          requestHeaders: [
            { operation: 'set', header: 'x-env', value: 'staging' },
            { operation: 'remove', header: 'referer' },
          ],
        }),
      ),
    ).toBe('1 set · 1 removed');
  });

  it('reports script sizes', () => {
    expect(
      getRuleActionSummary(
        makeRule({ type: 'injectCss', css: 'body{}' }),
      ),
    ).toBe('6 CSS characters');
  });

  it('reports experimental action details', () => {
    expect(
      getRuleActionSummary(
        makeRule({
          type: 'delayRequest',
          requestPattern: '*://api.example.com/*',
          delayMs: 250,
        }),
      ),
    ).toBe('250 ms · *://api.example.com/*');

    expect(
      getRuleActionSummary(
        makeRule({
          type: 'mockJsonResponse',
          requestPattern: '*://api.example.com/users*',
          statusCode: 404,
          responseBody: '{}',
        }),
      ),
    ).toBe('HTTP 404 · 2 JSON characters');
  });
});
