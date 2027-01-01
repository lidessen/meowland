# Meowtail component contract v2

This is the target for Meowtail's exported components and registered component parts. It replaces
v1 outright. Meowtail is alpha, so v2 is a breaking redesign with no compatibility layer: a family
that migrates drops its old props, attributes and callback shapes in the same change, updates its
stories, theme rules, docs and callers, and records the break in the changelog. Nothing keeps
working the v1 way. The maintainer's authorization covers the MeowJSX and MeowCSS contract changes
v2 needs as well.

v2 takes its conventions from the [UI SDK API guide](https://github.com/vercel-labs/ui/blob/6965fac689a248d9385d23afae296f30ed2e44ac/contributing/api-guide.md)
wherever it describes the same job, so an author or an agent who knows one can predict the
other. Meowtail keeps only its own runtime (MeowJSX Signals, setup once per mount) and its
theme; part identity uses UI SDK's `data-slot`. Where UI SDK assumes a component re-renders,
v2 states the MeowJSX form. The reasons for each choice are in the
[UI foundations proposal](../../docs/designs/2026-12-01-meowtail-ui-foundations.md#what-meowtail-takes-from-the-upstream-library),
and the [challenger review](../../docs/designs/2026-12-01-meowtail-ui-foundations.md#challenger-review)
records what changed after review. See [the status matrix](CONTRACT-STATUS.md) for the current
v2 static audit and the remaining findings by component.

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
- `source` is derived from the event. A change with no event is `programmatic`. The agent bridge
  sets `source: "agent"` internally. When an item press closes a menu and its ancestors, each
  closure shares the action's source and exposes the event that can still cancel the browser
  default. No public API accepts a `source`.
- `cancel()` stops the change: an uncontrolled component skips its write, and a controlled
  component does not ask its owner for the new value. Change callbacks are synchronous so the
  decision is immediate. For asynchronous confirmation, cancel, then use the controller later.
  `details.event.preventDefault()` stops the browser default, not the change.
- `on<Key>Commit(value, details)` reports a finished interaction (slider release, OTP filled).
  `on<Event>` reports a thing that happened (`onSelect`, `onAction`) with a cancelable event.
- Every dismissable layer takes `dismissible` and `onDismissAttempt({ reason, event })`.

## Async actions

An action handler (`onAction` on a button, a dialog's close action, a toast action) may return a
promise. While it is pending the part writes `data-pending`, sets `aria-busy`, ignores repeated
activation and keeps focus. A rejection writes `data-error` on the part and is announced through
the shared announcer; the component does not invent its own error copy beyond its `labels`.
Change callbacks are never async.

## Controllers

Signals already control values: a host that owns a value passes it as a Signal. A controller adds
what Signals cannot express, so every component with verbs or with state an agent may change
exports `create<Name>Controller()` and takes it as a `controller` prop.

- The verbs the component's parts perform: `open`, `close`, `toggle`, `focus`, `clear`,
  `scrollToEnd`. Reads are `get<Key>()` or `is<Key>()`.
- `set<Key>(value, { reason, event })` exists so that writes from the application and the agent
  bridge pass through the same change path as user input: the change callback runs with details,
  `cancel()` applies, and disabled or read-only state refuses it. A host that only wants to change
  a value it owns writes its Signal instead.
- Every write returns `boolean`, as in UI SDK: `false` when it was canceled, refused or changed
  nothing; a controlled component returns `true` once it has asked its owner, before the new value
  comes back. A popup's `open({ payload, anchor, signal })` returns a promise that settles exactly
  once, on the next close, abort or unmount, with `{ reason, source, returnValue }`.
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

- Every part carries `data-slot`, written by MeowJSX's part binding. The root's value is the
  component name (`data-slot="scroll-area"`); every other part's is the component name, a hyphen
  and the part name, with a camelCase part name converted to kebab case
  (`assistant-view/activityHeader` becomes `assistant-view-activity-header`). This replaces
  `data-meowui-part` and its `component/part` values.
- Slot values are unique across the library. A first-use check and a unit test fail when
  two parts produce the same value. Today `page/header` and `page-header`, and
  `message/actions` and `message-actions`, collide; the colliding part is renamed, or
  removed where it only wraps the component of the same name.
- `data-slot` is for CSS and for people reading the DOM. Code never parses it: the agent bridge,
  Meowslides diagnostics and Meowbook capture read the part descriptor MeowJSX associates with the
  node, and only nodes with a descriptor are Meowtail parts.
- Part names follow one vocabulary: the root is the component; layers over the page are
  `Content`; regions in the flow are `Panel`; opening parts are `Trigger`; collection members are
  `Item`; fixed names are `Indicator`, `Arrow`, `Title`, `Description`, `Label`, `GroupLabel`,
  `Separator` and `Close`. Four more names cover the structure that remains:
  - `Body`: a component's main content region inside its own surface, beside a header or footer.
  - `List`: the container of a component's items (`TabsList`, the list of a `Pagination`).
  - `Row`: one horizontal line inside an item or a record (a tree item's row, a table row).
  - `Option`: a choice in a listbox or a native select (`NativeSelectOption`).

  `surface` in `PromptInput` and `ComposerPanel`, the bordered writing area that holds the field
  and its actions, stays: no name above fits it, and `Panel` would read as `composer-panel-panel`.

- Every part changes its element through `render`, never through `as` or a component-specific
  `href`. Setup runs once, so `render` is called once per mount, not per change. It receives the
  part's bindings and its state, and returns the element:
  `render={(props, state) => <a {...props} href="/runs/42" />}`. A part that has no state calls
  `render` with `props` only, so its callback takes one argument. The bindings include the part's
  `ref`; spreading them, or forwarding `props.ref` to the host element, is required. The state
  fields are read-only Signals, so the element binds them like any other Signal. Activating a link
  part from the keyboard calls `el.click()`, so routers and modifier keys work.
  When the element comes from another component, compose its ref with `composePartRef`. The outer
  part supplies the DOM slot and the descriptor seen by tools. MeowJSX only records the inner
  parts as `appearanceParts` on the vnode; the `meowcss/meowjsx` style plugin (installed by
  `createMeowtail()`) writes `data-meowcss-part` and applies the inner part's styles and options.
- Each part with state exports `<Component><Part>State`, an object of read-only Signals named like
  its attributes. MeowJSX's part descriptor field that holds the component's props is renamed
  `componentProps`, so `state` means one thing.
- **A feature that needs its own element is a part, not a boolean.** Rendering `SelectSearch` or
  `SelectClear` turns the feature on; there is no `searchable` or `clearable`.
- **One component per ARIA pattern.** A behavior that changes the pattern or the set of parts is a
  separate component; one that only changes presentation is a string option (`presentation`,
  `mode`). `AlertDialog` is its own component, because the `alertdialog` pattern requires a
  response; `RiskConfirmation` composes it.
- Parts render default children from state when they have none, binding them to the state's
  Signals, and children always replace the default.

## Composition

A component is assembled from its parts, not configured through props that carry markup.

- **No markup props.** A prop never takes a `Child` for a region the component lays out: no
  `title`, `description`, `actions`, `message`, `icon`, `label` or `error` props carrying
  content. Each is a part (`DialogTitle`, `DialogDescription`, `ToastAction`, `FieldLabel`,
  `FieldError`). A styled component may ship a ready-made composition of its parts, but that
  composition is built from the same public parts an application can use.
- **Triggers are parts.** `PopoverTrigger`, `MenuTrigger`, `TooltipTrigger`, `HoverCardTrigger`
  and the other overlay triggers wrap the application's element through `render`. No component
  takes a `trigger: (bindings) => Child` function.
- **References wire themselves.** `Title`, `Description`, `Label` and `Error` parts connect
  `aria-labelledby`, `aria-describedby`, `for` and `aria-controls` automatically, also in static
  HTML from `renderToHtml`. There are no `labelledBy`, `describedBy`, `triggerId`, `htmlFor`,
  `descriptionId` or `errorId` props; an author's own `id` on a part wins and every reference
  follows it.
- **Names come from content or `aria-*`.** No `label: string` prop names a component (`Tabs`,
  `Toolbar`, `Tree`, `Accordion`, `Checkbox`). A component with no visible name takes
  `aria-label` or `aria-labelledby` and warns in development when it has neither. A visible label
  is a `Label` part; there is no `labelHidden`.
- **The pattern fixes the role.** No `role` prop overrides a component's ARIA role (today
  `Popover` and `Alert` accept one). A different role is a different component; a toast's urgency
  is a typed `priority: "normal" | "high"`.
- **One component per job.** A themed native element and a complete widget for the same job are
  one component with parts: `Dialog` replaces both `Dialog` and `Modal`.
- **Plain text is data, not markup.** A prop typed `string` (a chat header's `title`, a tool
  call's `tool`, a chart's `title`, a record's `summary`) carries the row's own text and is not a
  markup prop. A `label: string` prop is still not allowed: an accessible name is `aria-label`
  and visible text is children or a part. An `icon` that names a library glyph is an `IconName`,
  not a `Child`.
- **Hoisting a part.** A part that must sit outside the owner's content wrapper (the message
  action group, a form's actions) either sorts itself with CSS `order` or is hoisted by the owner
  from its children by component identity; the owner documents which. Owners that hoist use the
  shared `takeParts` helper: only direct children are lifted, in any written order. The owner
  renders what it lifted inside a region it provides, and each lifted part checks that region
  during setup. A part wrapped in another element, Fragment or Signal is not lifted, so in
  development it throws and names itself and its owner (`SidebarHeader must be a direct child of
  Sidebar`) instead of staying in the content unnoticed.
- **Shells own their narrow layout.** An application shell is a provider with the parts it
  arranges: `SidebarProvider` holds one `Sidebar` beside one `SidebarInset`, and `SidebarTrigger`
  toggles the sidebar. The provider decides compact from its own inline size against a theme
  breakpoint, never from the viewport, and the theme applies the same breakpoint as a container
  query so static HTML is right before any script runs. The sidebar mounts once. When the shell is
  compact the provider presents that same element as a modal drawer (it moves the node into the
  drawer's dialog, so descriptors, refs and ids stay), and `compactLayout="none"` leaves the
  narrow navigation to the host, which binds it to the `state` the provider passes to `render`. A
  layout change that closes the drawer is not an open change: no `onOpenChange` runs. A block does
  not repeat this with `matchMedia`; the audit rejects a viewport size query in a component
  source.
- **One component per job: icon mode is a presentation of `Sidebar`.** `Sidebar
  collapsible="icon"` collapses to the icon column; there is no separate rail component (the
  `NavigationRail` family is retired and listed in the audit). Collapsing is the shell's open
  state, so the trigger and the controller drive it, and `data-collapsed` says it is collapsed.
  Everything else about the collapsed look is a theme rule on parts the author already composed:
  hidden labels, descriptions, meta and search, a badge shrunk to a dot, and a header and footer
  reduced to their first child. The one behavior is a tooltip with the item's label, which does
  not repeat the accessible name as a description. The rail's hover and focus overlay expansion
  is not kept.
- **Overlays from code.** `createOverlayHost()` returns a host bound to one runtime, rendered by
  `<OverlayHost host={host} />`. `await host.confirm({...})` resolves with the chosen action and
  renders an `AlertDialog`; `host.toast({...})` adds to the host's `ToastRegion` queue with
  `side`, `align` and a maximum visible count. There are no module-level `confirm()` or `toast()`
  functions, so separate runtimes stay isolated.

### Exceptions

Two feature booleans stay, and `scripts/contract-audit.ts` allows exactly these two by name:

- `CodeBlock.showLineNumbers`: the line numbers are generated gutter content of the same code
  surface, not an element a host composes or replaces, so there is no part to render for them.
- `Tool.collapsible`: collapsing a tool call toggles the presentation of parts the row
  already has (its header, input and output); it adds and removes no element of its own.

Any other `searchable`, `clearable`, `collapsible`, `closable`, `copyable`, `expandable`,
`resizable`, `removable` or `show*`, `hide*`, `with*`, `enable*` boolean is an audit finding.

The audit rejects every prop other than `children` whose type is `Child`, `MaybeSignal<Child>` or a
union containing one. A function that returns a `Child` (`render`, a cell or part renderer) is not
markup. Four props are allowlisted by `Symbol.prop`:

- `AssistantView.headerActions` and `AssistantView.composerTrailing`: host controls slotted into
  regions whose wrapper the data-driven Assistant already owns (`ChatHeaderActions` and the
  composer's trailing choices), so a part would only add a second wrapper around the same content.
- `Terminal.rows`: data. These are the pre-rendered lines the block windows with a head and tail
  disclosure, not a region of the block.
- `Sources.answer`: the search record's own answer content, carried beside its `items` data.

The audit rejects a component source that writes `data-tone`, `data-variant`, `data-active`,
`data-option-*` or `data-slot` by hand: style options and parts write them through the shared
helpers. It also rejects a `matchMedia` call with a `min-` or `max-` width or height query in a
component source (a preference such as `prefers-reduced-motion` stays), and a literal string in `aria-label`, `aria-roledescription`, `title` or
`placeholder`, and in an `announce("...")` call, inside `src/components` and `src/chat`: built-in
copy comes from `labels`. It rejects the same copy written another way: a `?? "Text"` fallback
(also through a ternary branch) that does not follow a `labels` lookup, a label-like destructured
default (`title = "Text"`), capitalized prose written as JSX text or as a `children` string. A
fallback after `labels` (or its resolved `words` alias) is the default of that label and stays.
One literal is allowlisted by path, attribute and text:

- `markdown-blocks.ts`: the escaped title of a Markdown link, the document author's text rather
  than copy the library chose.

The audit also rejects a `label: string` prop and the retired names above. A prop removed since a
published release stays typed `name?: never` on the symbol that dropped it, listed by symbol in the
audit's `retiredPropMarkers`: part props accept native and unknown props, so an unmarked removal
would compile at a stale call site and reach the DOM as an attribute. A retired prop is added to
that map in the change that removes it, with a one-line JSDoc naming its replacement. A component with an
`on<Key>Change` prop must export a `create<Name>Controller`, and each such callback takes
`(value, details)`. One component is exempt, by name in the audit's `controllerAllowlist`:

- `CredentialSource`: a stateless, host-owned form. It holds no state, has no parts and takes
  every value as a prop fixed for the mount, so a controller would have nothing to read or write.
  Its inner Inputs still report each edit, including an agent's, through its callbacks.

## Names

The same idea uses the same name in every component:

| Idea                                       | Name                                                             |
| ------------------------------------------ | ---------------------------------------------------------------- |
| Arrow keys wrap                            | `loop` (default `true`)                                          |
| Focus moves selection, or Enter confirms   | `activation: "automatic" \| "manual"`                            |
| Axis                                       | `orientation: "horizontal" \| "vertical"`                        |
| Position against an anchor or the viewport | `side`, `align`, `sideOffset`, `alignOffset`, `collisionPadding` |
| What a popup is placed against             | `anchor`: an element, a rect, a point or a getter of one         |
| Collection data                            | `items`                                                          |
| The item for the current page or step      | `current`, written as `data-current` and `aria-current`          |
| Popup or sheet                             | `presentation: "auto" \| "popup" \| "sheet"`                     |
| Page made inert, scroll locked, focus held | `modal: boolean \| "trap-focus"`                                 |
| Content kept in the DOM while closed       | `keepMounted`                                                    |
| Where focus goes on open and on close      | `initialFocus`, `finalFocus`                                     |
| Hover open and close timing                | `delay`, `closeDelay`                                            |
| A menu item closes its menu                | `closeOnSelect`                                                  |
| A selected item can be cleared by pressing | `deselectable`                                                   |
| Data carried by a popup between opens      | `payload`                                                        |
| Keyboard shortcut on a trigger or item     | `shortcut="mod+k"`, through the shared shortcut layer            |

Collection data uses `items`. Structural terms keep their names, such as a
grid's `rows` and `columns` tracks. There is no `placement`, `anchorRect`, `anchorElement` or
`matchTriggerWidth`: a theme or application sizes content with `--anchor-width`.
Use `--anchor-fit-width` to fall back to the trigger width when a point has no width.
Direction is read from the DOM. Use a string union for three or more modes.
Callbacks follow `on<Key>Change`, `on<Key>Commit` and `on<Event>`.

Popover defaults to `presentation="popup"` and non-modal behavior. Explicit `"auto"` selects a
sheet at 480px and below, using the nearest size container or the trigger's document viewport.
The default for a sheet is `modal="trap-focus"`. Only explicit `modal={true}` makes the
background inert and locks document scrolling. The other popup presets settle these choices as
each family migrates.

## DOM state and CSS variables

- Interaction state is boolean presence attributes with `""` as the value. There is no
  `data-state`. Pairs exist only where both sides are styled: `data-open` / `data-closed`,
  `data-checked` / `data-unchecked` / `data-indeterminate`. Single attributes: `data-pressed`,
  `data-selected`, `data-current`, `data-highlighted`, `data-disabled`, `data-readonly`,
  `data-required`, `data-invalid`, `data-pending`, `data-error`, `data-starting-style`,
  `data-ending-style`.
- Valued attributes describe layout and domain values: `data-orientation`, `data-side`,
  `data-align`, `data-modality` (`keyboard` or `pointer` on popup content), `data-status` for a
  work status and `data-presence` for a participant's presence.
- The same state uses the same attribute on every part that has it.
- Continuous geometry is a CSS variable named after what it measures, with the component in the
  name (`--scroll-area-overflow-y-start`, `--popup-available-height`). A variable that changes
  every frame is registered as not inherited, so updating it restyles only its element.
- Attributes and variables are written through the shared helpers, so the docs can generate their
  tables from source.

## Status vocabularies

Three kinds of status exist, and each has one exported vocabulary with no alternative spellings:

- **Work status**, `WorkStatus`: `queued`, `running`, `waiting` (paused for input or a person),
  `success`, `returned` (an execution came back, but completion is not confirmed), `warning`
  (attention needed without failure), `error`, `canceled`, `idle` and `unknown`. Every work
  status carrier takes `status` of this type and writes `data-status`: `StatusDot` (one component,
  replacing `StatusDot` and `StateDot`, with `variant: "dot" | "glyph" | "step"`), steps, tool
  calls, runs, timeline items, the state badge and the JSON entry. `returned` stays distinct from
  `success` so a host never reports an unconfirmed result as done.
- **Message lifecycle** is a chat message's own state, not a work status: `data-pending`,
  `data-streaming` and `data-error` on the message, with no attribute once it is complete.
- **Presence**, `PresenceStatus`: `online`, `busy`, `waiting`, `error` and `idle`, written as
  `data-presence` by `ChatStatus`.

A status is never a style option. A host maps its own facts to one of these values and supplies
its own word for it.

## Style options

Style options are the theme's axes, written as `data-option-*`. Axis names are fixed: `variant`
for the visual treatment, `tone` for the semantic color, `size` for the control ladder, `density`
for how tightly a layout packs its content, and the layout axes (`gap`, `rowGap`, `columnGap`, `align`, `justify`, `columns`, `minColumnWidth`) on
layout components. A new axis name needs a reason none of these covers. An option never carries
state or status, and never duplicates a prop: if the component's behavior reads it, it is a prop.

A value names one thing on its axis: a treatment value never encodes a color or a domain action,
and a color value never encodes a treatment. Button's `variant` is `solid`, `soft`, `outline` or
`quiet` and its `tone` is `neutral`, `accent` or `danger`; there is no `stop` variant, since
stopping work is a composition's action, not a look. Badge's `tone` keeps only colors, and
`outline`, `solid`, `quiet` and `mono` move to its `variant`.

`size` is the control ladder and nothing else: `small`, `default`, `large`, with a component
offering the subset it has (`Badge` and `Item` have `small` and `default`). A button that holds
only an icon extends the ladder with `icon`, `icon-small` and `icon-large`. A compact layout is
not a size: `density` takes `default` or `compact` (`CodeBlock`, `Empty`, `Stat`, `Item`), and a
component with several presentations of one thing uses `variant` (`Sources`, `JsonTree`).

Spacing has one vocabulary. Layout `gap` takes the spacing roles by name, `none`, `group`,
`section` and `panel`, the same names as `uiTokens.space`. There is no second scale of
`compact`, `normal` and `relaxed`.

## Forms

Form controls are native elements or form-associated, so forms submit as plain HTML, including
from static output, without script. Every control takes `name`, `form`, `required`, `readOnly`
and `disabled`, writes `data-required`, `data-readonly`, `data-disabled` and `data-invalid`,
handles form reset and a disabled `fieldset`, and keeps native validity. `Field` provides
`FieldLabel`, `FieldDescription`, `FieldControl` and `FieldError` parts. `FieldControl`
wraps one control that forwards its native attributes. Use a native `Fieldset` for
a group of controls. `invalid` is `true`, `false` or left out for the browser to decide.

## Component declaration

Runtime `meta` stays small, because it ships in every bundle: the name, the parts, the style
options, the agent actions, and namespaces that development tools add (Meowbook's `capture`).
There is one static field; the separate `metadata` field is removed and its tool namespaces move
into `meta`. A `meta` without `parts` declares no parts and binds nothing, so story wrappers can
carry tool data safely.

Everything else about the public surface (props and their liveness, part state, reason unions,
controller methods) is read from the TypeScript types and their JSDoc by the docs generator, the
manifest and the contract audit, as UI SDK does. Nothing is written by hand in a second place.

Write a keyboard row on the owning declaration as `@keyboard Key, OtherKey | Action`.
Use one line per row and name the part or mode when the action depends on it.
`@keyboardFrom OtherComponent` copies the rows of a delegated component or part. The generated
manifest and both reference formats use these rows. An empty manifest table means the component
has no documented keyboard rows.

Use `@dataAttributesFrom OtherComponent` when a component delegates its public part bindings to
another component. The docs and manifest include the owner's DOM attributes alongside local ones.

The JSON entry stays a finite, explicit set. A component joins it only through its own JSON
definition, which may reuse generated types but never widens the set automatically. JSON action
handlers receive plain data, `{ value, reason, source }`, never an event or `cancel()`.

A component is self-describing. MeowJSX reads `meta` from the component function it renders and
binds parts and `data-slot` without a registry lookup; the Meowtail runtime plugin, installed once,
applies style options to every rendered component with `meta`. A host therefore no longer lists
the families a composition renders. Without the plugin, parts and slots still bind and style
options are not applied. Use `runtime.replaceComponent(original, replacement)` for deliberate substitutions.
Two distinct components with the same name cause an error when the runtime encounters both. Meowtail parts are extended through `render`, events and controllers; MeowJSX
removes `defineShadow`.

## Public names

The package is Meowtail and its public names say so: `createMeowtail`, `createMeowtailTheme`,
`meowtailComponents` (for tools that need the whole list), with one way to install (the runtime
plugin). The MeowUI names (`createMeowUI`, `installMeowUI`, `meowUIComponents`,
`createMeowUITheme`, `MeowUI*` types) are removed. Attributes written by MeowCSS's theme binding
carry MeowCSS's name (`data-meowcss-theme`, `data-meowcss-scope`, `data-meowcss-color-scheme`),
because MeowCSS owns them and does not know about UI; MeowJSX code that reads the color scheme
takes the attribute name as a parameter instead of hard-coding it. Component names use the familiar
name when the behavior matches it (`RadioGroup`, `Fieldset`, `Kbd`, `Command`,
`Tree`, `Collapsible`, `Empty`, `Toggle`, `DialogFooter`, `ItemGroup`, `Badge`, `Terminal`,
`Conversation`, `Message`, `PromptInput`, `Reasoning`, `Tool`, `Task`, `Sources`), following UI SDK
and shadcn/ui and its AI Elements, and keep a specific name only when a familiar one would promise
different behavior. An icon-only action is a `Button` with `size="icon"`, a navigation list is
`SidebarContent` with the `SidebarGroup`, `SidebarMenu` and `SidebarMenuButton` parts, and a code,
file window or diff surface is `CodeBlock`. A name that left the package never returns as an alias;
`scripts/contract-audit.ts` lists them.

Class names keep two helpers with separate jobs. `cn` from `meowtail/theme` joins classes for an
element's `className`, resolves conflicting Tailwind utilities and returns a string. `cx` from
`meowcss` composes `ui` values that must also expand into declarations inside a theme rule. A
string from `cn` cannot expand in a rule, and `cx` never interprets Tailwind class names.

## Public API size

Keep the public surface small. Export what an application or a block needs; anything only
Meowtail's own components use, or a second way to do something, stays internal. An export can be
added later; it cannot be taken back without a breaking change.

## Shared engines

A component uses the shared engine for its job and never copies its logic:

- **Popup layer**: one `createPopup` with named presets (`menu`, `select`, `combobox`, `popover`,
  `dialog`, `alertDialog`, `tooltip`, `hoverCard`) owns presence, dismissal layers, focus return,
  the top layer, modal effects and positioning for every overlay.
- **Lists**: one listbox engine with active descendant and typeahead.
- **Roving focus**: one engine for tabs, toolbars, radio groups, segmented controls and menubars.
- **Shortcuts**: one layer-aware manager; no component adds its own global keydown listener.
- **Scrolling**: one `ScrollArea` for every independently scrolling region, including follow-to-end.
- **Positioning**: one `position(anchor, element, options)` that writes `data-side`, `data-align`
  and the `--anchor-*`, `--available-*` and `--transform-origin` variables.
- **Presence**: one enter and exit helper that writes `data-starting-style` and
  `data-ending-style` and keeps content mounted until its exit finishes.
- **Announcements**: one live-region announcer for status, errors and async results.

## Copy and accessibility

User-visible built-in copy comes from one `labels` object per component with English defaults,
ready for `meowjsx/i18n`. Accessible names come from content or forwarded `aria-*`, and an
author's `id`, `aria-label` and `aria-labelledby` always win. Generate IDs only when an ARIA
reference needs them. Apply the ARIA pattern and keyboard behavior, and pass the pattern check.

## Agent operability

Each component declares the controller methods an agent may call (`agent: ["open", "select"]`).
The agent bridge reports nodes that carry a Meowtail part descriptor, with their parts, state and
declared actions, and acts by calling those methods with `source: "agent"`, so an agent's change
passes the same `cancel()` path as any other change. `data-agent-confirm` requires host
approval, `data-agent-hidden` removes the subtree from snapshots, and `data-agent-secret`
redacts the subtree's values and accessible names.
Use `createAgentBridge({ root, authorize })` on the host side. The optional
`authorize({ action, target })` may approve synchronously or asynchronously. Mark a target with
`data-agent-confirm` to require explicit host approval. The bridge checks availability and
the target snapshot and chosen action again after approval. A successful receipt identifies the target and action
without including the submitted value.

Snapshots expose each mounted target's `actions`. Call one of those names as the `type` in
`bridge.act({ targetRef, type, value })`. A Meowtail part invokes only declared controller
actions. Host markup without a bound part supports the appropriate DOM actions for its
element. Password inputs redact their values automatically.

## Styling boundary

Parts are identified by `[data-slot]`; host styles must not reach library parts through element
or `data-slot` selectors. Other libraries, shadcn/ui among them, also write `data-slot` with
overlapping names such as `card-header`, and they are often rendered inside a Meowtail
application. Scoping under the theme root does not separate them, so theme rules use a lower
boundary: `@scope ([theme root]) to ([data-meowcss-boundary])`. A host wraps another library's
subtree in an element with `data-meowcss-boundary`, and no Meowtail rule reaches inside it.

The [layer spike](../../docs/records/2026-12-01-meowtail-cascade-scope-spike.md) verified
`@layer theme, base, meowtail, utilities;` in Chromium and WebKit. Hosts declare that order
before any named layer appears when using layered delivery. It places Tailwind helpers ahead of
base, then Meowtail rules, then Tailwind utilities. Theme rules currently remain unlayered.
When delivery migrates, move the runtime utility scanner and the static stylesheet together and
verify both. The [host CSS rule](../../docs/designs/2026-11-27-host-css-rule.md) and its audit
remain in force because ordinary unlayered host rules take precedence over named layers.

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
