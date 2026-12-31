# Finite JSON UI catalog

`meowtail/json` provides two finite catalogs for host-supplied JSON views. Both reuse the existing Meowtail components through `meowjsx/json`; they do not copy the renderer, the theme, component implementations, or business stores, and they do not reflect arbitrary properties from TypeScript's open Props.

| Catalog API                       | Components in order                         | Intended use                                                                            |
| --------------------------------- | ------------------------------------------- | --------------------------------------------------------------------------------------- |
| `createMeowtailCatalog()`         | `AssistantView`, `Button`, `Input`, `Stack` | Existing full catalog, including the Assistant and its finite message contract.         |
| `createMeowtailControlsCatalog()` | `Button`, `Input`, `Stack`                  | Control-only hosts that need a smaller import graph without the Assistant or chat code. |

`createMeowtailCatalog()` keeps its public API, component order, definitions, and validation schemas unchanged. `createMeowtailControlsCatalog()` contains only `Button`, `Input`, and `Stack`; `AssistantView`, `Table`, `Chart`, and any other unknown component name are rejected during JSON admission with an `unknown_component` `JsonViewError`. Neither catalog adds JSON support for `Table`, `Chart`, or components outside the table above.

Both catalogs reuse the same split component definition modules, so `Button`, `Input`, and `Stack` have the same definition identity in both maps. `assistantJsonSchemas` remains exported for the full Assistant schema set.

## Tree-shaking isolation

Component definitions live in separate modules under `src/json/definitions/`. The controls catalog imports only the `Button`, `Input`, and `Stack` definitions and the shared schema helpers. Importing `createMeowtailControlsCatalog` from `meowtail/json` therefore does not pull in `AssistantView`, chat components or the chat style family, `marked`, or the syntax highlighter (`shiki` and syntax-highlighting modules). A bundler can drop those modules from a controls-only view.

The theme is a separate host choice. A host that renders `AssistantView` or anything from `meowtail/chat` assembles `defineMeowtailTheme({ families: [chatStyles] })`; a controls-only host can use `defineMeowtailTheme()` without chat styles. The size-budget fixtures mount both catalogs under the same full theme including `chatStyles` so their measured difference isolates the catalog difference.

## Full catalog example

```ts
import { createJsonView, parseJsonView } from "meowjsx/json";
import { signal, type ReadableSignal } from "meowjsx/signal";
import type { AssistantDraft, AssistantMessage } from "meowtail/chat";
import { createMeowtailCatalog } from "meowtail/json";

const catalog = createMeowtailCatalog();
const messages = signal<readonly AssistantMessage[]>([]);
const draft = signal<AssistantDraft>({ text: "", attachments: [] });
const view = parseJsonView(
  {
    component: "AssistantView",
    props: {
      messages: { $binding: "messages" },
      draft: { $binding: "draft" },
      onDraftChange: { $action: "draft.change" },
      onSubmit: { $action: "submit" },
    },
  },
  catalog,
);
const child = createJsonView(view, {
  catalog,
  bindings: new Map<string, ReadableSignal<unknown>>([
    ["messages", messages],
    ["draft", draft],
  ]),
  actions: new Map<string, (...args: any[]) => unknown>([
    [
      "draft.change",
      ({ value }: { value: AssistantDraft }) => {
        draft.value = value;
      },
    ],
    ["submit", (snapshot: AssistantDraft) => ({ accepted: snapshot.text.trim().length > 0 })],
  ]),
});
```

`messages` is required. Messages support six explicit branches: text/code/process/attachments/tool/task; process steps, activity, background work, questions, model options, read state, drafts, and submission snapshots use finite schemas. `assistantJsonSchemas` and the catalog reuse the same definitions, so validation, descriptions, and type associations are not maintained in separate copies. A controlled draft must be wired to `onDraftChange` or set to read-only; whether a submission is accepted is still decided by the host explicitly returning `{accepted:true}`.

The tool branch accepts label/summary/status/statusLabel, lazy input/output/outputSummary, maxLines/defaultOpen,
and canRetry/canCancel plus retryDisabled/cancelDisabled. outputSummary is visible only in the expanded body; the collapsed summary uses summary.
canRetry/canCancel only control action visibility and grant no permission; the `onToolAction` action passes only the validated messageId, partId, and
`"retry" | "cancel"`; execution eligibility and result updates are the host's responsibility. The task branch accepts title, status, description, separate executionText/replyText,
labeled progress, and finite steps, and renders the same `Task`. This is not a separate Task/Tool JSON entry,
and it provides no recursive task tree, children/footer slots, or arbitrary object interpretation.

