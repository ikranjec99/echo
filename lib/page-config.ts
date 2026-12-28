import type { InterceptorRule, RuleAction } from '../types/rules';
import { matchesPagePattern } from './page-matching';

/**
 * Rule configuration a page-world content script needs to intercept a
 * request. Extra fields are allowed and verified by each interceptor.
 */
export type PageRuleConfig = {
  requestPattern: string;
};

/**
 * Parses the JSON config the isolated content script posts to the page
 * world. Returns an empty list when the event carries no valid config.
 */
export function validatePageConfig<T extends PageRuleConfig>(
  event: Event,
  isValid: (value: unknown) => value is T,
): T[] {
  if (!(event instanceof CustomEvent) || typeof event.detail !== 'string') {
    return [];
  }

  try {
    const parsed: unknown = JSON.parse(event.detail);

    return Array.isArray(parsed) ? parsed.filter(isValid) : [];
  } catch {
    return [];
  }
}

/**
 * Returns the actions of enabled rules whose page match pattern covers the
 * current URL. Returns an empty list while interception is paused.
 */
export function getActivePageRules<A extends RuleAction>(
  rules: InterceptorRule[],
  interceptionEnabled: boolean,
  pageUrl: string,
  matchesActionType: (action: RuleAction) => action is A,
): A[] {
  if (!interceptionEnabled) {
    return [];
  }

  return rules.flatMap((rule) =>
    rule.enabled &&
    matchesActionType(rule.action) &&
    matchesPagePattern(rule.urlPattern, pageUrl)
      ? [rule.action]
      : [],
  );
}
