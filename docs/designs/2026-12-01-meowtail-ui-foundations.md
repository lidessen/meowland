# Meowtail UI foundations

Proposed on 2026-12-01 for Meowtail and documentation site maintainers. This proposal builds on the
[UI system maturity plan](2026-11-27-ui-system-maturity-plan.md), the
[component contract](../../packages/meowtail/CONTRACT.md), and the
[Workcells console work](2026-11-29-agent-console-kit.md).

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

UI SDK shows how to make a part usable within a clearly defined scope. `Scroll Area` distinguishes
the size supplied by the host, the element that scrolls, and the content that holds the inset. Its
default stylesheet supplies useful part geometry. In a separate Chromium probe with the published
Web adapter `0.1.0-beta.17`, the stylesheet supplied 28px toolbar buttons and 12px by 16px scroll
content padding. The list and detail only arranged themselves into columns after the page supplied
its own grid. UI SDK's own gallery supplies its page grid as well. Meowtail can adopt the same
division of responsibility and provide ready-to-use page compositions on top of it. [UI SDK Scroll
Area](https://ui-sdk.dev/docs/web-components/components/scroll-area) · [UI SDK gallery layout](https://github.com/vercel-labs/ui/blob/6965fac689a248d9385d23afae296f30ed2e44ac/apps/docs/app/sink/bento/bento.css#L232)

## Ownership from behavior to page

Keep MeowJSX as the runtime for Meowtail. Its root stays DOM-free, and browser work starts at an
explicit Web entry or when a mounted element is available. MeowCSS generates CSS and provides the
Web theme binding. Meowtail assembles themes and delivers them through `createMeowUITheme` in a
mounted application or as CSS in a static build. One render graph shares its runtime modules, and
one theme assembly shares token and fragment identity. The existing L0, L1, and L2 catalog
describes public components. The responsibilities below explain how to implement and assemble them.

| Responsibility     | Owner                                                                                                                                                                                                                                                     | Example                                                                                              |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Shared interaction | Internal Meowtail behavior functions take the state and bindings they need. They manage one interaction and return state or actions.                                                                                                                      | Roving focus moves among eligible items.                                                             |
| Primitives         | Meowtail provides composable units of semantics or geometry. Each has a clear anatomy, native element semantics where available, state and events, and the structure needed for its behavior. Expose parts when application authors need to compose them. | A scroll area has a root, viewport, and content.                                                     |
| CSS and themes     | Meowtail authors shared structural and default style rules. MeowCSS generates and delivers them. Themes choose token values for density and appearance.                                                                                                   | A viewport can shrink and scroll within its allocation. A theme supplies the standard content inset. |
| Components         | Meowtail composes primitives into documented, styled UI for common tasks. This is the normal entry point for application authors.                                                                                                                         | A log or conversation adds a format, an empty state, and an approach to following new content.       |
| Blocks             | The Meowtail registry distributes source that composes public components into a page or a substantial region. The block owns the layout choices for its scenario.                                                                                         | `RunDetail` arranges summary, steps, and output.                                                     |
| Application        | The host supplies product data, commands, routing, permissions, and persistence.                                                                                                                                                                          | Workcells supplies run records and handles user actions.                                             |

Use familiar UI SDK and platform semantics where they describe the same task. A tab list, tab, and
panel should have the expected keyboard behavior and ARIA relationships. Meowtail expresses these
through its existing `meta.parts`, `data-state`, and controlled value conventions. Publish new
primitive parts only when a consumer needs a supported way to assemble them. A fully styled
component can use the same implementation, so an application gets the default treatment without
having to wire the parts itself. [UI SDK parts and composition](https://ui-sdk.dev/docs/web-components/parts-and-composition)

## Signals and selective UI SDK reuse

Signals remain the source of state for Meowtail. A component uses the host's value for controlled
state and owns a local Signal for uncontrolled state. Use `derived` for values computed from those
inputs. Keep DOM
registration and cleanup in the mounted component or behavior that owns them. Existing component
context, refs, and `onCleanup` are the starting point. Where several behaviors need the same
capabilities, give them a small Meowtail-owned interface with the relevant state, mounted-part
lookup, and cleanup. Scope part and focus lookups to the owning DOM root. Add the interface when
real consumers establish what it must provide.

A Signal-backed store is a viable adapter for selected UI SDK behaviors. The earlier spike used one
Signal source for `createRovingFocus` and `createListbox`. A follow-up experiment with Core
`0.1.0-beta.20` showed why the adapter needs more than matching method names. A normal MeowJSX
Signal write is readable immediately and notifies subscribers on the next microtask. The UI SDK
store in the probe notified subscribers during `set()`. A Signal-backed context also initialized
`createPopup`, but changing the `modal` option through the adapter's option listeners left its
internal modal state unchanged. The same change through UI SDK's `setOptions()` applied the
derived state. The primitive instance owns that step in its options pipeline. [Earlier Core
validation](../records/2026-11-27-ui-sdk-core-validation.md) · [MeowJSX Signal implementation](../../packages/meowjsx/src/reactive.ts)
· [UI SDK primitive implementation](https://github.com/vercel-labs/ui/blob/6965fac689a248d9385d23afae296f30ed2e44ac/packages/core/src/foundation/kernel/primitive.ts)

Building a general compatibility context would make Meowtail maintain another runtime's option
updates, part registration, and lifecycle semantics. Use narrow adapters for behaviors with a
specific consumer and a checkable contract. When a helper is adopted, keep imports at a public
entry, pin the tested version while it is in beta, and record any licensing and package impact in
the usual dependency review.

| Core capability                                              | Proposed use                                                                                                                                                            | Evidence and remaining work                                                                                                                                                                                                                                                                     |
| ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `matchRanges` and `matchSegments`                            | Use directly where a UI needs matching and highlighting. Keep each control's matching and ranking policy explicit.                                                      | `@ui-sdk/core/text-match` bundled to about 1.1 KB gzip. A DOM-free Node probe matched `reseau` against `Réseau` and highlighted the original text.                                                                                                                                              |
| `createStickToBottom`                                        | Try a small adapter for a generic live log. The adapter owns restoring the viewport's style on cleanup. The conversation owns its reading position by message identity. | About 1.4 KB gzip. Chromium confirmed following appended content, keeping position while reading, prepending history, and jumping back to the end. Disconnect left `overflow-anchor: none` on the viewport.                                                                                     |
| `bindViewport` and `bindAvoidKeyboard`                       | Consider when a mobile composer needs to stay above the software keyboard.                                                                                              | About 2.1 KB gzip together. Actual mobile keyboard behavior is still unknown.                                                                                                                                                                                                                   |
| Popup, listbox, roving focus, and complete UI SDK primitives | Build on Meowtail's existing behaviors and native elements. Use upstream patterns and tests as references when a family needs work.                                     | The earlier integration failed behavior parity and the bundle budget. In the later isolated build, `createPopup`, `Resizable`, and `Scroll Area` bundled to about 15.5 KB, 17.6 KB, and 13.4 KB gzip respectively. These figures describe isolated entries, with no Meowtail consumer included. |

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
composition. Use `Stack`, `Inline`, `Grid`, and the existing semantic spacing tokens for common
relationships. Consolidate repeated overrides when a component and its parent both try to own the
same inset. Theme density can change sizes and spacing, so the composition still needs to fit and
reflow in each supported density.

**Each independently scrolling region identifies its viewport.** A `PageFrame` either scrolls its
body or allocates space to content that owns scrolling. A proposed `ScrollArea` accepts a size from
that allocation. Its viewport can shrink, handles native scrolling, and reports whether content
overflows and which edges are reached. Its content holds the inset and reading width. An edge fade
can read viewport state. Follow-to-end and restoring a particular message are policies of the log or
conversation that uses the viewport. Keep headers, fixed actions, and composers reachable, and
preserve focus, drafts, and reading position when a composition switches layout. [PageFrame contract](../../packages/meowtail/README.md)

Keep structural rules available to both static and mounted consumers, including rules needed for
part visibility and scrolling. Put default appearance and documented geometry values in the
standard theme, with supported overrides through component options, theme tokens, and classes on
the elements the application owns. Follow the existing host-CSS boundary. A cascade layer can make
the order of supported style overrides predictable. Evaluate any layer change with resets,
utilities, and the actual static and runtime theme delivery before making it public. [Host CSS rule](2026-11-27-host-css-rule.md)
· [UI SDK styling](https://ui-sdk.dev/docs/web-components/styling-and-animation)

## Catalog changes

Start with the region and scroll contracts, since the workbench, detail, and conversation already
need them. Keep adjustable split panes as a candidate for a workspace whose users need to resize
panes. That use case must establish minimum widths, keyboard behavior, and who owns the saved
proportions. Treat an editable constrained `Combobox` as its own task. The native `Select`, the
button-triggered `ChoiceSelect`, and the free-text `Autocomplete` each have distinct value and
focus behavior today. [Component catalog](../../packages/meowtail/COMPONENTS.md)

Start the cleanup with repeated implementation in compositions. `TaskWorkbench` should use its
available width and share region rules with other embedded layouts. When consolidating scroll
implementations, preserve the difference between staying near the end of a live log and keeping a
specific message at its current reading offset. Give the generic `WorkbenchShell` and
`ListAndDetail` examples and their Workcells-oriented counterparts the same basis for space and
scrolling, while keeping the selection and navigation choices each example demonstrates.

Keep catalog cleanup tied to the existing curation. Use `Button` and an icon for new add actions
and continue the `AddButton` retirement with caller migration. Keep `Badge` for status and counts,
`Tag` for metadata, and `Pill` for interactive filters. Show `console-parts` as a shared dependency
of its blocks in the public catalog. [Catalog curation](../../packages/meowtail/CATALOG-CURATION.md)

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
  the host data and callbacks the block needs. Generate Markdown and search entries from the same
  mapping. Keep standalone composition stories discoverable in `/examples` and give existing
  public example URLs a route to their content when adding a block page.
- **Consumption.** Keep source in the existing Meowtail registry and import public package
  exports from blocks. The workspace registry validator passed all 18 items, and the local CLI
  copied `TaskWorkbench` and `console-parts` into an empty temporary directory. A public install
  command needs a delivery check from a clean project outside the repository before it appears on
  the site. That check should cover the registry response, transitive files, import resolution, and
  rendering the block with documented package versions.

[Registry](../../packages/meowtail/registry/registry.json) · [Current docs catalog](../../apps/docs/catalog.ts)
· [Meowbook preview on the docs site](../../apps/docs/parts.tsx) · [shadcn Blocks reference](https://ui.shadcn.com/blocks)

## Implementation and acceptance

1. **Make the composition contract observable.** Use the existing `assistant-complete`,
   `console-block-tasks`, `console-block-run`, and `console-block-chat` scenes. Record panel and
   reading edges, which element scrolls, and the two 390px embedding cases. Assert the observed
   failures before replacing the layout rules. Include long labels and a short viewport where
   they change the behavior under test.
2. **Implement the smallest shared region and scroll changes.** Start with the path from
   `ScrollArea` to a log and a conversation, then exercise `RunDetail` and `AgentChat`. Use
   `ConsoleShell` and `TaskWorkbench` to validate container-based reflow. Keep drafts and the DOM
   identities needed for focus across that reflow. Change existing consumers and their assertions
   in the same slice. Review the exact public parts, state, and lifecycle with a challenger before
   implementing each new mechanism.
3. **Ship the same blocks through the gallery and the registry.** The docs and registry work can
   use the existing preview scenes while the layout work proceeds. Build the index and block pages
   from the registry and story mapping. Verify the same source in full-page and embedded previews,
   then consume the install artifact from a clean application before documenting public install.

Each migration should leave a consumer with a simpler composition. In a browser, check equivalent
reflow at equal container widths, absence of unplanned horizontal overflow, reachable fixed
controls, and correct scrolling and focus. Exercise both densities where size changes can alter
placement. Use the existing keyboard and ARIA checks for changed interactions and add an SSR or
Shadow DOM case when the changed mechanism touches those paths. Use screenshots to review visual
proportions and browser assertions for geometry and behavior. [Development checks](../development-checks.md)

This proposal records local source and browser observations, an isolated Core build, and a local
registry copy check. The target component and gallery designs, real mobile keyboard behavior,
installed public consumption, and release are separate acceptance items for the implementation.
