import { matchesGlob } from './glob';
import { getActivePageRules, validatePageConfig } from './page-config';
import type { PageRuleConfig } from './page-config';
import type { InterceptorRule } from '../types/rules';

export const DELAY_CONFIG_EVENT = 'echo:delay-config';
export const DELAY_READY_EVENT = 'echo:delay-ready';
export const MAX_DELAY_MS = 30_000;

export type ActiveDelayRule = PageRuleConfig & {
  delayMs: number;
};

/** Parses delay configs posted from the isolated content script. */
export function parseDelayConfig(event: Event): ActiveDelayRule[] {
  return validatePageConfig(event, isActiveDelayRule);
}

/** Matches a request URL against a wildcard rule pattern. */
export function matchesRequestPattern(pattern: string, url: string): boolean {
  return matchesGlob(pattern, url);
}

export function validateRequestPattern(pattern: string): string | undefined {
  if (!pattern.trim()) {
    return 'Enter a request URL pattern.';
  }

  if (/\s/u.test(pattern)) {
    return 'Request URL patterns cannot contain spaces.';
  }

  return undefined;
}

export function getDelayRulesForPage(
  rules: InterceptorRule[],
  interceptionEnabled: boolean,
  pageUrl: string,
): ActiveDelayRule[] {
  return getActivePageRules(rules, interceptionEnabled, pageUrl, (action) =>
    action.type === 'delayRequest',
  ).map((action) => ({
    requestPattern: action.requestPattern,
    delayMs: action.delayMs,
  }));
}

export function findRequestDelay(
  rules: ActiveDelayRule[],
  requestUrl: string,
): number {
  return rules.reduce(
    (delay, rule) =>
      matchesRequestPattern(rule.requestPattern, requestUrl)
        ? Math.max(delay, rule.delayMs)
        : delay,
    0,
  );
}

function isActiveDelayRule(candidate: unknown): candidate is ActiveDelayRule {
  return (
    isRecord(candidate) &&
    typeof candidate.requestPattern === 'string' &&
    typeof candidate.delayMs === 'number'
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object';
}
