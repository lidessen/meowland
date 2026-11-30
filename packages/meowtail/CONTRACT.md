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
  for genuinely new state. A disclosure or accordion item is `open`. A tree's selection is
  `value` with a `mode`, and its expanded items are `expanded: string[]`, the one tree-specific
  key. Sort order and page are genuinely new keys (`sort`, `page`) with the same triple. A dialog
  reports closing through `onOpenChange` with a reason, never through `onClose`, `onCancel` or
  `onConfirm`.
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
  and its `component/part` values. Part names follow one vocabulary: the root is the component;
  layers over the page are `Content`; regions in the flow are `Panel`; opening parts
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

## Composition

A component is assembled from its parts, not configured through props that carry markup.

- **No markup props.** A prop never takes a `Child` for a region the component lays out: no
  `title`, `description`, `actions`, `message`, `icon`, `label` or `error` props carrying
  content. Each is a part (`DialogTitle`, `DialogDescription`, `ToastAction`, `FieldLabel`,
  `FieldError`). A styled component may ship a ready-made composition of its parts, but that
  composition is built from the same public parts an application can use.
- **Triggers are parts.** `PopoverTrigger`, `MenuTrigger` and `TooltipTrigger` wrap the
  application's element through `render`. No component takes a `trigger: (bindings) => Child`
  function.
- **References wire themselves.** `Title`, `Description`, `Label` and `Error` parts connect
  `aria-labelledby`, `aria-describedby`, `for` and `aria-controls` automatically, including on
  the server. There are no `labelledBy`, `describedBy`, `triggerId`, `htmlFor`, `descriptionId`
  or `errorId` props; an author's own `id` on a part wins and every reference follows it.
- **Names come from content or `aria-*`.** No `label: string` prop names a component (`Tabs`,
  `Toolbar`, `TreeView`, `Accordion`, `Checkbox`). A component with no visible name takes
  `aria-label` or `aria-labelledby` and warns in development when it has neither. A visible label
  is a `Label` part; there is no `labelHidden`.
- **The pattern fixes the role.** No `role` prop overrides a component's ARIA role. A different
  role is a different component; a toast's urgency is a typed `priority: "normal" | "high"`.
- **One component per job.** A themed native element and a complete widget for the same job are
  one component with parts: `Dialog` replaces both `Dialog` and `Modal`.
- **Overlays from code.** An overlay host renders overlays opened from code: `await confirm({...})`
  resolves with the chosen action, and `toast({...})` adds to a `ToastRegion` queue with
  `side`, `align` and a maximum visible count.

## Names

The same idea uses the same name in every component:

| Idea                                       | Name                                                             |
| ------------------------------------------ | ---------------------------------------------------------------- |
| Arrow keys wrap                            | `loop` (default `true`)                                          |
| Focus moves selection, or Enter confirms   | `activation: "automatic" \| "manual"`                            |
| Axis                                       | `orientation: "horizontal" \| "vertical"`                        |
| Position against an anchor or the viewport | `side`, `align`, `sideOffset`, `alignOffset`, `collisionPadding` |
| What a popup is placed against             | `anchor`: an element, a rect, a point or a getter of one         |
| Collection data                            | `items`, never `options`, `entries` or `rows`                    |
| Popup or sheet                             | `presentation: "auto" \| "popup" \| "sheet"`                     |
| Page made inert, scroll locked, focus held | `modal: boolean \| "trap-focus"`                                 |
| Content kept in the DOM while closed       | `keepMounted`                                                    |
| Where focus goes on open and on close      | `initialFocus`, `finalFocus`                                     |
| Keyboard shortcut on a trigger or item     | `shortcut="mod+k"`, through the shared shortcut layer            |

There is no `placement`, `anchorRect`, `anchorElement` or `matchTriggerWidth`: a theme or
application sizes content with `--anchor-width`. There is no `dir` prop; direction is read from
the DOM. No boolean traps: three or more modes are a
string union. Callbacks follow `on<Key>Change`, `on<Key>Commit` and `on<Event>`.

## DOM state and CSS variables

- Interaction state is boolean presence attributes with `""` as the value. There is no
  `data-state`. Pairs exist only where both sides are styled: `data-open` / `data-closed`,
  `data-checked` / `data-unchecked` / `data-indeterminate`. Single attributes: `data-pressed`,
  `data-selected`, `data-highlighted`, `data-disabled`, `data-readonly`, `data-required`,
  `data-invalid`, `data-pending`, `data-starting-style`, `data-ending-style`.
- Valued attributes describe layout and domain values: `data-orientation`, `data-side`,
  `data-align`, `data-modality` (`keyboard` or `pointer` on popup content), and `data-status` for
  a domain status.
