# Agent console kit

Status: proposed, 2026-11-29. Owner: Meowtail. Each item that changes a public contract (a new
option, a new state, a token role) still needs its own bounded challenger review before it lands;
this plan sets scope and order. It builds on the
[UI system maturity plan](2026-11-27-ui-system-maturity-plan.md): its contract, behaviors,
catalog curation and block registry are the mechanisms; this plan says what one real product needs
from them.

## Why

Workcells chose a redesign of its web console: direction **E** in
`lidessen/workcells` `web/design/console-directions.html` (with the Chinese design note
`docs/design/web-console-redesign.md`). It is a dense task workbench for supervising coding agents:

- a sidebar on a grey canvas and the content on one floating panel; a glass bottom tab bar on a phone;
- neutral surfaces with one accent for selection, progress and what needs you; state in shape and
  colour (green, amber, red), never decoration; one neutral agent mark instead of coloured avatars;
- pill controls, 12 to 16px radii on rows and cards, hairlines, shadows only on floating layers;
- Geist for titles, Inter for text, Geist Mono for ids, commands and logs;
- agent parts: an acceptance plan (claimed, checking, verified), a run timeline of tool calls with a
  live output well, a follow-up composer under every task, step logs and allowance meters.

The current console reaches the same Meowtail parts with host CSS (rail and bar NavList overrides,
underline SegmentedControl, card shadows, compact sizing through redefined tokens). The Workcells
redesign is built in Workcells first, with host components that use only public exports. This plan
lists what Meowtail must provide so those host components can be deleted and the console has no
host selector on `[data-meowui-part]`.

## Decision: where the new look goes

Decided on 2026-11-29, before Phase 1 code. Phase 1 adds generic mechanisms to the base and puts the
palette and fonts in a **new theme preset named Iris**. It does not rewrite the standard tokens or
Ottr.

Evidence from the code:

- Ottr is not Workcells-private. It is exported from `meowtail/theme`, listed in the registry as the
  `ottr` theme preset, covered by a browser spec (`tests/browser/theme/ottr-theme.spec.ts` asserts
  its mint action colors), selectable in the docs site (`apps/docs/theme.ts`, `document.tsx`), in
  the Meowbook gallery chrome (`meowbook/src/web/gallery.styles.ts`) and in the story preview, and
  described in the README as "warm paper or charcoal, mint". Workcells is one consumer. Turning it
  into cool neutral surfaces with an iris accent would break its stated character and those
  consumers' expectations without a version signal.
- The standard tokens are the neutral baseline every theme spreads (`...standardUiTokenValues`) and
  the docs site renders by default. Moving the standard palette to iris or the standard fonts to
  Geist and Inter would change every theme that does not override those roles.
- What is generic is separate from identity. Density, shape roles, an inset frame, a glass surface
  and soft status tints say nothing about a palette; any theme benefits from them. These go in the
  base. The E palette, the fonts and the pill shape are a character, and the repository already
  expresses a character as a theme preset (Ottr, Pine, Meow, Doodle, Journal).

Name: **Iris**. The presets are named for what they feel like (Ottr, Pine) or are named after a
subject (Journal, Meow, Doodle), not for the job they do, so "Console" would name one use and date
the preset. The one accent that sets E apart is iris, and the word is short and a plant like Pine.
It does not collide with an existing export, token or component.

Deviation from the table above: no new `shadow.floating`. `shadow.dock` already names a bar floating
over scrolling content (composer, and the Phase 2 tab bar) and `shadow.float` names floating
surfaces (menus, popovers, toasts, dialogs). A third role would be an alias with a different name,
which the design system forbids ("no aliases: one role, one name"). The Iris theme gives both roles
E's single soft shadow, so E's floating chrome needs no new role. A status `accentSoft` is likewise
`accent.soft`, which exists; the new `status.*Soft` tints cover info, success, warning and danger.

### Bounded challenge: density

| Alternative                                                       | Why it loses                                                                                                                                                                                   |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A. Theme option on `standardOptions` (chosen)                     | One attribute on any region, resolved to token values by the existing option mechanism (the same one `scheme` uses). A theme can default to compact and a dense panel can sit in a roomy page. |
| B. A second token set per theme ("compact tokens") the host swaps | Two token identities per theme, so a region cannot differ from the page and a host mounts a different theme to change density. It doubles every theme file and breaks one theme assembly.      |
| C. A `size` or `density` prop on each family                      | Dozens of families gain an axis the host sets on every instance; text size and control height are shared across families on purpose (a field and a button in one row share a height).          |
| D. Keep host overrides of `--ui-type-body` and `--ui-control-*`   | The status quo. Each host guesses which tokens move together (Workcells redefines six) and nothing keeps them in step with the theme.                                                          |

