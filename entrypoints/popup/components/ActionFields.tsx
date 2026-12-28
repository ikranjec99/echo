import {
  formatRemoveHeaderOperations,
  formatSetHeaderOperations,
} from '../../../lib/header-operations';
import {
  formatAddOrReplaceParams,
  formatRemoveParams,
} from '../../../lib/query-parameters';
import type { InterceptorRule, RuleActionType } from '../../../types/rules';
import { clearFieldValidity } from '../rule-form';
import { Field } from './Field';

/**
 * Renders the action-specific fields of the rule editor. The form's
 * `selectedActionType` decides which block is mounted, so the keyed form
 * remounts on every action change and defaults are always correct.
 */
export function ActionFields({
  actionType,
  editingRule,
  userScriptsAvailable,
}: {
  actionType: RuleActionType;
  editingRule?: InterceptorRule;
  userScriptsAvailable: boolean | null;
}) {
  switch (actionType) {
    case 'redirect':
      return (
        <Field
          label="Redirect URL"
          hint="Absolute HTTP or HTTPS destination."
        >
          <input
            name="targetUrl"
            type="url"
            placeholder="http://localhost:3000"
            defaultValue={
              editingRule?.action.type === 'redirect'
                ? editingRule.action.targetUrl
                : ''
            }
            onInput={clearFieldValidity}
          />
        </Field>
      );

    case 'modifyQuery':
      return (
        <div className="action-fields">
          <Field
            label="Add or replace parameters"
            hint="One name=value pair per line."
          >
            <textarea
              name="addOrReplaceParams"
              placeholder={'environment=staging\ndebug=true'}
              defaultValue={
                editingRule?.action.type === 'modifyQuery'
                  ? formatAddOrReplaceParams(
                      editingRule.action.addOrReplaceParams,
                    )
                  : ''
              }
              onInput={clearFieldValidity}
            />
          </Field>
          <Field label="Remove parameters" hint="One parameter name per line.">
            <textarea
              name="removeParams"
              placeholder={'utm_source\nutm_campaign'}
              defaultValue={
                editingRule?.action.type === 'modifyQuery'
                  ? formatRemoveParams(editingRule.action.removeParams)
                  : ''
              }
              onInput={clearFieldValidity}
            />
          </Field>
        </div>
      );

    case 'modifyRequestHeaders':
      return (
        <div className="action-fields">
          <Field
            label="Set request headers"
            hint="One name: value header per line."
          >
            <textarea
              name="setRequestHeaders"
              placeholder={'x-environment: staging\nx-debug: true'}
              defaultValue={
                editingRule?.action.type === 'modifyRequestHeaders'
                  ? formatSetHeaderOperations(
                      editingRule.action.requestHeaders,
                    )
                  : ''
              }
              onInput={clearFieldValidity}
            />
          </Field>
          <Field
            label="Remove request headers"
            hint="One name per line. Sensitive values are never stored."
          >
            <textarea
              name="removeRequestHeaders"
              placeholder={'x-client-version\nreferer'}
              defaultValue={
                editingRule?.action.type === 'modifyRequestHeaders'
                  ? formatRemoveHeaderOperations(
                      editingRule.action.requestHeaders,
                    )
                  : ''
              }
              onInput={clearFieldValidity}
            />
          </Field>
        </div>
      );

    case 'modifyResponseHeaders':
      return (
        <div className="action-fields">
          <Field
            label="Set response headers"
            hint="One name: value header per line."
          >
            <textarea
              name="setResponseHeaders"
              placeholder={'cache-control: no-store\nx-echo: working'}
              defaultValue={
                editingRule?.action.type === 'modifyResponseHeaders'
                  ? formatSetHeaderOperations(
                      editingRule.action.responseHeaders,
                    )
                  : ''
              }
              onInput={clearFieldValidity}
            />
          </Field>
          <Field
            label="Remove response headers"
            hint="One name per line. Set-Cookie values are never stored."
          >
            <textarea
              name="removeResponseHeaders"
              placeholder={'x-powered-by\nserver'}
              defaultValue={
                editingRule?.action.type === 'modifyResponseHeaders'
                  ? formatRemoveHeaderOperations(
                      editingRule.action.responseHeaders,
                    )
                  : ''
              }
              onInput={clearFieldValidity}
            />
          </Field>
        </div>
      );

    case 'injectCss':
      return (
        <div className="action-fields">
          <Field
            label="CSS"
            hint="Stored locally and applied only to matching pages."
          >
            <textarea
              className="code-editor"
              name="css"
              placeholder={'body {\n  outline: 3px solid #3498DB;\n}'}
              defaultValue={
                editingRule?.action.type === 'injectCss'
                  ? editingRule.action.css
                  : ''
              }
              spellCheck="false"
              onInput={clearFieldValidity}
            />
          </Field>
        </div>
      );

    case 'injectJavaScript':
      return (
        <div className="action-fields">
          <div className="security-warning" role="note">
            <strong>User-authored code can read and change matched pages.</strong>
            <span>
              Echo runs it locally in an isolated world with extension
              messaging disabled. Review every script before enabling it.
            </span>
          </div>

          {userScriptsAvailable === false && (
            <div className="capability-warning" role="alert">
              Enable <strong>Allow User Scripts</strong> from Echo’s
              extension details, then reload Echo. On Chromium versions
              before 138, enable Developer mode instead.
            </div>
          )}

          <Field
            label="JavaScript"
            hint="Local source only. Maximum size: 50 KB. Remote imports are not provided by Echo."
          >
            <textarea
              className="code-editor script-editor"
              name="script"
              placeholder={'document.body.dataset.echo = "active";'}
              defaultValue={
                editingRule?.action.type === 'injectJavaScript'
                  ? editingRule.action.script
                  : ''
              }
              spellCheck="false"
              onInput={clearFieldValidity}
            />
          </Field>
        </div>
      );

    case 'delayRequest':
      return (
        <div className="action-fields">
          <div className="experimental-warning" role="note">
            <strong>Experimental page-level simulation</strong>
            <span>
              Delays page fetch and XMLHttpRequest calls only. It does
              not delay navigation, images, service workers, or general
              browser traffic.
            </span>
          </div>

          <Field
            label="Request URL pattern"
            hint="Uses * as a wildcard against the complete URL."
          >
            <input
              name="requestPattern"
              placeholder="*://api.example.com/*"
              defaultValue={
                editingRule?.action.type === 'delayRequest'
                  ? editingRule.action.requestPattern
                  : ''
              }
              autoComplete="off"
              onInput={clearFieldValidity}
            />
          </Field>

          <Field label="Delay in milliseconds" hint="Maximum delay: 30,000 ms.">
            <input
              name="delayMs"
              type="number"
              min="1"
              max="30000"
              step="1"
              placeholder="1000"
              defaultValue={
                editingRule?.action.type === 'delayRequest'
                  ? editingRule.action.delayMs
                  : 1000
              }
              onInput={clearFieldValidity}
            />
          </Field>
        </div>
      );

    case 'mockJsonResponse':
      return (
        <div className="action-fields">
          <div className="experimental-warning" role="note">
            <strong>Experimental page-level response mock</strong>
            <span>
              Replaces matching page fetch and XMLHttpRequest calls. It
              does not affect navigation, images, service workers, or
              other browser-level requests.
            </span>
          </div>

          <Field
            label="Request URL pattern"
            hint="Uses * as a wildcard against the complete URL."
          >
            <input
              name="requestPattern"
              placeholder="*://api.example.com/users*"
              defaultValue={
                editingRule?.action.type === 'mockJsonResponse'
                  ? editingRule.action.requestPattern
                  : ''
              }
              autoComplete="off"
              onInput={clearFieldValidity}
            />
          </Field>

          <Field label="HTTP status code">
            <input
              name="statusCode"
              type="number"
              min="200"
              max="599"
              step="1"
              defaultValue={
                editingRule?.action.type === 'mockJsonResponse'
                  ? editingRule.action.statusCode
                  : 200
              }
              onInput={clearFieldValidity}
            />
          </Field>

          <Field
            label="JSON response body"
            hint="Valid JSON only. Maximum size: 100 KB."
          >
            <textarea
              className="code-editor script-editor"
              name="responseBody"
              placeholder={'{\n  "users": [{ "id": 1, "name": "Echo" }]\n}'}
              defaultValue={
                editingRule?.action.type === 'mockJsonResponse'
                  ? editingRule.action.responseBody
                  : '{\n  "ok": true\n}'
              }
              spellCheck="false"
              onInput={clearFieldValidity}
            />
          </Field>
        </div>
      );

    case 'block':
      return null;
  }
}
