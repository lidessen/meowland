# Changelog

## Unreleased

- Added `Callout`, a static document aside with note, tip, warning and danger tones and optional
  `CalloutTitle` and `CalloutIcon` parts alongside `CalloutBody`.

- Breaking: a theme is now a preset plus optional style families, assembled by
  `defineMeowtailTheme({ preset, families, tokens, styles })` from `meowtail/theme`, which returns a
  `MeowtailTheme` (the theme definition plus the names of its `families`). The removed exports have
  no aliases: `standardTheme`, `journalTheme`, `meowTheme`, `ottrTheme`, `doodleTheme`, `pineTheme`,
  `irisTheme`, `extendStandardTheme`, `standardThemeStyles`, `standardThemeTokens` and the
  `*ThemeTokens` arrays. Migrate `standardTheme` to `defineMeowtailTheme()`, a named theme to its
  preset (`standardPreset`, `journalPreset`, `meowPreset`, `ottrPreset`, `doodlePreset`, `pinePreset`,
  `irisPreset`, each `{ ui, defaults }`), and `extendStandardTheme({ tokens, styles })` to
  `defineMeowtailTheme({ tokens, styles })`. The core theme no longer carries the chat component
  styles: an app that renders anything from `meowtail/chat`, the Assistant or the `meowtail/json`
  assistant views passes `families: [chatStyles]`, and without it the theme plugin warns once in
  development. Host `styles` always come after the component rules and before the utility catalog,
  so a utility class overrides a host rule; Meowpress' `blogTheme` now places its site rules there
  too. Types `MeowtailPreset`, `MeowtailTheme`, `ThemeFamily` and `ThemeFamilyName` are exported.
  Meowslides' `presentationThemeTokens` is removed (use `presentationTokens`), and
  `presentationThemeStyles` now lists only the presentation's own fragments. The size budget's
  `consumer:Button+standardTheme` is renamed `consumer:Button+core theme`.

- New `Sidebar collapsible="icon"`: the sidebar collapses to a column of icons instead of hiding.
  `defaultOpen={false}` on the provider starts it that way, and the trigger, the controller or the
  agent `toggle` action expands and collapses it. A collapsed `SidebarMenuButton` keeps its
  `aria-labelledby` name and shows its label in the shared `Tooltip` on hover and keyboard focus,
  without repeating the label as `aria-describedby`; a button with no `SidebarMenuIcon` warns in
  development. Group labels, descriptions, meta and the search are hidden, a `SidebarMenuBadge`
  shrinks to a dot on the icon and keeps its text, and `SidebarHeader` and `SidebarFooter` keep
  only their first child, the icon or avatar. A compact shell still opens the full sidebar in the
  drawer. `sidebar-03` uses it, and `sidebar-02`, `sidebar-03` and `chat-02` put `SidebarTrigger`
  at the start of the page header, before the title. New stories `sidebar-icon`,
  `sidebar-icon-expanded` and `sidebar-icon-compact`.

- Breaking: `NavigationRail` and all its parts are removed, with `navigationRailItemMetaOptions`,
  their theme fragment, registration, stories and tests: `NavigationRailDrawer`,
  `NavigationRailBrand`, `NavigationRailItems`, `NavigationRailFooter`, `NavigationRailItem`,
  `NavigationRailItemIcon`, `NavigationRailItemLabel`, `NavigationRailItemMeta`,
  `NavigationRailItemIndicator`, `NavigationRailSection`, `NavigationRailSectionLabel`,
  `NavigationRailSectionShortcut` and `NavigationRailSectionItems`. The `icon-rail` story is gone.
  Use `SidebarProvider` with `Sidebar collapsible="icon"`: `expanded` is the provider's `open` or
  `defaultOpen`, the brand is `SidebarHeader`, sections are `SidebarGroup` with `SidebarGroupLabel`
  (a section shortcut is a `Kbd` inside the label), items are `SidebarMenuButton` with its icon,
  label and meta parts, a `dot` marker is a `SidebarMenuBadge`, and the footer is `SidebarFooter`.
  The rail's hover and focus overlay expansion, which opened the drawer over the page, is
  intentionally dropped: the sidebar is collapsed or expanded, and the trigger changes it. The
  names are listed in the contract audit's retired components.

- New `Page align`: `"start"` (the default) or `"center"`, written as `data-option-page-align`. A
  centered page fills the block size it is given and centers its column in it with auto margins, so
  a card taller than the space starts at the top and scrolls instead of being clipped. `login-01`
  and `status-01` use it, and `settings-01` caps its form at the content measure.

- New `SidebarProvider`, `SidebarInset` and `SidebarTrigger`, and `Sidebar collapsible`
  (`"offcanvas"` by default, or `"none"`): an application shell that owns whether the sidebar is
  open and whether it is compact. Compact is the provider's own width against the theme's 768px
  breakpoint, applied as a container query so static HTML is right before scripts run. A compact
  shell presents the one sidebar as a modal drawer (focus trap, Escape, outside press, focus
  return to the trigger); `compactLayout="none"` leaves a narrow navigation to the host, which
  binds it to the provider's `state`. New `createSidebarProviderController`, `labels.trigger`, the
  `data-collapsed` and `data-collapsible` attributes, and the `item-press` popup change reason,
  which a `SidebarMenuButton` reports when it closes the drawer. A kept-mounted `Drawer` no longer
  paints while closed. `sidebar-02` and `chat-02` use the shell and drop their `matchMedia` code;
  the contract audit rejects a viewport size query in a component.

- Breaking: the block registry is gone. Block sources moved from `registry/blocks/` to `blocks/` with
  a typed `blocks/catalog.ts` (name, title, description, category, preview height, host contract,
  files and package dependencies). `registry/registry.json`, the `registry/themes/*.json` copies,
  the published `/registry/` directory with its installer, and the `add`, `list` and `validate`
  commands of `bun run meowland` are removed; themes ship through `meowtail/theme`, and `search` and
  `view` read the component manifest. Blocks are host code copied from the docs site.
- Blocks are named `<category>-<nn>` and each has one story, `block-<name>`. The console block stories
  (`console-block-*`) became: tasks `block-list-detail-02`,
  inbox `block-list-detail-04`, run `block-chat-04`, cells `block-table-02`, chat `block-chat-01`,
  composer `block-chat-03`, board `block-dashboard-03`, goals `block-dashboard-04`, definitions
  `block-list-detail-03`, system `block-dashboard-02` and form `block-settings-02`. The `app-shell` and
  `settings-workflow` stories are replaced by `block-sidebar-02` and `block-settings-01`.
- New blocks: `sidebar-01`, `sidebar-03`, `sidebar-04`, `docs-01` and `list-detail-01` (previews for
  existing block sources), `dashboard-01`, `table-01`, `login-01`, `login-02`, `chat-02` and
  `status-01`. A browser check opens every block story at three widths. The docs site shows them
  under /blocks/ with a Preview and Code viewer; /examples/ is gone, the theme scenes moved to a
  Themes guide and the blog scenes to the Meowpress package guide.

- Breaking: component names follow UI SDK and shadcn/ui and its AI Elements, with no alias under the
  old name. Renamed: `CommandPalette` to `Command` (its trigger part `CommandOpener`), `TreeView` to
  `Tree`, `TokenField` to `TokenInput`, `Disclosure` to `Collapsible`, `EmptyState` to `Empty`,
  `Pill` to `Toggle`, `DialogActions` to `DialogFooter`, `ListGroup` to `ItemGroup`, `SearchBlock`
  to `SearchResults`, `ChatConversation`, `ChatMessage`, `ChatComposer`, `ChatReasoning`,
  `ChatToolCall`, `ChatTask`, `ChatQuestion`, `ChatAttachments` and `TextShimmer` to
  `Conversation`, `Message`, `PromptInput`, `Reasoning`, `Tool`, `Task`, `Question`, `Attachments` and
  `Shimmer`, with their parts, types, options, theme files and `data-slot` values following.
  Merged: `IconButton` into `Button` (`size="icon"`, `"icon-small"`, `"icon-large"`), `ListRow` into
  `Item` (`ItemLine`, `ItemStatus`, `ItemActions`, `ItemPanel`, `expanded`), `Tag` into `Badge`
  (`variant="mono"`, `onRemove`), `NavList` and `NavItem` into the `Sidebar` parts
  (`SidebarContent`, `SidebarGroup`, `SidebarGroupLabel`, `SidebarMenu`, `SidebarMenuItem`,
  `SidebarMenuButton`, `SidebarMenuBadge`), `TerminalBlock` and `OutputBlock` into `Terminal`,
  `DiffBlock` and `ReadBlock` into `CodeBlock` (`diff`, `startLine`, `totalLines`, `maxLines`),
  `JsonBlock` into `JsonTree` (`variant="disclosure"`, `text`, `payload`) and `WebBlock` and
  `ChatSources` into `Sources` (`variant="disclosure"`).
- Breaking: compact layouts leave the `size` axis. `CodeBlock`, `Empty` and `Stat` take
  `density="compact"` (was `size="compact"`), and `Item` takes `size` `small` or `default` with
  `density="compact"` (was `size` `compact`, `small` or `medium`). `size` is the control ladder.