The compact branch moves only what Workcells moved: body size and line, leading, regular control
height, panel and section spacing. Everything else stays, so density is a small, predictable axis
and not a second theme.

### Bounded challenge: shape roles

| Alternative                                                       | Why it loses                                                                                                                                                                                         |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A. Roles in the token tree that default to a ladder step (chosen) | A theme that only tunes the ladder keeps working (each role is `var(--ui-radius-<step>)` until overridden), and a theme that wants pills sets two roles. Families name the role they paint.          |
| B. A `shape` option on each family (`pill`, `soft`, `square`)     | Every instance carries the choice, hosts repeat it, and the contract baseline grows an axis per family. Shape belongs to a theme, not to a use.                                                      |
| C. One global `shape` theme option that rewrites the ladder       | The ladder is by element size: 36px controls and 14px cards share `lg` and `xl` with other elements, so no ladder rewrite gives pill controls and 14px cards. Fixed presets cannot express E either. |
| D. Per-theme ladder overrides only (what Ottr does)               | Same problem as C: a pill ladder step makes every element on that step a pill.                                                                                                                       |

Role set: `control` (36 and 44px controls), `controlSmall` (28px controls), `field`, `row`, `card`,
`panel`, `overlay` (popovers, menus, toasts) and `dialog` (dialogs and the command palette). The
plan named six; `controlSmall` and `dialog` are the two variants today's look needs, because small
buttons use `md` and dialogs use `xxl` and Phase 1 keeps today's look in existing themes.

### Phase 1 as built

Landed with the decision above, on 2026-11-29:

- `density` on `standardOptions`; `defineUiTokens` resolves the compact values (13px body on a 20px
  line, leading 1.5384615385, 32px regular controls, 16px panel and section spacing). A theme's own
  value is its `comfortable` branch, and a theme picks its default in `defineTheme`.
- Eight shape roles. Families migrated: Button, field surfaces and the ChoiceSelect search field,
  Item, ChoiceGroup rows, Tabs and SegmentedControl, the card-like surfaces, Popover, Toast, Dialog
  and CommandPalette. Each role defaults to its ladder step; the existing themes did not change.
  NavList rows, menu items, tags, avatars and the chat composer keep the ladder; the composer bar
  moves to `radius.control` and the NavList rows move in phase 2.
- `PageFrame` variant `inset`, `surface.glass` with `effect.backdrop` and the `ui.surface.glass`
  class value, and the four `status.*Soft` fills. The Soft fills and the glass surface have their
  consumers in phases 2 and 3 (the floating tab bar, Tag tones, plan badges); until then only
  hosts use them.
- The Iris preset (values, `irisFonts`, registry entry, gallery theme control, story matrix and a
  browser spec).

Not done here: the NavList `floating` surface and `badgeTone` (phase 2), and no host rule or
Workcells file changed.

## Gap analysis

What E needs, what Meowtail has today, and the change. "Theme" means token values only; "option" is
a new style option; "component" is a new export; "block" ships as registry source.

### Foundations

| Need                                                        | Today                                                                     | Change                                                                                                                                                                                                                       |
| ----------------------------------------------------------- | ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Compact density (13px body, 32px controls)                  | Hosts redefine `--ui-type-body`, `--ui-control-regular` on a wrapper.     | A `density` theme option (`comfortable`, `compact`) in `standardOptions`, resolved to token values per theme; no host token overrides.                                                                                       |
| Pill controls, rounded rows and cards                       | One radius size ladder (`xs` to `xxl`, `full`); each family picks a step. | Shape roles in the token tree: `radius.control`, `radius.field`, `radius.row`, `radius.card`, `radius.panel`, `radius.overlay`. Families paint with roles; a theme chooses pills by setting `control` and `field` to `full`. |
| Floating content panel on a canvas                          | `PageFrame` variants `page` and `workspace`; surfaces `canvas`, `raised`. | `PageFrame` variant `inset`: the body is a raised panel with `radius.panel` and a hairline, inset from the canvas; the sidebar stays on the canvas.                                                                          |
| Shadows only on floating layers                             | `shadow.raised` is flat in light; Workcells adds card shadows by hand.    | Keep flat in-flow surfaces; add `shadow.floating` for composer bars, toasts, tab bars, menus; drop the host card shadow.                                                                                                     |
| Glass surface for the phone tab bar                         | None.                                                                     | Tokens `surface.glass` (translucent pair) and `effect.backdrop` (blur and saturation), used only by floating chrome; a solid fallback where `backdrop-filter` is missing or reduced transparency is set.                     |
| Geist, Inter, Geist Mono                                    | Type roles `sans`, `display`, `reading`, `mono`; system stacks.           | A theme preset with those families, loaded as the [theme fonts](2026-10-29-theme-fonts.md) design describes; no new role.                                                                                                    |
| Neutral cool palette, one iris accent, separate dark values | Ottr is warm paper with mint.                                             | A new theme preset (working name **Console**; name it with the concept-naming skill) over the same rules; tuned dark values, not inverted.                                                                                   |
| Status tints for chips and callouts                         | `status.*` inks; alert tokens per tone.                                   | `status.<tone>Soft` fills for success, warning, danger and accent so chips, callouts and plan badges share them.                                                                                                             |

