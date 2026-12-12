# Meowland documentation

The documentation site for the Meowland packages. It is a private workspace app, not an npm package.
It builds a static site into `dist/` for local preview and for the existing Vercel `meowland` project
at [meowland.dev](https://meowland.dev).

## What it is made of

Two engines and one app.

- **Meowpress** owns the build pipeline: it reads the content, renders the MDX package pages, stages
  the assets, writes the theme stylesheet and publishes `llms.txt`, `llms-full.txt`,
  `agents.md` and each page's Markdown copy. This app supplies the pages, their Markdown and the
  agent guide through the `pages` provider and `agentGuide`, and the MDX components through
  `mdxComponents`.
- **Meowbook** owns the story manifest and the live canvas. The site embeds the canvas in an iframe,
  so every example runs in its own document, with its own runtime and its own theme root.
- **This app** owns the information architecture: the page map, prose, reading layout, theme
  selection and component-page generator. Use public Meowtail components for shared UI; those
  components and the selected theme own their appearance. Docs styles handle layout and static
  behavior, not adaptations for individual themes.

## Commands

```sh
bun run build     # build the site into dist/
bun run dev       # build, then serve dist/ on http://127.0.0.1:13004
bun run check     # type-check the stories Meowbook discovers
bun run test      # the app's unit tests
```

The site is a static directory. Any static server can serve it; `bun run dev` is only a convenience.

## Vercel deployment

Keep the Vercel project's Root Directory at the repository root. The root `vercel.json` selects a
static build, installs the checked-in Bun lockfile, builds the workspace packages before this app,
and serves `apps/docs/dist`. The build order is the same as the local check:

```sh
bun install --frozen-lockfile
bun run build
bun run --filter @meowland/docs build
```

Each docs route has its own `index.html`, so the deployment needs no single-page-app rewrite. The
existing `meowland.dev` project domain points at the production deployment; npm package releases
follow their separate manual workflow.

## The files

| File                      | What it owns                                                                            |
| ------------------------- | --------------------------------------------------------------------------------------- |
| `build.ts`                | The build order: discover the stories, generate the site, then build the galleries.     |
| `blocks.ts`               | The block catalog joined to its stories and sources; the build checks live here.        |
| `block-pages.tsx`         | The Blocks index and category pages, the viewer, `/view/<name>/` and Markdown copies.   |
| `block-styles.ts`         | The documentation layout for the Blocks pages, the viewer and the themes guide.         |
| `themes-page.tsx`         | The Themes guide: one block previewed in every theme.                                   |
| `catalog.ts`              | The story manifest and the component registry become the component reference.           |
| `code.ts`                 | The source of a story, sliced out of the story file at build time.                      |
| `families.ts`             | The Meowtail component families, read from its catalog, and the reading form of a name. |
| `favicon.ts`              | The site icon, written at the root of the output directory.                             |
| `icons.ts`                | The wayfinding icons: one per entry page, package and component group.                  |
| `parts.tsx`               | The blocks a page is made of: the preview, the code sample, the API table.              |
| `document.tsx`            | The page document: the head, the sidebar and the footer.                                |
| `pages.tsx`               | The page builders: the home page, the package pages, the component pages.               |
| `theme.ts`                | The site theme: the standard theme, the site layout and the Meow values.                |
| `site.config.ts`          | The Meowpress configuration, including the pages provider.                              |
| `markdown.ts`             | Each page's Markdown copy for agents: import, install, props table and example code.    |
| `agent-guide.ts`          | What `llms.txt` tells an agent first: the install channel, JSX, setup and styling.      |
| `serve.ts`                | The loopback static server.                                                             |
| `content/posts/packages/` | The hand-written MDX page of each package.                                              |

## The output

```
dist/
  index.html                     the home page
  packages/<pkg>/index.html      the package pages
  components/<kebab>/index.html  the component pages
  components-manifest.json       the component API and keyboard reference
  blocks/index.html              the Blocks index: the featured blocks
  blocks/<category>/index.html   one category: each block in its viewer
  view/<name>/index.html         one block alone at page size, not a site page
  guides/themes/index.html       the Themes guide
  playground/                     the Meowbook playground and its live canvas
  playground/slides/                the presentation playground
  llms.txt  agents.md   the agent-facing indexes
  llms-full.txt                  every page's Markdown in one file
  index.md  components.md        the Markdown copy of each page, next to its route:
  components/<kebab>.md          /components/button/ is also /components/button.md
```

The Markdown copies are for agents. A component's copy carries what its page shows minus the live
preview: the install command, the import line, the registration, the props table, the DOM parts
and the code of every example. A category's Markdown copy (`/blocks/<category>.md`) carries every block in it: the host
contract, the package dependencies, the file list and each file's source, under a `## <name>`
heading so `/blocks/<category>.md#<name>` addresses one block. The [Meowland skill](../../skills/meowland/SKILL.md) and `llms.txt`
point agents at them.

The build also publishes `/components-manifest.json` for component lookup. Component HTML, Markdown, and the
manifest use the same keyboard rows from the owning component declarations.

## The boundaries

- The site is a consumer of the library it documents. Its chrome is meowtail's own components,
  and its theme is `defineMeowtailTheme` with the site's own tokens and styles rather than a
  second palette.
- The app never edits a story or a component. A story that changes changes the site with it. The
  stories follow Meowtail's [story metadata rules](../../packages/meowtail/AGENTS.md#story-metadata),
  so the playground groups them the way this site does.
- The package pages are the app's own MDX; the component pages are generated. When both would cover
  the same ground, the generated page wins.
- The [Meowtail component catalog](../../packages/meowtail/COMPONENTS.md) owns the maintained
  component list, its grouping and planned additions. This app generates the current reference from
  stories and component metadata, and reads the catalog's family tables for the sidebar and index
  groups, their order and which members are parts; it never infers a part from a name and does not
  maintain another planning inventory. A documented page the families do not list goes under
  the catalog category its own stories name (region layout under "Pages and layout"), otherwise
  under "Icons and theme".
- Blocks come from one typed catalog, `packages/meowtail/blocks/catalog.ts`: name, title,
  description, category, preview height, host contract and files. Each block has exactly one story,
  `block-<name>`, which the viewer's frames and `/view/<name>/` draw. The build fails for a block
  without a story or a category, a listed file that does not exist, a `block-*` story the catalog
  does not list and a featured block that is missing. The site installs nothing: a reader copies the
  files into an app. Old `/blocks/<name>/`, `/registry/*` and `/examples/*` routes do not exist.
- Stories with no `component` get no page of their own. Blocks, the Themes guide and the Meowpress
  package guide show the ones worth reading; the playground keeps all of them and links each to its
  page.
- Vercel deploys this static site from the repository configuration. The GitHub build-and-lint
  workflow does not publish it, and the npm release workflow remains separate.

## The look

The pages and the playground are one site. The playground is Meowbook's gallery dressed through its
`gallery` config in `build.ts`: it carries the Meowland mark and leads back to the home page, its
catalog rail, header and breadcrumb use the same sizes as the pages, and each story links to the
page that documents it. Each example on a component page links the other way, to the same story
in the playground. The component and presentation playgrounds link to each other.

The appearance menu is shared across the site by default. The pages, their live previews and the
playground read the same `localStorage` keys, so a theme or scheme picked on a page is the one the
playground opens with, and the reverse. The chosen theme paints the playground's own chrome as well
as its stories; the chrome keeps the system faces, since only the stories load Journal's web fonts.

Pages, the sidebar and the playground (through Meowbook's `componentLabel`) show names in their reading form: `CardAction` is "Card Action", while the
import line and the agent indexes keep the export name. A part the catalog lists, such as Card
Action, sits one step in under its family. An example is named by the topic before its story
title's "·". The filter and the site search ignore spaces and case, and the filter also matches the
catalog's task terms, so "CardAction" and "radio group" both find their page.

Each component group folds. Every group starts open; a group the reader folds stays folded from
page to page, except the one holding the current page. A filter query shows its matches
in folded groups too, and without the script every group stays open.

Each place keeps one icon wherever it appears. The entry pages and packages lead their sidebar
rows and home-page tiles with it; each component group carries its icon in its sidebar and index
heading, and its rows hang on a guide line that marks the current page in the accent.

The theme supplies the same surfaces, hairlines and type scale to every page. The site adds only
the layout a reference needs — the reading column, the code panel and the API table — and every
one of them uses the shared tokens.

### Block previews

Use the optional `theme` on a catalog block to choose its initial preview theme. Omit it to follow the
site. A suite can set its own shared default. The preview selector changes only that block or suite,
including views opened later. Choose **Follow site** to resume live changes. The reader's color scheme
still applies. Opening a preview in a new tab passes the choice in `?theme=`, without writing the
site's preferences.

**Fit** uses the available width. From 768 px it aims for the block’s `fitWidth` (1120 px by default).
Use the smallest width that shows the intended panes at a comfortable reading size. The agent
transcript uses 960 px for two reading columns. The viewer scales down to 80% before reducing
the layout width. Below 768 px the preview uses
the actual available width. Desktop 100%, tablet, phone, manual resizing and full screen use unscaled
layouts. The tablet and phone sizes are capped by the available space. Resize the existing frame to
keep selections and drafts. The toolbar shows the scale and its width control reports the layout width
on hover.

For a suite with internal navigation, declare the known hash links alongside its views in `blocks.ts`.
The viewer selects the matching screen and keeps previously opened frames mounted. The standalone
view opens the destination at its own address.

The catalog filter's search field is meowtail's
`SearchInput`, and the page matches the catalog entries with it. The matching runs in the page
itself, so the site stays a static directory.