- NativeSelect accepts live `readOnly` for single and multiple selection, with native
  submission and reset.
- RadioGroup and SegmentedControl accept live `readOnly`. They preserve native focus,
  form submission, reset and controlled values while preventing selection edits. Both
  expose the `radiogroup` role on their native fieldset.
- Select's native validation control keeps long option labels inside narrow layouts.
- Select supports readOnly with a focusable trigger, native form submission and no edit proposals.
- TokenInput restores selected values through its current form, including in Shadow DOM.
  Reset keeps newer selections and draft edits independently and discards old composition events.
- Autocomplete and Combobox discard reset drafts without replaying late composition events.
  A newer composition survives reset, and a canceled reset keeps the active draft.
- Autocomplete and Combobox reset with their current form owner and retain newer accepted edits.
  Combobox keeps the native select available until an editable input mounts.
- NativeSelect and Select follow the current form owner when an external form is replaced.
  An accepted selection after reset begins can supersede the reset default.
- RadioGroup and SegmentedControl keep native checked state and controller selection in sync
  across form resets, including in Shadow DOM. Radio buttons, Checkbox and Switch preserve
  the native reset default when their current state changes.
- Checkbox and Switch restore committed state after a Shadow DOM form reset and retain
  later accepted writes. Field errors mark their native inputs in static HTML.
- The generated component manifest and documentation include component keyboard tables.
  The package exposes its version's manifest at `meowtail/components-manifest.json`.
- Slider keeps its committed value in sync after a form reset inside Shadow DOM. A late
  Field error marks the native range even in static HTML.
- Menu and ContextMenu keep accepted close details through controlled updates. A
  pre-aborted `open()` leaves the active controller session in place. Menu selection
  only searches open branches. Submenu opening and parent closure affect related menus
  when the owner commits the new open state.
- Menu and ContextMenu use shared roving focus. Keyboard entry, arrow keys and typeahead
  skip hidden and inert items as well as disabled items.
- NumberInput and Slider round decimal ties toward the higher step. Large on-step values
  retain their precision, and small steps keep their finite results.
- NumberInput preserves unfinished native drafts when a step or controller write is
  refused. Its committed value follows form resets inside Shadow DOM, and Field errors
  reach the native number input in static HTML.
- Breaking: SearchInput gains `defaultValue`, `onValueChange` and a controller. Its `render`
  callback can customize the native input. Task Workbench and List and Detail use
  `onSearchValueChange`. SearchInput, Input and Textarea preserve the draft during IME
  composition and propose the completed edit through their shared text control. They keep
  reset state aligned when an associated external form is replaced.
- Dialog, Popover and Select preserve close details when a controlled owner updates
  synchronously or defers the close. Dialog and Popover keep each return value with its
  own controller session. All five popup controllers use the same close settlement.
- Autocomplete and Combobox settle the controller's open promise when the owner closes
  the popup, including when its suggestions are already hidden. The result carries the
  accepted close reason and input source. Autocomplete uses the native single-line text
  value for controller writes, suggestions, static forms and reset.
- Breaking: TokenInput uses `value`, `defaultValue` and `onValueChange` for selected form
  values. `items` supplies labels and validity, and `resolveValue` converts draft text.
  A paste proposes completed entries together. The controller and agent actions use the
  same cancelable change path. Selected values follow native form, disabled and reset rules.
- Breaking: Compose NativeSelectOption with a fixed value inside NativeSelect. Use defaultValue
  for the native reset target, value for host-owned selection, and onValueChange for cancelable
  changes. Static HTML carries the selected options. Dynamic options, the controller, and the
  declared agent actions share the same selection.
- Input and Textarea expose live `data-required` and `data-invalid` on their native controls.
  Field errors also reach the control's static HTML. Field uses the same presence-only
  `data-invalid` attribute as its controls.
- Breaking: Textarea takes `defaultValue` for initial content and `readOnly` for the read-only
  state. Its static HTML keeps native textarea content and leading line feeds.
- Breaking: Badge takes a number or formatted count string, including a Signal of either.
  Use Badge for labels and Status for work states.
- Breaking: Input types are fixed single-line text modes. Use NumberInput for numeric editing
  and a native file input for file selection. JSX and JSON use the same type list. Native values,
  controller proposals, controlled Signals and reset use the same text normalization.
  Promote Input to Stable after checking the form and controller paths in both browser engines.

- Keep card header actions within their container in WebKit. Draw glass surfaces when backdrop
  blur is available and use solid paint when the reader requests reduced transparency.
- Treat Option+Tab as keyboard navigation so it restores focus rings after pointer input.
- Keep a following transcript at the end when WebKit shifts its scroll position as the viewport
  loses focus.
- Document Button's live props, controller, change reasons and render state. Add a gallery example
  for pending actions, failure announcements and right-to-left action order.
- Promote Button to Stable after testing its native, controller and agent activation paths.
- Share one syntax grammar between JSX and TSX code blocks while keeping both language labels.

- `MenuItem` takes an optional `value`, and `MenuController.select(value)` runs that open item
  through its `onAction` path with the `imperative` reason. `ContextMenuController` shares it.
