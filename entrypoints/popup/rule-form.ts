import {
  parseRemoveHeaderOperations,
  parseSetHeaderOperations,
} from '../../lib/header-operations';
import {
  parseAddOrReplaceParams,
  parseRemoveParams,
} from '../../lib/query-parameters';
import type { RuleValidationErrors } from '../../lib/rule-validation';
import type { InterceptorRule, RuleAction, RuleActionType, RuleDraft } from '../../types/rules';
import { isExperimentalActionType } from './action-metadata';

/** Maps each validation error key to the form fields that should show it. */
const ERROR_FIELD_TARGETS: Record<keyof RuleValidationErrors, string[]> = {
  name: ['name'],
  urlPattern: ['urlPattern'],
  targetUrl: ['targetUrl'],
  queryParams: ['addOrReplaceParams', 'removeParams'],
  requestHeaders: ['setRequestHeaders', 'removeRequestHeaders'],
  responseHeaders: ['setResponseHeaders', 'removeResponseHeaders'],
  css: ['css'],
  script: ['script'],
  requestPattern: ['requestPattern'],
  delayMs: ['delayMs'],
  statusCode: ['statusCode'],
  responseBody: ['responseBody'],
};

/** Builds the typed rule action stored with the rule, from raw form data. */
export function buildRuleAction(
  formData: FormData,
  actionType: RuleActionType | null,
): RuleAction {
  switch (actionType) {
    case 'redirect':
      return {
        type: 'redirect',
        targetUrl: String(formData.get('targetUrl') ?? '').trim(),
      };
    case 'modifyQuery':
      return {
        type: 'modifyQuery',
        addOrReplaceParams: parseAddOrReplaceParams(
          String(formData.get('addOrReplaceParams') ?? ''),
        ),
        removeParams: parseRemoveParams(String(formData.get('removeParams') ?? '')),
      };
    case 'modifyRequestHeaders':
      return {
        type: 'modifyRequestHeaders',
        requestHeaders: [
          ...parseSetHeaderOperations(String(formData.get('setRequestHeaders') ?? '')),
          ...parseRemoveHeaderOperations(
            String(formData.get('removeRequestHeaders') ?? ''),
          ),
        ],
      };
    case 'modifyResponseHeaders':
      return {
        type: 'modifyResponseHeaders',
        responseHeaders: [
          ...parseSetHeaderOperations(String(formData.get('setResponseHeaders') ?? '')),
          ...parseRemoveHeaderOperations(
            String(formData.get('removeResponseHeaders') ?? ''),
          ),
        ],
      };
    case 'injectCss':
      return { type: 'injectCss', css: String(formData.get('css') ?? '') };
    case 'injectJavaScript':
      return {
        type: 'injectJavaScript',
        script: String(formData.get('script') ?? ''),
      };
    case 'delayRequest':
      return {
        type: 'delayRequest',
        requestPattern: String(formData.get('requestPattern') ?? '').trim(),
        delayMs: Number(formData.get('delayMs')),
      };
    case 'mockJsonResponse':
      return {
        type: 'mockJsonResponse',
        requestPattern: String(formData.get('requestPattern') ?? '').trim(),
        statusCode: Number(formData.get('statusCode')),
        responseBody: String(formData.get('responseBody') ?? ''),
      };
    default:
      return { type: 'block' };
  }
}

/**
 * Collects a validated-ready draft from the editor form. Experimental
 * page-simulation actions always match every URL.
 */
export function buildRuleDraft(
  formData: FormData,
  actionType: RuleActionType | null,
  editingRule?: InterceptorRule,
): RuleDraft {
  return {
    name: String(formData.get('name') ?? '').trim(),
    enabled: editingRule?.enabled ?? true,
    urlPattern: isExperimentalActionType(actionType)
      ? '<all_urls>'
      : String(formData.get('urlPattern') ?? '').trim(),
    action: buildRuleAction(formData, actionType),
  };
}

/** Merges a draft into a stored rule, stamping identity and timestamps. */
export function buildSavedRule(
  draft: RuleDraft,
  editingRule: InterceptorRule | undefined,
  timestamp: string,
): InterceptorRule {
  return editingRule
    ? { ...editingRule, ...draft, updatedAt: timestamp }
    : {
        ...draft,
        id: crypto.randomUUID(),
        createdAt: timestamp,
        updatedAt: timestamp,
      };
}

/** Surfaces draft validation errors as native field custom validity. */
export function applyDraftErrorsToForm(
  form: HTMLFormElement,
  errors: RuleValidationErrors,
): void {
  for (const [field, targetNames] of Object.entries(ERROR_FIELD_TARGETS)) {
    const message = errors[field as keyof RuleValidationErrors] ?? '';

    for (const targetName of targetNames) {
      (form.elements.namedItem(targetName) as HTMLInputElement | null)?.setCustomValidity(message);
    }
  }
}

/** Clears the custom validity flag whenever a field is edited. */
export function clearFieldValidity(event: {
  currentTarget: HTMLInputElement | HTMLTextAreaElement;
}): void {
  event.currentTarget.setCustomValidity('');
}
