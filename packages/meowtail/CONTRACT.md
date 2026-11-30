# Meowtail component contract v2

This is the target for Meowtail's exported components and registered component parts. It replaces
v1 outright. Meowtail is alpha, so v2 is a breaking redesign with no compatibility layer: a family
that migrates drops its old props, attributes and callback shapes in the same change, updates its
stories, theme rules, docs and callers, and records the break in the changelog. Nothing keeps
working the v1 way.

v2 takes its conventions from the [UI SDK API guide](https://github.com/vercel-labs/ui/blob/6965fac689a248d9385d23afae296f30ed2e44ac/contributing/api-guide.md)
wherever it describes the same job, so an author or an agent who knows one can predict the
other. Meowtail keeps only its own runtime (MeowJSX Signals, setup once per mount) and its
theme; part identity uses UI SDK's `data-slot`. The reasons for each choice are in the
[UI foundations proposal](../../docs/designs/2026-12-01-meowtail-ui-foundations.md#what-meowtail-takes-from-ui-sdk).
See [the status matrix](CONTRACT-STATUS.md) for the current audit; it still measures v1 until the
audit is rewritten for v2.

## Values and ownership

- Use `value`, `defaultValue` and `onValueChange` for a main value, and `open`, `defaultOpen` and
  `onOpenChange` for visibility. Use `checked` and `pressed` the same way. Use another key only
  for genuinely new state. A disclosure, accordion item or tree item is `open`, not `expanded`.
- A passed value prop is controlled for the mount; when omitted, the component owns a local Signal.
  Switching between controlled and uncontrolled during a mount, or passing both `x` and
  `defaultX`, warns in development.
- A single value is a string and a multiple value is a string array. Nothing selected is `null`,
  never `undefined`, because `undefined` means uncontrolled. Object values take `itemToValue`.
- When a value has three or more shapes, a `mode` string union picks one instead of booleans
  such as `multiple`.
- A component never reports a change on mount. A default the component picks is not a change.

## Change details

Every state callback is `on<Key>Change(value, details)`: the new value first, then the details.
Extra context such as the item goes in the details (`details.value`, `details.group`), never in
extra positional arguments.

```ts
type ChangeDetails<Reason extends string> = {
  reason: Reason;
  source: "mouse" | "touch" | "pen" | "keyboard" | "virtual" | "programmatic" | "agent";
  event?: Event;
  cancel(): void;
  readonly canceled: boolean;
};
```

- `reason` says why, from one shared vocabulary in a single Meowtail module. Each callback exports
  its reason union (`MenuOpenChangeReason`, `TabsValueChangeReason`). Add a reason to the
  vocabulary before a component reports it, named `<part or source>-<input>` in kebab case
  (`trigger-press`, `escape-key`, `outside-press`, `item-press`, `imperative`). Never emit a
  reason such as `none`: every change has a cause. Group dismissals with an exported
  `isDismissal(reason)`.
- `source` is derived from the event, never passed by hand. A change with no event is
  `programmatic`; a change made through the agent bridge is `agent`.
- `cancel()` stops an uncontrolled write; a controlled component ignores it. Change callbacks are
  synchronous so the decision is immediate. For asynchronous confirmation, cancel, then use the
  controller later. `details.event.preventDefault()` stops the browser default, not the change.
- `on<Key>Commit(value, details)` reports a finished interaction (slider release, OTP filled).
  `on<Event>` reports a thing that happened (`onSelect`, `onAction`) with a cancelable event.
- Every dismissable layer takes `dismissible` and `onDismissAttempt({ reason, event })`.

## Controllers

Every component with state exports `create<Name>Controller()` and takes it as a `controller`
prop. A controller is how an application or an agent drives a mounted component from outside its
tree.

- Reads are `get<Key>()` or `is<Key>()`; writes are `set<Key>(value, { reason, event })` for every
  controllable key, plus the verbs the component's parts perform (`open`, `close`, `toggle`,
  `focus`, `clear`, `scrollToEnd`).
- Every write returns `boolean`: `false` when it was canceled, refused (disabled or read-only) or
  changed nothing. A popup's `open({ payload, anchor, signal })` returns a promise that settles
  exactly once, on the next close, abort or unmount, with `{ reason, source, returnValue }`.
- A controller write goes through the same change path as user input, so callbacks, `cancel()` and
  `details.source` behave the same.
- Component contexts stay internal. There is no public `use<Component>()` accessor.

## Liveness and structure

Props a host may change, including `disabled`, `readOnly`, `open`, `value` and `labels`, accept
`MaybeSignal` of their value type and must actually observe signal changes. Structural inputs such
as `items`, `triggers` and `columns` are documented as fixed for the mount, or accept a Signal and
render changing collections with `keyed`. Document the liveness of every prop.

Collections take an `items` data prop only when the component must know items before they render
(typeahead over closed items, shortcuts, filtering, virtualization). The data renders with the same
parts the composition API uses.

## Parts and elements

- Every part carries `data-slot`, written by the part binding: the root's value is the component
  name in kebab case (`data-slot="scroll-area"`) and every other part's is
  `<component>-<part>` (`data-slot="scroll-area-viewport"`). This replaces `data-meowui-part`
  and its `component/part` values. Part names follow one vocabulary: the root is the component; layers over the page are `Content`; regions in the flow are `Panel`; opening parts
  are `Trigger`; collection members are `Item`; fixed names are `Indicator`, `Arrow`, `Title`,
  `Description`, `Label`, `GroupLabel`, `Separator` and `Close`.
- Every part changes its element through `render`, never through `as` or a component-specific
  `href`. `render` takes the part's bindings and its state and returns the element:
  `render={(props, state) => <a {...props} href="/runs/42" />}`. Activating a link part from the
  keyboard calls `el.click()`, so routers and modifier keys work.
- Each part with state exports `<Component><Part>State`, with the same field names as its
  attributes.
- **A feature that needs its own element is a part, not a boolean.** Rendering `SelectSearch` or
  `SelectClear` turns the feature on; there is no `searchable` or `clearable`.
- **One component per ARIA pattern.** A behavior that changes the pattern or the set of parts is a
  separate component; one that only changes presentation is a string option (`presentation`,
  `mode`).
- Parts render default children from state when they have none, and children always replace the
  default.

## Names

The same idea uses the same name in every component:

| Idea                                       | Name                                                  |
| ------------------------------------------ | ----------------------------------------------------- |
| Arrow keys wrap                            | `loop` (default `true`)                               |
| Focus moves selection, or Enter confirms   | `activation: "automatic" \| "manual"`                 |
| Axis                                       | `orientation: "horizontal" \| "vertical"`             |
| Position against an anchor or the viewport | `side`, `align`, `sideOffset`, `alignOffset`          |
| Popup or sheet                             | `presentation: "auto" \| "popup" \| "sheet"`          |
| Page made inert, scroll locked, focus held | `modal: boolean \| "trap-focus"`                      |
| Content kept in the DOM while closed       | `keepMounted`                                         |
| Where focus goes on open and on close      | `initialFocus`, `finalFocus`                          |
| Keyboard shortcut on a trigger or item     | `shortcut="mod+k"`, through the shared shortcut layer |

There is no `dir` prop; direction is read from the DOM. No boolean traps: three or more modes are a
string union. Callbacks follow `on<Key>Change`, `on<Key>Commit` and `on<Event>`.

## DOM state and CSS variables

- Interaction state is boolean presence attributes with `""` as the value. There is no
  `data-state`. Pairs exist only where both sides are styled: `data-open` / `data-closed`,
  `data-checked` / `data-unchecked` / `data-indeterminate`. Single attributes: `data-pressed`,
  `data-selected`, `data-highlighted`, `data-disabled`, `data-readonly`, `data-required`,
  `data-invalid`, `data-pending`, `data-starting-style`, `data-ending-style`.
- Valued attributes describe layout and domain values: `data-orientation`, `data-side`,
  `data-align`, `data-modality` (`keyboard` or `pointer` on popup content), and `data-status` for
  a domain status such as a run or step (`running`, `done`, `error`).
- The same state uses the same attribute on every part that has it. Style options stay under
  `data-option-*`.
- Continuous geometry is a CSS variable named after what it measures, with the component in the
  name (`--scroll-area-overflow-y-start`, `--popup-available-height`). A variable that changes
  every frame is registered as not inherited, so updating it restyles only its element.
- Attributes and variables are written through the shared helpers, so the docs can generate their
  tables from source.

## Shared engines

A component uses the shared engine for its job and never copies its logic:

- **Popup layer**: one `createPopup` with named presets (`menu`, `select`, `combobox`, `popover`,
  `dialog`, `tooltip`, `hoverCard`) owns presence, dismissal layers, focus return, the top layer,
  modal effects and positioning for every overlay.
- **Lists**: one listbox engine with active descendant and typeahead.
- **Roving focus**: one engine for tabs, toolbars, radio groups, segmented controls and menubars.
- **Shortcuts**: one layer-aware manager; no component adds its own global keydown listener.
- **Scrolling**: one `ScrollArea` for every independently scrolling region, including follow-to-end.

## Copy and accessibility

User-visible built-in copy comes from one `labels` object per component with English defaults,
ready for `meowjsx/i18n`. Accessible names come from content or forwarded `aria-*`, and an
author's `id`, `aria-label` and `aria-labelledby` always win. Generate IDs only when an ARIA
reference needs them. Apply the ARIA pattern and keyboard behavior, and pass the pattern check.

## Agent operability

Each component declares the controller methods an agent may call (`agent: ["open", "select"]`).
The agent bridge reports components with their parts, state and declared actions, and acts by
calling those methods, so an agent's change produces `details.source === "agent"` and passes the
same `cancel()` path and permission hook as any other change. `data-agent-confirm`,
`data-agent-hidden` and `data-agent-secret` mark parts that need confirmation, are not reported,
or report no value. DOM-level clicks remain a fallback for host markup only.

## Styling boundary

Parts are identified by `[data-slot]`; host styles must not reach library parts through element
or `data-slot` selectors. Other libraries, shadcn/ui among them, also write `data-slot` with
overlapping names such as `card-header`, so every theme selector stays scoped under its theme root
and never matches a bare `[data-slot]` elsewhere on the page. Theme rules move into named cascade layers so the order of reset,
library and application rules is explicit. The layer names and order are settled by the
[layer spike](../../docs/designs/2026-12-01-meowtail-ui-foundations.md#cascade-layers) and then
written here. Until then theme rules stay zero-specificity and unlayered.

## Definition of done

A component is **Stable** only when all of the following hold:

1. Its API meets this contract, with every prop's liveness documented.
2. It uses the shared engines for interaction and passes an ARIA pattern check where applicable.
3. Its stories cover applicable default, disabled, invalid, loading, empty, long-content and RTL
   states, rendered by the story matrix in every theme, light and dark, wide and phone.
4. Its documentation follows this order: Overview, Anatomy (parts), Usage, Examples, Keyboard,
   Accessibility, Theming (options and tokens), API, Agent notes. The API section's props, part
   state, reasons, data attributes, CSS variables and controller tables are generated from source.
   Every public prop appears in at least one example.
5. It has a machine manifest entry generated from source, never maintained by hand, including its
   declared agent actions.
6. Its entry stays within the per-entry gzip size budget checked in CI.

A component missing any Stable item is **Beta**; a new or unproven component is **Experimental**.
The docs page and catalog show status, and the docs home shows counts. A status is not proof of
installation or release acceptance.