- Breaking: every remaining region prop that carried markup becomes a part, lifted out of the
  owner's children by component identity (the new `takeParts` helper), with the rendered layout
  unchanged. PageFrame takes `PageFrameHeader`, `PageFrameToolbar`, `PageFrameNotice` and
  `PageFrameFooter`, and DialogPanel puts a `PageFrameHeader` among its children; ActionRail takes
  `ActionRailLeading`, `ActionRailTrailing` and `ActionRailSubmit`; Empty takes
  `EmptyIllustration` (no part means no artwork; without children it shows the default
  stack) and `EmptyAction`; Collapsible takes `CollapsibleSummary` (its `summaryClassName`
  moves to the part's `className`); DescriptionItem takes `DescriptionItemTerm`;
  NavigationRailItem takes a composed `NavigationRailItemIndicator`; Message takes
  `MessageAvatar`, `MessageHeader` and `MessageFooter`; Task takes
  `TaskFooter`; Tool takes `ToolDetail`; PromptInput takes
  `PromptInputAttachments`, `PromptInputTrailing`, `PromptInputHint` (which describes the
  input automatically, so `hintId` is gone, and an `id` on the part wins) and
  `PromptInputSubmitContent`; ComposerPanel takes `ComposerPanelMeta`.

- Breaking: Sidebar takes `SidebarHeader`, `SidebarSearch` and `SidebarFooter` parts
  instead of its `header`, `search` and `footer` props. The sidebar lifts the parts out
  of its children by component identity and lays them around the scrolling body, so the
  rendered layout is unchanged.

- Add the missing controllers. `createSegmentedControlController`, `createPathPickerController`,
  `createMenuController`, `createContextMenuController`, `createTableController`,
  `createAssistantViewController` and `createComposerPanelController` read and write through the
  same cancelable change path as user input. `SegmentedControl` and `RadioGroup` declare a
  `setValue` agent action, `Table` declares `setSort` and `setSelected`, and `AssistantView`
  declares `setModel`, `setReasoning` and `focus`. Breaking: `PathPicker.onValueChange` and the
  `CredentialSource` change callbacks take `(value, details)`, and table sort and selection
  accept the `imperative` reason. `scripts/contract-audit.ts` now requires a controller for every
  component with an `on<Key>Change` prop; `CredentialSource` is the one reviewed exception.

- Breaking: take region content through composition parts instead of props that
  carry markup. Page is composed from PageHeading, PageEyebrow, PageToolbar,
  PageNotice and the PageHeader parts; ResourceCard, WindowTitleBar,
  DetailSection, ProcessStep, ChatHeader, Question and Form (FormActions)
  gain parts for their title, description, actions and icon regions (ChatHeader
  keeps a plain-text `description` prop, rendered under its title); CodeBlock
  and MermaidDiagram take their title, caption and actions as parts of a header
  composed in their children; Message takes MessageActionGroup instead
  of actions. Components named by a label now use aria-label (Button,
  Progress, Sidebar, StatGroup, Table, PathPicker, SkeletonBoundary,
  Attachments) or their children (Spinner, Status, Sources, JsonTree,
  CodeBlock, MessageListDate); Chart, Tool, ChatProcess,
  Reasoning and JsonTree rename the text prop to title, tool, summary,
  activity and name. Tool and ChatProcess take an icon name. Retired
  props are no longer stripped at runtime, Badge sizes are small and default,
  and Badge variants are default and mono.

- Measure TaskWorkbench and AgentChat from their mounted containers. Keep
  narrow previews within their available width and retain the chat draft.

- Register keyboard chords with the owning document and active overlay layer.
  Support command, menu, dialog, popover, and selection actions through their
  existing activation paths.
- Compose AppBar, TimelineItem, Item, ProcessGroup, and output titles with
  named parts. Name SearchInput through its field or native ARIA attributes.

- Compose alerts, page headers, dialog headers, and sections with named parts.
  Preserve native headings and derive alert roles from announcement priority.

- Accept the same alternate anchor on every positioned popup content. Keep
  trigger semantics and focus independent of the positioning reference.

- Compose WorkCard content with named parts, including its visible status label.
  Share native text control changes between Input and Textarea, and let table
  selection and sorting cancel their proposed values before commit.

- Route Composer and Assistant draft, model, and reasoning changes through
  cancelable state requests. Keep submitted drafts and attachment ownership
  consistent when the host ignores or cancels a request.

- Compose MetaRow from fact and progress parts. Keep each separator with its
  fact when wrapping, and omit progress for an unavailable value.

- Compose NumberInput and Slider around native form controls. Share cancelable
  values, commits, and controllers across pointer, keyboard, and agent requests.

- Route pagination buttons and programmatic controls through the same cancelable
  page request.

- Compose navigation lists with labelled native links and buttons. Preserve each
  layout's visual behavior and the library and docs catalog filtering hooks.

- Compose Command with the native dialog and listbox. Support cancelable
  command activation and keep feedback visible when an asynchronous command fails.

- Compose Item, Stat, Entry, and ResourceLink with named content parts and native
  elements supplied through `render`. Keep the activating record for workbench focus return.

- Compose Toolbar groups, items and separators, Breadcrumb destinations, and the
  native radio parts in SegmentedControl.

- Compose Checkbox and Switch from native input and label parts. Checkbox represents mixed
  selection in its checked value. Both accept cancelable checked changes and controllers.

- Build Drawer and ImageLightbox on the native Dialog. Composer suggestions now
  bind directly to the shared popup engine and CSS anchor width.

- Give Tree single and multiple selection, cancelable changes and a controller.
  Replace the remaining `data-state` attributes with presence attributes.

- Use WorkStatus and the same `data-status` vocabulary across work records, timelines,
  task lists, chat tool calls, and Assistant data. Task counts require explicit success.

- Compose Autocomplete from input, content, list and item parts. Hosts supply filtered `items`,
  and value and open changes use cancelable details while native forms and IME composition work.
- Add Combobox for editable constrained selections, with a script-free native select fallback and
  form validation that excludes unconfirmed or unavailable items.
- Let Field labels follow the actual id of a composite control's input or trigger part.

- Compose menus from trigger, content and item parts. Menus share positioning,
  keyboard focus and dismissal with context menus and submenus.
- Use shared popup positioning and hover behavior in Tooltip and HoverCard, with
  named trigger and content parts and optional copy on a preview.
- Give ChatStatus a live presence value and expose pending, streaming and error
  separately on the message root.
- Compose NavigationRail from one family of parts. Native navigation links and
  collapsed section shortcuts retain keyboard focus as the rail expands.
- Compose Accordion from native details, trigger, indicator and content parts.
  Selection uses the same cancelable event for user, controller and agent changes.
- Give Field label, description, control and error parts. IDs and live messages follow
  the native control in static HTML and mounted forms.
- Compose Tabs from list, tab and panel parts. Author IDs follow their matching parts, and
  controller and keyboard changes share the cancelable value event.
- Compose the listbox Select from trigger, value, content and option parts. It replaces
  ChoiceSelect, shares listbox keyboard navigation, and keeps native form participation.
- Compose risk confirmations with AlertDialog and route application confirmations and
  notifications through an OverlayHost instance.
- Use the shared scroll engine for the scroll-owning PageFrame and RegionLayout surfaces
  and for the Assistant history, activity, and work panes.
- Put count labels in Badge. Badge separates variants from tones, and Badge uses
  the `label` and `path` variants.
- Change the host element of layout, typography, Card, and DialogPanel parts through their
  `render` callback. Forward the supplied props to keep the part bindings and geometry.
- Use `none`, `group`, `section`, and `panel` for layout gaps, including serialized
  RegionLayout descriptions. The spacing tokens and default geometry are unchanged.
- Use a native `Dialog` with trigger, content, title, description, and close parts. It replaces
  `Modal` and preserves field state when a mounted dialog switches between modal and nonmodal.
- Rename the native form select to `NativeSelect`, reserving `Select` for the composable listbox.
- Share scroll handling across terminal, code, and tool output, including terminal tail following
  and preserving the Assistant reading position during panel resize.
- Add Input controllers and cancelable value changes while keeping native form reset. The agent
  bridge invokes declared component actions and leaves the permission decision
  with the host's `authorize` callback.
- Give Toggle a cancelable pressed-state API and a controller for filters.
- Add Popover trigger, content, title, description, and close parts with cancelable changes,
  controlled Signals, and a controller. Content can switch between an anchored popup and a
  container-responsive sheet.
- Add ScrollArea and use it for the conversation and Assistant transcripts. The shared engine
  owns scrolling and following, and Assistant retains per-message reading anchors.
- Replace ChoiceGroup with RadioGroup. Compose choices and their labels as parts while keeping
  native form submission, constraint validation, and reset.
- Migrate Button to independent treatment and tone axes. Compose an add icon with Button, and use
  its render callback for navigation. The controller calls the same cancelable action as the
  element, and pending actions preserve focus. JSON binds Button actions through `onAction`.
- Use `Kbd` for visible key combinations and `Fieldset` with its legend, description, and content
  parts for native form groups.
- Merge both work markers into `StatusDot` backed by `WorkStatus`. Distinguish `returned` from
  `success`, and choose `dot`, `glyph`, or `step`.
- Components describe their parts and style options through their own `meta`. Install the style
  adapter once with `runtime.use(createMeowtail())`. Runtime component replacement names the
  original function explicitly. Tool namespaces share `meta`, and part descriptors expose
  `componentProps`.
- Meowtail's setup and catalog exports use `Meowtail` names. Rendered parts use `data-slot` and
  the theme binding uses `data-meowcss-*` attributes. The Page heading and Message action group
  use `page-heading` and `chat-message-action-group` to keep slot names unique. Mounted tooling
  reads part descriptors for identity.
- `resource-grid` is replaced by `resource-list`: resources read as one list under a count by
  state and the host's actions. Each row carries its name and tags, its state and one or two
  actions, a bar per limit with its reset, its facts on one quiet line, and notices as toned lines
  instead of a warning box.
- The foundation keeps a `<dialog>` centered: the margin reset would otherwise pin it to a corner.
- Tailwind utilities now compile with Tailwind's own compiler at runtime (`tailwindcss` 4.3.5, its
  JavaScript API; no build step). Any Tailwind class works, including variants and arbitrary values;
  shadcn color names, `text-xs`…`text-2xl`, radii, fonts and `shadow-xs|sm` resolve to Meowland
  tokens, and spacing keeps Tailwind's scale. `createMeowtailTheme` returns a plugin with `ready`;
  await it before the first render. Utilities are unlayered and come after the theme, so they
  replace a component part's declaration. Breaking: `resolveTailwindClass`, the `onUnknownClass`
  option, `meowcss/web`'s `createMeowCssScanner`/`createTailwindScanner`, `ScannedRule` and
  `UtilityResolver` are removed (MeowCSS now offers `createClassScanner({ engine })`); `cn` from
  `meowtail/theme` is now `clsx` plus `tailwind-merge` and returns a string instead of aliasing
  `cx`; `text-primary` is the primary action color (shadcn's meaning), not accent ink; `bg-glass`
  and `text-subtle` are gone; the stylesheet is `<style data-meowtail-tailwind>`. Host class names
  that are also Tailwind utilities (`container`, `hidden`, `table`, `flex`) now receive CSS.
- The foundation is Meowland's preflight: inside a theme root, elements lose browser margins and
  padding, borders are solid and 0 wide in the edge color, headings and links inherit the
  surrounding type, lists lose markers, media is block-level, controls lose browser paint and
  placeholders use tertiary ink. Raw `h2`, `p`, `ul` or `button` markup outside `Prose` or the
  components therefore renders unstyled. Prose restores list markers and now styles `h1`, `h5` and
  `h6`. Pointer focus also hides Tailwind's `focus-visible:ring-*`.
- Registry blocks for an agent console, built from public exports and shown in the gallery under
  "Composition examples": `console-shell`, `task-workbench`, `run-detail`, `resource-grid` and
  `agent-chat` (a conversation with a coding agent: each agent turn folds its thinking and tool
  calls under one activity line, then its plan, reply and the result it submitted for review; a
  person's turns carry what they reference; turns can be a live signal keyed by id and version; a
  live activity line, a notice slot and an async send that keeps a failed draft), the console's
  remaining pages (`coordination-board`, `goal-tracker`, `definition-catalog`, `system-status`
  with `WorkSummary`, and `form-card`, all built on a shared `RecordCard` whose header (`CardRow`)
  keeps the title, its count and one link on a single line at any width) and `task-composer`.
  Blocks leave out what the host cannot provide instead of rendering it inert: AgentChat shows no
  composer without `onSend`, ConsoleShell no command trigger without `onCommand`, and a
  definition's unreadable `enabled` or `runs` reads as unknown or is left out (starting agent work from one prompt: `@`
  references and context chips, project, runner and model choices, more ways to submit, starter
  prompts while the draft is empty, and feedback). A composer with many settings keeps two or three
  inline (`placement: "inline"`) and puts the rest in an options panel behind one button that names
  what differs from each `defaultValue` ("High effort · P1"); small sets are segmented, longer ones
  are selects, and one action resets them.
  Adopting them in a real console added: nested records (`ConsoleRecord.depth`), a detail
  placeholder for wide screens (`TaskWorkbench.empty`), record groups as a signal so search keeps
  its focus while the list changes, an optional run log and trailing sections in `RunDetail`, a
  resource note beside its meters, and `ConsoleShell.overflowTabId` so a destination left out of
  the phone tab bar marks its More tab.
  After an independent review: record rows keep their native link or button role inside real
  per-group lists, and rows are keyed so live updates keep them mounted; the shell, workbench and
  chat mount every region once and switch layout through styles, so a resize keeps drafts, scroll
  and focus (`TaskWorkbench.open` says whether a record is open on a narrow screen); the shell's
  create button appears only with `onCreate`.
  Visual polish from the same adoption: a record's state shares the breadcrumb line instead of
  floating under its description, `AgentRun` takes one header `action` (such as "Open run") beside
  a title and facts that shrink first, and `RunDetail` progress takes a `tone` for failed runs.