### Shell and navigation

| Need                                                                 | Today                                                                         | Change                                                                                                                                                       |
| -------------------------------------------------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Labelled sidebar: workspace row, search trigger, groups, footer card | `NavList` groups; `IconRail`; `workbench-shell` block puts NavList in a grid. | Component **Sidebar** (parts: root, header, search, body, footer) that hosts a NavList and owns scrolling, collapse to rail and the `NavList` layout switch. |
| Attention count on Inbox vs quiet counts elsewhere                   | `NavListItem.badge` is free content.                                          | `NavListItem.badgeTone`: `neutral` (quiet) or `accent` (accent capsule).                                                                                     |
| Project filters with a neutral ring                                  | Host passes an icon.                                                          | No change; document the pattern.                                                                                                                             |
| ⌘K search pill                                                       | `CommandPalette`, `ShortcutKeys`.                                             | Component **CommandTrigger**: a field-shaped button that opens a CommandPalette and shows its shortcut.                                                      |
| Phone tab bar                                                        | `NavList` `bar` layout (unreleased).                                          | `NavList` option `surface: plain                                                                                                                             | floating`; `floating`uses`shadow.floating` and the glass tokens, insets by safe area. |
| Compact app bar inside the panel                                     | `AppBar`.                                                                     | Theme only: height and title size follow `density`.                                                                                                          |

### Lists, records and detail

| Need                                                                                              | Today                                                                                       | Change                                                                                                                                                |
| ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dense two-line rows: state glyph, title, age, meta line, selected ring                            | `Item` sizes `small`, `medium`; variants `plain`, `outline`.                                | `Item` gains `size: compact`; `selected` paints a fill and a ring from tokens; `meta` aligns right on the title line.                                 |
| Group headers with counts                                                                         | Host markup.                                                                                | `ListGroup` gains a `count` slot and a compact header option; or a `ListSection` part on Item lists, decided in catalog curation.                     |
| One state glyph set: running (spins), failed, blocked, waiting for review, pending, done, unknown | `StatusDot` (7 states), `StateDot` (5), `ChatExecutionState` (8); overlapping vocabularies. | One state vocabulary (catalog curation phase): `StatusDot` gains `appearance: dot                                                                     | glyph`; glyphs are shape-coded so state reads without colour; `returned`is the waiting-for-review state;`blocked`maps to`warning`. `StateDot` retires. |
| Filters with counts                                                                               | `SegmentedControl` options are `{ value, label }`; hosts concatenate counts.                | Option field `count`, rendered as a quiet secondary number; pill look comes from `radius.control`.                                                    |
| Priority and status chips                                                                         | `Tag` tones `neutral`, `accent`, `warning`.                                                 | `Tag` tones `success` and `danger` from the soft tints.                                                                                               |
| Properties panel                                                                                  | `DescriptionList` (stacks under 28rem).                                                     | `DescriptionList` option `layout: properties`: fixed term column, compact rows, values that hold chips and glyphs, never stacked inside a side panel. |
| Error callout with a command excerpt                                                              | `Alert`, `CodeBlock`.                                                                       | `Alert` accepts a compact code slot (`excerpt`) using the mono role; no new component.                                                                |
| Summary strip (status, duration, agent, steps)                                                    | `Stat`.                                                                                     | Component **StatGroup**: Stats in one bordered row with dividers; wraps to two columns on a phone.                                                    |

### Agent parts

