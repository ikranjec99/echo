import { matchesGlob } from './glob';
import { getActivePageRules, validatePageConfig } from './page-config';
import type { PageRuleConfig } from './page-config';
import type { InterceptorRule } from '../types/rules';

export const MOCK_CONFIG_EVENT = 'echo:mock-config';
export const MAX_MOCK_BODY_BYTES = 100_000;

export type ActiveMockRule = PageRuleConfig & {
  statusCode: number;
  responseBody: string;
};

/** Parses mock configs posted from the isolated content script. */
export function parseMockConfig(event: Event): ActiveMockRule[] {
  return validatePageConfig(event, isActiveMockRule);
}

/** Validates JSON that a page will receive from a mock rule. */
export function validateMockResponseBody(responseBody: string): string | undefined {
  if (!responseBody.trim()) {
    return 'Enter a JSON response body.';
  }

  try {
    JSON.parse(responseBody);
  } catch {
    return 'Enter valid JSON.';
  }

  if (new Blob([responseBody]).size > MAX_MOCK_BODY_BYTES) {
    return `JSON response bodies are limited to ${Math.round(MAX_MOCK_BODY_BYTES / 1000)} KB.`;
  }

  return undefined;
}

export function getMockRulesForPage(
  rules: InterceptorRule[],
  interceptionEnabled: boolean,
  pageUrl: string,
): ActiveMockRule[] {
  return getActivePageRules(rules, interceptionEnabled, pageUrl, (action) =>
    action.type === 'mockJsonResponse',
  ).map((action) => ({
    requestPattern: action.requestPattern,
    statusCode: action.statusCode,
    responseBody: action.responseBody,
  }));
}

export function findMockResponse(
  rules: ActiveMockRule[],
  requestUrl: string,
): ActiveMockRule | undefined {
  return rules.find((rule) =>
    matchesGlob(rule.requestPattern, requestUrl),
  );
}

function isActiveMockRule(candidate: unknown): candidate is ActiveMockRule {
  return (
    isRecord(candidate) &&
    typeof candidate.requestPattern === 'string' &&
    typeof candidate.statusCode === 'number' &&
    typeof candidate.responseBody === 'string'
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object';
}