- `Tool` takes `density: "row"` and `duration`. A row keeps each call on one line at any
  width: the state glyph leads (new part `mark`), the target truncates, the duration ends the line
  (new part `duration`) and the state word stays for assistive technology only. The default
  `auto` density is unchanged apart from showing `duration` when given.

- `Conversation` fills a height-constrained flex column by default instead of collapsing to
  zero; a block parent still sets its height. In a column whose height is not set, the transcript
  takes its content height and the page scrolls. A phone-width transcript keeps a slim inset, and a
  message list narrower than 400px drops the avatar gutter (the author line still names who
  speaks).

- `Badge` takes `onRemove` and `removeLabel`: a removable tag ends in a small round control inside the
  same capsule (new part `remove`), for context attached to a draft.

- Iris status colours: a warmer, clearer amber (`#a34e00`, `#f0a43c` dark) that no longer reads
  as brown, a brighter dark-mode green, and 10% (14% dark) status tints so chips and notes hold
  their tone. Every light status ink keeps 4.5:1 on white, the canvas and its own tint.

- `Badge` `tone: "warning"` is a soft tint like success and danger instead of a solid fill, so one
  tone no longer shouts over the others. Its ink leans 15% toward the primary ink, keeping 4.5:1
  in every theme; the readability test now measures a translucent tag over its surface.

- `StatGroup` fits two figures per row from 120px each (was 140px), so four headline figures read as
  a 2×2 grid on a phone instead of a column.

- `ChoiceSelect` takes `icon`, a glyph before the value that says what is chosen (new part `icon`),
  so a composer's project, runner and model read as compact choices without a caption.

- `TaskListEntry.claim`: what the agent reports for a step, shown as a soft accent chip beside the
  label (new part `claim`) exactly as given, so the host words it ("Agent: tests pass"). It never
  changes the step's verified `state`. On a list narrower than
  400px the chip moves under its step, aligned with the label.

- `Progress` takes `shape: "ring"` (a 56px ring that shows its children in the middle) and
  `tone` (`accent`, `warning`, `danger`) for amounts near or past a limit, on the ring and the bar.

- `StatusDot` takes `appearance: "glyph"`: a 14px shape per state that reads without color (a
  spinning ring for processing, a check for success, a ringed check for returned, a bar for
  warning, a cross for danger, a dashed ring for idle, a hollow ring for unknown). The default
  `dot` is unchanged.

- `Item` takes `size: "compact"` for dense list rows: one line of title, one of description, and
  the trailing slot on the title's line.

- `Badge` adds the soft tones `success` and `danger`, tinted from `status.*Soft`; `warning` stays the
  solid tone for what needs the reader.

- `DescriptionList` takes `layout: "properties"`: a side panel's facts with the term beside its
  value at any width.

- `SegmentedControl` options take `count`, a quiet number after the label (new part `count`),
  separated by a real space so the accessible name reads "Needs you 2".

- New `StatGroup` sets related `Stat`s in one outlined strip divided by hairlines; `Stat` takes
  `size: "compact"` for figures in such a strip.

- New `Sidebar`: application navigation on the canvas with a header, a search entry, a scrolling
  body (usually a SidebarContent) and a footer pinned to the bottom. Routing and the narrow-screen layout
  stay with the host.

- New `CommandTrigger`: a field-shaped button that opens a command surface such as Command
  and shows its shortcut. The host chooses the shortcut labels for the platform (`⌘ K`, `Ctrl K`).

- `PageFrame` inset options: `headerPlacement` (`canvas` keeps the header above the panel; `panel`
  makes it the panel's top edge with a hairline under it) and `bodyInset` (`panel` pads the panel's
  content with `space.panel`).

- `AppBar` takes `surface`: `canvas` (the default) paints the canvas and a bottom edge; `none` paints
  neither, for a bar inside a container that already draws both, such as a panel header.

- `SidebarMenuButton.badgeTone`: `neutral` (the default) keeps the quiet number; `accent` shows it as an
  accent capsule for what needs the reader. The values follow Badge's tone words.

- Fixes found by assembling the console blocks: an `Alert` keeps a code excerpt or long token inside
  its width instead of widening past its container, and the SidebarContent `bar` layout no longer shrinks
  in a column layout, which clipped its captions.

- **Breaking for hosts that write theme attributes by hand:** `standardOptions` has a `density`
  axis (`comfortable`, `compact`) and every theme default carries `density`. Body size, line
  height, regular control height and panel and section spacing resolve from it, so a host selects
  `standardOptions.select({ density: "compact" })` (or `data-option-meowtail-density="compact"` on any
  `data-meowcss-scope` region) instead of redefining `--ui-type-body`, `--ui-control-regular` and the
  related tokens. `themeAttributes`, `applyTheme`, `createMeowtailTheme` and Meowpress write the new
  attribute for you; a host that writes `data-meowui-*` attributes itself adds
  `data-option-meowtail-density`. A host that builds its own theme from `ui` token values uses
  `defineUiTokens(values)` instead of `defineTokens("ui", values)`; the standard themes already do.

- Shape roles join the `radius` tokens: `control`, `controlSmall`, `field`, `row`, `card`, `panel`,
  `overlay` and `dialog`. Button, the field surfaces, Item, ChoiceGroup rows, the card-like surfaces
  (Card, ItemGroup, TaskList, ResourceCard, Table, Accordion, WorkCard, Alert and the code, output
  and web blocks), Popover, Menu, Toast, Dialog and the command palette, and the Tabs and
  SegmentedControl thumbs paint with them. Each role defaults to its ladder step, so no existing
  theme changes; a theme that wants pill controls sets `control`, `controlSmall` and `field` to
  `full`. A Textarea, a list Select and a TokenInput take `row`, so a pill theme does not turn a
  tall box into a capsule. Custom theme value trees add the eight roles (spread
  `standardUiTokenValues.radius`).

- `PageFrame` takes `variant="inset"`: the frame is canvas and the body is one raised panel inset
  from it, with `radius.panel` and a hairline. The header, toolbar, notice and footer stay on the
  canvas, so a sidebar beside the frame can too.

- New token roles: `surface.glass` and `effect.backdrop` (a blur and saturation) back the
  `ui.surface.glass` class value for chrome floating over scrolling content; it paints solid
  `surface.overlay` where `backdrop-filter` is missing or the reader prefers reduced transparency.
  `status.infoSoft`, `successSoft`, `warningSoft` and `dangerSoft` are soft fills for chips,
  callouts and plan badges. Custom theme value trees add them. No new shadow role: `shadow.dock`
  and `shadow.float` already name floating chrome.

- Add `irisTheme` (`irisUiTokenValues`, `irisUiTokens`, `irisFonts`) and the `iris` registry theme
  preset: cool neutral surfaces, one iris accent with separately tuned dark values, pill controls
  and fields, hairlines instead of shadows, Geist, Inter and Geist Mono, and compact density by
  default. It is in the gallery's theme control and the story matrix. Ottr and the standard theme
  are unchanged.

- On a coarse pointer every field surface (`Input`, `Textarea`, `Select`, `SearchInput`,
  `NumberInput`, `Autocomplete`, `TokenInput` and the `ChoiceSelect` trigger) takes the 44px
  touch height and 16px text. Before, only `ChoiceSelect` grew, so a search box beside a picker
  disagreed in height, and iOS Safari zoomed the page when a smaller field took focus.

- A narrow `DescriptionList` (under 28rem) stacks each term directly over its value as a caption
  instead of spacing term and value as far apart as two items, so a phone reader can tell which
  value belongs to which term.

- `SidebarContent` takes a `layout` style option: `list` (the default rows), `rail` (a narrow column of
  icon targets, the label kept as the accessible name) and `bar` (a tab bar: each item an icon over
  a short caption, sharing one row that scrolls sideways when it overflows). Rail and bar hide
  badge, meta, description and group titles. A Signal keeps it
  live, so a host can switch layouts at its own breakpoints instead of overriding the list's parts.

- `PromptInput` trailing choices wrap onto another line, aligned to the end, instead of shrinking
  under each other. A host with several choices (for example project, runner, model and a menu) no
  longer paints the last one over the send button. The fixed 280px/360px trailing caps are gone; a
  choice trigger in the trailing slot caps itself at 240px and ends its value in an ellipsis.