| Need                                                           | Today                                                                                     | Change                                                                                                                                                                                                                           |
| -------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Acceptance plan with claimed, checking, verified, open, failed | `TaskList` (chat) with `ChatExecutionState` and progress.                                 | `TaskList` gains `variant: plan` and per-entry `claim` (agent claim) separate from `state` (verified result), plus a header summary. Claim never implies verified; the docs say so.                                              |
| Run timeline of tool calls                                     | `ChatToolCall` (label, summary, state, input, output, detail), `ChatProcess`, `Timeline`. | `ChatToolCall` gains `density: row` (one line: glyph, name, argument, duration) and a `duration` prop. Composition **RunTimeline** (L2): header (run id, agent, elapsed), tool-call rows with a rail, and an optional live well. |
| Live output well                                               | `OutputBlock` (rows, fold), `TerminalBlock`, `TextShimmer`.                               | `OutputBlock` option `follow` (keeps the tail in view while new rows arrive, stops when the reader scrolls up) and `appearance: well` (muted fill, no header).                                                                   |
| Step log viewer                                                | `TerminalBlock` (one command).                                                            | Component **LogView**: numbered lines, follow-tail, selection-safe copy, ANSI subset; used beside a step list.                                                                                                                   |
| Step duration strip                                            | `Progress` (one linear bar).                                                              | `Progress` gains `segments` (ordered parts with a state each) for a stacked strip.                                                                                                                                               |
| Allowance ring                                                 | None.                                                                                     | `Progress` option `shape: ring` with a centred value; tones from state.                                                                                                                                                          |
| Follow-up composer under a task                                | `ComposerPanel` / `ChatComposer` layout `bar`.                                            | Theme only: `bar` uses `radius.control` and `shadow.floating`; trailing shows the agent with the neutral agent mark.                                                                                                             |
| Neutral agent mark                                             | None; hosts draw avatars.                                                                 | Icon `agent` (terminal glyph) in the core icon set; `Avatar` gains `kind: agent` that renders it on a muted tile. No per-agent colours.                                                                                          |
| Agents-working card                                            | `StatusDot` halo, `TextShimmer`.                                                          | Block-level composition; no new component.                                                                                                                                                                                       |
| Motion                                                         | Pulse and shimmer exist.                                                                  | Spinner glyph, shimmer and pulse share `motion` tokens and all stop under `prefers-reduced-motion`.                                                                                                                              |

### Blocks

The registry already has `workbench-shell`, `list-and-detail` and `docs-shell`. Rebuild and add:

| Block             | Content                                                                                             |
| ----------------- | --------------------------------------------------------------------------------------------------- |
| `workbench-shell` | Sidebar on canvas, inset panel, compact app bar; phone tab bar with a floating create action.       |
| `list-and-detail` | Grouped dense list, document detail, properties panel; on a phone, list or detail with a back link. |
| `triage-inbox`    | Items that need a decision, each with its primary action, keyboard J/K and action keys.             |
| `run-detail`      | StatGroup, segmented duration strip, step list beside LogView.                                      |
| `resource-grid`   | Cards with ring and bar meters and an overflow menu (Workcells Cells).                              |

Blocks import only public exports and are validated by the registry check. Workcells adopts them by
`meowland add`, then deletes its host copies.

### Blocks as built (2026-11-29)

E is reproduced in Meowland as registry blocks built only from public exports, so assembly problems
show up here instead of in Workcells: `console-shell`, `task-workbench`, `run-detail`,
`resource-grid` and their shared `console-parts` (record list, acceptance plan, agent run, follow-up
bar, properties panel, record document). The inbox is `task-workbench` with inbox groups. The
gallery renders four screens under "Composition examples" (`console-block-tasks`, `-inbox`, `-run`, `-cells`),
so the story matrix checks them in Standard and Iris, light and dark, 1100 and 390 wide.

The blocks use today's components as they are, with no host CSS on library parts. Each gap below
was seen in those screens; it is the list the later phases close, not a fix made here.