- A domain status uses one exported vocabulary, `WorkStatus`: `queued`, `running`, `waiting`,
  `success`, `warning`, `error`, `canceled`, `idle` and `unknown`. Every status carrier (status
  dots, badges, steps, tool calls, runs, timeline items and the JSON entry) takes `status` of that
  type and writes `data-status`. A status is never a style option, and there are no alternative
  spellings.
- The same state uses the same attribute on every part that has it.
- Continuous geometry is a CSS variable named after what it measures, with the component in the
  name (`--scroll-area-overflow-y-start`, `--popup-available-height`). A variable that changes
  every frame is registered as not inherited, so updating it restyles only its element.
- Attributes and variables are written through the shared helpers, so the docs can generate their
  tables from source.

## Style options

Style options are the theme's axes, written as `data-option-*`. Axis names are fixed: `variant`
for the visual treatment, `tone` for the semantic color, `size` for the control ladder, and the
layout axes (`gap`, `align`, `justify`, `columns`) on layout components. A new axis name needs a
reason none of these covers. An option never carries state or status, and never duplicates a
prop: if the component's behavior reads it, it is a prop. A value names one thing on its axis: a
treatment value never encodes a color or a domain action. Button's `variant` is `solid`, `soft`,
`outline` or `quiet` and its `tone` is `neutral`, `accent` or `danger`; there is no `stop`
variant, since stopping work is a composition's action, not a look.

Spacing has one vocabulary. Layout `gap` takes the spacing roles by name, `none`, `group`,
`section` and `panel`, the same names as `uiTokens.space`. There is no second scale of
`compact`, `normal` and `relaxed`.

## Forms

Form controls are native elements or form-associated, so forms submit before hydration and without
a framework. Every control takes `name`, `form`, `required`, `readOnly` and `disabled`, writes
`data-required`, `data-readonly`, `data-disabled` and `data-invalid`, handles form reset and a
disabled `fieldset`, and keeps native validity. `Field` provides `FieldLabel`,
`FieldDescription` and `FieldError` parts that wire to the control inside it; `invalid` is
`true`, `false` or left out for the browser to decide.

## Component declaration

A component's `meta` is its single declaration: name, parts, each prop's kind and liveness, each
part's state fields, reason unions, controller methods, agent actions and style options. The
contract audit, the machine manifest, the generated docs tables and the JSON entry's schemas all
read it. Nothing about a component's public surface is written by hand in a second place. There is
one static field: development tools extend `meta` instead of a separate `metadata`.

A component is self-describing. Rendering a component that carries `meta` binds its parts,
`data-slot` values and style options without registration, so a component that is imported and
rendered always looks and behaves the same. Registration exists only to replace a component, and a
replacement names the component it replaces; registering a second component under an existing
name is an error, never a silent override. Meowtail parts are extended through `render`, events
and controllers, not by attaching runtime shadows to library parts.

## Public names

The package is Meowtail and its public names say so: `createMeowtail`, `meowtailComponents`,
`createMeowtailTheme`, with one way to install (the runtime plugin). The MeowUI names
(`createMeowUI`, `installMeowUI`, `meowUIComponents`, `createMeowUITheme`, `MeowUI*` types) are
removed. Attributes written by MeowCSS's theme binding carry MeowCSS's name
(`data-meowcss-theme`, `data-meowcss-scope`, `data-meowcss-color-scheme`), because MeowCSS owns
them and does not know about UI. Component names use the familiar name when the behavior matches
it (`RadioGroup`, `Fieldset`, `Kbd`, `NavigationRail`), and keep a specific name only when a
familiar one would promise different behavior.

Class names are composed with one helper, `cn`: it accepts strings, `ui` values, lists and
Signals, resolves conflicting Tailwind utilities, and its result also expands inside a theme rule.
There is no second helper with an overlapping job.

## Shared engines

A component uses the shared engine for its job and never copies its logic:

- **Popup layer**: one `createPopup` with named presets (`menu`, `select`, `combobox`, `popover`,
  `dialog`, `tooltip`, `hoverCard`) owns presence, dismissal layers, focus return, the top layer,
  modal effects and positioning for every overlay.
- **Lists**: one listbox engine with active descendant and typeahead.
- **Roving focus**: one engine for tabs, toolbars, radio groups, segmented controls and menubars.
- **Shortcuts**: one layer-aware manager; no component adds its own global keydown listener.
- **Scrolling**: one `ScrollArea` for every independently scrolling region, including follow-to-end.
- **Positioning**: one `position(anchor, element, options)` that writes `data-side`, `data-align`
  and the `--anchor-*`, `--available-*` and `--transform-origin` variables.
- **Presence**: one enter and exit helper that writes `data-starting-style` and
  `data-ending-style` and keeps content mounted until its exit finishes.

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
and never matches a bare `[data-slot]` elsewhere on the page. Theme rules move into named cascade
layers so the order of reset, library and application rules is explicit. The layer names and order are settled by the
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
