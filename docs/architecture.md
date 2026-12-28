# Echo architecture

Echo is a local-first Manifest V3 browser extension. React renders the popup,
Zustand coordinates reactive state, browser storage persists rules, and the
background service worker translates stored rules into declarative browser
request rules.

## System overview

```mermaid
flowchart LR
    User["User"] --> Popup["React popup"]
    Popup --> Store["Zustand stores"]
    Store --> Storage["browser.storage.local"]
    Storage --> Worker["Background service worker"]
    Worker --> Compiler["Rule compiler"]
    Compiler --> DNR["declarativeNetRequest"]
    DNR --> Requests["Browser requests"]
    Storage --> Content["Content script"]
    Content --> Pages["Matched page styles"]
```

There is no backend, account system, analytics service, or cloud synchronization.

## Runtime components

### Popup

Location: `entrypoints/popup/`

The popup is responsible for:

- Rendering saved rules
- Collecting and validating rule input
- Creating, editing, deleting, and toggling rules
- Pausing and resuming all interception
- Showing storage errors and explicit enabled state

The popup does not call `declarativeNetRequest` directly. Popup pages are
temporary and disappear when closed, so they are not the owner of active browser
interception state.

`App.tsx` is a thin orchestrator: it wires stores to presentational components
and contains no rule logic. Behavior lives in small, pure, unit-tested modules:

- `action-metadata.ts` — per-action labels, icons, options, summaries, and
  predicate helpers shared by the list, editor, and search
- `rule-search.ts` — search text normalization and the filter pipeline
- `rule-form.ts` — `FormData` to typed draft to saved-rule conversion
- `use-rule-backup.ts`, `use-user-scripts.ts` — hooks for JSON backup
  import/export and the `userScripts` capability check
- `components/` — presentational building blocks (`AppHeader`,
  `InterceptionControl`, `BackupActions`, `RulesToolbar`, `RuleFilters`,
  `RuleCard`, `RulesList`, `ActionFields`, `RuleEditorDialog`, `Field`)

### Zustand stores

Locations:

- `store/rules-store.ts`
- `store/interception-store.ts`
- `entrypoints/popup/editor-store.ts`

The rule store coordinates asynchronous persistence and exposes loading, ready,
and error states. Its storage dependency and clock are injected so state behavior
can be tested without Chrome or Brave.

The editor store holds temporary popup editing state. Domain rules remain in the
rule store and persistent browser storage.

### Persistent storage

Locations: `lib/rule-storage.ts`, `lib/interception-storage.ts`

### Shared pure modules

Browser-agnostic logic is isolated in `lib/` so it can be unit-tested without
the extension runtime:

- `lib/glob.ts` — wildcard pattern matching used by request URL patterns
- `lib/page-matching.ts` — browser extension page-pattern matching
- `lib/page-config.ts` — page-world rule config validation and active-rule
  selection shared by the delay and mock bridges
- `lib/header-operations.ts` — parse, format, and count `name: value` header
  lines
- `lib/rule-schema.ts` — shared schema constants and type guards for rules
- `lib/rule-validation.ts` — validation for every rule action type

Rules are stored under the `rules` key in `browser.storage.local`. Storage is
local to the browser profile and survives browser exits, computer restarts, and
normal extension updates. Removing the extension or browser profile removes the
data.

The global interception state is stored under `interceptionEnabled` and defaults
to enabled for new and existing installations.

Stored values pass runtime shape checks before they enter application state.
Malformed records are ignored rather than compiled into browser rules.

### Background service worker

Location: `entrypoints/background.ts`

The service worker is the synchronization boundary between persistent rules and
the browser request engine. It requests synchronization:

- When the worker loads
- When Echo is installed or updated
- When the browser starts
- When the local `rules` value changes
- When the local `interceptionEnabled` value changes

Synchronization requests are queued so overlapping storage events cannot race
each other.

### Rule compiler

Location: `lib/rule-compiler.ts`

The compiler is a pure function that:

1. Receives all stored Echo rules.
2. Excludes disabled rules.
3. Assigns deterministic positive numeric browser rule IDs.
4. Converts block, redirect, query-parameter, and request/response-header
   actions to Manifest V3 DNR actions.
5. Adds explicit request resource types for Chrome, Brave, and Firefox
   compatibility.

The explicit resource-type condition is required for reliable matching in Brave
and is protected by regression tests.

### Dynamic-rule synchronization

Location: `lib/rule-sync.ts`

Synchronization reads stored and currently installed dynamic rules concurrently,
then calls `updateDynamicRules` once. Existing Echo dynamic rule IDs are removed
and newly compiled rules are added in the same atomic browser operation.

Dynamic rules are scoped to Echo by the browser. Echo cannot replace another
extension's rules.

### CSS injection

Location: `entrypoints/content.ts`, `lib/css-injection.ts`

A local content script runs on permitted HTTP and HTTPS pages. It reads enabled
CSS rules, matches browser extension page patterns, and creates isolated
`style[data-echo-rule-id]` elements. Storage changes replace Echo-managed styles,
so disabling a rule or globally pausing Echo removes the CSS immediately.

CSS source is stored locally. Echo does not download remote styles or require the
`scripting` permission for this feature.

### JavaScript injection

Locations: `lib/user-script-sync.ts`, `entrypoints/background.ts`

The background worker registers enabled JavaScript rules with the browser's
`userScripts` API. Scripts run at `document_idle` in the isolated `USER_SCRIPT`
world. Messaging is disabled and a restrictive CSP is configured when supported.
Synchronization unregisters only Echo-prefixed user scripts before restoring the
current enabled set. Global pause therefore removes registered JavaScript.
Effects already produced in an open document cannot be generically undone and
remain until the page is reloaded or the script performs its own cleanup.

