import type { InterceptorRule } from '../types/rules';
import { matchesPagePattern } from './page-matching';

export { matchesPagePattern, validatePageMatchPattern } from './page-matching';

export type CssInjection = {
  ruleId: string;
  css: string;
};

/**
 * Returns the CSS each enabled injectCss rule contributes to a page,
 * skipping everything while interception is paused.
 */
export function getCssInjections(
  rules: InterceptorRule[],
  interceptionEnabled: boolean,
  url: string,
): CssInjection[] {
  if (!interceptionEnabled) {
    return [];
  }

  return rules.flatMap((rule) =>
    rule.enabled &&
    rule.action.type === 'injectCss' &&
    matchesPagePattern(rule.urlPattern, url)
      ? [{ ruleId: rule.id, css: rule.action.css }]
      : [],
  );
}
