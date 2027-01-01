# Meowtail

`meowtail` provides cross-application components, semantic layout, the standard theme, and the complete Assistant composition. Networking, execution, permissions, and persistence are adapted by the host; the library carries no Rossovia business state or backend.

The [component catalog](COMPONENTS.md) owns the complete component list, grouping and status.
The usage notes below explain selected contracts; detailed Agent, Assistant and JSON contracts
remain in their linked guides.

Read `meowtail/components-manifest.json` for the installed version's component names, parts,
props, declared agent actions, and keyboard tables. Import it with a JSON attribute. In a
TypeScript project, enable `resolveJsonModule`.

```ts
import manifest from "meowtail/components-manifest.json" with { type: "json" };
```

## Presentation package

The presentation player, Reveal, media lifecycle, presentation content layouts, and themes have moved into the separate [MeowSlides](../meowslides/README.md). Meowtail does not depend on the presentation package in reverse, and the old `meowtail/presentation` and root presentation exports are removed; shared UI and layout are still provided by this package.

Agents building an application with this package start with the
[Meowland skill](https://github.com/lidessen/meowland/blob/main/skills/meowland/SKILL.md) (`npx skills add lidessen/meowland --skill meowland`)
and the Markdown component pages listed in [meowland.dev/llms.txt](https://meowland.dev/llms.txt).

Application authors writing their own components (the shadcn/ui equivalents, Tailwind utilities compiled at runtime, the preflight and the audit) start with [Authoring](AUTHORING.md). See [Assistant](ASSISTANT.md) for the usage contract of the complete composition and [JSON catalog](JSON.md) for the finite JSON entry point. Implementation and independent acceptance of both are still in progress; the API descriptions and early artifact verification on this page do not equal a same-source acceptance pass for all current source code.

## Runtime compatibility

The `0.4.0-alpha.2` candidate requires `meowjsx@^0.3.0-alpha.1` and `meowcss@^0.3.0-alpha.2`:
`createMeowtailTheme` runs on MeowJSX's `prepareContainer` hook and shares stylesheets through
MeowCSS's counted `mountStyles`. It uses ordinary components with static `meta`, composed part/ref
bindings and the class-value theme API. Earlier package generations do not implement that
authoring contract. The published releases remain listed in the root README.

## Minimal browser integration

In a browser entry point containing `<main id="app"></main>`, install two plugins on the runtime that
renders the page. `createMeowtail` binds style options and `createMeowtailTheme` delivers the theme
to every Web mount. Rendering is then MeowJSX's own `render`.

```tsx
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { Button, Inline, Stack } from "meowtail";
import { createMeowtail } from "meowtail/registry";
import { defineMeowtailTheme } from "meowtail/theme";
import { createMeowtailTheme } from "meowtail/web";

const root = document.querySelector<HTMLElement>("#app");
if (!root) throw new Error("Missing app root");
// The core theme; add `families: [chatStyles]` when the app renders chat or the Assistant.
const theme = defineMeowtailTheme();
const runtime = createRuntime({
  plugins: [createMeowtail(), createMeowtailTheme({ theme })],
});
const mounted = createWebRenderer(runtime).render(
  <Stack align="start">
    <strong>Connection settings</strong>
    <Inline gap="group">
      <Button>Save</Button>
      <Button variant="quiet">Cancel</Button>
    </Inline>
  </Stack>,
  root,
);

// Dispose with the host that owns this mount; it also releases the theme delivery.
const dispose = () => mounted.unmount();
```

For each mount, `createMeowtailTheme` puts `theme.cssText` in the container's document (one shared
`<style>` per document), binds the theme attributes to the container (`config` selects the scheme
and other options; a Signal keeps it live) and installs the focus-modality tracker. It also owns the
page: the document element takes the same theme and selection and is marked `data-meowtail-page`, so
the foundation styles paint it with `surface.canvas` and the matching CSS `color-scheme`, and a dark
scheme never sits on a white page. The first mount in a document sets the page's selection and the
last one releases it. A region embedded in a page whose ground belongs to the host passes
`page: false`. A second themed
render into the same container, or a container inside a shadow root, throws instead of leaving a
page half-styled. The style-props adapter alone (`createMeowtail` without the theme plugin) changes nothing in the
document, and a bundle that only registers components carries no theme delivery. Static output does
not run the theme plugin; deliver CSS at build time as described in
[Component installation and style delivery](#component-installation-and-style-delivery).
Hosts whose theme is assembled with extra CSS, or whose theme root is not the render container,
keep the explicit `mountStyles` and `applyTheme` steps.

`installFocusModality` from `meowtail/web` makes focus rings follow the keyboard. Browsers disagree on
`:focus-visible`: Safari also matches it when script moves focus after a tap, so a ring lands on
what the reader just touched. Like React Aria's input modality, the tracker records whether the last
input was a pointer or a key on the document element (`data-meowtail-focus-modality`). After a pointer,
the theme hides every outline focus ring until the next keystroke. Text entry (text inputs, textarea,
select, `contenteditable`, `role="textbox"`) keeps its focus state either way, and a Menu keeps its
active row. `createMeowtailTheme` installs it with each mount; a host without that plugin installs it
once per document, the canvas iframe of a gallery included; calls are counted.
A page rendered ahead of time inlines `focusModalityScript` instead. Without the tracker, rings follow
the browser's own `:focus-visible`. Styles inside shadow roots do not see the attribute.

The theme root provides an inheritable body font, font size, line height, and text color; local theme configuration inherits the outer typography, while components still own their own control and heading scales.
This does not include a global `html/body` margin reset or page whitespace, and does not automatically reset arbitrary `h1/h2/p`; the page background and color scheme come only from a page that `createMeowtailTheme` owns.
Use `PageFrame` / `Container` for page space, `Stack` for related content, and `Inline` for a group of actions; the complete Assistant can use `AssistantView` directly, without rebuilding a page from bare Cards.
`CardHeader/Title/Content/Footer` express relationships inside a card, while native content follows document semantics; do not wrap every layer of content in its own surface.
Compare Meowbook's `buttons`, `card-composition`, and `workspace-composition`; they show action relationships, card structure, and a scrolling workspace respectively. A stress state does not mean the product must display all states at once.
See [Component installation and style delivery](#component-installation-and-style-delivery) for static CSS delivery and local configuration; the Increment in `examples/browser` is only a package-integration smoke test, not a page design template.

## Directory structure

```text
src/
  components/   # Base components such as Button, Card, Input, and Dialog; one component per file
  content/      # Rich content surfaces: CodeBlock, Markdown, Terminal, JsonTree, Chart, Sources
  chat/         # Conversation components such as ChatFrame, Message, and PromptInput
  icons/        # Brand marks and small icons; one icon per file
  registry/     # Component catalog, meowjsx type declarations, and the installation entry point
  shared/       # Small utilities shared inside components
  tailwind/     # The Tailwind engine: token mapping, compiled input and the runtime class scanner
  theme/        # Standard theme token definitions and TS styles organized by part
  web/          # Document-level browser behavior: the focus modality tracker
blocks/         # Complete screens copied into a host app as source, and their typed catalog (catalog.ts)
tests/
  unit/         # Bun, grouped by components/chat/icons/shared/theme
  types/        # Public type contracts using *.types.ts / *.types.tsx, verified by tsc
  browser/      # Playwright, grouped by components/chat/theme/catalog
```

Product facts, navigation adaptation, and application-specific styles stay in the host; this package provides shared activity panels, the complete Assistant composition, shared page shells, and region layouts, so consumers do not need to rebuild whole pages.
Shared components keep visual extension points for host applications through
className, and the standard theme provides default styles from `meowtail/theme`
in the same package based on the registry's component/part identity. The Meowtail registry is a runtime contract
and installation entry point. Blocks are host code; the docs site previews them under /blocks/, and nothing installs them.

## Current components

`PageFrame` is composed from `PageFrameHeader`, `PageFrameToolbar`, `PageFrameNotice`, `PageFrameFooter`, and body children, allocates available height between the page header and body, and provides the shared page outer edge.
The optional `PageFrameNotice` sits between the header and the scrolling body; the optional `PageFrameFooter` stays after the body, so a composer or action bar does not need to float over content.
Business content and iframes go into the body and no longer each subtract the header height from the viewport.
The default `variant="page"` provides a bounded width and the page outer edge; `variant="workspace"` is for full-width toolbars and continuous reading/input workspaces, where the shell does not add another page inset and content components keep owning reading width and a safe bottom edge. `variant="inset"` is for a console shell: the frame is canvas and the body is one raised panel inset from it, with the header, toolbar, notice and footer on the canvas around it.
Both shells constrain the body height; the header takes its natural height, actions can wrap, and content expanded in place can overlay the main region.
`AppBar` is the compact application chrome used in `PageFrame`'s header slot. Compose `AppBarIdentity`, `AppBarTitle`, and optional `AppBarStatus` and `AppBarActions` parts for the screen. It is distinct from `PageHeader` (page title block) and the keyboard `Toolbar`; use it for continuous small-screen workspaces, not as a second page header on desktop pages.

`scrollOwner="content"` is the default, where the body hands scrolling to an existing inner container; `scrollOwner="layout"` has the body itself carry natural flow and scrolling. Titles, close buttons, and other header actions do not go inside the body scroll region.
Only `content` mode allocates stretch space to direct content roots; `layout` mode keeps controls' own default sizes.
`RegionLayoutDescription` declares page regions with a named matrix; the browser host calls
`mountRegionLayout(host, layout, options)` and gets `regions` content roots, `showGroup`, `back`, and `dispose`.
Authors put content into these roots; rectangular regions, finite sizes, local arrangement, and scroll ownership share the same validation and renderer.
`content` rows claim space by natural content, and `fill` rows claim the remainder; when space is short, content regions keep actions reachable according to their scroll owner. Components should limit their own long content rather than relying on the shell's default clipping to preserve reading space.
Multiple columns project to one column in narrow windows; a region's `compactRow="content" | "fill"` can specify natural height or remaining height in that projection, and when omitted it is derived from the original matrix row. It does not change grouping, desktop geometry, content mounting, or scroll owner.
See unified Extension region layout (historical reference in the original product repository) for
cross-module contracts and shared use between built-ins and extensions.
The original product's wiring and UI acceptance are historical evidence and cannot replace independent verification after this library's migration.

`CodeBlock` accepts raw `code` and an optional `language`, loads Shiki highlighting on demand for known syntaxes, and provides independent copy and soft-wrap toggles. Its children replace the default header: compose `CodeBlockHeading` (`CodeBlockTitle`, `CodeBlockCaption`, `CodeBlockLanguage`) and `CodeBlockActions` (host buttons followed by the built-in controls). `MermaidDiagram` takes `MermaidDiagramTitle`, `MermaidDiagramCaption` and `MermaidDiagramActions` the same way.
Shiki is reached only from the `CodeBlock` module. `AssistantView` renders a code surface, so importing it pulls the same highlighter. Importing `defineMeowtailTheme`, `chatStyles`, `createMeowtail`, or any other component does not. The package declares `sideEffects: false`, which lets a bundler drop those modules when their exports are unused. The highlighter stays on demand for a mounted code surface; it is not registered as a side effect of the theme.

`MermaidDiagram` draws Mermaid `source` as themed SVG with [Pele](https://pele.run), loaded on demand when a diagram mounts (each diagram type is its own chunk), so a host that never draws one does not bundle it. Pele's variables take the library's roles: shapes on the overlay rung with the control hairline, groups on the canvas rung, connectors in tertiary ink, emphasis in the accent and charts in `chartTokens` order. Charts follow the data-visualization rules: a pie reads as a donut with surface gaps and round legend dots, bars narrow to thin marks with a rounded end, line points are ringed in the surface, and grid and axes recede; text draws at the body size, and colors follow the scheme without a redraw. A Signal `source` redraws in place. Before the client mounts it, in server or static output, and when the source cannot be drawn, the component shows the source as text, with one error line on failure. Links, images and icons inside diagrams are off, and `limits` bounds the source (50,000 characters) and the edges (2,000) because drawing is synchronous. `title`, `caption`, `actions` and `onCopy` work as on `CodeBlock`; `zoom` (`"auto"` by default, fixed for the mount) shows zoom controls when the diagram is larger than its frame.
Wrapping changes only the display; copying preserves the original whitespace. Soft wrap and copy are compact icon buttons named for assistive technology; a successful copy turns the copy icon into a check named "Copied" for a moment and is announced, and a failed copy shows one danger line aligned with the code until the next try. The host can bind `onCopy` to another
clipboard implementation, and the component does not execute code. The header shows the language by name (`ts` reads TypeScript, `sh` reads Shell; `codeLanguageName` exposes the mapping, unknown ids stay as given), "Code" with no language, and `defaultWrap` sets the initial wrap state. Header text and code share one start edge; on a narrow surface, wide host actions move to their own row instead of squeezing the name. While `code` grows by appending, as when it streams, the previous highlight stays and the new text follows plainly until the next highlight, so it never flashes back to plain text.
Unknown languages or failed highlight loads keep a plain-text display.

`Markdown text` renders safe Markdown with the Assistant's content policy: raw HTML and images stay text and only explicit `http:`, `https:` and `mailto:` links navigate, in a new tab. Each top-level block is its own element, keyed by position and element, and is rewritten only when its own output changes, so a selection or copy in finished blocks survives streaming. With `streaming`, the open tail is completed before parsing (an unclosed code span, `**`, `~~` or `*` is closed and a half-typed link shows its text), and the root reports `aria-busy`; finished text is never repaired. `renderCode(block)` draws top-level fences, for example with `CodeBlock`, from a Signal of `{ code, language }`; without it fences stay a themed `pre`, so importing Markdown does not pull the highlighter. `repairMarkdownTail`, `markdownBlocks` and `renderMarkdown` expose the same steps.

`<DeltaBar value={delta} maxAbs={sharedMax} formatValue={money} />` compares signed changes
in a row or a `Table` cell. Pass the same finite, nonnegative `maxAbs` to every row in a group.
Both inputs accept Signals. The mark starts at the centered zero axis and fills a fraction of
one half of the track. Positive values extend toward inline-end and negative values toward
inline-start. The optional formatter receives the full unsigned magnitude, and DeltaBar adds
a plus or minus sign. Without a formatter, it uses the number's string representation.

A zero value, including a zero in an all-zero group, shows zero with an empty mark. Null shows
`missingLabel` (default “No value”). Non-finite numbers and invalid limits show `invalidLabel`
(default “Invalid value”). Values beyond the limit fill one half of the track and keep the full
magnitude for formatting. The root exposes `data-delta-status` as `value`, `zero`, `missing`,
`invalid`, or `overflow`.

`Chart type categories series` draws host data as bars (comparison, always from zero) or a line (trend), up to eight series in the fixed `chartTokens` order; later series are left out with a console warning, and values are padded or cut to the categories, with `null` as a missing value. A legend names every series when there are two or more, line markers differ by shape, the plot wrapper takes focus and reads each category through a polite status as the arrow keys move, and Show data opens every value as a `Table`. The width follows the container; `type` is fixed for the mount.

`Checkbox`, `Switch`, and `SegmentedControl` provide native form selection; `Tabs` handles switching panels that stay mounted.
Compose a `CheckboxInput` and an optional `CheckboxLabel` inside `Checkbox`. Its `checked` value can be `true`, `false`, or `"indeterminate"`. A mixed checkbox submits no value until selected. Compose `SwitchInput`, `SwitchTrack`, `SwitchThumb`, and an optional `SwitchLabel` inside `Switch`, whose `checked` value is boolean. Both report cancelable changes through `onCheckedChange` and accept an accessible name through their label part or `aria-label`.
`Textarea` is a native multiline control. `defaultValue` sets the initial text and the reset
value. A supplied `value` remains owned by
the host, and `onValueChange` can cancel an edit. `createTextareaController()` exposes the same
value, clear, and focus operations as `Input`. Native attributes such as `name`, `form`, `rows`,
`required`, and `readOnly` continue to apply, including through `FieldControl`.
`NumberInput` uses a native number field. Compose `NumberInputControl` with optional `NumberInputDecrement` and `NumberInputIncrement`; its value is a number or `null` when empty. On commit it clamps to the range and nearest step. `Slider` uses a native range: compose `SliderControl`, `SliderTrack`, `SliderThumb`, and an optional `SliderValue`. Its effective value follows the current bounds and step. Both expose cancelable `onValueChange`, report completed interaction through `onValueCommit`, and keep native form validation and reset.
`Progress` is a native progress bar named through `aria-label`, determinate or indeterminate; `Spinner` remains the wait with no known amount. `Task` reuses `Progress` for explicit host progress.
`Avatar` shows a picture or initials; `Message` still takes any avatar child in its identity column, because that slot already hosts icons and other artwork.
`Link` is a themed inline text link. It is not `ResourceLink`, which remains the whole-row reference to an openable object.
`Table` shows host rows in columns that the user can sort, resize, and multi-select; row order and records stay with the caller.
`onSelectedChange` and `onSortChange` receive cancelable details before an uncontrolled change is applied. A controlled host decides when to update its selection or sort Signal. `createTableController()` reads and writes both through the same callbacks (`setSort`, `setSelected`); it refuses an unsortable column, an unknown or disabled row and an unchanged value.
`Accordion` composes native details sections in single- or multiple-open mode.
Compose `MenuTrigger` and `MenuContent` inside `Menu`. `ContextMenuTrigger` opens the
same content through a right-click or Shift+F10. Submenus use `MenuSub`,
`MenuSubTrigger` and `MenuSubContent`. A menu item defaults to a button. Forward its
bindings through `render` to use a native link. A synchronous `details.cancel()`
keeps the menu open and prevents the native default. `createMenuController()` (and
`createContextMenuController()` for a `ContextMenu`) provides `open`, `close`, `toggle`, `setOpen` and
`isOpen`; `open({ anchor, signal })` places the content against an element or point and resolves once
on close, abort or unmount.

Arrow keys, Home, End and typeahead move among visible, enabled items in the active menu.
Tab closes the menu chain and follows the native focus order. Escape closes one layer at a
time and returns focus to its trigger.

```tsx
<Menu>
  <MenuTrigger render={(props) => <Button {...props}>Actions</Button>} />
  <MenuContent align="end">
    <MenuItem onAction={() => saveDraft()}>Save draft</MenuItem>
    <MenuItem
      render={(props) => (
        <a {...props} href="/help">
          Help
        </a>
      )}
    />
  </MenuContent>
</Menu>
```

`Command` filters the host's `items` by label, group and keywords. Compose a
`CommandOpener` and `CommandContent` inside it. Set `shortcut="mod+k"` on the
trigger to open it; `mod` means Meta on Apple platforms and Control elsewhere. Item shortcuts
are active only while the palette is open and the item is visible and enabled. Menu triggers, menu
items, dialog and popover triggers, and `CommandTrigger` accept the same chord syntax. Only the
current layer receives a shortcut; typing and input composition are preserved. `onRun(id, details)`
runs while the palette is open and can cancel the action. A returned promise keeps the palette open until it succeeds;
rejection keeps it open and announces the error. After success, the palette requests closure.
If a controlled owner refuses to close, the completed action is not repeated on a later dismissal.

```tsx
<Command items={commands} onRun={(id) => runCommand(id)}>
  <CommandOpener shortcut="mod+k">Search commands</CommandOpener>
  <CommandContent />
</Command>
```

`Terminal`, `CodeBlock`, `SearchResults`, `Sources`, and `JsonTree`
display host-provided output; components do not execute tools or read files. `CodeBlock` also shows a window of a file (`startLine`, `totalLines`, `maxLines`) and a semantic `diff` by file; `highlight="visible"` loads highlighting when the block first enters the viewport, and unknown languages stay plain text.
`Terminal` takes a `command`, optional `cwd`, `running`, `exitCode` and `signal`, and accepts a Signal for `output`; its viewport follows new output until the reader scrolls away and resumes at the end. Copy always receives the complete current output, including lines hidden by the display cap.
`ImagePreview` displays an image and its loading or failure state. `ImageLightbox` composes a modal viewer from `ImageLightboxTrigger`, `ImageLightboxContent`, `ImageLightboxImage`, `ImageLightboxCaption`, and `ImageLightboxClose`. Give the content an accessible name. Image source and alternative text accept Signals; changing the source resets the preview while the dialog stays open. The host supplies and authorizes image URLs.
`Kbd`, `PathLabel`, `StatusDot`, and `Shimmer` provide supporting presentation.

`Toggle` is a compact label by default. Use `pressed` with `onPressedChange` for a host-owned
filter, or `defaultPressed` for a filter that owns its state. Buttons expose `aria-pressed` and
controller writes use the same cancelable change.

Shared components added by the UI revision (system design draft (historical reference in the original product repository)):
`StatusDot` takes a `WorkStatus` in `status` and uses `variant="dot"`, `"glyph"`, or `"step"`.
Its `returned` status means an execution came back, not that its goal is complete; `unknown`
does not imply a known result. The marker is decorative, so its owner supplies visible status text.
`Status` accepts `status: WorkStatus` and its visible text as children, treating the decorative dot and visible state text as one content unit; the standard theme fixes the dot at 7px
and exposes no `size` or `halo`. The children keep `Child` composition and exclude direct empty values and booleans; callers must ensure
strings, arrays, and dynamic content are actually non-empty and visible, and use content suitable for inline presentation. `ItemStatus` and
`ResourceCardStatus` can hold a `Status`; `WorkCard`, `Timeline`, and similar components keep their internal markers
and are not mechanically replaced with imperative rewrites, per-signal dots, or decorative dot matrices without per-dot text. The caller still reviews the non-empty semantics of status text.
`Badge` is a short static label next to content: a count, a category,
an emphasized fact or a monospace path (`variant="mono"`), and removable through `onRemove`. `Toggle` handles filtering; `ProcessGroup` and `ProcessStep` are collapsible step records;
`WorkCard` is a single control in a conversation that points to one piece of work. Compose
`WorkCardIcon`, `WorkCardCopy`, `WorkCardTitle`, `WorkCardStatus`, `WorkCardStatusLabel`,
`WorkCardDetail`, and `WorkCardAction` as needed. The root `status` is a `WorkStatus`, while
the status label and any detail remain explicit host facts. The icon and action parts provide a
default icon and "Details" label; the action part is not a separate interactive control.
`WorkCard` and its parts accept `render` for a different host element.

```tsx
<WorkCard status="returned" onClick={openWork}>
  <WorkCardIcon />
  <WorkCardCopy>
    <WorkCardTitle>Review records</WorkCardTitle>
    <WorkCardStatus>
      <WorkCardStatusLabel>Backend returned; reply pending</WorkCardStatusLabel>
      <WorkCardDetail>1 outcome linked</WorkCardDetail>
    </WorkCardStatus>
  </WorkCardCopy>
  <WorkCardAction />
</WorkCard>
```

`Button` combines `variant` (`solid`, `soft`, `outline`, or `quiet`) with `tone` (`neutral`,
`accent`, or `danger`). It renders a native button by default. To render a link, forward the
bindings through `render={(props) => <a {...props} href="/guide/" />}`. A promise returned by
`onAction` keeps the control focused and blocks repeat activations until it settles.
Details and page structures added in the second stage: `DetailSection` (a block with a hairline; its title is a small label rather than a page title), `Timeline` and
`TimelineItem` (compose its marker, content, head, title, optional status, description, and actions; its status marker follows `StatusDot` semantics),
`ResourceLink` (a whole-row reference to an openable object), `Item` (a row for navigation or selection), and `Stat` (a summary figure for overview strips). `ResourceLink` defaults to a button. Use `render={(bindings) => <a {...bindings} href="/records/a" />}` on any of these roots when it has a destination. `Item` exposes separate `current` and `selected` states. Compose an item with `ItemContent`, `ItemTitle` and optional supporting parts. Use `StatLabel`, `StatValue` and `StatDetail` inside a stat. `PageHeader` (page name, one-sentence purpose, an optional `leading` mark before the title, and page-level actions; `Page` forwards `leading` into that header), `ItemGroup` and `Item` (sibling entries share one
outline, an editing area can expand below a row, and a standalone row with `tone="accent"` is a summary row), `ResourceCard` (a capability on an overview page, with a dashed
low-contrast disabled state); `Drawer` is a native modal panel that slides in from the start edge. Compose its trigger, content and close parts; a `PageFrame` inside the content can keep its header fixed while its body scrolls. It supports local or controlled `open`, and reports backdrop and Escape dismissal through `onOpenChange`. `SegmentedControl`
tightens its track and selected state to match the design draft. The narrow-screen `PromptInput` stacked layout puts "add, input, send" on one row and keeps model selection below.
Every color, size, radius, shadow and duration is a role in one tree, `uiTokens` in `theme/tokens.ts` (surface, inverse, line, ink, state, action, control, accent, status, type, space, icon, radius, shadow, motion, layout, glyph; CSS names `--ui-<group>-<key>`). Accent expresses only "happening now" and "where you are", while the main action stays black and white. The rules for each group are in [AGENTS.md](AGENTS.md#design-system).

`EntryList` and `Entry` present content entries such as posts, notes, releases or results. An
Compose an `Entry` with `EntryTitle` and optional `EntryEyebrow`,
`EntryDescription` and `EntryMeta`. Place `EntryLink` inside the title and
render it as an anchor when the entry has a destination. The heading follows
the surrounding `Page` or `Section`. In `EntryList` the entry is a list item;
on its own it is an article.

`Tool` uses `tool` for the action and `summary` for the short target still visible when collapsed; input/output are reactive lazy text,
and overlong results collapse through the shared `Terminal` and copy in full. queued/running/waiting/success/error/cancelled/unknown
each represent host facts, and complete stays for compatibility. onRetry/onCancel only notify the host; the component does not execute tools or update business state automatically.
`TaskList` is an ordered plan an agent works through: `items` is a list of `{ id, label, status, progress? }`, where `status` is the same `WorkStatus` Task uses and `progress` is checked host progress (`{ value, max }`, shown as a percent; out-of-range values throw `RangeError`). The header shows `title` (default "Tasks"), a neutral progress ring and the confirmed success count (`1/5`, announced as "1 of 5 done"); native details collapses the list (`defaultOpen`, default true). Rows keep their DOM by `id`; the running row's label shimmers, done and canceled rows are struck through, and every row also states its state in text. It is a display of host facts, not an executable task or a Task record.
`Reasoning` shows a model's visible reasoning: `activity` names the current activity (shimmering while `active`), `doneActivity` is the folded summary the host measures (for example "Thought for 12s"), and `text` is plain streamed text whose blank lines separate paragraphs. While active it stays open and shows only the newest lines under a fading top edge, with no script measuring or scrolling; when the host clears `active` it folds into one disclosure row. It is unrelated to the composer's reasoning-effort choice (`reasoningOptions`). Neither component is in the JSON catalog or `AssistantMessagePart` yet.
`Task` provides a title, status, public execution summary, separate executionText/replyText, optional native progress, and children/footer;
execution success without a received public reply is still presented accurately. It defaults to unknown; unknown progress is omitted rather than faking percentages.
`ChatProcess` aggregates records with native details, and tasks and tools continue to reuse Stack/Inline/Grid, sources, attachments, artifacts, and code components.
For existing/added/host boundaries across the full lifecycle and the coherent composition rules, see [Agent components](AGENT-COMPONENTS.md);
for real default compositions, see agent-workflow, agent-workflow-narrow, and agent-workflow-assistant in Meowbook.
The existing AssistantView JSON catalog also gains finite tool/task parts and onToolAction while reusing the same components;
it adds no separate Task/Tool JSON entry, recursive task tree, or arbitrary object interpretation. See the [JSON contract](JSON.md) for the supported set.

`MessageList` row spacing is declared by the column and read by the rows: the column sets `--chat-row-pitch` on every non-first row, and rows use it for their
top margin, with the first row's top margin coming from the list's own inset. When the host mounts messages one by one, it can insert a layout-free container
(`display: contents`) between the column and the rows, and row spacing matches that of direct children. Tool calls, process groups, and sources share one set of row metrics
(leading box, gaps, and row box) and scale with the `--chat-font-body` delta relative to 14px: changing the conversation font size
moves the glyph box, glyphs, row box, and expanded-body indentation together. Content owned by a row (expanded body, rows inside a group) hangs on the row label's
axis and is hierarchically distinct from the label itself; entries beside the row stay on the same axis.

Consecutive replies pass the same avatar with `continuation`, and the theme keeps the avatar column while hiding repeated avatars; the body axis does not depend on adjacent DOM structure. Groups without an avatar keep the avatar-free layout.

See [Component development conventions](AGENTS.md) for the default scale and component development order. Calibrate new components on the same screen as existing controls in Meowbook
first, then integrate them into applications; the theme's font sizes, control heights, and three-level spacing form one set of relationships, and each component does not get its own new sizes.
Buttons and single-line fields share one ladder: 36px by default, 28px compact, 44px large, so they line up in one row. Information blocks are tight inside; page edges, standalone blocks, and reading areas should have generous whitespace.
Local spacing tokens are not the ceiling for page whitespace, and not every level is uniformly compressed.

Use `uiTokens.type.body` for interface body text, `uiTokens.type.caption` for supporting descriptions, `uiTokens.type.body` for long-form and conversation body text,
`uiTokens.type.title` for local titles, and `uiTokens.type.pageTitle` for complete page titles; do not use the page-title scale for field labels.
Every title uses `uiTokens.type.sans` ([which text style where](#which-text-style-where)). The horizontal padding of ordinary controls comes from
`uiTokens.control.inset` (text inside field surfaces uses `uiTokens.control.fieldInset`); group, section, and panel express whitespace within a group, between areas, and at container edges respectively.
Relative indentation in reading paragraphs, media sizes, graph coordinates, and touch targets still follow real usage and do not adopt control scales.

`PageFrame`'s page edge uses `pageInsetBlock` / `pageInsetInline`, and narrow windows use the corresponding
`pageInsetCompactBlock` / `pageInsetCompactInline`; page whitespace is not compressed into local panel padding.
`ResourceCard` uses unified local titles, body text, supporting text, and card radius; padding and vertical rhythm for compact overview objects are defined only in component theme tokens,
without arbitrary pixel or density parameters. Identities that need checking use the supporting text color and a monospace font, and the disabled state does not erase
the name or the reason the action is unavailable.
Meowbook's `page-structure-long-content` adds compositions with long names, precise identifiers, adjacent states, and disabled actions;
`Empty` passes through the caller's native attributes, and state urgency and loading facts still come from the host.

Run `bun test packages/meowtail/tests/unit` from the repository root to run the Bun tests in `tests/unit`; typechecking and the component behavior regressions in `tests/browser` run separately. File ownership and naming follow the test file organization specification (historical reference in the original product repository).
Browser tests start only this package's Meowbook scenes and do not need the Dashboard. Component interaction, layout, conversation components, and theme
regressions all live in `tests/browser`; the catalog there verifies the actual integration of this package's showcase configuration as a Meowbook consumer.
Meowbook's own tool and standalone fixture tests are still handled by `test:meowbook`.
A complete UI regression also requires running the Meowbook tests and the browser scenes in this package's `playwright.config.ts`.

`RadioGroup` composes a small set of native radio choices from `RadioGroupLabel` and `RadioGroupItem` parts. It participates in form submission, required validation, and reset; `value` can be a Signal, and its controller shares the cancelable change path.
Both `RadioGroup` and `SegmentedControl` take live `readOnly` and expose a named radio group.
Read-only choices keep their native focus and form value and suspend required validation.
Static HTML submits the initial value. The selection lock takes effect when the component mounts.
It supports option descriptions, disabled options, controlled values, and form reset; it does not handle submission.
`Question` is composed from `QuestionEyebrow`, `QuestionTitle`, `QuestionDescription`, `QuestionContent`, `QuestionFeedback` and `QuestionActions`; the meaning of answer modes, asynchronous submission, and cancellation
is the host's responsibility. The standard theme follows the compact work scale and keeps related actions grouped rather than stretching them to the container edges by default.

### Layout and content composition

`Stack` arranges vertically; `Inline` arranges horizontally and allows wrapping by default. Both provide `gap` (`none`, `group`, `section`, `panel`),
`align`, and `justify`; `Inline wrap={false}` explicitly keeps a single line. Components keep direction and arrangement structure, and the theme decides semantic spacing.
`Grid` arranges automatically by container width by default, with `minColumnWidth` set to compact/normal/wide; `columns={1|2|3|4}` can also be specified.
A fixed column count does not silently become a responsive count. `Container width` is narrow/content/wide/page/full, and the theme controls the maximum content width.
Stack stretches by default so forms and content regions fill the width; when mixing labels and buttons, use `align="start"` to keep natural sizes,
or put the actions in an Inline. Fields, actions, and long text clearly choose stretch, start, or baseline alignment according to their content relationship.

Local layout can freely nest these JSX components: first choose the horizontal, vertical, or parallel relationship, then use `LayoutItem` when space needs allocating,
while content and native semantics are still carried by real components. The page shell and named region matrix allocate page space and do not limit component composition inside a region;
no new serializable recursive layout template or second layout engine was added.

Use this set of layout primitives and do not reimplement direction, alignment, and spacing in applications. Stack/Inline/Grid `rowGap` and
`columnGap` default to auto (following gap) and can use the same semantic spacing independently. Use the `render` callback to choose a semantic element such as a header or footer and spread the supplied bindings onto it.

`ActionRow` is the row for any set of actions: it stays on one line while it fits, and when it does not, the whole row stacks at once, each text action on a full-width line in DOM order and the icon actions together on one line, so a row never wraps ragged or leaves one action alone. `align` is `start` (default) or `end`. `CardFooter`, `DialogFooter` and `Question` actions follow the same rule. The fit is measured on the client; server-rendered and static output keeps a plain wrapping row. `ActionRail` is one action row composed from `ActionRailLeading`, `ActionRailTrailing`, and `ActionRailSubmit` parts, in any order. The rail owns start/end anchoring and the rule that the submit action stays visible while flexible leading and trailing actions wrap; callers pass actions rather than layout classes. `MetaRow` is one page-level fact row: compose `MetaRowItem`, `MetaRowIcon`, and `MetaRowLabel` for each fact. Optional `MetaRowProgress` accepts a finite percentage and its own `tone`; values clamp to 0–100, while non-finite or missing values omit the progress part. Decorative separators stay with their facts as the row wraps; `align` selects the row alignment. Neither component owns business state or actions.

`SegmentedControl` composes the same native radio behavior as `RadioGroup`. Use a
`SegmentedControlLabel` for the group name, `SegmentedControlList` for the track, and an
`Item` with an `ItemLabel` for each choice. The label is visually hidden by the default theme;
you can instead supply `aria-label` or `aria-labelledby` on the root. Optional
`SegmentedControlItemCount` is included in the radio's accessible name. `value` and
`defaultValue`, cancelable `onValueChange`, `name`, `form`, `required`, and `disabled`
work as they do on `RadioGroup`; the native inputs submit and reset with their form.
`createSegmentedControlController()` reads and writes the value through the same change path, and the
root declares the `setValue` agent action.

```tsx
<SegmentedControl name="view" defaultValue="list">
  <SegmentedControlLabel>View mode</SegmentedControlLabel>
  <SegmentedControlList>
    <SegmentedControlItem value="list">
      <SegmentedControlItemLabel>
        List <SegmentedControlItemCount>2</SegmentedControlItemCount>
      </SegmentedControlItemLabel>
    </SegmentedControlItem>
    <SegmentedControlItem value="grid">
      <SegmentedControlItemLabel>Grid</SegmentedControlItemLabel>
    </SegmentedControlItem>
  </SegmentedControlList>
</SegmentedControl>
```

Name a `Toolbar` with `aria-label` or `aria-labelledby`. `ToolbarGroup` groups actions,
`ToolbarSeparator` divides them, and `ToolbarItem` reuses Button; its `render` can forward
the bindings to a native link. Ordinary native buttons and links also work as children.

`SidebarProvider` is the shell around a `Sidebar`: it holds one `Sidebar` beside one `SidebarInset`, and a
`SidebarTrigger` toggles the sidebar. `Sidebar collapsible` is `"offcanvas"` (the default), `"icon"` or `"none"`. The provider
is compact when its own width is under the theme's 768px breakpoint (a container query, so static HTML is right
before scripts run). A compact shell presents the same sidebar element as a modal drawer, and a destination press
closes it with the reason `item-press`. `compactLayout="none"` hides the sidebar and leaves a narrow navigation to the
host, which reads `state.compact` from the `render` of the provider or of `SidebarInset`. Render the `Sidebar` as a
static child of the provider; `createSidebarProviderController()` opens, closes and toggles it.

`collapsible="icon"` collapses the sidebar to a column of icons instead of hiding it; `defaultOpen={false}` on
the provider starts it that way. A collapsed item keeps its accessible name from its `SidebarMenuLabel` and shows
that label in a tooltip on hover and keyboard focus, so give every `SidebarMenuButton` a `SidebarMenuIcon` (a
development build warns when one has none). Group labels, descriptions, meta and the search are hidden, a
`SidebarMenuBadge` shrinks to a dot on the icon and keeps its text, and `SidebarHeader` and `SidebarFooter` keep
their first child, so put the icon or avatar first. A compact shell still opens the full sidebar in the drawer.
There is no hover or focus overlay expansion: the trigger expands and collapses the sidebar. `SidebarTrigger`
usually leads the page header, before the title.

```tsx
<SidebarProvider>
  <Sidebar aria-label="Workspace">…</Sidebar>
  <SidebarInset>
    <SidebarTrigger />…
  </SidebarInset>
</SidebarProvider>
```

`SidebarContent` composes navigation landmarks from groups and lists. Each `SidebarMenuItem` wraps a
`SidebarMenuButton`, which works the same standalone: it is a button by default and can forward its
bindings through `render` to a native link. `SidebarMenuLabel` supplies its accessible name,
including in the compact rail layout. Use `current` for the current page, or set
`aria-current="location"` explicitly for an in-page location. The `list`, `rail`, and `bar`
layouts retain the same destinations; the bar scrolls horizontally when needed.

```tsx
<SidebarContent aria-label="Documentation" layout="list">
  <SidebarGroup>
    <SidebarGroupLabel>Getting started</SidebarGroupLabel>
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton current render={(props) => <a {...props} href="/guide" />}>
          <SidebarMenuLabel>Guide</SidebarMenuLabel>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  </SidebarGroup>
</SidebarContent>
```

`Toolbar` is horizontal by default and allows wrapping; `orientation="vertical"` arranges it vertically; orientation is fixed for the mount. It provides one Tab stop for its own buttons and for the action set of native input-like buttons and links with href; arrow keys, Home / End move within the current set, and horizontal orientation respects RTL. Native Input, Textarea, NativeSelect, and composite controls that manage their own keyboard keep independent Tab stops and editing keys; nested Toolbars do not consume them twice. Entries that are hidden, disabled, inert, or explicitly set to `tabIndex=-1` by the author are excluded from the action set, and dynamic membership changes do not steal focus. Enter / Space still activate along native control behavior, and complex inputs are not automatically folded into an overflow menu; unmounting restores the tabindex values this component managed and preserves the caller's subsequent valid attributes.

`LayoutItem` controls space allocation for direct children: `grow` defaults to false, `shrink` to true,
`basis` to auto, and `alignSelf` to auto. Its root with Stack/Inline/Grid keeps min-width:0 and min-height:0
so nested children can accept the finite space the parent allocates; whether long identifiers
break or body text truncates is decided by the content. Use it only when child space needs controlling, not as a wrapper around every element.

For a vertical workspace, first have the host or PageFrame provide a finite height, then allocate the body remainder with `LayoutItem grow`.
Content that actually scrolls explicitly uses `overflow: auto`; layout components do not clip content by default and do not choose a scroll owner automatically.
When continuing with layout components such as Stack in between, keep using shrinkable roots; when inserting host wrappers such as native divs, the wrapper still has to handle its own
height and minimum size. A Stack without a height constraint keeps natural flow, and actions with `shrink={false}` keep their natural size.

```tsx
// Label and value belong to one group; mixed font sizes align along the text baseline.
<Inline gap="group" align="baseline">
  <small>Default connection</small>
  <strong>Codex</strong>
  <small>gpt-6-luna</small>
</Inline>

// The body uses the remaining width; the action keeps its natural size.
<Inline wrap={false}>
  <LayoutItem grow><Stack gap="group">{title}{description}</Stack></LayoutItem>
  <LayoutItem shrink={false}><Button>Edit connection</Button></LayoutItem>
</Inline>

// Actions sit close together, with clearer line spacing when they wrap.
<Inline render={(part) => <footer {...part} />} gap="group" rowGap="section">{actions}</Inline>
```

Meowbook's "Layout composition · Text baseline and fixed actions" covers these compositions and long model identifiers together.

### Sections

Compose a region with `SectionHeader`, `SectionTitle`, `SectionDescription`, `SectionActions`,
`SectionContent` and `SectionFooter`. Add `titled` when the region contains a `SectionTitle`;
this mount-fixed declaration advances the heading level for nested sections. A grouping section
without `titled` passes its surrounding level through. The title renders the granted `h2`–`h6`;
when replacing it with `render`, keep the correct heading semantics. Every part accepts `render`
and forwards its bindings and children. `variant="card"` wraps the region in a Card surface.

```tsx
<Section titled>
  <SectionHeader>
    <SectionTitle>Notifications</SectionTitle>
    <SectionDescription>Choose how the project reaches you.</SectionDescription>
    <SectionActions>
      <Button>Reset</Button>
    </SectionActions>
  </SectionHeader>
  <SectionContent>
    <p>Email digests are sent daily.</p>
  </SectionContent>
  <SectionFooter>Saved automatically.</SectionFooter>
</Section>
```

### Expandable items and process groups

Compose `ItemLine` with `ItemContent`, `ItemHeading`, `ItemTitle` and optional
`ItemTags`, `ItemDescription`, `ItemStatus` and `ItemActions`. Put expandable
content in `ItemPanel` and bind the row's `expanded` value; the panel remains mounted while
hidden. `ItemGroup` and an `Item` inside it provide list and listitem roles by default.

Compose `ProcessGroupSummary`, `ProcessGroupTitle`, optional `ProcessGroupStatus` and
`ProcessGroupTrailing`, and `ProcessGroupBody` inside `ProcessGroup`. The root and summary are
native `details` and `summary`, so keyboard and disclosure remain browser-owned. For capped,
copyable output, put `TerminalTitle` inside `Terminal`; its rows and copy payload remain
separate, and the default Copy control uses the complete payload.

### Text and reading content

`Alert` composes `AlertTitle`, `AlertDescription`, optional `AlertIcon`, and `AlertActions`.
Its `priority` is fixed for the mount: `polite` uses a native status region, while `assertive`
uses an alert region. The visual `tone` does not change announcement priority. A bar uses its
default dot only when no `AlertIcon` is present; set `marker="none"` to omit that dot.

`PageHeader` composes `PageHeaderCopy`, `PageHeaderTitle`, optional `PageHeaderHeading` and
`PageHeaderLeading`, `PageHeaderDescription`, and `PageHeaderActions`. The title is an `h1`
by default; use its `render` binding if the surrounding document needs a different heading.
`Page` is the content column: compose it from `PageHeading` (an optional `PageEyebrow` above a
`PageHeader`), `PageToolbar`, `PageNotice` and the content, in reading order.

`Text` is one run of copy in a theme text role: `variant` is `body` (default), `secondary`, `caption`, or `eyebrow` (the small-caps group label used by menus and specimen labels), and renders a paragraph by default. Supply a span through `render` for inline text. Emphasis and fine print keep their native `strong`, `em` and `small` inside it. Headings stay with `PageHeader`, `Page` and `Section`, field labels with `Field`, and code with the code components; Use `Status` or `Alert` for a state with a non-color cue.

`Prose` holds long-form reading content: native `h2`–`h4`, paragraphs, lists, quotes, `pre`/`code`, rules, tables, links and images inside it take one reading rhythm, shared with chat message content and rendered assistant markdown. `measure="reading"` (default) caps lines at `uiTokens.layout.measure`; `measure="fill"` takes the parent's width. The default element is a div. Use `render` for an article or section. Arranging controls and cards stays with Stack, Inline and Grid. Neither component joins the JSON catalog, and Meowslides keeps its own presentation typography.

Use `Callout` inside reading content to set apart a note, tip, warning or danger annotation.
Put paragraphs, lists and other document content in `CalloutBody`. An optional `CalloutTitle`
names the aside, and `CalloutIcon` holds a decorative glyph. The standard theme paints the
`tone` option, which defaults to `"note"` and accepts a Signal. Use a native `blockquote` in
`Prose` for quotations and compose with `Collapsible` when readers need disclosure.

`DescriptionList` / `DescriptionItem` (with a `DescriptionItemTerm` part) organize related labels and values with native `dl` / `dt` / `dd`.
Labels in the same group take their natural width up to a cap, and values share a column start; when the local container is too narrow, each item stacks label above value
based on the local width, not the whole window. By default it keeps semantic font sizes and wrappable long text, and provides no surface, padding, or independent scrolling.
It needs the parent container to allocate available width and does not promise a layout that tightens width to content; the current Web theme uses CSS subgrid and container queries.
Labels and arbitrary values accept `Child`; values continue to compose existing layouts and controls, and no metadata schema or extra action slot is provided.
Code fonts, truncation, and fixed-size child content are decided by the consumer; ordinary text and long identifiers can wrap by default.
The public parts are `description-list/root` and `description-item/root/term/value`, and native attributes pass through to each component root.

```tsx
<DescriptionList>
  <DescriptionItem term="Working directory">
    <Inline wrap={false} gap="group" align="start">
      <LayoutItem grow>
        <code>{workspacePath}</code>
      </LayoutItem>
      <LayoutItem shrink={false}>
        <Button size="small">Copy directory</Button>
      </LayoutItem>
    </Inline>
  </DescriptionItem>
  <DescriptionItem term="Access mode">Read-only</DescriptionItem>
</DescriptionList>
```

Meowbook's `description-list-composition` shows wide and narrow local containers, long labels and identifiers,
actions and inputs inside values in one viewport, for checking shared columns, natural reflow, native semantics, and draft continuity; it does not mean a business page has been accepted.

`Card` supports CardHeader, CardTitle, CardDescription, CardAction, CardContent, and CardFooter.
The default `variant="auto"` takes depth from the render tree Context: the standard theme presents the top level as an independent surface and blends descendants into the parent; an explicit variant takes precedence.
Depth follows the logical component tree, so an overlay does not automatically become a new root just because it visually leaves the parent card; overlay content that needs an independent surface uses surface explicitly.
CardTitle takes the heading level one below the surrounding `Page`, `Section`, `DetailSection` or `Dialog` heading (h2 at the
top); `as` (h2–h6) overrides it. The level follows that document structure, not card nesting. `DetailSection` and
`ResourceCard` titles follow the same rule, a `DetailSection` passes its level on to sections inside it, and `Dialog`
content starts at h3 below its h2 title.
Ordinary internal groups use the shared surface, standalone items can explicitly use `variant="surface"`, and `variant="embedded"` explicitly blends into the parent surface.
Nesting does not mean borders and shadows must be repeated. Complex content still uses Stack/Inline/Grid layout; do not turn Card into a universal layout component.

`Fieldset` organizes fields with native fieldset/legend and supports disabling the whole group; Field continues to handle association for a single field.
`AspectRatio ratio={16/9}` controls layout ratio; the caller chooses media object-fit and clipping.
`Separator` keeps horizontal/vertical separator semantics.

`Tabs` uses label and items (value/label/content/disabled) to create associated tabs/tabpanels;
it supports arrow keys, Home/End, a controlled value Signal, and defaultValue. Panels stay mounted when switching, so drafts are not lost.
`Breadcrumb items` is an array of label/href, and the last item marks the current location.
`Pagination` browses a host-owned record set. For a known total it shows the first and last pages, a window around the current page, and gaps. For an unknown total it shows Previous, Next and the page status. `hasNext` decides whether Next can act. A compact bar shows the status in place of page numbers; provide localized copy through `labels`.

Buttons and `createPaginationController()` use the same `onPageChange(page, details)` request. Reject a request with `details.cancel()` and update the host's `page` signal when it is accepted. The controller can request a valid page in a known total, or an adjacent page in a cursor-based result. A reduced `pageCount` updates the displayed window without writing a new host page. The bar keeps controls focusable at boundaries and during `busy`.
`Tree` explores host-owned `items` with one tab stop. Give it an accessible name with `aria-label` or `aria-labelledby`. Control `value` and `expanded` through Signals, or use their defaults. The fixed `mode` is `single` by default. Multiple mode reports unique selected ids; both modes report `null` for an empty selection. Up and Down move focus independently of selection, Left and Right close and open branches, and Enter or Space selects. The closest visible ancestor receives focus when the focused row disappears. Disabled rows stay focusable and can expose their children. Temporarily unavailable nodes are filtered from effective state without changing the owner's values.
Compose `TooltipTrigger` and `TooltipContent` inside `Tooltip` to describe a named
control. The tooltip opens after a hover delay and immediately on keyboard focus.
Escape closes it and returns focus to its trigger. Keep task-critical information in
the main content and use `Popover` for interactive help.

`HoverCard` uses `HoverCardTrigger` and `HoverCardContent` for a richer preview.
Pass a custom anchor to the content when the preview aligns to a region rather
than its trigger. `HoverCardCopy` adds copy feedback to selectable preview text.

`Skeleton` is an aria-hidden placeholder; the caller provides the content region's aria-busy and loading copy.
`SkeletonBoundary active={loading} aria-label="Updating details"` applies skeleton presentation to already mounted content;
`active` accepts a boolean or Signal, and toggling does not unmount children, preserving input drafts and component state.
While loading, the region is marked aria-busy and its content is inert, and screen readers get the caller-provided loading copy from a status outside the region.
Focus inside the content is released when loading starts and is not automatically reclaimed when it finishes. Callers should put available actions such as cancel and retry outside the boundary.
Underneath it uses MeowJSX Web's shared skeleton controller, which uniformly removes detail from text, images, icons, and inputs; this is loading presentation only and does not
start requests, time anything, or decide completion. When there is no content geometry on first load, the caller still uses `Skeleton` to provide placeholder structure.
When the host explicitly wires an `observation` hub into the Web renderer, the boundary gets its source from the render tree Context and subscribes to its own
component subtree; nested boundaries are located by contract and node ownership, not by function name. An ordinary unobserved renderer still uses the local DOM
approach and does not force the component index on. Both approaches keep supplementary listeners for external DOM and theme changes.
`Spinner` with its children as the visible label provides a readable loading state and does not claim real progress.

`NativeSelect` uses the browser's keyboard, picker and form behavior. Compose
`NativeSelectOption` with a fixed, unique string `value`, optionally inside a native
`optgroup`. The `size` prop sets the native row count. A single selection is a string or
`null`, while `multiple` takes an array. With both value props omitted, the browser chooses
the initial selection. `defaultValue` sets the uncontrolled initial and reset selection.
`value` stays under host ownership, including on form reset. If a controlled option is
temporarily absent, it becomes selected when it arrives. An authored disabled selection
follows native submission rules. User and controller requests can choose enabled options.
Use `onValueChange(value, details)` to accept or cancel a proposal and
`createNativeSelectController()` to read, set, clear or focus the mounted control.
Static HTML marks the selected options for submission without scripts.
Live `readOnly` keeps the native field focusable and submitting its current selection
while suspending required validation. The mounted control blocks selection requests
and restores its committed value if the platform delivers an edit. The host can
still update a controlled value, and form reset keeps its usual behavior.

`Popover` is a non-modal dialog by default. Compose `PopoverTrigger`, `PopoverContent`,
`PopoverTitle`, `PopoverDescription`, and `PopoverClose` inside it; the parts connect their ARIA
references, including caller-supplied IDs. A trigger can use
`render={(props) => <Button {...props}>Settings</Button>}`. Pass an `open` Signal to control
visibility, or `defaultOpen` for local state. `onOpenChange(next, details)` receives the reason,
input source and a synchronous `cancel()` method. `dismissible={false}` refuses outside,
focus-out and Escape dismissals and reports attempts through `onDismissAttempt`.

`PopoverContent` accepts `side`, `align`, offsets, `collisionPadding`, `anchor`,
`initialFocus` and `finalFocus`. Use `--anchor-width` when the content should match its anchor.
Content unmounts when closed unless `keepMounted` is set. The default `presentation="popup"`
is positioned beside the anchor; `"sheet"` uses a bottom sheet and `"auto"` selects sheet
at 480 CSS pixels or less in the nearest size container, falling back to the document viewport.
A sheet traps focus by default. Only `modal={true}` also makes the background inert, locks
scroll and adds a scrim; `modal={false}` or `"trap-focus"` selects the corresponding behavior.
Resizing changes the presentation without replacing an open content tree.

The popup uses the browser Popover API and Floating UI's positioning and collision handling.
Outside press and Escape target the topmost layer; a nested control can consume Escape with
`preventDefault()`. Closing returns focus when appropriate and does not override a controlled
refusal or a deliberate external focus change. `createPopoverController()` provides programmatic
open, close and toggle; `open({ payload, anchor, signal })` resolves once on close, abort or unmount.

`Select` is the button-triggered single-choice picker; `NativeSelect` keeps native pickers and multiple selection. Give `Select` unique `items` and compose `SelectTrigger`, `SelectValue`, `SelectIndicator`, `SelectContent` and `SelectList`. Add `SelectSearch` and `SelectEmpty` inside the content to enable filtering. An explicit `SelectItem` refers to an existing item's `value`; its label and description come from that record.

`value` and `open` accept Signals and their change callbacks receive cancelable details. `null` means no selection; an empty string remains a valid item value. The native validation carrier and submitted value track the selected item, and reset restores an uncontrolled default while a controlled value remains owned by its caller. The host owns the item data.

`readOnly` keeps the trigger focusable and the value in form data. It hides the popup,
refuses edits, and excludes the validation carrier from form constraints while active.

`Autocomplete` keeps focus in a real text input while the arrow keys move through the host's `items`; Enter accepts the active item and any other text stays valid. Compose `AutocompleteInput`, `AutocompleteContent` and `AutocompleteList`; add `AutocompleteStatus` and `AutocompleteEmpty` to show loading and empty states. The host filters and loads items. Native `name`, `required` and reset keep working; reset restores the uncontrolled default and leaves a controlled value with its owner.

`Combobox` is the editable picker for a constrained value. Compose `ComboboxInput`, `ComboboxContent` and `ComboboxList`; provide unique, host-filtered `items` and observe draft changes through `onInputValueChange`. Its `value` is the confirmed item key or `null`. An edited draft, or an item removed or disabled by the host, cannot submit the previous selection. Static output exposes a native select before enhancement, and the enhanced control keeps native validation and form submission. An empty-string item key is distinct from no selection.

`TokenInput` enters several values with `value`, `defaultValue` and `onValueChange`. `items` supplies labels and validity for known values. Enter and separators resolve completed entries with `resolveValue`, which defaults to the trimmed text. A segmented paste proposes all completed entries together. Rejected entries stay in the draft. On an empty draft, Backspace focuses the last token, and a second Backspace requests its removal. `name` submits one native form value per selected token. `required` checks the selected values. A read-only field still submits its selection.

- Basics: Button, Card, Badge, Avatar, Input, NumberInput,
  Textarea, NativeSelect, Field, SearchInput, Slider, Progress, Link, Collapsible, Accordion, Table,
  Separator, SidebarMenuButton, Empty.
- Dialogs: Dialog, DialogTrigger, DialogContent, DialogTitle, DialogDescription, DialogClose.
- Chat: ChatFrame, ChatHeader, ChatStatus, Conversation, MessageList, Message, ChatBubble,
  MessageActions, PromptInput, Tool, Attachments, ChatProcess, Sources.
- Icons: the finite semantic set `Icon` and `iconNames` sourced from the pinned Lucide dependency, caller-supplied `IconSource` and `IconNode`, and the `meowtail/icons/lucide` pass-through for application icons, plus MeowlandMark, AssistantMark, EmptyStack, NotesIcon, TasksIcon, SearchIcon, PlusIcon, GithubIcon, ExternalArrowIcon.

Icons outside the semantic set go through `IconSource` with structural `IconNode` data from a trusted source. The pinned pass-through at `meowtail/icons/lucide` re-exports the installed Lucide version, so an application can use any Lucide icon without adding its own icon dependency; JSON surfaces keep only the finite `iconNames` set:

```tsx
import { IconSource } from "meowtail/icons";
import { Bell } from "meowtail/icons/lucide";

<IconSource source={Bell} size={16} label="Notifications" />;
```

Before adding a component, confirm it can be reused in more than two applications or scenes; page components used once by an application should not be moved
here just to "extract" them.

Components that wire ARIA references (`Tabs`, `Popover`, `Menu`, `ContextMenu`, `HoverCard`, `Tooltip`,
`RiskConfirmation`, `CredentialSource`) take an optional `id` as the base of those references and
generate a document-unique one when it is omitted; pass `id` when the host must address the element.

Compose `FieldLabel`, `FieldDescription`, `FieldControl` and `FieldError` inside
`Field`. Put one form element in `FieldControl`, or a component that forwards its
`id`, `aria-describedby` and `aria-invalid` to the actual control. The label follows
the control's id, including an authored Signal, and Field generates an id when the
label needs one. A native `Fieldset` groups multiple inputs.

Visible descriptions and errors extend the control's authored `aria-describedby`.
An explicit `invalid` value overrides the presence of a visible error. With neither,
the control keeps its own invalid state. Message parts accept Signals, keep their
DOM position, and disappear from the accessible description when empty. Use
`id` on a message part when other markup must reference it.

```tsx
<Field>
  <FieldLabel>Project title</FieldLabel>
  <FieldDescription>Shown on the project page.</FieldDescription>
  <FieldControl>
    <Input name="title" required />
  </FieldControl>
  <FieldError>{message}</FieldError>
</Field>
```

`Form onSubmit` wraps the fields in a native form: constraint validation runs first and focuses the first invalid control (a hidden carrier such as Select's select hands focus to its visible control), then `onSubmit(data, event)` receives the `FormData` with the submitter. `busy` sets `aria-busy` and ignores further submits, `error` shows a danger alert and `status` a polite receipt; nothing is reset. Field and the host own `aria-invalid`. `FormActions` places the action row last in the form: with no children it shows the submit button and, when `onCancel` is set, a `type="button"` Cancel; children replace both.
`Dialog` composes a native `<dialog>` from `DialogTrigger`, `DialogContent`, `DialogTitle`,
`DialogDescription` and `DialogClose`. It opens modally by default, owns Escape and focus return,
and accepts the controlled `open` / `onOpenChange` pair or `defaultOpen`. A changing `modal`
Signal switches the same surface between native modal and non-modal behavior. Content can keep
its children mounted with `keepMounted`; native `method="dialog"` forms return their submitter
value. A controller provides imperative opening and returns the result on close or abort.
For a fixed title block, compose `DialogHeaderIdentity`, `DialogHeaderEyebrow` and
`DialogHeaderActions` inside `DialogHeader`. Bind `DialogTitle` and
`DialogDescription` to `DialogHeaderTitle` and `DialogHeaderDescription` through
`render` to retain the header's typography and the dialog's automatic references.
`DialogPanel` uses the shared scrolling PageFrame and can render a native form.

`AlertDialog` uses the same native modal layer for a message that requires a response. Compose
`AlertDialogContent`, `AlertDialogTitle`, `AlertDialogDescription`, `AlertDialogCancel`
and `AlertDialogAction`; the title and description name and describe the alert dialog, Escape
cancels, and pressing the backdrop does not decide the action. `RiskConfirmation` composes
these parts and disables `RiskConfirmationAction` until the host's `acknowledged` Signal is
true; the host renders and controls the acknowledgement input.

`createOverlayHost()` makes an independent host for one runtime. Render `<OverlayHost host={host} />`
once, then use `await host.confirm({ title, description })` for a queued decision or
`host.toast({ title, description, priority, duration, action })` for a notification. Confirmations
are presented in order and return an action; aborting or unmounting settles pending decisions.
Toasts are persistent unless a duration is supplied, and the visible limit, side and alignment are
configured on the host. A timer starts only when its toast is shown and pauses on hover or focus.
When a modal makes the host inaccessible, notifications wait until it closes. The host provides
polite and assertive live regions; actual spoken output depends on assistive technology.

`Empty size="compact"` is for a local empty list or an unselected content region, keeping the title, description, and actions while removing decorative artwork.
The default `size="default"` keeps the full-page empty state; loading and failure still use their existing feedback and do not become empty states.
`EmptyIllustration` adds the artwork above the title: without children it shows the default `EmptyStack`, three receding cards painted from the surface ladder with one accent spark, and children replace it. Without the part there is no artwork, and compact size hides the part when it is present. `EmptyAction` holds the next step below the help text.

`Attachments` accepts `items: readonly AttachmentItem[]`, where each item has
`id`, `name`, `url`, `mediaType`, and an optional `sizeBytes`; `aria-label` defaults to "Message attachments".
The caller provides URLs, and the component does not fetch data. Images are shown by default as accessible new-window links with lazy-loaded previews and become preview buttons when `onPreview` is provided;
file links download with the original file name and show B / KB / MB when a valid size is available.
The theme uses the `root/entry/image/preview/file/icon/details/name/size/previewButton/remove` parts of `attachments`
through `parts<typeof Attachments>("attachments")` descriptors.
Each item can provide `onRemove`, passed only when a draft needs a remove action; upload, file deletion, and URL lifecycles still belong to the host.

`ComposerPanel` composes one `PromptInput` and an optional `ComposerPanelMeta` page-level row, usually a `MetaRow`. It refines the same internal writing surface rather than wrapping the whole form in a second surface. Draft, actions, submission and the external supporting hint stay in `PromptInput`. Narrow composition stays with `PromptInput`'s own layout and the page/footer edge; the panel has no device variant.

`ChatFrame` provides reading margins only for a direct `PromptInput`; if a footer, Card, or other wrapper container owns that region's space,
the Composer inside uses its natural width within that container and is no longer narrowed or margined by an ancestor Frame.

`PromptInputHint` is the supporting hint; the input is described by it through `aria-describedby` automatically, and an `id` on the part wins;
`onValueChange(value, details)` reports edits and accepted suggestions; call `details.cancel()` to refuse a change. `onInput` observes the native textarea event, and `onSubmit` belongs to the outer form. A controlled owner must apply an accepted suggestion synchronously for its `onAccept` to run. A native form reset silently restores the local default or the controlled owner's current value. `createChatComposerController()` exposes `getValue`, `setValue`, `clear` and `focus`. `value` supports Signals, and
`submitDisabled` only prevents submission, which suits continued editing while waiting for a result; `disabled` prevents both editing and submission.
Request state, submitted snapshots, and the latest draft are managed by the caller. `PromptInputAttachments` holds materials to send, and `labels` (`input`, `submit`, `placeholder`, `loading`, `suggestions`, `suggestionCount`) provides the built-in names and copy with English defaults.
The form groups a writing `surface` and its supporting `PromptInputHint`. Attachments, input and actions stay inside the surface; the hint follows outside its rounded edge and focus outline, associated with the textarea automatically. Page-level metadata follows the whole composer.
`surface="none"` removes only the internal writing surface's chrome and padding for explicit bare embedding; it does not move the hint back inside a surface.

#### Extending the composer: choices, triggers and keyboard submit

One `PromptInput` takes every extension, so model choice, project choice, mentions and commands
share one keyboard order and one place for state. The design record is
[Composer extensions](../../docs/designs/2026-11-27-composer-extensions.md).

- **Text.** `value` (a Signal stays live) is controlled; without it a local draft starts at
  `defaultValue`. `onValueChange` reports edits and accepted suggestions with cancelable details;
  native form reset restores the initial local value without firing a change callback.
- **Keyboard submit.** `submitOn="enter"` submits on Enter (Shift+Enter for a newline);
  `"mod-enter"` on Cmd or Ctrl+Enter; the default `"none"` leaves Enter to the textarea. The key
  goes through the form's submit button, so a `submitDisabled` composer swallows it, and IME
  composition never submits. State the key in a `PromptInputHint`.
- **Choices** are values the whole draft is sent with: model, reasoning, project, priority. Put
  host-controlled `Select`s in a `PromptInputTrailing`, with a `SelectSearch` part when the list can grow; option
  `description` carries a supporting line and `disabled` accepts a Signal for a pending send.
  One-off actions (save as draft) are a `Menu` beside them.
- **Triggers** are characters that turn into text: `@` mentions, `/` commands, `#` paths. Each
  `ComposerTrigger` names its `char`, `label` and a `suggest(query, { signal })` that returns
  host-filtered `ComposerSuggestion`s, synchronously or as a Promise; `position: "start"` limits
  commands to the start of the draft. The composer detects the caret's word, shows one listbox
  under or over the surface, owns ArrowUp/ArrowDown, Enter and Tab (only while an option is
  active) and Escape, writes `insert` (default `char + id`, `""` to remove the trigger text) and
  then calls `onAccept`. Focus stays in the textarea, pastes never open a list, and a live region
  announces counts. `triggers` is fixed for the mount; turn one off with its `disabled` Signal.
- **References stay with the host.** The draft holds plain text (`@t-105`). Record structured
  references in `onAccept`, show them in a `PromptInputAttachments`, and drop one when its token leaves the text.

```tsx
<PromptInput
  value={draft}
  onValueChange={(text) => (draft.value = text)}
  submitOn="enter"
  triggers={[
    {
      char: "@",
      label: "Tasks",
      suggest: (query) =>
        tasks.value
          .filter((task) => task.title.includes(query))
          .map((task) => ({ id: task.id, label: task.title, meta: task.id })),
      onAccept: (suggestion) => (refs.value = [...refs.value, suggestion.id]),
    },
  ]}
  onSubmit={send}
>
  <PromptInputHint>Enter to send · Shift+Enter for a new line</PromptInputHint>
  <PromptInputTrailing>
    <Select
      aria-label="Model"
      items={models}
      value={model}
      onValueChange={(next) => {
        if (next !== null) model.value = next;
      }}
    >
      <SelectTrigger>
        <SelectValue />
        <SelectIndicator />
      </SelectTrigger>
      <SelectContent side="top">
        <SelectSearch />
        <SelectList />
        <SelectEmpty />
      </SelectContent>
    </Select>
  </PromptInputTrailing>
</PromptInput>
```

`AssistantView` passes `composerTriggers` to its composer and submits on Enter through the same
`submitOn` path. `createAssistantViewController()` reads and writes the draft, the model and the
reasoning choice through the host's cancelable callbacks (`setDraft`, `setModel`, `setReasoning`), and
provides `focus` and `scrollToEnd`; the root declares `setModel`, `setReasoning` and `focus` for the agent
bridge. `ComposerPanel` takes `createComposerPanelController()`, the same controller as its `PromptInput`.
`layout="inline"` puts short drafts and actions on the same row, and long drafts keep growing; its external hint appears on focus. The default `stacked` keeps the tool row at the bottom of the writing surface. On narrow screens, attach/input/send share the writing row and model selection sits below it; the supporting hint remains outside the surface and wraps. The `hero` hint retains its visually hidden presentation.
`layout="hero"` uses the input height of the desktop master blank conversation. `PromptInputTrailing` composes selection entry points such as provider and model to the left of the send button;
a controlled `Select` can be passed, placing its content upward with `side="top"` and `align="end"`.
Option sources, current values, and the actual switching of runtime configuration are still the host's responsibility.

`Message` handles identity, arrangement, and state, wrapping `ChatBubble` around content by default and keeping the original call style.
To show attachments, processes, and text separately, set `surface="none"` and compose `ChatBubble` with other components yourself.
Bubble's `auto` reads the message role through Context and the theme decides the background; `plain` / `filled` can also be chosen explicitly.
`MessageHeader` / `MessageFooter` / `MessageAvatar` are parts for supplementary material, delivery feedback and the identity column, and business state still comes from the host.

`ScrollArea` provides a native viewport for a constrained region. Compose its parts and give the
root a definite height, or allocate that height in a surrounding layout:

```tsx
import {
  ScrollArea,
  ScrollAreaViewport,
  ScrollAreaContent,
  ScrollAreaScrollbar,
  ScrollAreaThumb,
  ScrollAreaScrollToEnd,
  createScrollAreaController,
} from "meowtail";

const controller = createScrollAreaController();
<ScrollArea stickToEnd controller={controller} style={{ height: "20rem" }}>
  <ScrollAreaViewport role="region" aria-label="Activity">
    <ScrollAreaContent>{activity}</ScrollAreaContent>
  </ScrollAreaViewport>
  <ScrollAreaScrollbar>
    <ScrollAreaThumb />
  </ScrollAreaScrollbar>
  <ScrollAreaScrollToEnd>Latest</ScrollAreaScrollToEnd>
</ScrollArea>;
```

The viewport remains keyboard-scrollable. Add a horizontal `ScrollAreaScrollbar` with
`orientation="horizontal"` where needed; `ScrollAreaCorner` is available for the intersection.
`type="auto" | "always" | "scroll" | "hover"` controls when an overflowing scrollbar appears;
`scrollHideDelay` sets the idle delay in milliseconds. `stickToEnd` starts at the bottom and follows
content growth until the reader moves away, then resumes at the bottom. The controller provides
`scrollToStart`, `scrollToEnd`, `isAtStart`, `isAtEnd`, and `isSticking`; it is inactive after
unmount. The viewport and content both participate in resize observation, so place changing content
inside `ScrollAreaContent`. Conversation-specific history anchors remain the chat layer's concern.

The root exposes edge, scrolling, and sticking `data-*` states, and each scrollbar exposes
`data-visible`. The root also exposes the non-inheriting `--scroll-area-overflow-{x,y}-{start,end}`
lengths and `--scroll-area-progress-{x,y}` numbers. The standard viewport explicitly inherits them
from the root so its own styles and pseudo-elements can use them; another descendant must opt in
with an explicit `inherit`. Each part also accepts a `render` function for composing its bindings
onto a different element.

`Conversation` is an optional scroll container, and the host must provide a constrained height.
It follows appended content when near the bottom, keeps position when scrolled up, and provides a return-to-latest button.
The default `latestPlacement="overlay"` floats the return action over the lower edge of the viewport and may cover part of a line. Use `latestPlacement="below"` for tool records or other dense transcripts. It reserves the button's height below the viewport, even while the button is hidden. Neither placement resizes the transcript when toggling visibility.
It does not implement history prepending, per-message anchors, or persisted reading restoration. Do not stack it on top of an existing application scroll controller;
the Dashboard keeps using its own controller. `MessageList` still provides only message-record semantics.

A host that already has a scroll owner can use `ConversationLatest` alone. It is a normal-flow button that installs no controller, sets no positioning container, and does not allocate height to an arbitrary host viewport on its own.
For example, the following `transcript`, `latestHidden`, and three callbacks all come from the host's existing controller:

```tsx
import { h } from "meowjsx";
import { Stack, LayoutItem } from "meowtail";
import { MessageList, ConversationLatest } from "meowtail/chat";

<Stack gap="none" style={{ height: "100%" }}>
  <LayoutItem
    grow
    basis={0}
    role="region"
    aria-label="Message reading area"
    tabIndex={0}
    style={{ overflowY: "auto", overflowAnchor: "none" }}
    ref={connectTranscriptViewport}
    onScroll={readTranscriptPosition}
  >
    <MessageList>{transcript}</MessageList>
  </LayoutItem>
  <ConversationLatest hidden={latestHidden} onClick={returnToLatest} />
</Stack>;
```

The parent container must provide a finite height; the LayoutItem in the example is the only scroll viewport, and the button is its sibling.
The host handles reading position, show/hide, append following, and holding position; `returnToLatest` should scroll to the end, hand focus back to that viewport with `preventScroll`, and then hide the action.
Do not turn the snippet into absolute positioning and expect it to avoid the body automatically, and do not protect the middle of history with message-end padding or device offsets.

`SearchInput` provides a search icon and a native search input. Supply its accessible name
with a `FieldLabel`, `aria-label`, or `aria-labelledby`. Use `value` or `defaultValue` to set
the query, and handle `onValueChange` to filter results. The controller and agent actions
use the same cancelable change path. Use `render` to customize the native control.
`className` applies to the shell and `inputClassName` to the input; `id/name/value/disabled/readOnly/aria-*`
and events all pass to the input, keeping Field descriptions and error associations. Filtering, submission, and result state remain the consumer's responsibility.
The parts are `root/icon/control`, and the theme decides the default surface, focus, and error boundary.

`PathPicker` composes a controlled path input with an optional browse button. The caller provides `value/onValueChange`,
the accessible name `aria-label`, and an async `onChoose` that returns a path or `null` (canceled); `kind="file" | "directory"`
only determines the button text, and the host injects the actual selection capability. Without `onChoose`, manual entry still works.
The component handles waiting, failure feedback, and ignoring results after unmount; it temporarily locks the input while in flight and does not write back an old selection after the parent value or disabled/read-only state changes.
Choosing only fills in the path; it does not read files, upload files, or grant access. Descriptions, validation, and saving remain the caller's responsibility. `onValueChange(value, details)` reports `input-edit`, `action-press` (a chosen path) or `imperative`; `createPathPickerController()` provides `getValue`, `setValue` and `focus`.

`Collapsible` uses native details/summary: put a `CollapsibleSummary` among the content children, and it supports
`open/name/onToggle` and other native attributes. A `className` on `CollapsibleSummary` and `contentClassName` are for host layout;
the parts are `root/summary/icon/content`. Compose Accordion with `AccordionItem`, `AccordionTrigger`,
`AccordionIndicator` and `AccordionContent`. Use `mode="single"` or `mode="multiple"`
and a controlled or default selection. `createAccordionController()` changes the
selection through the same cancelable event as the trigger.

## Zero-build CDN and static CSS subpaths

Meowtail ships precompiled CSS subpaths generated directly from the `meowcss` compiler during
`scripts/build.ts`, lightweight per-theme JS subpaths, and a single-file browser ESM entry
(`meowtail/cdn`). See the
[zero-build CDN UI Kit design](../../docs/designs/2027-01-01-cdn-ui-kit.md) for the full contract.

### Precompiled CSS subpaths

Every static stylesheet declares
`@layer meowtail.base, meowtail.components, meowtail.theme, meowtail.utilities;` and wraps its
rules in `@scope (:where(:root, [data-meowcss-theme])) to (:where([data-meowcss-boundary]))`.

| Subpath                      | Layer(s)                          | Contents                                                                                                                                 |
| ---------------------------- | --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `meowtail/styles.css`        | `base`, `components`, `utilities` | Neutral baseline `--ui-*` tokens + core UI Kit (excluding `chat` and `content`)                                                          |
| `meowtail/content.css`       | `base`, `components`              | Incremental tokens and rules for `CodeBlock`, `Markdown`, `Terminal`, `Chart`, `JsonTree`, `Sources`, `MermaidDiagram`, `SearchResults`  |
| `meowtail/chat.css`          | `base`, `components`              | Incremental tokens and rules for `meowtail/chat` and `AssistantView`                                                                     |
| `meowtail/themes/<name>.css` | `theme`                           | Pure token deltas (+ responsive type overrides for `journal`/`ottr`) for `standard`, `journal`, `pine`, `iris`, `meow`, `ottr`, `doodle` |

Because `meowtail.theme` always sits above `meowtail.base` and `meowtail.components`, a theme
overlay overrides `styles.css` regardless of `<link>` load order. Unlayered host CSS overrides all
Meowtail layers without conflict, and `[data-meowcss-boundary]` isolates embedded foreign subtrees.

### Single-file CDN ESM (`meowtail/cdn`)

`meowtail/cdn` bundles one shared module graph of `meowjsx`, `meowjsx/tags`, `meowjsx/web`, and core
`meowtail` (excluding `chat`, `content`, `icons/lucide`, `registry`, and `tailwind`) into a single
self-contained ESM file with zero external imports and one shared realm sentinel:

```html
<!doctype html>
<html lang="en">
  <head>
    <link rel="stylesheet" href="https://esm.sh/meowtail/styles.css" />
    <link rel="stylesheet" href="https://esm.sh/meowtail/themes/pine.css" />
  </head>
  <body>
    <main id="app"></main>
    <script type="module">
      import * as UI from "https://esm.sh/meowtail/cdn";
      const { render, tagged, signal, derived, css, mountStyles } = UI;
      const { Stack, Button } = tagged(UI);
      mountStyles(
        document,
        css`
          .counter-note {
            opacity: 0.8;
          }
        `,
      );
      const count = signal(0);
      render(
        Stack(
          Button(
            { onClick: () => (count.value += 1) },
            derived(() => `Count: ${count.value}`),
          ),
        ),
        document.getElementById("app"),
      );
    </script>
  </body>
</html>
```

Do not mix `meowtail/cdn` with separate `meowjsx` or `meowcss` URLs in the same JS realm; the realm
sentinels intentionally reject split module graphs.

### Standard `importmap` usage

When composing optional subpaths (`meowtail/content`, `meowtail/chat`, `meowtail/themes/<name>`),
map `meowjsx`, `meowcss`, and `meowtail` to one shared URL per package and mark the shared core
packages external on downstream URLs (`?external=meowjsx,meowcss`) so every module shares a single
realm:

```html
<script type="importmap">
  {
    "imports": {
      "meowjsx": "https://esm.sh/meowjsx@0.3.0-alpha.10",
      "meowjsx/runtime": "https://esm.sh/meowjsx@0.3.0-alpha.10/runtime",
      "meowjsx/signal": "https://esm.sh/meowjsx@0.3.0-alpha.10/signal",
      "meowjsx/tags": "https://esm.sh/meowjsx@0.3.0-alpha.10/tags",
      "meowjsx/web": "https://esm.sh/meowjsx@0.3.0-alpha.10/web",
      "meowcss": "https://esm.sh/meowcss@0.3.0-alpha.7",
      "meowcss/meowjsx": "https://esm.sh/meowcss@0.3.0-alpha.7/meowjsx?external=meowjsx",
      "meowcss/web": "https://esm.sh/meowcss@0.3.0-alpha.7/web?external=meowjsx",
      "meowtail": "https://esm.sh/meowtail@0.4.0-alpha.21?external=meowjsx,meowcss",
      "meowtail/themes/pine": "https://esm.sh/meowtail@0.4.0-alpha.21/themes/pine?external=meowjsx,meowcss"
    }
  }
</script>
```

### Lightweight JS theme subpaths

Import an individual preset without pulling in `coreComponentStyles` or other presets via
`meowtail/themes/standard`, `meowtail/themes/journal`, `meowtail/themes/pine`,
`meowtail/themes/iris`, `meowtail/themes/meow`, `meowtail/themes/ottr`, or
`meowtail/themes/doodle`. Each subpath exports the exact same preset object identity re-exported by
`meowtail/theme`.

## Themes (meowtail/theme)

A theme is a preset plus optional style families, assembled by `defineMeowtailTheme({ preset,
families, tokens, styles })`. It returns a `MeowtailTheme`: the theme definition (`name`,
`defaults`, `cssText`) and the names of the families it carries.

```ts
import { chatStyles, defineMeowtailTheme, irisPreset } from "meowtail/theme";

export const theme = defineMeowtailTheme({
  preset: irisPreset, // ui token values and default density; standardPreset when omitted
  families: [chatStyles], // optional: the chat family
  tokens: [hostTokens], // optional host tokens
  styles: [hostStyles], // optional host fragments, placed before the utilities
});
```

- **The core is always present:** the foundation, every component outside `meowtail/chat`, the
  shared rules, base rules, the utility catalog and the core tokens (`ui`, alert, code highlight,
  chart).
- **`chatStyles` is the one family.** It paints `meowtail/chat` (Message, PromptInput, Conversation,
  Tool, Task, Reasoning and the rest), the complete Assistant and the `meowtail/json` assistant
  views. An app that renders any of them passes `families: [chatStyles]`; without it they render
  unstyled, and the theme plugin warns once in development.
- **The order is fixed by assembly:** core component rules, family rules, shared rules, base rules,
  host `styles` and the utility catalog last, so an explicit `className` still overrides a host rule.
- **Presets** are `standardPreset`, `journalPreset`, `meowPreset`, `ottrPreset`, `doodlePreset`,
  `pinePreset` and `irisPreset`, each `{ ui, defaults }`. Every preset values the same `ui` roles.

`standardOptions` and typed `uiTokens` describe the selection and the roles. A theme's `cssText` is
one complete stylesheet; one assembly keeps one token identity, so do not build a second theme from
copied token objects, and `defineMeowtailTheme` lists every core fragment, so unused core rules are
not dropped. Hosts mount the full sheet. Tokens and styles
are both defined in TypeScript; components match CSS through stable part markers and style options, and theme plugins no longer generate
visual class names. See TypeScript tokens and parameterized configuration (historical reference in the original product repository) for the complete design.

#### Opt-in tree-shakeable assembly

When an app only renders a subset of components, use `assembleMeowtailTheme` with static style
groups (`buttonStyleGroup`, `layoutStyleGroup`, `cardStyleGroup`, `pageShellStyleGroup`,
`statusStyleGroup`, `tableStyleGroup`, `dataDisplayStyleGroup`, `formStyleGroup`). The assembler
automatically includes the shared theme shell (foundation, corner shape, base rules, responsive type
and utilities), deduplicates shared fragments and tokens by reference, and keeps the canonical
`defineMeowtailTheme` cascade order without pulling in unused component styles, presets or token
sets.

```ts
import {
  assembleMeowtailTheme,
  buttonStyleGroup,
  cardStyleGroup,
  dataDisplayStyleGroup,
  pageShellStyleGroup,
  statusStyleGroup,
} from "meowtail/theme";

export const theme = assembleMeowtailTheme({
  groups: [
    buttonStyleGroup,
    pageShellStyleGroup,
    cardStyleGroup,
    statusStyleGroup,
    dataDisplayStyleGroup,
  ],
});
```

Pass `preset` (any of the 7 built-in presets, or `createMeowtailPreset({ ... })` for recipe axis
overrides), `families: [chatStyles]`, `tokens` and host `styles` the same way as
`defineMeowtailTheme`. `layoutStyleGroup` covers `Stack`, `Inline`, `Grid` and `Container`;
`cardStyleGroup` adds `Card` and its parts with shared `actionRowStyles` for `CardFooter`;
`pageShellStyleGroup` covers `PageFrame`, `PageHeader` and the layout primitives;
`statusStyleGroup` covers `Status` and `StatusDot` with shared `stateBadgeStyles`;
`tableStyleGroup` includes `Checkbox` styles for selectable rows; `dataDisplayStyleGroup` covers
`Stat`, `Chart` (`chartTokens`) and `Table` (with `Checkbox` for `Chart`'s data view and selectable
rows); and `formStyleGroup` carries `Form` and the core form controls (`Field`, `Fieldset`, `Input`,
`Textarea`, `NativeSelect`, `Select`, `Checkbox`, `Switch`, `RadioGroup`) plus their `Button`,
`ActionRow`, `Alert` (`alertTokens`) and `fieldSurfaceStyles` dependencies.

### Journal theme

`journalPreset` is a second concrete theme for blogs and long-form reading. It is assembled from the
same rules and supplies different values for the same `ui` roles
(`journalUiTokenValues`, compiled as `journalUiTokens`), after an editorial research site: warm paper
and ink, Newsreader titles and reading copy over Inter controls, JetBrains Mono code, an oxblood
accent, quiet hairlines, small radii and soft warm depth. Titles take a book weight (500), reading
copy is 19 / 33 in a softer ink under full-ink headings on a 680px column, and quotations are italic.
The theme names those fonts first and falls back to system faces. `journalFonts` lists the Fontsource
packages that carry them (Newsreader with its italic, Inter, JetBrains Mono); Meowtail ships no font
files, so the host installs those packages and loads them, for example by passing the list to
Meowpress as `fonts`.
Control heights, icon sizes and code sizes keep the standard values. Pass it as the preset instead of
`standardPreset`; components, markup and heading structure do not change.

```ts
const theme = defineMeowtailTheme({ preset: journalPreset });
mountStyles(document, theme.cssText);
applyTheme(document.documentElement, theme);
```

### Meow theme

`meowPreset` recolors the standard theme after the Meowland mark and changes nothing else. It is
assembled from the same rules with `meowUiTokenValues` (compiled as `meowUiTokens`):
black carries the page (ink, filled actions, Tooltip and Toast, and the ground in the dark scheme),
the mark's red (`#e71c22`) is the one accent for focus, selection, the current place and links, and
the light ground is the mark's warm paper. Type, spacing, radii, control heights, depth and motion
are the standard values.

```ts
const theme = defineMeowtailTheme({ preset: meowPreset });
mountStyles(document, theme.cssText);
applyTheme(document.documentElement, theme);
```

### Ottr theme

`ottrPreset` translates the Tasks workbench prototype into a reusable theme: warm paper or charcoal,
mint actions and selected rows, compact system typography, quiet borders, and softly rounded panels.
It supports light, dark and system appearance, with no additional fonts or business-specific markup.
It shares the standard component styles; the theme supplies `ottrUiTokenValues` (compiled as
`ottrUiTokens`) and keeps the large control size available for touch layouts. A workbench built on
it composes `SidebarContent` and `AppBar` for the shell, `Item` links with a leading `StatusDot` for
master-detail lists, `Status` beside detail titles, `Stat` in `Card`s for overview figures and
`ComposerPanel` with menu actions for record creation.

```ts
import { chatStyles, defineMeowtailTheme, ottrPreset } from "meowtail/theme";
import { createMeowtailTheme } from "meowtail/web";

// ComposerPanel is a chat component, so a workbench like this one adds the chat family.
const theme = createMeowtailTheme({
  theme: defineMeowtailTheme({ preset: ottrPreset, families: [chatStyles] }),
});
```

### Density

`standardOptions` has a `density` axis. `comfortable` (the default) is the standard scale; `compact`
is a 13px body on a 20px line, 32px regular controls and 16px panel and section spacing. A host
selects it with the theme selection instead of redefining `--ui-type-body` or
`--ui-control-regular`, and a single region can differ from the page:

```ts
import { createMeowtailTheme } from "meowtail/web";
import { defineMeowtailTheme, ottrPreset, standardOptions } from "meowtail/theme";

createMeowtailTheme({
  theme: defineMeowtailTheme({ preset: ottrPreset }),
  config: standardOptions.select({ density: "compact" }),
});
```

```html
<section data-meowcss-scope data-option-meowtail-density="compact">...</section>
```

A host that writes theme attributes by hand (rather than `themeAttributes`, `applyTheme` or
`createMeowtailTheme`) must add `data-option-meowtail-density` with the theme's default, or the roles
density moves stay undefined. A host preset builds its roles with `defineUiTokens(values)`, which
resolves density, and picks its default selection: `{ ui: defineUiTokens(values), defaults: { scheme,
density } }` passed as `defineMeowtailTheme({ preset })`.

### Shape roles

Radii have two layers. The ladder `radius.xs` to `radius.full` is by element size. The roles
`radius.control`, `controlSmall`, `field`, `row`, `card`, `panel`, `overlay` and `dialog` are by what
is rounded; each defaults to a ladder step, so existing themes look the same. A theme that wants
pill controls sets `control`, `controlSmall` and `field` to `full`.

`PageFrame` takes `variant="inset"`: the frame is canvas, the body is one raised panel inset from
it (`radius.panel`, a hairline), and the header, toolbar, notice and footer stay on the canvas.
`ui.surface.glass` paints floating chrome with `surface.glass` over `effect.backdrop` and a solid
`overlay` fallback where `backdrop-filter` is missing or the reader prefers reduced transparency.
`status.infoSoft`, `successSoft`, `warningSoft` and `dangerSoft` are soft fills for chips and
callouts.

### Iris theme

`irisPreset` is a dense workbench for supervising agents: cool neutral surfaces, one iris accent
(`#5b5bd6` light, `#8e8ff7` dark, each scheme tuned on its own) for selection, progress and what needs
the reader, status in green, amber and red, hairlines instead of shadows, pill controls and fields,
and compact density by default (`comfortable` restores the standard scale). `irisFonts` names the
optional web faces: Geist for titles, Inter for text and Geist Mono for ids, commands and logs.

```ts
import { defineMeowtailTheme, irisPreset } from "meowtail/theme";
import { createMeowtailTheme } from "meowtail/web";

const theme = createMeowtailTheme({ theme: defineMeowtailTheme({ preset: irisPreset }) });
```

### Doodle theme

`doodlePreset` gives the standard components an editorial paper-and-ink finish: warm paper,
rounded ink outlines, crisp offset shadows, and sparing blue, ochre, and coral accents. Important
surfaces carry the outline; dividers and dense data stay quieter. Light, dark, and system appearances
are supported. The optional `doodleFonts` manifest names Geist; the theme falls back to system
fonts, including CJK. Illustrations, mascots, and page layouts stay with each application.

```ts
import { defineMeowtailTheme, doodlePreset } from "meowtail/theme";
import { createMeowtailTheme } from "meowtail/web";

const theme = createMeowtailTheme({ theme: defineMeowtailTheme({ preset: doodlePreset }) });
```

Doodle uses independent control stroke, resting lift, and press roles, so the ink border stays
visible as the button sinks. The canvas wash and marker colors are decorative; status colors remain
separate. Compare the same form and metric cards in the gallery's Theme Workbench.

### Pine theme

`pinePreset` uses cool paper and deep pine green in light mode, and blue-black with mint in dark
mode. Its Terminal stays dark in either scheme. Command and prompt ink use mint, ANSI
magenta maps to lavender, and exit status has a separate color. `pineFonts` names the optional
Inter web font. The monospace stack prefers IBM Plex Mono when supplied by the host.

```ts
import { defineMeowtailTheme, pinePreset } from "meowtail/theme";
import { createMeowtailTheme } from "meowtail/web";

const theme = createMeowtailTheme({ theme: defineMeowtailTheme({ preset: pinePreset }) });
```

All presets share one theme root name and one set of `--ui-*` variables, so mount one theme per document. `standardUiTokenValues` and the `UiTokenValues` type let a host value the same roles for its own
theme; a value tree that misses or adds a role does not typecheck. In Meowbook, the gallery's Theme
control paints every story with any of them, and a query such as `?theme=doodle` selects one in a link.

Style files use `<responsibility>.styles.ts`; the standard theme groups them by component and conversation responsibility, and application styles are maintained with application modules.
See the style file organization (historical reference in the original product repository) for naming, component family boundaries, and cascade organization.
Existing styles have been migrated to this specification, and historical conversation overrides have been merged back into the files owned by messages and the composer.

### Design language

Compose pages from the roles below. Their current values live in the role tree in
[theme tokens](src/theme/tokens.ts); component styles apply them to named parts.
Meowbook's [`design-language` panorama](stories/review/language.stories.tsx) puts typography, actions,
navigation, fields, execution states, and conversation on one board. The
[`settings-01` block](blocks/settings-01.tsx) shows a complete local edit,
validation, correction, and save sequence. These are composition references, not backend integrations.

#### Which text style where

Every piece of text is one style of the type ramp. A style binds a size to its line box, weight and
tracking; apply it with `ui.text[role]` from `meowtail/theme`, or with the matching
`uiTokens.type` size, `type.line.*` and `type.weight.*` tokens where a part sets them one by one.
Interface text uses `uiTokens.type.sans` and code uses `uiTokens.type.mono`. Titles take
`uiTokens.type.display` and Prose reading copy takes `uiTokens.type.reading` at `type.readingSize`; in
the standard theme those roles hold the UI face and the body size, and a theme such as Journal gives
them a serif and a larger reading size. `type.weight.display` sets the weight of display-face titles,
`ink.reading` the ink of Prose copy under `ink.primary` headings, and `type.quoteStyle` the style of
quotations; their standard values are `semibold`, `ink.primary` and `normal`. The standard audit rules reject
literal font sizes, line heights and weights, including inside the `font` shorthand.

| Style       | Size / line / weight      | Use                                                                           |
| ----------- | ------------------------- | ----------------------------------------------------------------------------- |
| `eyebrow`   | 11 / 16 / 500, small caps | The one group label: menu headings, navigation groups, specimen labels        |
| `caption`   | 12 / 18 / 400             | Fine print: descriptions under a name, timestamps, receipts, counts           |
| code        | 12 / 18, mono             | Code, terminal output and JSON (`type.code`, `type.line.code`)                |
| `label`     | 13 / 20 / 500             | A name in a compact surface: field labels, row titles, tooltips               |
| `body`      | 14 / 22 / 400             | Interface copy and controls; dense rows (menus, options) use a 20px line      |
| `reading`   | 14 / 24 / 400             | Long-form copy: Prose, chat messages, notes                                   |
| `title`     | 16 / 24 / 600             | A container's name: card, dialog, panel, section                              |
| `heading`   | 20 / 28 / 600             | A heading inside reading content                                              |
| `pageTitle` | 24 / 32 / 600             | The title of a page                                                           |
| hero        | 40 / 48 / 600             | Marketing-level titles such as a docs home page; no library component uses it |

Weights mean one thing each: 400 reads, 500 names a control or a label, 600 titles a container.
Titles at `title` and above close up by `type.trackingTight`. Heading levels still follow document
structure: a nested `Section` title (h3 and below) is a semibold body-size subheading, and Prose
headings step down the ramp (`heading`, `title`, then semibold body; one step smaller inside a
conversation).

The main action uses `Button`'s default `solid` variant and `neutral` tone: a near-black fill in light mode and a near-white fill in
dark mode, paired with `onPrimary`. Use `outline` for a secondary action and `quiet` for dismissal
or a less prominent action. Accent marks current activity and location: processing, active navigation,
and soft selected surfaces. An accent action belongs to that activity rather than replacing the main
action everywhere. Use `stop` to interrupt running work and `danger` for a destructive action; the
latter has its own filled-action foreground/background pair.

Status includes visible words. `Status` pairs a decorative marker with the caller's text; the host
decides which state its evidence supports.

| State                | Marker             | Meaning                                                           |
| -------------------- | ------------------ | ----------------------------------------------------------------- |
| `processing`         | Pulsing accent     | Work is happening now                                             |
| `success`            | Solid green        | Connected, enabled, or confirmed complete, as stated by the label |
| `returned`           | Hollow green       | Execution returned; goal completion still needs checking          |
| `warning` / `danger` | Solid orange / red | Needs attention / failed or unreadable                            |
| `unknown`            | Hollow gray        | Current state has not been verified                               |
| `idle`               | Quiet solid gray   | Known to be standing by                                           |

Choose space by relationship and region. `Stack`, `Inline`, and `Grid` use the
`group`, `section`, and `panel` spacing tokens, which are 8px, 20px, and 24px in the standard theme. A `Field` uses the 8px group gap between its label,
description, control, and error; `Fieldset` uses 20px between fields. Separate setting groups with
a Stack with `gap="panel"`, as in the workflow scene. Page edges have their own scale: `Container width="page"`
uses 36px block and 48px inline insets, changing to 20px and 16px at widths up to 768px. Do not add
that inset again inside a shell that already provides it. A narrow Container limits width to 480px
without supplying page gutters.

Density follows the activity. Navigation and metadata can stay compact; form groups need clear
boundaries; conversation uses a maximum reading width of 720px and 28px between messages. Use the existing
layout and content roles to make these differences. The standard theme has one theme-level density axis (`comfortable`, `compact`, see [Density](#density));
it moves body size, control height and panel spacing together and is not a per-component switch.

For settings that are being read, `DescriptionList` aligns terms and values and stacks them when its
local container narrows. For continuous editing, compose `Fieldset`, `Field`, native controls,
and one explicit save action. In the workflow scene, edits remain in a local draft; an invalid submit
keeps the draft, focuses the email field, and shows a correction beside it. A valid correction clears
the error, and a successful local save updates feedback beside the action. The host owns validation,
focus, announcements, and persistence. `Field` binds live description/error Signals without remounting
the control; its full association and invalid-state contract is [above](#current-components).

Light and dark are explicit schemes; `auto` follows the system preference and is the default.
Change root configuration to switch scheme while retaining mounted controls, drafts, and expanded
content. Shared role names, spacing, and hierarchy stay the same across schemes; use the theme's
foreground/background pairs rather than copying a light-mode color into a dark surface. See
[root configuration](#root-configuration-and-local-overrides) for local scheme inheritance.

The composition work also drew on Mobbin references for [regional density in Mixpanel](https://mobbin.com/screens/68f21e8a-40d7-4ea0-8c18-c35f9163b566),
[grouped settings in Ghost](https://mobbin.com/screens/15e989a8-cee4-4822-acce-be522e08caf0),
[continuous editing in HubSpot](https://mobbin.com/screens/9808b928-3000-4bb1-b001-8f4b9f5793b8), and
[field-local correction in Melio](https://mobbin.com/screens/b542daad-cc71-4d22-8622-ffe080d82e31).
These relationships inform composition; theme values and component behavior are defined by this package.

### Component installation and style delivery

A browser host normally installs both through the runtime, as in
[Minimal browser integration](#minimal-browser-integration). The pieces below are what those two
plugins do, and what a static host or a host with its own delivery uses directly.

`createMeowtail()` installs the style-props adapter. Each component supplies its own part and style metadata. The `cssText` of a theme from
`defineMeowtailTheme` provides the complete CSS with variable declarations, component rules and
built-in utility classes. A dynamic
host can assemble it like this:

```tsx
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { Button } from "meowtail";
import { createMeowtail } from "meowtail/registry";
import { defineMeowtailTheme, standardOptions } from "meowtail/theme";
import { applyTheme, mountStyles } from "meowcss/web";

const theme = defineMeowtailTheme();
const runtime = createRuntime({ plugins: [createMeowtail()] });
const web = createWebRenderer(runtime);
const removeStyles = mountStyles(container.ownerDocument, theme.cssText);
const removeTheme = applyTheme(container, theme, standardOptions.select({ scheme: "light" }));
const mounted = web.render(<Button variant="quiet">Cancel</Button>, container);

// When the host is destroyed:
mounted.unmount();
removeTheme();
removeStyles();
```

When using the default runtime, install the adapter with
`defaultRuntime.use(createMeowtail())`. Use the same runtime for the initial render and subsequent
interactive content. Import `meowtailComponents` when a tool needs to enumerate the full catalog.
Valid values, defaults and carrier parts for
style props are declared by `meta.style: defineStyleProps(...)`; the adapter consumes the props so
style options such as variant are not passed through as ordinary DOM attributes.
`ThemedProps` provides union types and Signal inputs; components keep open native Props and therefore do not promise to reject all unknown attributes.

A static host composes its theme's `cssText` with application CSS at build time, writes a `.css` file loaded by HTML,
and outputs root attributes through `themeAttributes(theme, config)`. Styles can load before client-side
JavaScript runs. The Dashboard and Meowbook use this delivery path;
dynamic previews use `mountStyles(document, cssText)`, with the host holding the returned cleanup function.
A static host that bundles that `.css` file with Bun runs `removeLegacyIsFallbacks` from
`meowcss/bundle` over the output: Bun writes legacy `:-moz-any()` copies of the theme's `:is()`
rules, and iOS Safari matches one of them on every container of a focused control.
Source code maintains no `.css` files, and generated CSS is still a browser asset. Module imports themselves do not access the DOM;
`mountStyles` shares one `<style>` per document and stylesheet text across its holders, including
`createMeowtailTheme`, and the last cleanup removes it; a host that assembles its own CSS text still
assembles it once per document.

### Root configuration and local overrides

`standardOptions` has a built-in scheme; the current standard theme defaults to `auto` and supports light/dark/auto.
The standard visuals use DeepSeek Harness as their baseline: system fonts, 14px body, 12px supporting text, and 16px titles; buttons
and single-line fields use 28/36/44px for small/default/large. Controls, menus, and large panels use their corresponding
radii and materials, and applications compose pages from the same language. See [third-party notices](THIRD_PARTY_NOTICES.md) for reference sources and licenses,
and the migration record (historical reference in the original product repository) for the implementation scope and verification not yet finished.

```tsx
import { Theme } from "meowcss/web";

<Theme theme={theme} config={standardOptions.select({ scheme: "dark" })}>
  <Button>Save</Button>
  <Theme config={standardOptions.select({ scheme: "light" })}>
    <Preview />
  </Theme>
</Theme>;
```

`Theme` binds configuration only and does not load CSS. Dimensions omitted from a local config inherit from the parent; removing a local selection restores
inheritance, and component instances and drafts do not need rebuilding. Existing DOM roots use `applyTheme`, static HTML uses
`themeAttributes`, and the three share attribute semantics. Do not create a new Theme component for each theme.

### Styles and component options

Built-in theme values work directly on instances and also expand into declarations inside `css`:

```tsx
import { cx } from "meowcss";
import { ui } from "meowtail/theme";

<div className={[ui.p.panel, ui.bg.raised, ui.radius.xl]} />;
<Card className={cx(ui.p.group, ui.bg.fill)}>Content</Card>;
```

`cx` joins classes and preserves their declarations for reuse in theme rules. It ignores false and
nullish inputs; nested lists and Signals also work directly in `className`. Class order does not
resolve conflicts: the stylesheet and ordinary CSS cascade decide. Hover, focus and responsive
rules remain CSS. The built-in `ui` catalog is theme data, and another theme can supply its own.

Ordinary CSS keeps the template form; tokens and parts are referenced in TypeScript to avoid hand-writing generated names:

```ts
import type { Button } from "meowtail";
import { buttonOptions } from "meowtail";
import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "meowtail/theme";

const button = parts<typeof Button>("button");
const applicationStyles = css`
  .toolbar ${button.root} {
    border-radius: ${uiTokens.radius.lg};
    ${buttonOptions.when({ variant: "quiet" })} {
      color: ${uiTokens.status.info};
    }
  }
`;
```

The host passes its fragments as `defineMeowtailTheme({ styles })`, which places them after Meowtail's component rules and before the utility catalog; application base comes before application overrides in that list. hover, focus, media queries, and animation
continue to be handled by CSS; native states match on native attributes, and component style options use `when`. `className` and
`style` remain application extension entry points, and business layout does not enter the standard theme.

Custom tokens use `defineTokens`, and `defineTheme` composes options, complete defaults, token sets
and CSS fragments in one call. Typed descriptors address parts without loading their implementation.
The JSX adapter binds conditional component tokens by option attribute; root and scheme configuration
remain regional. Measurement variables without defaults use `tokenRef`, whose `.name` is passed to
`setProperty`.
See [MeowCSS](../meowcss/README.md) for pure generation and typed adapter usage and scope boundaries.

After building and installing the local package, run `bunx --no-install meowbook serve --config packages/meowtail/meowbook.config.ts` from the repository root to
open component scenes and check light/dark, desktop and narrow screens, input drafts, and state switching. Sizes are Web adaptations;
see the DeepSeek migration record above for the current visual baseline. See meow-design (historical reference in the original product repository)
for design judgment and polishing methods; its historical exploration recipes are not the standard theme specification.

### Component lifecycle

Use a composed ref for behavior that needs the mounted DOM element. A ref can return a cleanup
function. Inside a component, use its lifecycle context for effects and cleanup. For a deliberate
runtime-wide substitution, call `runtime.replaceComponent(original, replacement)` and render the
original function in the view.

### Files and verification

- `meowcss`: shared token/option/CSS generation; `meowcss/meowjsx` handles typed parts and automatic carriers; `meowcss/web` handles the DOM theme lifecycle. See [MeowCSS](../meowcss/README.md).
- `src/theme/tokens.ts`: the design system's role tree (`uiTokens`) and logo token; `src/theme/chat/tokens.ts`, `src/theme/shared/alert.tokens.ts`, `src/theme/shared/code-highlight.tokens.ts` and `src/theme/shared/chart.tokens.ts` hold the optional token sets so unused sets stay tree-shakeable.
- `src/theme/base.styles.ts` and the `*.styles.ts` files under `components/chat/icons/shared`: CSS templates written by responsibility;
  highlight-specific tokens live in `shared/code-highlight.tokens.ts`.
- `src/theme/assemble.ts` and `src/theme/groups.ts`: `assembleMeowtailTheme` and the static opt-in
  style groups (`buttonStyleGroup`, `layoutStyleGroup`, `cardStyleGroup`, `pageShellStyleGroup`,
  `statusStyleGroup`, `tableStyleGroup`, `dataDisplayStyleGroup`, `formStyleGroup`).
- `src/theme/index.ts`: `defineMeowtailTheme`, the presets, the core fragment order and the public
  theme exports; `src/theme/chat/family.ts` is the chat family and `src/theme/families.ts` names the
  components it paints.
- `bun test packages/meowtail/tests/unit`: component and standard theme contracts; shared token/option contracts are verified in MeowCSS tests.
- `tsc --noEmit --project packages/meowtail/tsconfig.json`: typechecks the implementation, showcase scenes, browser tests, and
  public type contracts in `tests/types/`; type cases are not run by Bun.
- `tests/browser/theme/parameterized-theme.spec.ts`: parameterized theme, local override, and real component composition regressions, targeting
  the standalone test scenes in `tests/fixtures/theme-prototype-demo.tsx` and `tests/fixtures/real-controls-demo.tsx`,
  loaded by this package's dedicated Playwright test config and not part of the component gallery.
- Dashboard composition verification for Rossovia is still maintained by the product repository and is not a runnable command in this library; the library keeps no tests that depend on a product checkout.

Browser acceptance covers the corresponding scenes and cannot be replaced by passing types or build. Install the style-props adapter on the runtime that renders;
content that needs a lifecycle is mounted with render rather than inserted as an HTML string.