- Document the distinct jobs of overlapping status markers, list entries, and labels in
  [catalog curation](CATALOG-CURATION.md). Deprecate `AddButton` in favor of composing
  `Button` and `Icon`; the existing export remains available.

- **Breaking (Component Contract v1):** Migrated legacy DOM state attributes (`data-open`, `data-expanded`,
  `data-active`) to `data-state` (`"open"` / `"closed"` and `"active"` / `"inactive"`) across
  `AssistantView`, `Chart`, `Reasoning`, `IconRail`, `Item`, `Toggle`, `Shimmer`, and
  `Tree`, updating their theme stylesheets accordingly.

- **Breaking (Component Contract v1):** Updated mutable props (`disabled`, `readOnly`, `open`, `value`,
  `selected`, `expanded`, `labels`) to accept `MaybeSignal` and reactively observe signal changes
  across `AssistantQuestionView`, `AssistantView`, `ChatProcess`, `Tool`, `ChoiceGroup`,
  `CredentialSource`, `FieldGroup`, `HoverCard`, `Item`, `Item`, `NumberInput`, `ProcessGroup`,
  `SearchInput`, `Slider`, and `Stat`.

- `createMeowtailTheme({ theme, config })` from `meowtail/web` is a runtime plugin that delivers a
  theme to every Web mount: the stylesheet (shared per document through `meowcss/web`
  `mountStyles`), the theme attributes on the container and the focus-modality tracker, all
  released by `unmount()`. A browser page is now `createMeowtail` plus `createMeowtailTheme` in one
  `plugins` list and MeowJSX's `render`. It is built on MeowJSX's new `prepareContainer` plugin hook,
  refuses a second themed mount into one container and containers inside a shadow root, and stays
  out of bundles that only register components. By default it also owns the page: the document
  element takes the theme's canvas and CSS `color-scheme`, so a dark scheme no longer renders light
  text on a white page; `page: false` leaves an embedded region's ground to its host. See the
  [design](../../docs/designs/2026-11-03-theme-delivery-plugin.md).

- The package ships `AUTHORING.md`, which the README links as the guide for host components; an
  agent or author can read it from `node_modules/meowtail` at the installed version.

- `HoverCard` copy feedback no longer covers the card. On success the copy cue turns into a check and
  `copiedLabel` for 1.5 seconds; on failure the message takes its own line under the content and
  stays until the next attempt or the card closes. The `feedback` part stays the live status, and
  is visible only for a failure.

- A `HoverCard` with `copyText` shows a copy cue (the `copy` icon and `copyLabel`) at the end of its
  first line, so a reader can see that a click or tap copies. The cue is hidden from assistive
  technology; the card's accessible name already says `Copy: <text>`. New parts: `body` wraps the
  host content and `hint` is the cue; a card without `copyText` renders as before.

- `Popover` answers a resize of its pane or anchor on the next animation frame and fits the pane in
  whole pixels. A pane squeezed by a short viewport no longer refits itself inside its own
  ResizeObserver callback, which the browser reported as a ResizeObserver loop error while a
  phone's press animation moved the trigger by fractions of a pixel.

- The `HoverCard` `preview` variant pads its content like the compact card instead of leaving the
  text against the card edges, and a host narrower than 480px gets no 24px side inset, so on a phone
  the card lines up with the host instead of shifting right of the trigger.

- `HoverCard` works on touch: a tap opens the card and it stays open after the finger lifts (iOS
  Safari closed it within 120 ms because the lifted touch counted as the pointer leaving). A second
  tap on the trigger, an outside tap or Escape closes it.

- `PathLabel` elides the start of the directory with an ellipsis instead of fading it under a mask,
  and keeps the whole file name until the name alone is wider than the slot, where it ends in an
  ellipsis. The `data-path-clipped` attribute and its resize observer are gone.

- `HoverCard`, `ShortcutKeys` and `StateDot` each have their own story (`hover-card`,
  `shortcut-keys`, `state-dot`); `reference-primitives` now shows `PathLabel` alone.

- SidebarContent group titles read as navigation headings: sentence case at `type.caption`, weight 600,
  primary ink, instead of the small-caps label. Menu and ChoiceSelect group headings keep the
  small-caps label.

- `SearchInput` draws the native clear button in the theme (the close glyph at `icon.small` in
  tertiary ink, darker on hover) instead of the browser's default control.

- Stories follow one metadata convention (AGENTS.md, "Story metadata"): the catalog category as
  `group`, a fixed `groupOrder`, the documented export as `component`, and `<Name> · <Scenario>`
  titles. `COMPONENTS.md` family tables list `Components` and `Parts` separately.

- Polish `CodeBlock`: the header names the language (`ts` reads TypeScript; `codeLanguageName`
  exposes the mapping), soft wrap and copy are compact icon buttons, a successful copy shows a check
  and is announced without adding a line, and a failure shows one danger line aligned with the code.
  Header text and code share one start edge with a tighter gap, and wide host actions wrap to their
  own row on narrow surfaces. Streamed code keeps its last highlight instead of flashing back to
  plain text. Add the `text-wrap` semantic icon.

- Add `Markdown`, the public form of the Assistant's safe Markdown renderer, with
  `repairMarkdownTail`, `markdownBlocks`, `renderMarkdown` and `safeMarkdownLink`. Text renders
  block by block, so streamed chunks no longer rewrite finished blocks or drop a selection in them;
  `streaming` hides half-typed markers in the open tail, and `renderCode` can draw fences with
  `CodeBlock`. The Assistant's text uses the same renderer and repairs the tail of the part a
  streaming message is still writing. Fenced code in Assistant text now uses the shared
  `CodeBlock`, like code parts.

- Add `Autocomplete` (suggestions for free text), `TokenInput` (several values entered as
  host-resolved tokens), `Tree` (hierarchy with the tree keyboard model), `Command`
  (search and run host commands), `Form` (native validation, busy, outcome and actions) and
  `Chart` (bar and line charts with a legend, keyboard readout and data table), with
  `commandMatches`, `admitSeries`, `niceTicks`, `chartSeriesLimit` and `treeViewLevel`. The
  contracts are in the selected-targets design.

- Add `Pagination` (L1) and `paginationEntries`: Previous/Next with numbered pages and gaps for a
  known total, or the page fact and a host `hasNext` for an unknown one. The host owns the page,
  loading and records; `busy` and boundaries keep focus on the control.

- The invalid-field focus halo selects its focus states with `:where()` instead of `:is()`, so a
  bundler writes no legacy `:-moz-any()` copy that iOS Safari would match on any focused container.

- Add the `meowtail/web` entry with `installFocusModality(document)` and `focusModalityScript`.
  They record whether the last input was a pointer or a key, and after a pointer the theme hides
  outline focus rings until the next keystroke, so Safari no longer rings what a script focused
  after a tap. Text entry keeps its focus state. Without the tracker, rings follow `:focus-visible`
  as before. The theme root also turns off the browser's tap highlight; Button and the chat record
  parts no longer set it themselves.

- Remove the `DoodleCat` illustration and its public export.

- Add `journalTheme`, a second concrete theme for blogs and long-form reading, assembled from the
  standard rules with Journal values for the same `ui` roles. Export `journalUiTokenValues`,
  `journalUiTokens`, `journalThemeTokens`, `standardUiTokenValues` and the `UiTokenValues` /
  `TokenValues` types so a theme values every role and nothing else.
- Add `uiTokens.type.display`, `type.reading`, `type.readingSize`, `type.weight.display`,
  `type.quoteStyle` and `ink.reading`. Titles and Prose headings use `display` at `weight.display`;
  Prose copy and `ui.text.reading` use `reading` at `readingSize`; Prose copy takes `ink.reading` under
  `ink.primary` headings, and quotations take `quoteStyle`. The standard values are the UI face, the
  body size, `semibold`, `ink.primary` and `normal`, so the standard theme renders as before; this
  reverses the earlier removal of `type.display` only as a theme role, not as a standard serif.
- Add `EntryList` and `Entry` (L1) for content entries such as posts, notes and releases: a kicker,
  a heading that can link to the entry, a standfirst and its facts, separated by hairlines on the
  surrounding surface. An Entry is a list item in an EntryList and an article alone, and its heading
  level follows the region. `size="feature"` marks the lead entry.
- Add `meowTheme`, a red-and-black recolor of the standard theme after the Meowland mark: black
  ink, actions and inverse surfaces with one red accent. Only colors differ from the standard values.
  Export `meowUiTokenValues`, `meowUiTokens` and `meowThemeTokens`.
- The Meowbook gallery's Theme control switches every story between Standard, Journal and Meow.
- Add `journalFonts` and the `ThemeFont` type: the Fontsource packages that carry the faces Journal
  names. Meowtail ships no font files. The gallery paints Journal stories with those faces.
- Controller bindings share one internal `defineController` factory. A controller that binds a
  second mounted Dialog or Popover now throws the same single-mount error as every other
  component; public controller types and unmounted defaults are unchanged.