| Seen in the assembled screens                                                                        | Cause                                                                                                                                      | Closed by                                                                                                                     |
| ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| Sidebar, list and document wrapped onto new lines.                                                   | `Inline` wraps by default; a block must pass `wrap={false}` for side-by-side regions.                                                      | Document the default; blocks pass it (done).                                                                                  |
| The inset panel grew past its frame and pushed the phone tab bar out of view.                        | Not a PageFrame problem on review: its root already takes `height: 100%`; the squeezed tab bar (next row) was the cause.                   | No change needed; the block's extra height rule was removed.                                                                  |
| The phone tab bar lost its labels in a column layout.                                                | NavList `bar` sets `overflow-x: auto`, which drops its minimum height, so a column flex shrank it.                                         | Fixed: the `bar` root is `flex: none`.                                                                                        |
| The panel header sits on the canvas, the panel body has no inset.                                    | `PageFrame` `inset` kept the header outside the panel and gave the body no padding; AppBar always paints the canvas.                       | Fixed in Phase 2: `headerPlacement: panel`, `bodyInset: panel`, AppBar `surface: none`.                                       |
| A command excerpt inside an `Alert` overflows the alert and its copy controls cover the next column. | The alert grid had an automatic column and its body no `min-width: 0`.                                                                     | Fixed: one shrinkable column; a later `excerpt` slot stays in Phase 3.                                                        |
| `OutputBlock` could not be used for the live output well.                                            | By design: COMPONENTS.md keeps OutputBlock a registered part, the surface terminal, file, diff and tool output render into, not an export. | Phase 4 decides the live well on `TerminalBlock`/`ChatToolCall` (or an explicit export decision); blocks use `TerminalBlock`. |
| The ⌘K hint reads "Mod K".                                                                           | By design: ShortcutKeys shows the labels the command owner gives, platform included.                                                       | The block chose `Mod`; `CommandTrigger` takes the shortcut labels and the shell picks ⌘ or Ctrl.                              |
| The search trigger is a centred pill button, not a field.                                            | No command trigger component.                                                                                                              | Fixed in Phase 2: `CommandTrigger`.                                                                                           |
| List rows take three lines: age above the title, facts wrapping.                                     | `Item` puts `meta` on its own line; no compact size.                                                                                       | Phase 3 `Item` `compact` and meta on the title line.                                                                          |
| Running and pending look alike; state has only colour.                                               | `StatusDot` `processing` is a pale dot.                                                                                                    | Phase 3 glyph appearance and the merged state vocabulary.                                                                     |
| Priority chips are solid amber blocks.                                                               | `Tag` `warning` is a solid fill; no soft tones.                                                                                            | Phase 3 `Tag` tones from `status.*Soft`.                                                                                      |
| Properties stack term over value in the side panel.                                                  | `DescriptionList` stacks under 28rem.                                                                                                      | Phase 3 `DescriptionList` `layout: properties`.                                                                               |
| Each tool call takes three lines with a box icon and a status pill.                                  | `ChatToolCall` has no row density or duration.                                                                                             | Phase 4 `ChatToolCall` `density: row` and `duration`.                                                                         |
| The agent's claim is appended to the criterion text.                                                 | `TaskList` has no claim separate from state.                                                                                               | Phase 4 `TaskList` `variant: plan` with `claim`.                                                                              |
| The sidebar's agent card had no surface.                                                             | Composition detail.                                                                                                                        | `ConsoleShell` wraps its footer in a `Card` (done).                                                                           |

### Phase 2 as built (2026-11-29)