See [`docs/user-script-threat-model.md`](./user-script-threat-model.md) for the
security boundary and explicit non-goals.

### Experimental request delay

Locations: `entrypoints/delay-main.content.ts`, `lib/request-delay.ts`

A packaged main-world bridge wraps page calls to `fetch` and `XMLHttpRequest`.
New delay rules apply on all pages and select calls through their request URL
pattern. A ready/config handshake prevents either execution world from missing
the initial state. Request URL globs are evaluated immediately before a page API
sends its request, and the longest matching delay is applied.

This is not network throttling. It cannot delay navigations, declarative resource
loads, service-worker traffic, browser traffic, or requests that bypass the
page's wrapped APIs. Disabling a rule prevents new delays but does not cancel a
request whose timer has already started.

### Experimental mock JSON responses

Locations: `entrypoints/delay-main.content.ts`, `lib/response-mock.ts`

The same packaged main-world bridge can short-circuit matching page `fetch` and
`XMLHttpRequest` calls with a user-defined JSON body and status code. New mock
rules apply on all pages and select calls through their request URL pattern.
Matching calls do not reach the network.

This is page-level API simulation, not general response-body interception. It
does not affect navigation, declarative resource loads, service workers, other
extensions, or traffic that bypasses the wrapped page APIs.

## Rule data model

Location: `types/rules.ts`

```ts
type InterceptorRule = {
  id: string;
  name: string;
  enabled: boolean;
  urlPattern: string;
  action: RuleAction;
  createdAt: string;
  updatedAt: string;
};

type RuleAction =
  | { type: 'block' }
  | { type: 'redirect'; targetUrl: string }
  | { type: 'modifyQuery'; addOrReplaceParams: QueryParameter[]; removeParams: string[] }
  | { type: 'modifyRequestHeaders'; requestHeaders: HeaderOperation[] }
  | { type: 'modifyResponseHeaders'; responseHeaders: HeaderOperation[] }
  | { type: 'injectCss'; css: string }
  | { type: 'injectJavaScript'; script: string }
  | { type: 'delayRequest'; requestPattern: string; delayMs: number }
  | { type: 'mockJsonResponse'; requestPattern: string; statusCode: number; responseBody: string };
```

`RuleAction` is a discriminated union: every consumer switches on `type`, and
TypeScript enforces exhaustive handling. `RuleDraft` derives the editable
subset (`name`, `enabled`, `urlPattern`, `action`) used by the form pipeline.

Application IDs are UUID strings. Browser DNR IDs are generated numeric IDs and
are not persisted as domain data.

## Data flow

### Create or update

```text
Form input
→ validation
→ Zustand saveRule
→ browser.storage.local
→ storage change event
→ background synchronization queue
→ compile enabled rules
→ atomic dynamic-rule replacement
```

### Enable or disable

```text
Switch change
→ update enabled flag and timestamp
→ persist rule
→ resynchronize all enabled rules
```

A disabled rule remains stored but is absent from the browser's dynamic rules.

### Pause or resume all interception

```text
Global switch change
→ persist interceptionEnabled
→ storage change event
→ remove all dynamic rules while paused, or restore enabled rules when resumed
```

Pausing does not modify or delete any individual rule.

### Delete

```text
User confirmation
→ remove stored rule
→ storage change event
→ dynamic-rule replacement without deleted rule
```

## Permissions and trust boundaries

Echo currently requests:

- `storage`
- `declarativeNetRequestWithHostAccess`
- `<all_urls>`

Broad host access is required because redirect rules can target arbitrary
user-selected websites. The browser executes DNR rules without exposing network
request or server response bodies to Echo. User-authored mock JSON is stored as
local rule configuration.

Security invariants:

- No remote code execution or downloaded scripts
- No backend or telemetry
- No collection of bodies, cookies, authorization headers, or browsing history
- HTTP and HTTPS redirect targets only
- Rule validation before persistence and compilation
- Browser-specific logic isolated behind small typed interfaces

See [`SECURITY.md`](../SECURITY.md) for reporting and disclosure guidance.

## Testing strategy

Unit tests cover:

- URL-pattern, glob, and extension page-pattern matching
- Validation for every rule action type, including duplicates and backups
- Storage normalization, saves, updates, and deletion
- Block, redirect, query-parameter, and header compilation
- Explicit request resource types
- Dynamic-rule replacement and persistent global pause behavior
- Zustand loading, saving, toggling, deletion, and failures
- Popup search text, filtering, action metadata, and the form-to-rule pipeline
- CSS injection, request delay, and JSON mock config parsing

Browser behavior still requires manual integration testing because unit tests do
not execute Chromium's request engine.

Required verification commands:

```bash
npm test
npm run typecheck
npm run build
```

## Browser support

The current production build targets Chromium Manifest V3 and has been manually
tested in Brave. Chrome, Edge, and Opera share the same underlying extension API
model but still require release testing.

A Firefox Manifest V3 build is available via `npm run build:firefox` and
requires Firefox 128+ (MAIN-world content scripts for delay and mock rules).
JS-injection rules are unavailable there because Firefox does not implement the
`userScripts` API. Firefox release testing is pending. Safari is outside the
current MVP scope.

See [`docs/browser-compatibility.md`](./browser-compatibility.md) for the support
matrix and the known Brave DevTools response-header visibility caveat.

## Future boundaries

Manifest V3 can support header and query-parameter transformations, plus
permissioned script/style injection. Echo offers limited page-level Fetch/XHR
delay and JSON-response simulation, but cannot reliably delay arbitrary network
traffic or rewrite general response bodies. Those capabilities require a future
local proxy companion.

See [`docs/roadmap.md`](./roadmap.md) for the planned capability breakdown.