- Lifted parts are checked. The parts that `Sidebar`, `Empty`, `ActionRail`, `PageFrame`,
  `Message`, `PromptInput`, `Tool`, `Task`, `ComposerPanel`, `DescriptionItem`,
  `Collapsible` and `NavigationRailItem` lift out of their children throw in development when they
  are not a direct child of their owner (wrapped in an element, a Fragment or a Signal), naming the
  part and the owner.
  `NavigationRailItem` now places its own indicator after the item content.
- Breaking: `Item` `tone` (`neutral` or `accent`, was `default` or `accent`), `ResourceCard`,
  `NavigationRailItemMeta` `tone` and `Section` `variant` are style options and write
  `data-option-*` instead of `data-tone` or `data-variant`. `ResourceCard` `tone="muted"` is
  `variant="muted"`. New exports `listRowOptions`, `resourceCardOptions`, `sectionOptions` and
  `navigationRailItemMetaOptions`. `SidebarMenuBadge` drops `tone`; put a `Badge` inside it for emphasis.
- Breaking: the `Message` status badge writes `data-status` (`running`, `error`, `queued`) in
  place of `data-tone`, and the state badge theme no longer has a tone route. A pending message badge
  now reads like any other queued badge. `Reasoning` writes `data-status="running"` and
  `Shimmer` writes `data-pending` instead of `data-active`; the agent bridge no longer lists
  `data-active` as visible state.
- Built-in accessible names, placeholders and announcements come from `labels`: `CodeBlock`,
  `Terminal`, `Chart`, `Table`, `CredentialSource`, `MermaidDiagram`, `ImageLightbox`, `JsonTree`,
  `ToastRegion` and `MenuItem` take a live `labels` object with English defaults. Breaking: `Chart`
  `missingLabel`, `dataLabel`, `categoryLabel` and `hint` move into `labels` as `missing`, `data`,
  `category` and `hint`.
- Breaking: the `options` part of `AssistantQuestion` and `SegmentedControl` is `list`, so the slots
  are `assistant-question-list` and `segmented-control-list`. The contract adds `Body`, `List`,
  `Row` and `Option` to the part name vocabulary.
- The contract audit rejects hand-written `data-tone`, `data-variant`, `data-active`,
  `data-option-*` and `data-slot`, and literal `aria-label`, `aria-roledescription`, `title`,
  `placeholder` and `announce` strings in components.
- Props removed since `0.4.0-alpha.13` stay typed `never` on the symbols that dropped them, so a
  stale call site is a type error instead of a DOM attribute: `Chart` `missingLabel`, `dataLabel`,
  `categoryLabel` and `hint` (use `labels`), `ResourceCard` `tone` (use `variant`), and
  `SidebarMenuBadge` and `SidebarMenuBadge` `tone`. New export `SidebarMenuPartProps`. The contract audit
  checks every listed retired prop.
- Remaining built-in copy comes from `labels` with English defaults, live where the component
  reads it: the close text of `Dialog`, `Drawer`, `Popover` and `Toast` parts, `AlertDialog` and
  `RiskConfirmation` cancel and confirm, `MetaRow` progress, `NumberInput` step names,
  `Combobox` and `Autocomplete` trigger, list, empty and loading text, `CodeBlock` header and
  window summary, `Attachments` group and actions, `Conversation`, `MessageList`,
  `Sources`, `Question` eyebrow, `Badge`, `TaskList`, `WorkCard` action, `JsonTree`,
  `Breadcrumb` and `Pagination` landmarks, and the copy of `CredentialSource` (every visible
  string), `SearchResults`, `Sources` and `Terminal`. Breaking: these props move into `labels`
  and now have a `never` marker: `PromptInput` `inputLabel`, `submitLabel` and `loadingMessage`
  (`labels.input`, `submit` and `loading`), `Conversation` `ariaLabel` and `latestLabel`
  (`labels.viewport` and `latest`), `MessageList` `ariaLabel` (`aria-label` or `labels.log`),
  `Form` `submitLabel`, `busyLabel` and `cancelLabel`, `ImagePreview` and `ImageLightboxImage`
  `loadingLabel` and `failedLabel` (`labels.loading` and `failed`), `Terminal` `emptyText`
  (`labels.empty`), and the `mountRegionLayout` options `backLabel` and `regionLabels`
  (`labels.back` and `labels.regions`). `PromptInput` `placeholder`, `Badge` `removeLabel`,
  `TaskList` `title` and an explicit `aria-label` still win over the label default.
- The contract audit also rejects `?? "Text"` fallbacks that follow no `labels` lookup,
  label-like destructured defaults, and capitalized JSX text or `children` strings.
- `ActionRail` and `Empty` throw outside production when a child is not one of their lifted
  parts (including a part wrapped in an element, Fragment or Signal), naming the owner and the
  accepted parts, instead of dropping it silently.

## 0.4.0-alpha.9

- Add compact CodeBlock sizing, optional line numbers, highlighted lines, and added or removed
  line markers. Copy keeps the original source and whitespace.
- Use logical inline properties for spacing and borders in selected components.
- The docs now switch themes in live examples without discarding their state.

## 0.4.0-alpha.7

- `ChatComposer`'s narrow layouts follow the composer's own width instead of the viewport: the root
  is a `chat-composer` inline-size container, and the one-row writing layout applies at 560px and
  below. A composer in a side pane or an embedded preview no longer switches to the phone layout on
  a desktop page, and a narrow composer on a wide screen now gets it.

## 0.4.0-alpha.6

Requires `meowjsx@^0.3.0-alpha.1` and `meowcss@^0.3.0-alpha.2`. Released together with
`meowjsx@0.3.0-alpha.3`, which adds the `meowjsx/router` entry.

- `ChatComposer` is the one place to extend a draft ([design](../../docs/designs/2026-11-27-composer-extensions.md)):
  - `defaultValue` and `onValueChange` give it the Autocomplete ownership shape; without `value` it
    keeps a local draft.
  - `submitOn` (`"none"`, `"enter"`, `"mod-enter"`) submits through the form's submit button, so a
    blocked composer swallows the key and IME composition never submits. `AssistantComposer` uses
    it instead of its own Enter handler.
  - `triggers` turn characters into host suggestions (`@` mentions, `/` commands, `#` paths) with
    one keyboard order, a surface-anchored listbox, async lookups with an `AbortSignal`, removable
    or drill-down inserts and a live region. New parts: `suggestions`, `suggestionList`,
    `suggestion`, `suggestionLeading`, `suggestionCopy`, `suggestionLabel`,
    `suggestionDescription`, `suggestionMeta`, `suggestionStatus` and `announcement`.
  - `findComposerTrigger` and `insertComposerSuggestion` are exported for hosts and tests.
- `AssistantView` accepts `composerTriggers`.
- `ChoiceSelect` takes a Signal for `disabled`, and `ChoiceOption` an optional `description` line
  (new parts `optionLabel` and `description`).
- `Item` accepts an `href`: the whole item becomes a link with the button item's hover and focus
  treatment, and a selected link item carries `aria-current="page"`. The leading slot now centers on
  the first text line (`1lh`), so a state dot and an icon sit level with the title.
- Add `Stat`, one summary figure with a label, the figure in the page-title size, an optional
  supporting fact and an optional `href`. It joins `meowtailComponents` and `standardThemeStyles`.
- `NavList` packs its rows at the top when a sidebar gives it spare height.
- Button accepts an `href` for navigation with native link semantics and the same theme styling as
  button actions. The documentation's home entry uses it instead of a separately styled link.
- Doodle dark uses quieter ink edges and a darker blue and rust action palette.

## 0.4.0-alpha.5

- Improve Doodle with a paper wash, independent decorative marker colors, physical ink borders
  and a press state that collapses the shadow without hiding the border.
- Add Pine, a cool paper-and-pine theme with a fixed-dark terminal palette, available in the docs
  and component gallery.

## 0.4.0-alpha.4

- Add `doodleTheme`, an editorial paper-and-ink theme with crisp outlines and optional Geist.
  It supports light and dark schemes and appears in the documentation and component gallery.

## 0.4.0-alpha.3

- Add `ottrTheme`: a compact workbench theme with warm light and dark surfaces and mint interaction
  states, selectable in the gallery and docs. It reuses the standard component rules.

## 0.3.0-alpha.0

Local breaking authoring candidate; no npm release is implied. It includes the previous unreleased
candidate and requires MeowJSX and MeowCSS `^0.2.0-alpha.0`.

- Components become ordinary functions with static `meta` and finite `Context<typeof Component>.parts`.
  Bind parts through native JSX `ref`; nested ref arrays compose caller refs and local callbacks.
- Registration takes component functions. `createMeowtail({ components })` and
  `installMeowtail({ components }, runtime)` require explicit selection; `meowtailComponents` is the
  complete catalog for hosts that want it. The selective factory retains no complete catalog or
  optional engine graph.
- Themes use type-only component imports with `parts<typeof Component>(name)` and share options from
  implementation-free modules. Component tokens bind through option attributes.
- `ui` from `meowtail/theme` supplies built-in class values. Public `cx` from `meowcss` composes values
  that can be used in `className` or expanded into declarations in `css`. The shared utility fragment
  is last and once in standard, extended and presentation theme assembly.
- Remove the old `*Contract` exports, component definer/part-construction authoring surface,
  `partSelector`, and `surface`/`text`/`interactive`/`focusRing` recipe functions and types without aliases.
  Components forward class lists and composed refs while preserving their existing identities,
  options, Signal updates and lifecycle.