| API                                      | Shape                                                                                                                                   | Alternatives rejected                                                                                                                                                                                                                               |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Sidebar`                                | An `aside` with `header`, `search`, a scrolling body (children) and a pinned `footer`; no surface of its own, so it sits on the canvas. | A NavList option for header and footer (NavList stays a list); a block only (every app would copy the scroll and pinning rules); owning the rail and bar switch (needs viewport policy that belongs to the host, and NavList already has `layout`). |
| `CommandTrigger`                         | A field-shaped button with `label`, `shortcut` and `onClick`; `aria-haspopup="dialog"`.                                                 | A Button variant (a button that looks like a field confuses Button's variants); a SearchInput mode (typing would happen in two places); mapping `Mod` inside the component (ShortcutKeys already leaves platform labels to the command owner).      |
| PageFrame `headerPlacement`, `bodyInset` | Inset-only options: the header becomes the panel's top edge with a hairline; the panel pads its content with `space.panel`.             | A new `panel` variant (duplicates inset); a wrapper part around header and body (changes the DOM of every PageFrame); host padding (each app picks its own number).                                                                                 |
| AppBar `surface`                         | `canvas` (default) or `none`, which drops the fill and the bottom edge.                                                                 | PageFrame styling AppBar's parts (one component reaching into another); remapping the canvas token inside the header (an invisible coupling).                                                                                                       |
| `NavListItem.badgeTone`                  | `neutral` or `accent`; accent uses `accent.soft` and `accent.ink`.                                                                      | A solid accent capsule (no token for ink on `accent.base` in dark); host-styled badge content (every app restyles).                                                                                                                                 |

### Phase 3 as built (2026-11-29)

| API                                  | Shape                                                                                                                                                                   | Notes and alternatives rejected                                                                                                                                                                                                                                    |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| StatusDot `appearance: glyph`        | 14px shapes per state, marks cut out in `surface.knockout`, checks and crosses from the existing mask glyphs; the processing ring turns and stops under reduced motion. | A separate glyph component (a second state vocabulary); icons from the icon set (the icon map keeps one intent per icon, and state is not an intent). StateDot retirement is left to catalog curation: it has its own consumers and needs its own breaking change. |
| Item `size: compact`                 | Title and description keep one line each; the trailing slot aligns to the title's line.                                                                                 | Moving `meta` to the title line: `meta` is a deliberate eyebrow above the title, so the age goes in `trailing`.                                                                                                                                                    |
| Tag `success`, `danger`              | Soft tints from `status.*Soft`.                                                                                                                                         | Turning `warning` soft: it is the one solid tone by design.                                                                                                                                                                                                        |
| DescriptionList `layout: properties` | Fixed term column, pairs never stack, values centered on their row.                                                                                                     | A host grid (each app would rebuild it); changing the default stacking (wide content still needs it).                                                                                                                                                              |
| SegmentedControl option `count`      | A quiet number in its own part.                                                                                                                                         | Counts in the label string (hosts did that; it cannot be styled or announced apart).                                                                                                                                                                               |
| `StatGroup`, Stat `size: compact`    | Each child in its own `item` part; hairlines from a 1px gap over the edge color.                                                                                        | Styling Stat roots from the group (one component reaching into another); a Grid with host borders.                                                                                                                                                                 |
| Alert `excerpt`                      | Not added: with the alert column fixed, a `CodeBlock` in the body already scrolls inside it.                                                                            | Revisit if hosts need a styled excerpt without CodeBlock chrome.                                                                                                                                                                                                   |

### Phase 4 as built (2026-11-29)

| API                                     | Shape                                                                                                                                                                    | Notes and alternatives rejected                                                                                                                                                                       |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ChatToolCall `density: row`, `duration` | One line at any width; a hidden-by-default `mark` part shows the state glyph in row density; the state word is kept for assistive technology.                            | A separate RunTimeline component (the blocks compose rows in a Card; promote it only if a second product needs the same frame); dropping the container-query layout (chat transcripts still need it). |
| TaskListEntry `claim`                   | A soft accent chip beside the label; `state` stays the verified result.                                                                                                  | A `plan` variant (one field covers it); appending the claim to the label (a claim must never read as the step's own text).                                                                            |
| Progress `shape: ring`, `tone`          | The ring paints from a `--progress-share` the component sets; the native element stays for assistive technology.                                                         | Chart (too heavy for one value); a new Meter component (Progress already owns a known amount).                                                                                                        |
| Live output                             | The running step's `output` under its row, through the existing OutputBlock.                                                                                             | A public OutputBlock (it stays a registered part). Tail-follow while output streams is deferred until a host streams real output.                                                                     |
| Not built                               | Progress `segments` (a bar per step was not needed once steps carry durations); Avatar `kind: agent` (the `terminal` icon already serves as the one neutral agent mark). | Revisit with a real consumer.                                                                                                                                                                         |

### Agent chat block (2026-11-30)

`agent-chat` (story `console-block-chat`) is a conversation with a coding agent inside the console
shell: each agent turn composes ChatReasoning, ChatToolCall rows with the running step's output,
a TaskList plan with claims and the reply; a bar composer is bound to the agent, and the task's
properties sit beside it on a wide screen. Assembling it found one friction: ChatConversation
needs a constrained height from its host ("give the root a constrained height"), and as a flex
child it collapsed to zero until the block gave it `flex: 1 1 0`. ChatConversation now fills
a flex parent by default (2026-11-30). On a list narrower than 400px a claim chip now moves under
its step instead of narrowing a long criterion.

### Task composer block (2026-11-30)

`task-composer` (story `console-block-composer`) turns Workcells' task creation into a block: a
heading for where the task goes, the composer with `@` references, context chips for the parent
and each reference, execution choices (project, runner, model) in the composer's bottom row, less
common submits behind one menu, starter prompts while the draft is empty, and a feedback slot. The
host owns the draft, so it can read references and clear it after creating. Assembling it found
that a Stack's own `display` wins over a host style, so the starter prompts toggle on a plain
wrapper. Workcells now renders its composer through the block.

### Conversation and composer redesign (2026-11-30)

The composer and the agent conversation were redesigned together. In the composer, context
chips are removable Tags, and the project, runner and model choices are icon-led ChoiceSelects
without captions. A `@` button opens the reference picker, and starter prompts are small cards. In
the conversation, each agent turn folds how it worked under one ChatProcess line ("Worked for 2m
41s · 5 steps", or "Working · bun test settings" kept open while it runs). The plan, the reply
and a ChatTask record of the submitted result follow it, so the result stays apart from both the
reply and acceptance. A person's turns carry what they reference, and a live line above the
composer says what the agent is doing. Workcells builds this thread only from what it records: the
description and follow-ups are the person's messages, runs are agent turns, and candidates are
results. Assembling it found three gaps, now fixed:

- Whether ChatConversation collapsed or filled depended on its parent's flex basis. The viewport
  now has an auto basis.
- The avatar gutter took a sixth of a phone line. It drops below 400px.
- A live conversation rebuilt itself on every snapshot and lost its draft. Turns are now keyed by
  id and version.

### Every console page as a block, and composer settings (2026-11-30)

Every Workcells page is now a registry block, and Workcells renders its pages as data mappers onto
them. Board is `coordination-board` (goals off track and findings beside active runs and the
ranked queue). Goals is `goal-tracker`. Actions and an action's detail are `definition-catalog`.
System and the inbox placeholder are `system-status` with `WorkSummary`, and the Cells forms are
`form-card`. The list cards share `RecordCard` from `console-parts`, with `rank` for queue
positions.

The composer handles many settings: two or three choices stay inline, and the rest (effort,
mode, approval, runner, priority) sit in an options panel. The panel's button summarizes what
differs from each default, so a changed setting stays visible without opening it. Assembling it
found two defects:

- The panel's scroll column shrank its rows instead of scrolling. Rows no longer shrink.
- In MeowJSX, a native select mounted with `value={undefined}` kept its last-inserted option.
  Only an absent prop reset the selection. Both now select the first option, and a browser
  fixture covers the explicit-undefined case.

### Page block redesign (2026-11-30)

The page blocks were designed again, not just assembled. Changes per block:

- **RecordCard:** the header is one line with the title, a count and a quiet "View all →" link.
  An empty list reads as a check and a calm sentence.
- **CoordinationBoard:** four figures lead the board (goals off track, running, queued, open
  findings), all derived from the same data. A queue that could not be read shows as unknown,
  not empty. Each goal has a slim bar and one caption ("2 of 4 milestones · moved 30m ago"), and
  a finding's severity is a tag.
- **GoalTracker:** each card leads with a progress ring and its count. The first open milestone
  is marked Next, and a strip shows progress across every goal beside the filter.
- **DefinitionCatalog:** a table with state, name, trigger as a code chip, workflow, version and
  source. The detail sets "How it fires" beside recent runs and folds the stored definition away.
- **SystemStatus and WorkSummary:** the summary is a quiet left-aligned card, not a large icon.
- **FormCard:** a real card header and footer, a footer note, and field hints.

Assembling them found three things:

- CardHeader's own action slot moves the action under the title on cards narrower than about
  500px, which is right for long actions but wrong for a link or a status. The blocks use
  `CardRow` for that.
- Card spaces its parts with direct-child rules, so a form must wrap the card rather than sit
  inside it.
- StatGroup's 140px minimum stacked four figures on a phone.

### Adoption in Workcells (2026-11-30)

Workcells rebuilt its web console on these blocks against the local packages (shell, Inbox, Tasks,
Runs, Cells; Board, Goals, Actions and System on plain components). Real data and real routing
found gaps the fixtures did not:

| Found                                                                                                               | Change                                                                         |
| ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Subtasks had no place in a flat record group                                                                        | `ConsoleRecord.depth` indents a record under the parent listed above it        |
| On a phone, a wide-screen placeholder detail (the composer) hid the list                                            | `TaskWorkbench.empty` fills the detail column only on a wide screen            |
| Static `groups` remounted the workbench on every keystroke, so search lost focus                                    | `groups` takes a signal; only the list re-renders                              |
| The list search had no visible hint                                                                                 | The search placeholder repeats its label                                       |
| Workcells records no run log; `RunDetail` required one                                                              | `log` is optional and the steps take the full width; children follow the steps |
| A stale-allowance warning disappeared whenever meters existed, and long facts pushed the state chip under the title | The note shows under the meters; the card header no longer wraps               |
| Board and Goals are not phone tabs, so no tab looked current                                                        | `ConsoleShell.overflowTabId` marks the More tab for them                       |

The app's selective component list also has to name what the blocks render internally
(`ShortcutKeys` in the command trigger, `TextShimmer` in TaskList, `ChatComposer` in
ComposerPanel); Workcells' catalog-parity test caught each one. No host CSS selector on Meowtail
parts remains in Workcells; its stylesheet sets the page height and the facts separator only.

### Independent review (2026-11-30)

A challenger read the new components, options and blocks against the code. Changed before release:

| Finding                                                                                                                                     | Decision                                                                                                                                          |
| ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| RecordList rows overrode Item's link/button role with `listitem`, inside a `group` within a `list`                                          | Each group is a list; a wrapper is the list item and the Item keeps its native role                                                               |
| ConsoleShell, TaskWorkbench and AgentChat rebuilt their content when the breakpoint flipped; TaskWorkbench rebuilt every row on each update | Regions mount once and switch through style signals; RecordList keys groups and rows; `TaskWorkbench.open` replaces the setup-time `detail` check |
| TaskList printed a fixed English "Agent:" before a claim                                                                                    | The claim renders as given; AcceptancePlan adds "Agent:"                                                                                          |
| A SegmentedControl count ran into its label in the accessible name                                                                          | A real space separates them                                                                                                                       |
| `badgeTone: count \| attention` used words no other tone axis uses                                                                          | Renamed to `neutral \| accent`, Tag's tone words                                                                                                  |
| The shell showed a create button without `onCreate`, named two landmarks alike, and read `navigator.platform`                               | Fixed in the block                                                                                                                                |

Left for the catalog curation phase, with the reason: the three meanings of `compact` (theme
density, Item size, Stat size) and Tag `tone` mixing fill strength with meaning need one decision
across the catalog, not a console-only rename; CommandTrigger's `aria-keyshortcuts`, StatGroup's
partial last row and static children, the ring Progress duplicating the first meter in
`resource-grid`, and `aria-label` on role-less Stacks in blocks are smaller fixes queued there.

## Necessary infrastructure changes

1. **Shape roles and density** in the token tree and `standardOptions`, with every family migrated to
   paint with roles. This is the change everything else depends on; without it a theme cannot make
   pills or compact rows without host CSS.
2. **Theme presets as data** for the new preset, in the registry `themes/` folder like Ottr and Pine.
3. **One state vocabulary** for StatusDot, ToolCall, TaskList and Timeline (the curation decision in
   the maturity plan, phase 4), including the glyph appearance and the review and blocked mapping.
4. **Host-CSS audit enforced in Workcells**: the audit from the maturity plan, phase 0, run against
   the Workcells build; the count of host rules matching `[data-meowui-part]` must reach zero.
5. **Story matrix coverage** for every new option and state in light, dark, wide and phone, with the
   new preset added to the matrix.
6. **Streaming hooks**: `follow` scrolling shared by OutputBlock, LogView and the Assistant scroll
   owner (`chat/assistant-scroll.ts`), so there is one tail-follow behavior.

## Phases

| Phase          | Scope                                                                                                                                                                    | Exit criteria                                                                                           |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| 1. Foundations | Density option, shape roles, inset PageFrame, floating shadow, glass tokens, status tints, the new theme preset.                                                         | Story matrix green in every theme; Workcells removes its token overrides and card shadow rule.          |
| 2. Shell       | Sidebar, CommandTrigger, NavList `badgeTone` and floating bar, `workbench-shell` rebuilt.                                                                                | Workcells shell uses only public components; no host rule on NavList or AppBar parts.                   |
| 3. Records     | Item `compact`, ListGroup count, SegmentedControl `count`, Tag tones, DescriptionList `properties`, StatusDot glyphs and the vocabulary merge, StatGroup, Alert excerpt. | Workcells Tasks and Inbox match E with no host part selectors; StateDot retired with a changelog entry. |
| 4. Agent parts | TaskList `plan`, ToolCall `row`, RunTimeline, OutputBlock `follow` and `well`, LogView, Progress `segments` and `ring`, agent icon and Avatar `kind`.                    | Workcells task detail, run detail and Cells match E; streaming stays readable under reduced motion.     |
| 5. Blocks      | `list-and-detail`, `triage-inbox`, `run-detail`, `resource-grid`; Workcells installs them.                                                                               | A fresh app installs each block with only public imports; Workcells keeps no copy of a block.           |

Phases 1 and 2 come first because every later item paints with shape roles and density, and the
shell is the first screen Workcells ships. Phases 3 and 4 can run in parallel once phase 1 lands.

## Working agreement with Workcells

- Workcells builds E first with host components under `web/src/`, each marked with the Meowtail
  item it waits for. When the item ships, Workcells deletes its copy in the same upgrade.
- Workcells data gaps (claimed criteria, live agent output, results waiting for review) are
  Workcells' problem; Meowtail components take those facts as props and show `unknown` when absent.
- Version moves happen through the release contract in `docs/releasing.md`; this plan publishes
  nothing by itself.

## Out of scope

- Per-agent colours or brand avatars: E uses one neutral agent mark on purpose.
- Charts beyond the ring and segmented strip; the existing `Chart` covers analytics.
- A second component set for Workcells: everything here is a generic option, component or block.
