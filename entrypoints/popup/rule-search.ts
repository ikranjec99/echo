import type { InterceptorRule, RuleActionType } from '../../types/rules';
import { ACTION_LABELS } from './action-metadata';

export type RuleCategoryFilter = RuleActionType | 'all';

/** Normalizes a search query; blank searches match everything. */
export function normalizeRuleSearch(search: string): string {
  return search.trim().toLowerCase();
}

/**
 * Builds the searchable text for a rule: name, URL pattern, action label,
 * and the concrete values the action operates on.
 */
export function getRuleSearchText(rule: InterceptorRule): string {
  const actionDetails = (() => {
    switch (rule.action.type) {
      case 'redirect':
        return rule.action.targetUrl;
      case 'modifyQuery':
        return [
          ...rule.action.addOrReplaceParams.flatMap(({ key, value }) => [
            key,
            value,
          ]),
          ...rule.action.removeParams,
        ].join(' ');
      case 'modifyRequestHeaders':
        return rule.action.requestHeaders
          .flatMap((operation) => [
            operation.header,
            operation.operation === 'set' ? operation.value : '',
          ])
          .join(' ');
      case 'modifyResponseHeaders':
        return rule.action.responseHeaders
          .flatMap((operation) => [
            operation.header,
            operation.operation === 'set' ? operation.value : '',
          ])
          .join(' ');
      case 'injectCss':
        return rule.action.css;
      case 'injectJavaScript':
        return rule.action.script;
      case 'delayRequest':
        return `${rule.action.requestPattern} ${rule.action.delayMs}`;
      case 'mockJsonResponse':
        return `${rule.action.requestPattern} ${rule.action.statusCode} ${rule.action.responseBody}`;
      case 'block':
        return '';
    }
  })();

  return `${rule.name} ${rule.urlPattern} ${ACTION_LABELS[rule.action.type]} ${actionDetails}`.toLowerCase();
}

/** Applies the search query and category filter to a rule list. */
export function filterRules(
  rules: InterceptorRule[],
  search: string,
  category: RuleCategoryFilter,
): InterceptorRule[] {
  const query = normalizeRuleSearch(search);

  return rules.filter(
    (rule) =>
      (category === 'all' || rule.action.type === category) &&
      (!query || getRuleSearchText(rule).includes(query)),
  );
}

/** True when the user typed a non-blank search query. */
export function isSearchActive(search: string): boolean {
  return normalizeRuleSearch(search) !== '';
}
