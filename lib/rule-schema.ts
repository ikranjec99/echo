import type { HeaderOperation, InterceptorRule, RuleAction } from '../types/rules';

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object';
}

function isHeaderOperationList(value: unknown): value is HeaderOperation[] {
  return (
    Array.isArray(value) &&
    value.every((operation) => {
      if (!isRecord(operation)) {
        return false;
      }

      return (
        typeof operation.header === 'string' &&
        (operation.operation === 'remove' ||
          (operation.operation === 'set' &&
            typeof operation.value === 'string'))
      );
    })
  );
}

/**
 * Type guard for every supported rule action. Data crossing the boundary
 * into Echo (browser storage, imported backup files) is untrusted, so
 * each action shape is verified field by field.
 */
export function isRuleAction(value: unknown): value is RuleAction {
  if (!isRecord(value)) {
    return false;
  }

  switch (value.type) {
    case 'block':
      return true;
    case 'redirect':
      return typeof value.targetUrl === 'string';
    case 'modifyQuery':
      return (
        Array.isArray(value.addOrReplaceParams) &&
        value.addOrReplaceParams.every(
          (param) =>
            isRecord(param) &&
            typeof param.key === 'string' &&
            typeof param.value === 'string',
        ) &&
        Array.isArray(value.removeParams) &&
        value.removeParams.every((key) => typeof key === 'string')
      );
    case 'modifyRequestHeaders':
      return isHeaderOperationList(value.requestHeaders);
    case 'modifyResponseHeaders':
      return isHeaderOperationList(value.responseHeaders);
    case 'injectCss':
      return typeof value.css === 'string';
    case 'injectJavaScript':
      return typeof value.script === 'string';
    case 'delayRequest':
      return (
        typeof value.requestPattern === 'string' &&
        typeof value.delayMs === 'number'
      );
    case 'mockJsonResponse':
      return (
        typeof value.requestPattern === 'string' &&
        typeof value.statusCode === 'number' &&
        typeof value.responseBody === 'string'
      );
    default:
      return false;
  }
}

/** Type guard for a complete stored or imported rule. */
export function isInterceptorRule(value: unknown): value is InterceptorRule {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.enabled === 'boolean' &&
    typeof value.urlPattern === 'string' &&
    isRuleAction(value.action) &&
    typeof value.createdAt === 'string' &&
    typeof value.updatedAt === 'string'
  );
}