This slice supports serialized attachment metadata (id/name/url/mediaType/sizeBytes) and does not support File, local file upload, attachment callbacks, renderPart/renderWorkDetail, or headerActions/composerTrailing slots. Use the full `meowtail/chat` JSX API when these capabilities are needed. JSON provides no `onAttach` and turns off the local file selection entry with the finite default `allowAttachments: false`; an explicit true is rejected. Text editing, sending, and displaying/removing existing attachments still work. Networking, permissions, persistence, data protocols, and uploads always belong to the host.

## Controls catalog and dynamic JSON views

`createMeowtailControlsCatalog()` is meant for host-supplied JSON specs that render controls only. A host owns the JSON spec, the live state bindings, and the action handlers; the JSON view never reaches into host business state on its own.

```ts
import { createJsonView, parseJsonView } from "meowjsx/json";
import { signal, type ReadableSignal } from "meowjsx/signal";
import { createMeowtailControlsCatalog } from "meowtail/json";

const catalog = createMeowtailControlsCatalog();
const spec = {
  component: "Stack",
  props: { gap: "group" },
  children: [
    {
      component: "Input",
      props: {
        type: "search",
        value: { $binding: "query" },
        placeholder: "Search tasks",
        onValueChange: { $action: "query.change" },
      },
    },
    {
      component: "Button",
      props: { onAction: { $action: "apply" } },
      children: "Apply filter",
    },
  ],
} as const;

const query = signal("");
const applied = signal("");
const view = parseJsonView(spec, catalog);
const child = createJsonView(view, {
  catalog,
  bindings: new Map<string, ReadableSignal<unknown>>([["query", query]]),
  actions: new Map<string, (...args: any[]) => unknown>([
    [
      "query.change",
      ({ value }: { value: string }) => {
        query.value = value;
      },
    ],
    [
      "apply",
      () => {
        applied.value = query.value;
      },
    ],
  ]),
});
```

A `$binding` property reads a `ReadableSignal` supplied in the host `bindings` map; a controlled component refuses a change if the host leaves its binding unchanged. A `$action` property calls a callback supplied in the host `actions` map. The callback receives validated data only, never native events or local `cancel()` functions.

`Button` sends `{ value: null, reason, source }` to a host action bound to `onAction`. `Input`
sends `{ value, reason, source }` to a host action bound to `onValueChange`, with the validated
next string as `value`. Assistant `onDraftChange`, `onModelChange`, and `onReasoningChange` send
the same envelope with the draft or selected string as `value`. Native events and the local
`cancel()` function do not cross the JSON boundary; a controlled host refuses a change by keeping
its binding unchanged. JSON view admission accepts the listed properties and finite host
references. A component joins the catalog through an explicit JSON definition.

The JSON `Input.type` accepts `text`, `search`, `tel`, `url`, `email` and `password`.

## Mounting and cleanup

Mount the JSON child with the Web renderer and release every host resource when the panel is removed. `web.render(child, root)` returns a mount result whose `unmount()` removes the rendered tree. The host also stops focus modality tracking, theme application, and the mounted stylesheet; keep the release steps in reverse order and on the error path.

```ts
import { createRuntime } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { applyTheme, mountStyles } from "meowcss/web";
import { createMeowtail } from "meowtail/registry";
import { defineMeowtailTheme } from "meowtail/theme";
import { installFocusModality } from "meowtail/web";

function mountJsonPanel(root: HTMLElement): () => void {
  // `theme = defineMeowtailTheme({ families: [chatStyles] })` when the page also uses chat components.
  const theme = defineMeowtailTheme();
  const runtime = createRuntime({ plugins: [createMeowtail()] });
  const web = createWebRenderer(runtime);
  const document = root.ownerDocument;
  const stopStyles = mountStyles(document, theme.cssText);
  const stopTheme = applyTheme(root, theme);
  const stopFocus = installFocusModality(document);

  function release() {
    stopFocus();
    stopTheme();
    stopStyles();
  }

  try {
    // Build `child` from your JSON spec, bindings, and actions as above.
    const mounted = web.render(child, root);
    return () => {
      mounted.unmount();
      release();
    };
  } catch (error) {
    release();
    throw error;
  }
}
```

`unmount()` empties the mounted container and removes its theme root attributes. After the last mount releases the stylesheet and focus modality tracker, the host's style element and focus-modality attribute are removed as well.
