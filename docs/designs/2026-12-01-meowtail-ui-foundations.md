# Meowtail UI foundations

Proposed on 2026-12-01 for Meowtail and documentation site maintainers; revised the same day to
take UI SDK's conventions as the design basis. This proposal builds on the
[UI system maturity plan](2026-11-27-ui-system-maturity-plan.md), the
[component contract v2](../../packages/meowtail/CONTRACT.md), and the
[Workcells console work](2026-11-29-agent-console-kit.md).

**Compatibility.** The maintainer has authorized breaking API and design changes with no
compatibility for the previous implementation. Each migration replaces the old props, attributes,
callbacks, parts and theme rules in one change and updates every caller, story and doc. There are
no shims, aliases, deprecation periods or parallel old and new paths.

An application should be able to assemble a workbench, a list with a detail pane, or a conversation
from public Meowtail exports and get usable alignment, spacing, reflow, and scrolling from the
default theme. The application still decides what each region is for and supplies its data and
actions. Meowtail should make the consequences of those decisions predictable.

Meowtail already has shared interaction behaviors, named parts, theme tokens, and layout components.
The gap shows up where they meet. At `fba1838`, Chromium measured the same 390px `AssistantView`
at two browser widths. In a 430px viewport, `Activity` occupied a second row and the header was
97px tall. In a 1280px viewport, the header was 61px tall. Changing the controls' width to `auto`
in the narrow viewport also produced 61px. The header read the viewport while the transcript read
its own container. A second probe constrained `TaskWorkbench` to 390px in both viewports. It used
one column in the narrow viewport. In the wide viewport it attempted three columns, leaving the
detail column 0px wide and overflowing the workbench by 230px. Both measurements came from local
Meowbook scenes. The Assistant viewport also faded content within 20px of its top edge. The
original host screenshot's bubble clipping remains unverified. [Assistant header styles](../../packages/meowtail/src/theme/chat/header.styles.ts)
· [Assistant viewport styles](../../packages/meowtail/src/theme/chat/assistant.styles.ts)
· [TaskWorkbench source](../../packages/meowtail/registry/blocks/task-workbench.tsx)

## What Meowtail takes from UI SDK

