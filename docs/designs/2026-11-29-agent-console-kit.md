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
| Attention count on Inbox vs quiet counts elsewhere                   | `NavListItem.badge` is free content.                                          | `NavListItem.badgeTone`: `count` (quiet) or `attention` (accent capsule).                                                                                    |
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
