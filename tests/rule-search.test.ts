import { describe, expect, it } from 'vitest';
import type { InterceptorRule } from '../types/rules';
import {
  filterRules,
  getRuleSearchText,
  isSearchActive,
  normalizeRuleSearch,
} from '../entrypoints/popup/rule-search';

function makeRule(
  overrides: Partial<InterceptorRule> & {
    action: InterceptorRule['action'];
  },
): InterceptorRule {
  return {
    id: overrides.id ?? 'rule-1',
    name: overrides.name ?? 'Block analytics',
    enabled: overrides.enabled ?? true,
    urlPattern: overrides.urlPattern ?? '||analytics.example.com^',
    action: overrides.action,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

describe('normalizeRuleSearch', () => {
  it('trims and lowercases the query', () => {
    expect(normalizeRuleSearch('  Analytics ')).toBe('analytics');
  });

  it('returns an empty string for blank queries', () => {
    expect(normalizeRuleSearch('   ')).toBe('');
  });
});

describe('getRuleSearchText', () => {
  it('includes name, pattern, label, and target for redirects', () => {
    const text = getRuleSearchText(
      makeRule({
        action: { type: 'redirect', targetUrl: 'https://new.example.com' },
      }),
    );

    expect(text).toContain('block analytics');
    expect(text).toContain('analytics.example.com');
    expect(text).toContain('redirect');
    expect(text).toContain('https://new.example.com');
  });

  it('includes query parameter keys and values', () => {
    const text = getRuleSearchText(
      makeRule({
        action: {
          type: 'modifyQuery',
          addOrReplaceParams: [{ key: 'env', value: 'staging' }],
          removeParams: ['utm_source'],
        },
      }),
    );

    expect(text).toContain('env');
    expect(text).toContain('staging');
    expect(text).toContain('utm_source');
  });

  it('includes header values only for set operations', () => {
    const text = getRuleSearchText(
      makeRule({
        action: {
          type: 'modifyRequestHeaders',
          requestHeaders: [
            { operation: 'set', header: 'x-env', value: 'staging' },
            { operation: 'remove', header: 'referer' },
          ],
        },
      }),
    );

    expect(text).toContain('x-env staging');
    expect(text).toContain('referer');
  });

  it('includes experimental action details', () => {
    expect(
      getRuleSearchText(
        makeRule({
          action: {
            type: 'delayRequest',
            requestPattern: '*://api.example.com/*',
            delayMs: 1000,
          },
        }),
      ),
    ).toContain('*://api.example.com/* 1000');

    expect(
      getRuleSearchText(
        makeRule({
          action: {
            type: 'mockJsonResponse',
            requestPattern: '*://api.example.com/users*',
            statusCode: 200,
            responseBody: '{"ok":true}',
          },
        }),
      ),
    ).toContain('200 {"ok":true}');
  });
});

describe('filterRules', () => {
  const rules = [
    makeRule({
      id: 'block-rule',
      name: 'Block analytics',
      action: { type: 'block' },
    }),
    makeRule({
      id: 'redirect-rule',
      name: 'Redirect API',
      urlPattern: '||api.example.com^',
      action: { type: 'redirect', targetUrl: 'https://staging.example.com' },
    }),
  ];

  it('returns all rules when no filters are set', () => {
    expect(filterRules(rules, '', 'all')).toHaveLength(2);
  });

  it('filters by category', () => {
    const filtered = filterRules(rules, '', 'redirect');

    expect(filtered).toHaveLength(1);
    expect(filtered[0]?.id).toBe('redirect-rule');
  });

  it('filters by search text case-insensitively', () => {
    const filtered = filterRules(rules, 'STAGING', 'all');

    expect(filtered).toHaveLength(1);
    expect(filtered[0]?.id).toBe('redirect-rule');
  });

  it('combines category and search filters', () => {
    expect(filterRules(rules, 'analytics', 'redirect')).toHaveLength(0);
    expect(filterRules(rules, 'api', 'redirect')).toHaveLength(1);
  });
});

describe('isSearchActive', () => {
  it('is false for blank queries', () => {
    expect(isSearchActive('')).toBe(false);
    expect(isSearchActive('  ')).toBe(false);
  });

  it('is true for real queries', () => {
    expect(isSearchActive('api')).toBe(true);
  });
});