UI SDK's packages do not fit Meowtail's runtime (see
[package reuse](#signals-and-selective-package-reuse)), but its conventions do. They make every
component answer the same questions the same way, which is the maturity the
[maturity plan](2026-11-27-ui-system-maturity-plan.md) asks for. Meowtail adopts them as its design
basis and writes them into [contract v2](../../packages/meowtail/CONTRACT.md). Where Meowtail
keeps a different choice, the reason is stated below. Sources: [API
guide](https://github.com/vercel-labs/ui/blob/6965fac689a248d9385d23afae296f30ed2e44ac/contributing/api-guide.md)
· [Architecture](https://github.com/vercel-labs/ui/blob/6965fac689a248d9385d23afae296f30ed2e44ac/contributing/architecture.md)

| UI SDK idea                                                                                                 | What Meowtail does                                                                                                                                                                                                                                          |
| ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Every `on<Key>Change` gets `{ reason, source, event, cancel }`, with one reason vocabulary.                 | Adopt. Today callbacks report only the value (`onValueChange?: (value) => void` in `accordion.tsx` and `autocomplete.tsx`), so a host cannot tell Escape from an outside press or an agent from a user, and cannot refuse a change. Adds `source: "agent"`. |
| `create<Name>Controller()` drives a mounted component; writes return `boolean`; popups return a result.     | Adopt. Signals cover controlled values but not verbs such as `scrollToEnd`, `focus` or "open and await the answer".                                                                                                                                         |
| State is boolean presence attributes (`data-open`, `data-checked`, `data-highlighted`); no `data-state`.    | Adopt, replacing v1's `data-state`. Several states can hold at once, Tailwind's `data-open:` variants work without a plugin, and the docs can list attributes from source. Domain status moves to a valued `data-status`.                                   |
| Every part carries `data-slot="<component>-<part>"`.                                                        | Adopt, replacing `data-meowui-part` and its `component/part` values.                                                                                                                                                                                        |
| Every part changes its element through `render`; no `as`.                                                   | Adopt, replacing v1's `href` polymorphism and fixed `as` lists. One rule covers every part instead of two rules for two kinds of component.                                                                                                                 |
| A feature that needs its own element is a part; one component per ARIA pattern.                             | Adopt. This decides the open `Combobox` question and gives the catalog a rule for retiring boolean feature props.                                                                                                                                           |
| One name per idea (`loop`, `activation`, `presentation`, `modal`, `side`, `align`, `keepMounted`).          | Adopt the table into the contract.                                                                                                                                                                                                                          |
| One popup layer with presets owns presence, dismissal, focus return, top layer, modal effects and position. | Adopt the architecture, written in Meowtail. Today Menu, ChoiceSelect, Autocomplete, CommandPalette, Popover, Dialog, Drawer, Tooltip, HoverCard and ContextMenu each own part of this.                                                                     |
| `ScrollArea` owns follow-to-end, a controller, edge state and continuous overflow CSS variables.            | Adopt its anatomy, names and responsibilities. See [scrolling](#scrolling).                                                                                                                                                                                 |
| Library rules ship in a cascade layer; geometry is exposed as CSS variables.                                | Adopt variables now; settle layer names and order with a [spike](#cascade-layers).                                                                                                                                                                          |
| Each primitive declares its agent actions; agent changes carry `source: "agent"`.                           | Adopt. See [agent operability](#agent-operability).                                                                                                                                                                                                         |
| Docs tables for attributes, CSS variables, state and reasons are generated from source; a props test.       | Adopt in the docs site and the definition of done.                                                                                                                                                                                                          |
| Per-entry size budget in CI.                                                                                | Adopt a `size-budget.json` for Meowtail's public entries.                                                                                                                                                                                                   |

Meowtail keeps two things of its own. MeowJSX Signals remain the state model, because setup runs
once per mount and a behavior can own Signals and return bindings without a store or hook layer.
The theme, tokens and style options remain Meowtail's, because UI SDK deliberately ships no look.
Part identity does not stay Meowtail's: `data-meowui-part="scroll-area/viewport"` becomes
`data-slot="scroll-area-viewport"`, the attribute UI SDK and shadcn/ui both use, so a reader meets
one fewer invented name. Because shadcn/ui writes the same attribute with overlapping values, theme
selectors stay scoped under the theme root, and a page that mixes both libraries is a test case.
The theme plumbing attributes (`data-meowui-theme-root`, `data-meowui-scope`,
`data-meowui-color-scheme`) are not part identity; they move to MeowCSS's own name, as the
[convention corrections](#convention-corrections) record.

## Ownership from behavior to page

Keep MeowJSX as the runtime for Meowtail. Its root stays DOM-free, and browser work starts at an
explicit Web entry or when a mounted element is available. MeowCSS generates CSS and provides the
Web theme binding. Meowtail assembles themes and delivers them through `createMeowUITheme` in a
mounted application or as CSS in a static build. One render graph shares its runtime modules, and
one theme assembly shares token and fragment identity.

| Responsibility | Owner                                                                                                                                                                     | Example                                                                                              |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Shared engines | Internal Meowtail modules, one per job: popup layer, listbox, roving focus, shortcuts, scrolling, change details. Components use them and never copy their logic.         | `createPopup({ preset: "menu" })` owns dismissal and focus return for every menu.                    |
| Primitives     | Composable units of semantics or geometry with a fixed anatomy, native element semantics where available, state, change details, a controller and `render` on every part. | A scroll area has a root, viewport, content, scrollbar, thumb and scroll-to-end part.                |
| CSS and themes | Meowtail authors structural and default style rules. MeowCSS generates and delivers them. Themes choose token values for density and appearance.                          | A viewport can shrink and scroll within its allocation. A theme supplies the standard content inset. |
| Components     | Meowtail composes primitives into documented, styled UI for common tasks. This is the normal entry point for application authors.                                         | A log or conversation adds a format, an empty state and its own reading-position policy.             |
| Blocks         | The Meowtail registry distributes source that composes public components into a page or a substantial region. The block owns the layout choices for its scenario.         | `RunDetail` arranges summary, steps, and output.                                                     |
| Application    | The host supplies product data, commands, routing, permissions, and persistence, and drives components through props, Signals and controllers.                            | Workcells supplies run records and handles user actions.                                             |

## Signals and selective package reuse

Signals remain the source of state for Meowtail. A component uses the host's value for controlled
state and owns a local Signal for uncontrolled state. Use `derived` for values computed from those
inputs. Every write, from a part, a controller or the agent bridge, goes through one Meowtail
`change()` helper that builds the change details, calls `on<Key>Change`, honours `cancel()` and
skips the write when the value is controlled. Keep DOM registration and cleanup in the mounted
component or engine that owns them, and scope part and focus lookups to the owning DOM root.

A Signal-backed store is not enough to host UI SDK primitives. The earlier spike used one Signal
source for `createRovingFocus` and `createListbox`. A follow-up experiment with Core
`0.1.0-beta.20` showed why an adapter needs more than matching method names. A normal MeowJSX
Signal write is readable immediately and notifies subscribers on the next microtask. The UI SDK
store in the probe notified subscribers during `set()`. A Signal-backed context also initialized
`createPopup`, but changing the `modal` option through the adapter's option listeners left its
internal modal state unchanged. The same change through UI SDK's `setOptions()` applied the
derived state. The primitive instance owns that step in its options pipeline. [Earlier Core
validation](../records/2026-11-27-ui-sdk-core-validation.md) · [MeowJSX Signal implementation](../../packages/meowjsx/src/reactive.ts)
· [UI SDK primitive implementation](https://github.com/vercel-labs/ui/blob/6965fac689a248d9385d23afae296f30ed2e44ac/packages/core/src/foundation/kernel/primitive.ts)

So Meowtail does not build a general compatibility context. It writes its engines natively, with
UI SDK's names, option shapes, reason names and part names, and uses UI SDK's source and tests as
the reference when an engine is written. A small DOM-free or self-contained helper may be imported
directly when it has a specific consumer and a checkable contract; keep its imports at a public
entry, pin the tested version while it is in beta, and record licensing and package impact in the
usual dependency review.

| Core capability                        | Decision                                                                                                                                        | Evidence and remaining work                                                                                                                                                                             |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `matchRanges` and `matchSegments`      | Import directly where a UI needs matching and highlighting. Keep each control's ranking policy explicit.                                        | `@ui-sdk/core/text-match` bundled to about 1.1 KB gzip. A DOM-free Node probe matched `reseau` against `Réseau` and highlighted the original text.                                                      |
| Scroll Area and its follow-to-end      | Write Meowtail's `ScrollArea` natively on UI SDK's model, with `stickToEnd` built in. Do not adopt `createStickToBottom` as a separate adapter. | `createStickToBottom` passed Chromium checks for following, reading, prepending and jumping back, but left `overflow-anchor: none` on the viewport after disconnect. Its cases become ScrollArea tests. |
| `bindViewport` and `bindAvoidKeyboard` | Consider when a mobile composer needs to stay above the software keyboard.                                                                      | About 2.1 KB gzip together. Actual mobile keyboard behavior is still unknown.                                                                                                                           |
| Popup layer                            | Write one Meowtail popup engine following UI SDK's popup architecture; every overlay migrates onto it.                                          | Isolated `createPopup` bundled to about 15.5 KB gzip and needs the primitive options pipeline. UI SDK's popup specs are the behavior reference.                                                         |
| Listbox, roving focus, typeahead       | Extend Meowtail's existing behaviors to the shared-engine shape and add change details.                                                         | The earlier integration failed behavior parity and the bundle budget.                                                                                                                                   |

[Core reference](https://ui-sdk.dev/docs/core/reference) · [Core 0.1.0-beta.20 release artifact](https://registry.npmjs.org/@ui-sdk/core/-/core-0.1.0-beta.20.tgz)

## Layout and style contracts

**A region uses the space it is given.** Viewport-level choices belong to a page shell, such as
switching its main navigation to a bottom bar. Embedded composition uses its available container
size. Use intrinsic CSS layout for wrapping and container queries for style changes. Use the
existing `RegionLayout` approach where a mode change also has to choose which region remains active
or where focus goes. A title and actions can go on a second row when their content needs it. The
same contents and container dimensions should make the same choice in a full page and a split
pane. [RegionLayout implementation](../../packages/meowtail/src/components/region-layout.tsx)

**Each distance has an owner.** The shell owns the panel boundary. The composition defines the
reading edge and spacing between regions. Each surface or control owns its internal padding. Choose
whether a header, transcript, and composer are aligned to the same reading edge as part of the
composition. Use `Stack`, `Inline`, `Grid`, and the semantic spacing tokens for common
relationships. Remove repeated overrides where a component and its parent both own the same inset.
Theme density can change sizes and spacing, so the composition still needs to fit and reflow in
each supported density.

### Scrolling

Every independently scrolling region is a `ScrollArea`. A `PageFrame` either scrolls its body or
allocates space to content that owns scrolling. `ScrollArea` follows UI SDK's anatomy and names:

- **Parts.** `ScrollArea` (root, takes its size from the allocation), `ScrollAreaViewport` (the
  real scroller; it can shrink and uses native scrolling), `ScrollAreaContent` (holds the inset and
  reading width), `ScrollAreaScrollbar`, `ScrollAreaThumb`, `ScrollAreaCorner` and
  `ScrollAreaScrollToEnd` (wraps the button that brings a sticky view back).
- **Options.** `type: "auto" | "always" | "scroll" | "hover"`, `scrollHideDelay`, `stickToEnd`
  and `controller`. With `stickToEnd`, the view starts at the end and follows growing content
  until the reader scrolls away, and sticks again at the end. It restores every style it set on
  cleanup.
- **State.** `data-at-x-start`, `data-at-x-end`, `data-at-y-start`, `data-at-y-end`,
  `data-scrolling`, `data-sticking` and a scrollbar's `data-visible`, plus non-inherited
  `--scroll-area-overflow-{x,y}-{start,end}` and `--scroll-area-progress-{x,y}`.
- **Controller.** `createScrollAreaController()` with `scrollToEnd`, `scrollToStart`, `isAtEnd`,
  `isAtStart` and `isSticking`.

An edge fade reads the overflow variable, for example a top fade of
`min(2rem, var(--scroll-area-overflow-y-start))`, so it is zero at the top edge. That removes the
observed fade over content within 20px of the Assistant viewport's top. A generic log uses
`stickToEnd` directly. A conversation also uses `stickToEnd` and adds only what is specific to it:
keeping a particular message at its reading offset when history is prepended or a message
re-renders. Every log and conversation in the package replaces its own scroll handling with
`ScrollArea` in the same change. Keep headers, fixed actions and composers reachable, and preserve
focus, drafts and reading position when a composition switches layout.
[PageFrame contract](../../packages/meowtail/README.md) · [UI SDK Scroll Area](https://ui-sdk.dev/docs/web-components/components/scroll-area)

### Cascade layers

Theme rules are unlayered and zero-specificity today, so an unlayered host element rule beats the
theme, as the black-on-black docs action on 2026-11-27 showed. UI SDK ships its rules in
`@layer ui-sdk`. A time-boxed spike decides Meowtail's layer names and order (for example
`reset`, `meowtail.structure`, `meowtail.theme`, `meowtail.options`, then application rules) and
checks them with resets, Tailwind utilities, the static CSS build, runtime `createMeowUITheme`
delivery and Shadow DOM. The result is written into the contract's styling boundary and the
[host CSS rule](2026-11-27-host-css-rule.md), and the audit is updated with it. Structural rules
needed for part visibility and scrolling stay available to static and mounted consumers. Default
appearance and documented geometry live in the standard theme, with overrides through options,
tokens, CSS variables and classes on application-owned elements.
[UI SDK styling](https://ui-sdk.dev/docs/web-components/styling-and-animation)

## Agent operability

The current bridge reports DOM nodes and acts with `click`, `input`, `select` and `focus`
([bridge](../../packages/meowtail/src/agent/bridge.ts)). Following UI SDK's agent layer, each
component declares which controller methods an agent may call. The bridge's snapshot lists
components with their parts, state and declared actions; `act` calls the controller method, so the
change runs through `change()` with `source: "agent"`, the component's `cancel()` path and the
host's permission hook. `data-agent-confirm`, `data-agent-hidden` and `data-agent-secret` keep
their meaning. DOM-level actions remain only for host markup that is not a Meowtail component. The
manifest records each component's agent actions, so the docs and the agent guide read them from
the same source.

## Design corrections

The migration is the chance to fix every design that contract v2 rules out, not only the ones
UI SDK names. A source survey at `ce4f9c6` found the following. Each row is removed or replaced in
its family's migration; nothing survives in its old form.

| Area                   | Current design                                                                                                                                                                                                                                          | Correction                                                                                                                                                                                                                                       |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Overlay triggers       | `Popover`, `Menu` and `Tooltip` take `trigger: (bindings) => Child`.                                                                                                                                                                                    | `PopoverTrigger`, `MenuTrigger`, `TooltipTrigger` parts wrapping the application's element through `render`.                                                                                                                                     |
| Positioning            | `placement` (`top`, `bottom`, `right`) beside `align` (`start`, `end`); `anchorRect` and `anchorElement`; `matchTriggerWidth`. Menu has `align` without a side.                                                                                         | `side`, `align` (with `center`), offsets and `collisionPadding` on every positioned `Content`; one `anchor`; `--anchor-width` for width matching. One `position()` engine.                                                                       |
| Dialogs                | `Dialog` is a bare themed `<dialog>` without open state; `Modal` is a separate controlled-only widget with `title`, `description`, `actions` and `closeLabel` props.                                                                                    | One `Dialog` on the popup engine: `Dialog`, `DialogTrigger`, `DialogContent`, `DialogTitle`, `DialogDescription`, `DialogClose`, the full `open` triple and a controller. `Modal` is removed.                                                    |
| Confirmations          | `RiskConfirmation` reports `onCancel` and `onConfirm`; `ImageLightbox` reports `onClose`.                                                                                                                                                               | `onOpenChange` with a reason; the chosen action is the popup result. `confirm()` from the overlay host for confirmations opened from code.                                                                                                       |
| Toasts                 | `Toast` is one presentational element with `message`, `icon`, `actions` and a free `role`.                                                                                                                                                              | `ToastRegion` with a queue, `toast()` from code, parts for title, description, action and close, and `priority` instead of `role`.                                                                                                               |
| ID wiring              | `labelledBy`, `describedBy`, `triggerId`, `htmlFor`, `descriptionId` and `errorId` props.                                                                                                                                                               | `Title`, `Description`, `Label` and `Error` parts wire references themselves; author ids win.                                                                                                                                                    |
| Accessible names       | 40 component files declare a `label` field, often a required string used only as the accessible name (`Tabs`, `Toolbar`, `TreeView`, `Accordion`); `Checkbox` adds `labelHidden`.                                                                       | Names from content, a `Label` part, `aria-label` or `aria-labelledby`, with a development warning when missing.                                                                                                                                  |
| Markup props           | `title`, `description`, `actions`, `icon`, `message` or `error` props typed `Child` in 33 component files, including Field, Modal, Toast, Alert, PageHeader, Section and WorkCard.                                                                      | Parts. A ready-made styled composition stays available only as a composition of the same public parts.                                                                                                                                           |
| Data versus parts      | `Tabs`, `Accordion`, `Toolbar`, `Breadcrumb`, `NavList` and `MetaRow` are driven only by `items`; `ChoiceSelect` calls its data `options`.                                                                                                              | Composition parts first (`Tabs`, `TabsList`, `TabsTab`, `TabsPanel`). `items` stays only where the component must know items before rendering (menus, selects, command palette, tree), always named `items`.                                     |
| Features as booleans   | `ChoiceSelect` has `searchable`, `searchPlaceholder` and `emptyMessage`.                                                                                                                                                                                | `SelectSearch` and `SelectEmpty` parts; built-in copy through `labels`.                                                                                                                                                                          |
| Select family          | `Select`, `ChoiceSelect` and `Autocomplete` overlap, and an editable constrained choice has no home.                                                                                                                                                    | One component per ARIA pattern: `NativeSelect` (the native element), `Select` (button-triggered listbox, today's `ChoiceSelect`), `Combobox` (editable, constrained) and `Autocomplete` (free text).                                             |
| Tree state             | `selected?: string \| undefined` and `onSelectedChange`; nothing selected is `undefined`.                                                                                                                                                               | `value` with `mode` and `null` for nothing selected; `expanded` keeps its name with change details.                                                                                                                                              |
| Domain status          | Three vocabularies: StatusDot (`processing`, `returned`, `danger`, …), StateDot (`done`, `ongoing`, …) and `ChatExecutionState` (`queued`, `running`, …, plus a compatibility spelling `complete`). StatusDot's status is a style option named `state`. | One `WorkStatus` vocabulary and `data-status`. `StatusDot` and `StateDot` merge into one `StatusDot` with `variant: "dot" \| "step"`. `complete` is removed. Host facts such as Workcells' `returned` map to a status and supply their own word. |
| Style option names     | `kind`, `progressTone`, `state` and other one-off axis names next to `variant`, `tone` and `size`.                                                                                                                                                      | The fixed axis names in the contract; a status or state is never an option.                                                                                                                                                                      |
| Actionable elements    | `href` on ten components besides `Link`, including `Button`, `Item`, `Stat`, `ResourceLink` and the rail items; `as` on containers.                                                                                                                     | `render` on every part.                                                                                                                                                                                                                          |
| Part identity          | `data-meowui-part="component/part"`.                                                                                                                                                                                                                    | `data-slot="component-part"`.                                                                                                                                                                                                                    |
| Public surface sources | Props, parts and JSON schemas are written separately: `meta` lists parts, `json/catalog.ts` hand-writes JSON schemas, the manifest and docs read other sources.                                                                                         | `meta` declares the whole public surface; the JSON entry, the manifest, the docs tables and the audit are generated from it.                                                                                                                     |
| Catalog duplicates     | `AddButton` wraps `Button`; `Badge` is documented both for status and for categories.                                                                                                                                                                   | `AddButton` is removed. `Badge` shows counts and categories; status always goes through a status carrier.                                                                                                                                        |

The table records what the survey found, not every instance; each family's migration searches its
own files for the same patterns. `Item`, `ListRow` and `ResourceLink` keep their distinct jobs, and
`Tag` and `Pill` keep theirs, with `Pill` moving to the `pressed` triple. Adjustable split panes
stay a candidate for a workspace whose users need to resize panes; that use case must establish
minimum widths, keyboard behavior, and who owns the saved proportions.

`TaskWorkbench` uses its available width and shares region rules with other embedded layouts. The
generic `WorkbenchShell` and `ListAndDetail` examples and their Workcells-oriented counterparts use
the same basis for space and scrolling, while keeping the selection and navigation choices each
example demonstrates. Show `console-parts` as a shared dependency of its blocks in the public
catalog. [Component catalog](../../packages/meowtail/COMPONENTS.md) · [Catalog curation](../../packages/meowtail/CATALOG-CURATION.md)

## Convention corrections

Some of the friction is in the conventions, not in single components. Each convention below is
replaced, with the same no-compatibility rule. The changes that reach MeowJSX or MeowCSS need
those packages' owners in the challenger review, since they change those packages' contracts.

| Convention                 | Current rule                                                                                                                                                                                                    | Why it is wrong                                                                                                                                      | Replacement                                                                                                                                                                                                                                             |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Two names for one library  | The package is `meowtail`, but its API keeps the MeowUI name (`createMeowUI`, `installMeowUI`, `meowUIComponents`, `createMeowUITheme`, `data-meowui-*`), and the package AGENTS file says not to rename it.    | A reader has to learn that two names mean one thing. MeowCSS, which must not know about UI, writes `data-meowui-scope` and `data-meowui-theme-root`. | Meowtail names for Meowtail's API with one install path; `data-meowcss-*` for the attributes MeowCSS writes.                                                                                                                                            |
| Registration to work       | "Metadata does not register itself": a component renders without its parts' identity and consumes no style props unless the host registers it, and hosts must also register every family a composition renders. | Forgetting one registration fails silently, as unthemed markup and option props leaking to the DOM. It is the most common way to break a host.       | A component with `meta` is self-describing when rendered. Registration is only for replacement.                                                                                                                                                         |
| Override by name           | "The registry layers by name", so a host component named `card` silently replaces the library's Card; hosts are told to prefix names with `app-`.                                                               | A naming accident changes library behavior globally.                                                                                                 | A replacement names what it replaces; a duplicate name is an error.                                                                                                                                                                                     |
| Two static fields          | `meta` declares name and parts; `metadata` is an open interface for development tools.                                                                                                                          | Two near-identical names for "facts about this component".                                                                                           | One `meta`, which tools extend.                                                                                                                                                                                                                         |
| Shadows on library parts   | `defineShadow(Button, "root", …)` attaches state and listeners to every Button in a runtime; the README recommends it as the lifecycle extension.                                                               | It changes library parts from outside every contract, and no package consumes it.                                                                    | Remove shadows from MeowJSX. Extend through `render`, events and controllers.                                                                                                                                                                           |
| Mixed option axes          | Button `variant` is `primary`, `quiet`, `danger`, `outline`, `accent` and `stop`: treatment, color and a domain action on one axis.                                                                             | Combinations such as an outline danger action are inexpressible, and `stop` is a composer action, not a look.                                        | `variant` (`solid`, `soft`, `outline`, `quiet`) and `tone` (`neutral`, `accent`, `danger`); the composer's stop action is its own part.                                                                                                                 |
| Two spacing vocabularies   | Layout `gap` is `none`, `compact`, `normal`, `relaxed`, documented as mapping to the tokens `group`, `section`, `panel`.                                                                                        | The design rule is "spacing by relationship", but the prop hides the relationship names behind a size scale.                                         | `gap="none" \| "group" \| "section" \| "panel"`.                                                                                                                                                                                                        |
| Two class helpers          | `cn` (from `meowtail/theme`, Tailwind-aware, returns a string) and `cx` (from `meowcss`, keeps declarations for theme rules).                                                                                   | Authors must choose between two helpers for one job, and a `cn` result cannot be used in a theme rule.                                               | One `cn` that resolves Tailwind conflicts and keeps declarations.                                                                                                                                                                                       |
| Deferred renames           | The [naming review](../../packages/meowtail/COMPONENTS.md#naming-review) recommends `RadioGroup`, `Fieldset`, `NavigationRail` and `Kbd` but defers them, and keeps `StateDot` and `StatusDot` separate.        | The deferral existed to avoid breaking callers, which no longer applies.                                                                             | Rename now: `ChoiceGroup` → `RadioGroup`, `FieldGroup` → `Fieldset`, `IconRail`, `RailItem`, `RailSection` → `NavigationRail` and its parts, `ShortcutKeys` → `Kbd`; merge the dots; the Select family as in [design corrections](#design-corrections). |
| Override props in elements | The element contract says "`id`, `htmlFor` and `as` exist to override".                                                                                                                                         | `htmlFor` duplicates automatic wiring and `as` is replaced by `render`.                                                                              | Only an author's `id` overrides; references follow it.                                                                                                                                                                                                  |

`ActionRail` and `RiskConfirmation` keep their names for the reasons in the naming review.

## A dedicated Blocks catalog

Give the docs site a top-level `/blocks` index and stable `/blocks/<name>` pages. Organize the
index by the job an author is doing. Start with a workbench shell (`ConsoleShell`), list and detail
(`TaskWorkbench`), an agent conversation (`AgentChat`), and a run inspector (`RunDetail`). A
component page explains an API. A block page lets a reader try a complete interaction, decide
whether it fits their application, and take the source it actually installs.

- **Preview.** Use the existing isolated Meowbook canvas. Let the reader open the block at full
  size and try desktop, phone, and a narrow container within a wide viewport. Use realistic fixture
  data and let the reader complete a representative action such as selecting a task and navigating
  back. The story should render the registry source with fixtures and the default theme.
- **Source and installation.** Use `registry.json` to determine which blocks are installable and
  which files and dependencies they carry. Map each listed block explicitly to its preview story.
  Show the source files the user receives, including shared dependencies on demand, and explain
  the host data, callbacks and controllers the block needs. Generate Markdown and search entries
  from the same mapping. Standalone composition stories move to `/examples`; old URLs are not kept.
- **Consumption.** Keep source in the Meowtail registry and import public package exports from
  blocks. The workspace registry validator passed all 18 items, and the local CLI copied
  `TaskWorkbench` and `console-parts` into an empty temporary directory. A public install command
  needs a delivery check from a clean project outside the repository before it appears on the
  site. That check should cover the registry response, transitive files, import resolution, and
  rendering the block with documented package versions.

[Registry](../../packages/meowtail/registry/registry.json) · [Current docs catalog](../../apps/docs/catalog.ts)
· [Meowbook preview on the docs site](../../apps/docs/parts.tsx) · [shadcn Blocks reference](https://ui.shadcn.com/blocks)

## Implementation and acceptance

1. **Settle contract v2.** Run the bounded challenger review on
   [contract v2](../../packages/meowtail/CONTRACT.md) and this proposal. Rewrite the contract audit
   to v2: it reports `data-state`, `data-meowui-part`, `as`, component-specific `href`, change
   callbacks without details, stateful components without a controller, and boolean feature
   props. Regenerate the baseline and the [status matrix](../../packages/meowtail/CONTRACT-STATUS.md).
   Switch part identity to `data-slot` in one change across the MeowCSS part binding and theme
   selectors, Meowtail, Meowslides, the agent bridge, the [host CSS rule](2026-11-27-host-css-rule.md)
   and its audit, tests, stories and docs.
2. **Build the shared engines and the declaration.** The `meta` declaration and the generators
   that read it, the `change()` helper and reason vocabulary, the controller factory, `render` on
   parts, automatic reference wiring, presence-attribute helpers, `WorkStatus`, positioning,
   presence, the popup engine, the overlay host and `ScrollArea`. Apply the
   [convention corrections](#convention-corrections) that change MeowJSX and MeowCSS here, before
   any family migrates: self-describing components, explicit replacement, one `meta`, removing
   shadows, MeowCSS attribute names, one `cn`, and the Meowtail public names. Rewrite the canonical examples
   in [Meowtail's AGENTS file](../../packages/meowtail/AGENTS.md) to v2 in the same change. Each
   comes with unit tests, pattern checks and the UI SDK cases that apply. Add the per-entry size budget.
3. **Migrate family by family, breaking.** Overlays onto the popup engine first (Popover, Menu,
   ContextMenu, Tooltip, HoverCard, Dialog, Drawer, toasts and the overlay host), then lists and
   selects, roving-focus families, scrolling regions (logs, conversation, `AssistantView`), forms
   and `Field`, status carriers, and the rest. Each family applies every row of
   [design corrections](#design-corrections) that touches it. Each change moves one family completely to v2, updates its theme rules, stories,
   docs, registry blocks, showcase and callers, and adds a changelog entry. Make the composition
   contract observable first with the `assistant-complete`, `console-block-tasks`,
   `console-block-run` and `console-block-chat` scenes: record panel and reading edges, which
   element scrolls, and the two 390px embedding cases, and assert the observed failures before
   replacing the layout rules.
4. **Move the agent bridge to declared actions** once the families Workcells uses have
   controllers.
5. **Ship the same blocks through the gallery and the registry.** The docs and registry work can
   use the existing preview scenes while the migrations proceed. Build the index and block pages
   from the registry and story mapping, generate API tables from source, verify the same source in
   full-page and embedded previews, then consume the install artifact from a clean application
   before documenting public install.

Each migration should leave a consumer with a simpler composition. In a browser, check equivalent
reflow at equal container widths, absence of unplanned horizontal overflow, reachable fixed
controls, and correct scrolling and focus. Exercise both densities where size changes can alter
placement. Use the keyboard and ARIA checks for changed interactions and add an SSR or Shadow DOM
case when the changed mechanism touches those paths. Use screenshots to review visual proportions
and browser assertions for geometry and behavior. [Development checks](../development-checks.md)

This proposal records local source and browser observations, an isolated Core build, a local
registry copy check, and a reading of UI SDK's contributing guides at `6965fac`. The target
component and gallery designs, real mobile keyboard behavior, installed public consumption, and
release are separate acceptance items for the implementation.
