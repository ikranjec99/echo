import type { HeaderOperation, RuleAction, RuleDraft } from '../types/rules';
import { validatePageMatchPattern } from './page-matching';
import { MAX_DELAY_MS, validateRequestPattern } from './request-delay';
import { validateMockResponseBody } from './response-mock';

export type RuleField =
  | 'name'
  | 'urlPattern'
  | 'targetUrl'
  | 'queryParams'
  | 'requestHeaders'
  | 'responseHeaders'
  | 'css'
  | 'script'
  | 'requestPattern'
  | 'delayMs'
  | 'statusCode'
  | 'responseBody';

export type RuleValidationErrors = Partial<Record<RuleField, string>>;

const SUPPORTED_REDIRECT_PROTOCOLS = new Set(['http:', 'https:']);
const HEADER_NAME_PATTERN = /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/u;
const SENSITIVE_REQUEST_HEADERS = new Set([
  'authorization',
  'cookie',
  'proxy-authorization',
]);

/** Actions whose URL pattern is a Chrome-style page match pattern. */
function usesPageMatchPattern(action: RuleAction): boolean {
  return (
    action.type === 'injectCss' ||
    action.type === 'injectJavaScript' ||
    action.type === 'delayRequest' ||
    action.type === 'mockJsonResponse'
  );
}

function validateHeaderOperations(
  operations: HeaderOperation[],
  subject: 'request' | 'response',
  isBlocked: (header: string) => boolean,
  blockedMessage: string,
): string | undefined {
  const normalizedNames = operations.map(({ header }) =>
    header.trim().toLowerCase(),
  );

  if (operations.length === 0) {
    return `Set or remove at least one ${subject} header.`;
  }

  if (normalizedNames.some((header) => !HEADER_NAME_PATTERN.test(header))) {
    return 'Enter valid HTTP header names.';
  }

  if (new Set(normalizedNames).size !== normalizedNames.length) {
    return `Each ${subject} header can appear only once.`;
  }

  if (
    operations.some(
      ({ header, operation }) =>
        operation === 'set' && isBlocked(header.trim().toLowerCase()),
    )
  ) {
    return blockedMessage;
  }

  return undefined;
}

export function validateUrlPattern(urlPattern: string): string | undefined {
  const pattern = urlPattern.trim();

  if (!pattern) {
    return 'Enter a URL pattern.';
  }

  if (/\s/u.test(pattern)) {
    return 'URL patterns cannot contain spaces.';
  }

  return undefined;
}

export function validateRedirectUrl(targetUrl: string): string | undefined {
  const value = targetUrl.trim();

  if (!value) {
    return 'Enter a redirect URL.';
  }

  try {
    const url = new URL(value);

    if (!SUPPORTED_REDIRECT_PROTOCOLS.has(url.protocol)) {
      return 'Redirect URLs must use HTTP or HTTPS.';
    }
  } catch {
    return 'Enter a valid absolute redirect URL.';
  }

  return undefined;
}

export function validateRuleDraft(
  rule: RuleDraft,
): RuleValidationErrors {
  const errors: RuleValidationErrors = {};

  if (!rule.name.trim()) {
    errors.name = 'Enter a rule name.';
  }

  const urlPatternError = usesPageMatchPattern(rule.action)
    ? validatePageMatchPattern(rule.urlPattern)
    : validateUrlPattern(rule.urlPattern);
  if (urlPatternError) {
    errors.urlPattern = urlPatternError;
  }

  if (rule.action.type === 'redirect') {
    const targetUrlError = validateRedirectUrl(rule.action.targetUrl);
    if (targetUrlError) {
      errors.targetUrl = targetUrlError;
    }
  }

  if (rule.action.type === 'modifyQuery') {
    const { addOrReplaceParams, removeParams } = rule.action;
    const allKeys = [
      ...addOrReplaceParams.map(({ key }) => key.trim()),
      ...removeParams.map((key) => key.trim()),
    ];

    if (allKeys.length === 0) {
      errors.queryParams = 'Add or remove at least one query parameter.';
    } else if (allKeys.some((key) => !key)) {
      errors.queryParams = 'Query parameter names cannot be empty.';
    } else if (new Set(allKeys).size !== allKeys.length) {
      errors.queryParams = 'Each query parameter can appear only once.';
    }
  }

  if (rule.action.type === 'modifyRequestHeaders') {
    const requestHeadersError = validateHeaderOperations(
      rule.action.requestHeaders,
      'request',
      (header) => SENSITIVE_REQUEST_HEADERS.has(header),
      'Echo does not store authorization, cookie, or proxy credentials.',
    );

    if (requestHeadersError) {
      errors.requestHeaders = requestHeadersError;
    }
  }

  if (rule.action.type === 'modifyResponseHeaders') {
    const responseHeadersError = validateHeaderOperations(
      rule.action.responseHeaders,
      'response',
      (header) => header === 'set-cookie',
      'Echo does not store Set-Cookie values.',
    );

    if (responseHeadersError) {
      errors.responseHeaders = responseHeadersError;
    }
  }

  if (rule.action.type === 'injectCss' && !rule.action.css.trim()) {
    errors.css = 'Enter CSS to inject.';
  }

  if (rule.action.type === 'injectJavaScript') {
    if (!rule.action.script.trim()) {
      errors.script = 'Enter JavaScript to inject.';
    } else if (new Blob([rule.action.script]).size > 50_000) {
      errors.script = 'JavaScript rules are limited to 50 KB.';
    }
  }

  if (rule.action.type === 'delayRequest') {
    const requestPatternError = validateRequestPattern(
      rule.action.requestPattern,
    );
    if (requestPatternError) {
      errors.requestPattern = requestPatternError;
    }

    if (
      !Number.isInteger(rule.action.delayMs) ||
      rule.action.delayMs < 1 ||
      rule.action.delayMs > MAX_DELAY_MS
    ) {
      errors.delayMs = `Enter a delay from 1 to ${MAX_DELAY_MS} milliseconds.`;
    }
  }

  if (rule.action.type === 'mockJsonResponse') {
    const requestPatternError = validateRequestPattern(
      rule.action.requestPattern,
    );
    if (requestPatternError) {
      errors.requestPattern = requestPatternError;
    }

    if (
      !Number.isInteger(rule.action.statusCode) ||
      rule.action.statusCode < 200 ||
      rule.action.statusCode > 599 ||
      [204, 205, 304].includes(rule.action.statusCode)
    ) {
      errors.statusCode =
        'Enter a body-compatible HTTP status from 200 to 599.';
    }

    const responseBodyError = validateMockResponseBody(
      rule.action.responseBody,
    );
    if (responseBodyError) {
      errors.responseBody = responseBodyError;
    }
  }

  return errors;
}

export function isRuleDraftValid(rule: RuleDraft): boolean {
  return Object.keys(validateRuleDraft(rule)).length === 0;
}