- Importing `uiTokens` or `ui` alone no longer loads the Alert component, the JSX runtime or the theme
  rules, and `standardTheme` is droppable when unused. `DialogPanel`, `DialogHeader` and
  `DialogActions` move to their own modules; `./dialog` and the package entries still export all
  four, so a `Dialog` import no longer keeps the others.

## 0.2.0-alpha.3

Candidate for the next alpha publish. This version is not on npm until the manual release workflow runs.

`meowjsx` stays `0.1.1-alpha.1` and `meowcss` stays `0.1.1-alpha.0`. Neither package's source has changed since those versions were published, so this candidate does not republish them.

### Added

- `Section`, `Page`, `Modal`, and `NavList`, which are on main and were missing from published `0.2.0-alpha.2`.
- `Alert` tone `neutral`, and `marker` `"dot" | "none"`. The defaults stay `tone="info"` and `marker="dot"`, so existing bars keep the status dot. `marker="none"` removes the bar dot. Block layout still draws no dot.
- `EmptyState` `illustration`. Omitting it uses the new `EmptyStack` (three receding cards from the surface ladder with one accent spark, exported from the icons); `DoodleCat` stays exported for hosts that want it. `null` and `false` leave the illustration part out. Presence is fixed for the mount.
- `MermaidDiagram` (`source`, `title`, `caption`, `actions`, `zoom`, `limits`, `onCopy`): Mermaid diagrams drawn as SVG by Pele 1.9.0 (MIT, a new pinned dependency, see THIRD_PARTY_NOTICES.md), loaded only when a diagram mounts. The theme maps every Pele variable to library roles and the chart series to `chartTokens`; server output and failed sources show the source as text. A unit test now keeps optional engines (Shiki, Pele) out of the theme, the registry and the package root.
- `chartTokens` (`--chart-series1` … `--chart-series8`, from `meowtail/theme`): the categorical series colors every chart shares, eight hues in a fixed order validated for color-vision deficiency in both schemes. In light mode slots 3–5 sit below 3:1 on the raised surface, so a chart using them labels its marks or draws a legend.
- `ActionRow` (`align` `start | end`): a row of actions that stays on one line while it fits and otherwise stacks whole, each text action on a full-width line in DOM order with icon actions kept together. `CardFooter`, `DialogActions` and `ChatQuestion` actions use the same fit, measured on the client after layout; server-rendered output keeps a plain wrapping row. AGENTS.md gains the action-row rule.
- The type ramp ([which text style where](README.md#which-text-style-where)): `uiTokens.type.line.*` (the line box of each size, with `bodyCompact` for dense rows and `reading` for long-form copy), `uiTokens.type.weight.*` (`regular`, `medium`, `semibold`) and `uiTokens.type.hero`. The `text()` recipe gains `label`, `heading` and `reading`, and every role binds size, line box, weight and tracking to tokens. `Text` gains `variant="label"`. `standardAuditRules` also rejects literal line heights, literal weights and literals inside the `font` shorthand.
- `PageHeader` `leading`, a mark before the title. Omitting it keeps the title as a direct child of the copy block. `Page` forwards `leading` into that header.
- `Text` with `variant` `body | secondary | caption | eyebrow` and `as` `p | span | div`: copy between components in a theme text role. `eyebrow` is the small-caps group label.
- `TaskList` (`items` of `{ id, label, state, progress? }` with `ChatExecutionState`, `title`, `defaultOpen`): an agent's plan with dashed, current, done, waiting, failed and canceled markers, a done count and a shimmering current step. Mask glyphs `uiTokens.glyph.check`, `glyph.arrow`, `glyph.cross`.
- `ChatReasoning` (`label`, `doneLabel`, `text`, `active`): streaming reasoning that keeps the newest lines under a fading top edge and folds into one disclosure row when done.
- `AssistantView` history: a composer button gathers the reader's own questions into one column over the blurred transcript and jumps back to the chosen turn (`history`, default on; labels `history`, `closeHistory`). Finished replies carry Copy and, with `onMessageAction(messageId, "good" | "bad" | "regenerate")`, the host's feedback intents. `ChatComposer` layout `bar`: one rounded row of attach, draft, trailing choices and send. `IconButton` `label` accepts a Signal. Icons `check`, `thumbs-up`, `thumbs-down`. Shadow role `shadow.dock`.
- Authoring floor for host components ([AUTHORING.md](AUTHORING.md)): recipes `surface`, `text`, `interactive` and `focusRing` from `meowtail/theme`; `standardAuditRules` for `meowcss`'s new `auditCSS`; `extendStandardTheme({ tokens, styles })` assembles a host theme after the standard families; `standardFoundationStyles`. Three typechecked shadcn-style ports live in `tests/fixtures/authoring`. Role `uiTokens.type.touchField` (the 16px iOS no-zoom size).
- `uiTokens.motion.enter` (`--ui-motion-enter`), the arrival curve: dialogs and modals rise out of a slight scale over a fading scrim, toasts rise into place once when mounted, and popovers, menus and the drawer now arrive on the same curve. Reduced motion turns each off.
- A selected `Item` takes the shared selection tint (`accent.selected`) like navigation, tables and choices instead of the pressed gray, and hovering it keeps the tint; an open disclosure item stays the pressed gray.
- Assistant `process` parts take an optional `state` (JSX and JSON): the header shows the shared state badge after the title and keeps `statusText` as a quiet fact beside it. The badge's presence is fixed by the part's first value; later states update it in place. Parts without `state` render as before.
- `highlightCode`, `highlightLanguage` and `HighlightSpan` from the package root: CodeBlock's own highlighter, for hosts that render code ahead of time, such as a static site build. Its colors are the theme's code variables.
- `Prose` with `measure` `reading | fill` and `as` `div | article | section`: long-form reading content. Tokens `uiTokens.space.prose` and `uiTokens.layout.measure`.

### Changed

- Breaking: `external-link` leaves the semantic icon set (`IconName`, `iconNames`, JSON `icon` values); `arrow-up-right` is the one "open elsewhere" icon. New icon `box` is the default glyph for a tool of unknown type, replacing the wrench. [Which icon where](src/icons/README.md#which-icon-where) maps every semantic icon to one intent with placement rules, and a unit test keeps the map and the set in step.

- Breaking: the design system is one role tree, `uiTokens` (surface, inverse, line, ink, state, action, control, accent, status, type, space, icon, radius, shadow, motion, layout, glyph; CSS names `--ui-<group>-<key>`). `palette.ts`, `layerTokens`, `lineTokens`, `accentTokens`, `statusTokens`, `radiusTokens`, every flat `uiTokens` key and every alias are removed. Colors are literal scheme pairs; each status has one text-safe color shared by text and markers (the bright marker greens and the separate success ink are gone); `chatTokens` keeps only chat measures (`leading`, `listGap`, `listMaxWidth`, `userMaxWidth`, `bubbleRadius`, `readingInset`, `leadingGap`, `rowLine`, `fontBody`).

- The theme starts from a foundation fragment (replacing the control-font rule): border-box sizing, contained media, mono code, inherited control type, one focus outline and one thin control-line scrollbar inside a Meowland region; it resets no margins, headings or lists. The 2px focus outline and Card's raised surface now come from the recipes. The lightbox ink uses `inverse.ink`. Meowslides places the foundation before its own fragments.
- One state badge across the library: `Status`, tool rows and `ChatTask` headers show a state as a dot and its word on a soft tint of the state's ink, placed right after the title or target; the host's longer account becomes a caption fact line under the title (new parts `chat-tool-call/fact`, `chat-task/fact`; `ChatTask`'s badge now shows the execution word and its `statusLabel` moves to the fact line). Long `Status` labels wrap inside the badge instead of truncating. Tool rows keep a neutral type glyph in every state; the verb is weight 500 and keeps its words; the target truncates first. Assistant tool parts take an `icon`. Icons `circle-alert`, `circle-pause`. The global corner-shape default now loads before the families, so round dots stay round. `ChatStatus`, the `ChatMessage` status and `TerminalBlock`'s unclean exit join the same badge (each writes `data-tone`; the terminal's Pill becomes a dot and the prompt dot steps aside); Timeline's state word becomes a tertiary caption beside the colored rail dot. Stories no longer use `Badge` for a state. `ProcessGroup` drops the one-dot-per-step strip: `status` takes the state badge right after the name, `trailing` is one quiet tabular fact (a duration or "2 / 4"), and the summary wraps naturally instead of moving the outcome to a second row in narrow containers. `CredentialSource` lists checked variables as a `ListGroup` with a state badge per row (Available, Not set, At runtime) and shows a saved key as one row with a Saved badge and a small Replace action. The `ChatMessage` avatar is a raised disc with a hairline ring, centered on the author line. `SegmentedControl` and the `Tabs` track hug their choices (tabs stay equal width at the widest label) instead of filling the row. New `AssistantMark` (icons): an ink disc with the Meowland silhouette knocked out, flipping per scheme, for the assistant's avatar.
- The Assistant reads like a conversation (after kobra.systems chat-history): no visible names or times, the question in a full-radius fill bubble without an edge, plain replies on the shared prose gap, a top fade on the transcript and a docked bar composer. The nested message list no longer adds a second reading inset; a wide part (a diff, a path) scrolls inside itself instead of widening the column. The `agent-workflow` scenes are now conversations in `AssistantView` instead of a grid of task cards. Assistant composition styles load after the chat families they compose.
- Every component rebuilt against the roles (rules in AGENTS.md, Component rules): `resourceCardTokens` is removed; tracking, radius (`radius.full`), shadows (`shadow.pressed`, `shadow.sheet`, `shadow.knob`), durations (`motion.instant` … `motion.sweep`) and glyph sizes (`icon.small`, `icon.size`, `icon.large`) come from roles; ad hoc gaps sit on a 4px grid; compact rows pad `space.insetBlock` / `space.insetInline`. Titles are 600 for containers and 500 for rows; DetailSection's title is the small-caps label; Accordion headers are card-level 44px rows; hover and expanded states use the translucent `state` overlays, painted over raised surfaces instead of replacing them; read-only fields drop their control line; focus outlines sit at 2px. Tooltip-variant shortcut keys carry their own inverse ink.
- Surface ladder (documented in AGENTS.md): every background is one of `uiTokens.surface` canvas, reading, raised, overlay, fill or field, and every line one of `uiTokens.line` edge, divider or control. The page ground is `#fafafa` so raised cards read as a layer; the chat transcript keeps a white reading surface. Fills take no edge (ProcessGroup, avatars, tool output); misused tokens are repointed (outline Item and ChatQuestion are raised, AppBar is canvas, HoverCard is an overlay, halos and mixes use `surface.knockout`). Secondary ink is darkened to keep 4.5:1 on fills. Docs and gallery split regions with edges; the gallery stage is a recessed fill holding the specimen page.
- Bolder neutral pass, measured against kobra.systems: every grey is a true neutral (ink `#0a0a0a`, secondary `#6b6b6b`, fills `#f5f5f5`, dark surfaces without a blue cast); edges are crisp 1px lines (`line.width` 0.5px → 1px) and in-flow cards are flat (`shadow.raised` is `none` in light); the accent is a clearer blue (`#2563eb`). Chat reads at 14px on a 24px line with 12px between blocks and 24px between messages; inline code is 13px on an 8px-radius fill; the user bubble is 8px × 14px. The composer is a filled bar on a 1px edge. TextShimmer sweeps a band of full ink across muted text instead of a translucent overlay. TaskList: progress donut header, a strike drawn across finished steps, faded-foreground ink, transitions instead of switches. ChatReasoning: a nine-dot lattice glyph, 14px text on 1.625 leading, fading edges top and bottom.
- Tool rows keep color for states that need the reader: running and finished rows are neutral, waiting and errors keep warning and danger. The composer's quiet model trigger fills when its menu is open, and model group headings use the shared small-caps label.
- One reading rhythm (`src/theme/shared/prose.styles.ts`) for Prose, chat message content, chat bubbles and rendered assistant markdown. Chat headings sit on the type ramp with an 8px lead instead of 1.08em with 24px; rendered markdown spaces blocks by `space.prose` instead of browser margins, its code blocks use the recessed CodeBlock surface, table rows use divider hairlines, and links use the accent ink of `Link`.
- Content layout conventions (AGENTS.md): text roles, one header unit, one start edge per region, Prose for reading, labeled groups. Stories follow them through `stories/specimen.tsx`: component stories start on the canvas edge instead of centering, every group of variants carries a small-caps label, and receipts share the caption role.
- The docs app renders package overviews and page copy with `Prose` instead of its own `.docs-prose` rules; the site keeps only its reading size, heading scroll offset and MDX callout styling.

- `standardTheme` and `createMeowtail` no longer load the code-block highlighter. The package sets `sideEffects` to `false`, and the contracts those entries need live in modules that do not import Shiki. Importing `CodeBlock`, `ReadBlock`, `JsonBlock`, or `AssistantView` still loads Shiki. `standardTheme.cssText` stays one complete stylesheet.
- Every line height and weight in the theme comes from the type ramp; off-rhythm line boxes (14, 15, 17, 19px and multipliers such as 1.4 or 1.65) land on the nearest step, and the ANSI bold in terminal output is semibold. All titles use the UI face; there is no serif display face. Standalone Prose reads on a 24px line with h2 at `heading` and h3 at `title`; inside a conversation h2 is a `title` and h3/h4 are semibold body.
- `Table`: the last column fills the remaining width and the table keeps the sum of column widths as its minimum, so the selection column stays 44px instead of scaling with the data columns.
- `Alert`: lighter tinted hairline and tighter title/body rhythm; tone `info` uses `uiTokens.status.info` instead of the near-black primary.
- Menus and popovers use a 90% opaque surface so text underneath stays out of the way where backdrop blur is unavailable, and a solid surface under `prefers-reduced-transparency`.
- Active `Pill` filters take the accent selection colors; `SegmentedControl` options size from their labels and the selected thumb uses a hairline shadow.
- `NavList` icons center on the label line when a row has a description.
- `AssistantView` wraps user text parts in `ChatBubble`, matching `ChatMessage`.
- One control ladder: `uiTokens.controlHeight` is 36px and `controlLarge` 44px, equal to the button sizes. Input, Select, ChoiceSelect, SearchInput, NumberInput, Tabs and SegmentedControl are 36px by default (Input was 33px, Select/ChoiceSelect/SearchInput 32px, Tabs 42px, SegmentedControl 38px), so mixed rows line up. The chat composer keeps its own lengths.
- Field surfaces share one definition of rest, hover, read-only, focus (focus border plus a soft `focusRing` halo), invalid and disabled; native Select draws the same chevron as ChoiceSelect. New tokens: `fieldPaddingInline`, `borderStrong`, `focusRing`, `selectChevron`, `shadowThumb`, `trackInset`.
- Tabs and SegmentedControl share one track: 3px inset, concentric radii, the same thumb shadow and 14px/500 labels.
- Type ramp tokens `fontMicro` (11px), `fontCode` (12px), `fontLabel` (13px) and `fontHeading` (20px); every theme size maps to the ramp (12.5px and 13.5px become 13px and 14px, code text 11px becomes 12px). Library controls inherit typography instead of the browser's 13.33px default.
- `radiusTokens.mark` (4px) for small marks; off-scale radii (3, 5, 9, 11, 12 and 16px) map to the scale by element size.
- Shape and depth (documented in AGENTS.md): actions, fields, tracks and thumbs stay rounded rectangles with concentric radii; button labels are 500 weight. Depth tokens `shadowRaised` (in-flow surfaces: Card, ListGroup, ResourceCard, WorkCard, Table, Accordion, ResourceLink, Chat Question), `shadowField` (fields at rest) and `shadowFilled` (primary and danger buttons) join `shadowAction`; disabled controls drop their shadow and pressed buttons settle by half a pixel. Neutral fills (`surfaceMuted`, `hover`, `active`, `primarySoft`, `codeSurface`, `sunken`) are true greys. Card, Section, EmptyState, ResourceCard and Dialog titles use -0.01em tracking; Dialog titles are 600 weight.
- NavList group titles use the shared small-caps label role, like Menu and ChoiceSelect group headings.
- Stories, the docs app and the Meowbook gallery use the same tokens and roles: small-caps sidebar labels, divider hairlines, compact toolbar selects, docs examples framed as one specimen with the code recessed under the preview, and gallery specimens raised on a sunken stage.
- Menus, popovers, ChoiceSelect lists and dialogs use a solid `uiTokens.surface` with `shadowFloat` instead of the translucent `menuSurface`. Menu and ChoiceSelect items take concentric 8px fills, 14px labels, small uppercase group headings and full-bleed separators.
- The user message bubble is neutral (`surfaceMuted` with a quiet hairline) instead of the accent tint.
- One material per role (documented in AGENTS.md): Card moves onto `layerTokens.raised` and the `lineTokens.edge` hairline like its siblings (its dark surface was lighter than theirs); Chat Question, attachments and outline Item use the same hairline; `layerTokens.sunken` and `codeSurface` share one tone; markdown code in messages uses the recessed CodeBlock surface.
- Current selection uses `accentTokens.selected` everywhere: NavList, NavItem, ChoiceGroup and multi-row Select now match Table, IconRail, Pill and Tag.
- Avatar initials and the chat message mark use the soft glyph tile instead of a solid inverse block.
- Tabs and SegmentedControl thumbs use `thumbSurface`, lighter than the track in dark mode.
- JsonBlock and OutputBlock summaries draw Disclosure's rotating chevron (`chevronMask`) instead of the native triangle. JSON colors come from `codeHighlightTokens` and `uiTokens`; Menu, StateDot, Tooltip, HoverCard and ANSI magenta no longer hardcode `light-dark()` or hex colors.
- ImagePreview loading and failure states sit in a recessed, bounded frame.
- `PageFrame` with `variant="page"` reserves symmetric scrollbar gutters, so centered content stays aligned with the header when the platform draws classic scrollbars; workspace frames (Dialog, Drawer) keep their body on the header's edge. `PageHeader` centers its actions on the identity block.
