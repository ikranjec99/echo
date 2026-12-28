import { countSetOperations } from '../../lib/header-operations';
import type { InterceptorRule, RuleActionType } from '../../types/rules';

/** Short label for each action type, used in badges and filter chips. */
export const ACTION_LABELS: Record<RuleActionType, string> = {
  block: 'Block',
  redirect: 'Redirect',
  modifyQuery: 'Query',
  modifyRequestHeaders: 'Request headers',
  modifyResponseHeaders: 'Response headers',
  injectCss: 'CSS',
  injectJavaScript: 'JavaScript',
  delayRequest: 'Delay',
  mockJsonResponse: 'Mock JSON',
};

export type ActionOption = {
  type: RuleActionType;
  icon: string;
  title: string;
  description: string;
  experimental?: boolean;
};

/** Interceptor types offered in the rule editor picker. */
export const ACTION_OPTIONS: ActionOption[] = [
  {
    type: 'block',
    icon: '⊘',
    title: 'Block request',
    description: 'Stop matching requests before they are sent.',
  },
  {
    type: 'redirect',
    icon: '↗',
    title: 'Redirect request',
    description: 'Send matching requests to another URL.',
  },
  {
    type: 'modifyQuery',
    icon: '?',
    title: 'Query parameters',
    description: 'Add, replace, or remove URL parameters.',
  },
  {
    type: 'modifyRequestHeaders',
    icon: '≡',
    title: 'Request headers',
    description: 'Set or remove outgoing HTTP headers.',
  },
  {
    type: 'modifyResponseHeaders',
    icon: '⇠',
    title: 'Response headers',
    description: 'Set or remove headers returned by a server.',
  },
  {
    type: 'injectCss',
    icon: '✦',
    title: 'Inject CSS',
    description: 'Apply local styles to matching pages.',
  },
  {
    type: 'injectJavaScript',
    icon: 'JS',
    title: 'Inject JavaScript',
    description: 'Run local code in an isolated user-script world.',
  },
  {
    type: 'delayRequest',
    icon: 'MS',
    title: 'Delay request',
    description: 'Delay matching page fetch and XHR calls.',
    experimental: true,
  },
  {
    type: 'mockJsonResponse',
    icon: '{}',
    title: 'Mock JSON response',
    description: 'Return local JSON for matching page fetch and XHR calls.',
    experimental: true,
  },
];

/** Experimental types are page-level simulations, not network rules. */
export function isExperimentalActionType(
  actionType: RuleActionType | null,
): boolean {
  return actionType === 'delayRequest' || actionType === 'mockJsonResponse';
}

/** Actions whose editor URL field is a Chrome page match pattern. */
export function isPageScriptActionType(
  actionType: RuleActionType | null,
): boolean {
  return actionType === 'injectCss' || actionType === 'injectJavaScript';
}

export function getActionOption(
  actionType: RuleActionType,
): ActionOption | undefined {
  return ACTION_OPTIONS.find(({ type }) => type === actionType);
}

/**
 * One-line summary of what a rule does, shown on the rule card.
 * Returns an empty string for actions with nothing worth summarizing.
 */
export function getRuleActionSummary(rule: InterceptorRule): string {
  const { action } = rule;

  switch (action.type) {
    case 'block':
      return '';
    case 'redirect':
      return `→ ${action.targetUrl}`;
    case 'modifyQuery':
      return `${action.addOrReplaceParams.length} set · ${action.removeParams.length} removed`;
    case 'modifyRequestHeaders':
    case 'modifyResponseHeaders': {
      const operations =
        action.type === 'modifyRequestHeaders'
          ? action.requestHeaders
          : action.responseHeaders;
      const setCount = countSetOperations(operations);

      return `${setCount} set · ${operations.length - setCount} removed`;
    }
    case 'injectCss':
      return `${action.css.length} CSS characters`;
    case 'injectJavaScript':
      return `${action.script.length} JavaScript characters`;
    case 'delayRequest':
      return `${action.delayMs} ms · ${action.requestPattern}`;
    case 'mockJsonResponse':
      return `HTTP ${action.statusCode} · ${action.responseBody.length} JSON characters`;
  }
}
