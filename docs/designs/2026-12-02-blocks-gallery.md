# Blocks gallery

**Status:** accepted by the maintainer on 2026-12-02, including numbered names and the removal of
the registry. Reference: shadcn/ui Blocks
(`ui.shadcn.com/blocks`) and AI Elements, the same sources as the
[conventional component names](../../packages/meowtail/COMPONENTS.md).

Blocks become the one place for complete, page-level examples: each block is a real screen a
product would ship, previewed live at three widths, and copied as source into the host app.
This proposal changes how the docs site presents Blocks, gives blocks conventional names, folds
the page-level composition examples into Blocks, and lists the first blocks to add.

## Where it stands

- `packages/meowtail/registry/registry.json` copies the shadcn registry format: the shadcn
  `$schema`, `registry:block` and `registry:theme` items, install `target`s and
  `registryDependencies`. The site publishes `/registry/*.json` and an `install.mjs`. No supported
  add command reads any of it: `bun run meowland add` works only inside this repository, and the
  published installer is undocumented. See [No registry](#no-registry).
- The catalog has 11 previewed blocks, all of them agent-console screens (Task Workbench, Run
  Detail, Coordination Board and others). A reader who wants a sidebar layout, a dashboard, a
  settings page or a sign-in form finds nothing.
- Three blocks have no preview and no page: `workbench-shell`, `list-and-detail` and
  `docs-shell`.
- Page-level compositions also live under `/examples/` (App Shell, Settings Workflow, Inbox Triage,
  Workspace Composition), so the site has two homes for "a complete screen".
- The index is a grid of text cards with one featured preview. The preview, the install path and
  the source are on a separate page per block, under a long Source section.

## What to take from shadcn Blocks

1. **Categories are the navigation.** `/blocks/` shows Featured; tabs link to one page per
   category (`/blocks/sidebar/`, `/blocks/dashboard/`, …). The site sidebar lists the categories,
   not every block.
2. **Blocks stream at full width.** A category page shows each block one after another, each in
   its own viewer. There is no card grid and no separate page per block.
3. **One toolbar per block:**
   - The title links to the block's anchor (`/blocks/sidebar/#sidebar-03`), with the description
     beside it.
   - A Preview / Code toggle.
   - A viewport toggle (Desktop / Tablet / Mobile) and a drag handle that resizes the frame.
   - Copy (the shown file), plus Open full screen and Reload.
4. **The Code view is a file tree beside one file.** The tree lists every file the block needs,
   at the paths the block imports them from. Shared files appear in the tree, marked as shared.
   The package dependencies (`meowjsx`, `meowtail`) are named above the tree.
5. **Full screen is the block alone.** `/view/<name>/` renders only the block at page size, with
   no playground chrome. The theme follows the site's light and dark appearance.
6. **Names are `<category>-<nn>`.** Examples are `sidebar-01`, `dashboard-01` and `login-02`. The
   title says what the block is, and the number only keeps variants apart. Names are stable once
   published.

**What we do not take:** the add command and its registry, the "Open in v0" button, and paid or
pro blocks.

**What we keep:**

- A Markdown page per block (`/blocks/<name>.md`) and the Blocks index in `llms.txt`, so agents can
  read the source and the host contract without the viewer.
- The host contract ("Connect your app"). It moves into the Code view, above the file tree.

### Viewer details

- **Widths:** Desktop is the full content width, Tablet 768px and Mobile 390px. The drag handle
  sets any width from 320px up. The iframe width is the viewport, so media queries and container
  queries both follow it. The current "Narrow container" mode tests container width inside a
  desktop viewport; that is a component test and moves to the playground.
- **Loading:** frames load lazily. A category page loads a frame only when it comes near the
  viewport, and keeps a fixed height per block (declared by the block) so the page does not jump.
- **Getting the code:** copy it from the Code view or read the block's Markdown page. The site
  shows no install command until a supported one exists.

## Rules for a block

- **A block is host code.** It composes public Meowtail components and holds its own scenario
  data. It does not add component behavior or hand-write structure that a component should own;
  a missing piece goes into Meowtail first.
- **Business facts stay as data.** A block shows where the host connects (data, actions,
  navigation) and does not fetch, persist or authorize anything.
- **Each block has one story with the id `block-<name>`.** It renders at 390px, 768px and 1280px
  with no horizontal overflow and no console error.
  - The docs build fails for a catalog block with no story, or a block with no category.
  - A browser check opens every block at the three widths.
- **A block declares a title, a description, its category, a preview height and the host
  contract.** All of these live in one typed block catalog next to the block sources, not in a
  docs-only table.

## Examples fold into Blocks

`/examples/` goes away.

| Example                                  | Where it goes                                                       |
| ---------------------------------------- | ------------------------------------------------------------------- |
| App Shell                                | `sidebar-02`                                                        |
| Settings Workflow                        | `settings-01`                                                       |
| Inbox Triage                             | `list-detail-04`                                                    |
| Workspace Composition                    | `sidebar-05` if it shows a layout no other shell does; else removed |
| Blog · Post index, Blog · Article page   | Meowpress package guide, as its theme preview                       |
| Theme Density, Theme Workbench, Terminal | A "Themes" guide page that previews the same block in each theme    |

## Catalog

The categories are in this order. Featured is a curated list: `dashboard-01`, `sidebar-03`,
`chat-01`, `settings-01` and `login-01`.

| Category    | Block            | From                      | What it shows                                                         |
| ----------- | ---------------- | ------------------------- | --------------------------------------------------------------------- |
| Sidebar     | `sidebar-01`     | `workbench-shell`         | Grouped navigation and a main content region                          |
|             | `sidebar-02`     | App Shell example         | Collapsible groups, search and a user menu in the footer              |
|             | `sidebar-03`     | **new**                   | A navigation rail that collapses to icons, with a drawer on phones    |
|             | `sidebar-04`     | `console-shell`           | The console frame: sidebar on the canvas, content on an inset panel   |
| Dashboard   | `dashboard-01`   | **new**                   | Stat cards, a chart and a data table: the general product dashboard   |
|             | `dashboard-02`   | `system-status`           | System figures, waiting work and recent runs                          |
|             | `dashboard-03`   | `coordination-board`      | Goals off track and findings beside active runs and the queue         |
|             | `dashboard-04`   | `goal-tracker`            | Goal cards with milestones, filtered by status                        |
| Chat        | `chat-01`        | `agent-chat`              | A conversation with a coding agent: reasoning, tools, plan            |
|             | `chat-02`        | **new**                   | A chat page with conversation history in a sidebar and a prompt input |
|             | `chat-03`        | `task-composer`           | Starting work from one prompt, with references and run choices        |
|             | `chat-04`        | `run-detail`              | One agent run: figures, progress, steps and the step log              |
| List-detail | `list-detail-01` | `list-and-detail`         | A searchable list with a detail pane                                  |
|             | `list-detail-02` | `task-workbench`          | Grouped records beside a document and its properties                  |
|             | `list-detail-03` | `definition-catalog`      | Definitions with load problems and one definition's detail            |
|             | `list-detail-04` | Inbox Triage example      | An inbox that puts decisions first                                    |
| Table       | `table-01`       | **new**                   | A data table page: filter toolbar, row selection, actions, pagination |
|             | `table-02`       | `resource-list`           | Capacity-limited resources counted by state, with row actions         |
| Settings    | `settings-01`    | Settings Workflow example | Settings in sections with a side navigation and sticky save           |
|             | `settings-02`    | `form-card`               | A short operational form in a card                                    |
| Login       | `login-01`       | **new**                   | A sign-in card: email, password, error and pending states             |
|             | `login-02`       | **new**                   | Two columns: the form beside a product panel, with provider buttons   |
| Status      | `status-01`      | **new**                   | Not found, error and empty-workspace pages built on `Empty`           |
| Docs        | `docs-01`        | `docs-shell`              | Documentation navigation, content and outline                         |

`console-parts` stays a shared source file that the console blocks import. It is not a block.

The **new** blocks are the ones a reader expects from any UI library and that Meowtail can already
build from its components:

- `Sidebar`, `NavigationRail`, `Chart`, `Table` with `Pagination`, `Field` and `Form`, `Empty`.
- For `chat-02`, the Assistant parts: `Conversation`, `Message` and `PromptInput`.

Building `table-01` and `dashboard-01` is also the first real test of `Table` with selection and
pagination, and of `Chart` in a page.

## No registry

The registry copied shadcn's distribution format without the add command that gives it a reason
to exist. It goes away in phase 1:

- **Removed:**
  - `packages/meowtail/registry/registry.json`, the theme JSON copies in
    `packages/meowtail/registry/themes/` (the themes ship through `meowtail/theme`), and the
    published `/registry/` directory with `install.mjs`.
  - `scripts/registry.ts`, `scripts/static-registry.ts`, `scripts/install-block.mjs`, the
    `meowland` script's `add` command and their tests.
  - The registry links in `llms.txt` and the agent guide.
- **Replaced:**
  - The block sources move to `packages/meowtail/blocks/`.
  - A typed `packages/meowtail/blocks/catalog.ts` lists each block's name, title, description,
    category, preview height, host contract, files and package dependencies. The docs build,
    `llms.txt` and the checks read it.
  - A shared file is listed by path on every block that imports it. There is no dependency graph
    between blocks.
- **Unchanged:** the component manifest (`/components-manifest.json`), which agents use to look
  up props and parts.

If a supported add command is built later, it brings its own format and its own consumer. Until
then the site shows no install command.

## Phases

1. **Viewer and names.**
   - Build the category pages, the toolbar, the Preview/Code viewer and `/view/<name>/`.
   - Rename the existing blocks and add previews for the three that have none.
   - Replace the registry with the block catalog (see [No registry](#no-registry)), and add the
     build and browser checks.
2. **Fold the examples.** Turn App Shell, Settings Workflow and Inbox Triage into blocks, move the
   theme and blog examples to their guides, and remove `/examples/`.
3. **New blocks.** Add `dashboard-01`, `table-01`, `login-01`, `login-02`, `sidebar-03`,
   `chat-02` and `status-01`, each with its own commit, a screenshot review at three widths and a
   walkthrough entry.

## Decisions

- **Numbered names:** accepted. Titles and descriptions carry the meaning for readers and agents.
- **Registry:** removed (see [No registry](#no-registry)).
- **Old URLs:** `/blocks/<old-name>/`, `/registry/*` and `/examples/*` are removed without
  redirects, the same rule the component renames followed.
