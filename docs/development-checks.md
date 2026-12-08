# Development checks

After building, run `bun scripts/size-budget.ts` to check the gzip budgets for every public
Meowtail entry and for two small consumers: `Button` alone, and `Button` with the core theme from
`defineMeowtailTheme()` mounted. Each target is bundled with code splitting. `initial` is what loads with the import;
`lazy` is what loads only behind a dynamic `import()`, such as syntax grammars and the diagram
renderer. Run it with `--measure` to print the sizes without enforcing the limits in
`packages/meowtail/size-budget.json`. The budget file holds the limits; take current sizes from a
`--measure` run rather than from this page.

The build compacts the CSS inside every `css` template of the emitted JavaScript (comments,
indentation and spaces beside `{`, `}`, `;` and `,`), so source comments in style files cost
nothing in the browser.

Status: current; commands follow the root `package.json`. Checks and fixes are separate: a failing check returns non-zero and does not automatically change source, update golden files, or publish packages.

## Installation and versions

Use Bun 1.4.4; on first run or in CI, run `bun install --frozen-lockfile` first. Root dev dependencies pin Oxlint 1.88.0, Oxfmt 0.73.0, and TypeScript 7.0.2 exactly, and the resolution result is stored in the single `bun.lock`.

On a first check, run `bun run build` before `bun run check`. Cross-package public exports point at dist, and the existing typecheck and unit tests actually consume those entry points; after source or export changes, rebuild and do not let an old dist stand in for the current source. `check` itself never generates artifacts implicitly.

On 2026-10-16, versions were cross-checked against the official npm registry metadata for [Oxlint](https://registry.npmjs.org/oxlint/1.88.0) and [Oxfmt](https://registry.npmjs.org/oxfmt/0.73.0). Upstream declares Node `^20.19.0 || >=22.12.0`; this repository's scripts explicitly run the JS launcher with Bun and then call its platform native binding, without relying on Node on PATH. Compatibility is determined by this version's actual run results.

## Local commands and scope

| Command                     | Scope and purpose                                                                                                                                                                                                                 |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bun run lint`              | Oxlint correctness rules and default plugins covering source, unit tests, browser specs, examples, scripts, and TS config; warnings also fail                                                                                     |
| `bun run lint:fix`          | Plain `--fix` for the same rules; suggestions and dangerous fixes are not enabled, and the diff still needs review after changes                                                                                                  |
| `bun run format:check`      | Oxfmt checks supported source, docs, and config; does not write files                                                                                                                                                             |
| `bun run format`            | Oxfmt writes formatting; for local tasks prefer passing the exact paths changed this time, to avoid overwriting other authors' WIP                                                                                                |
| `bun run typecheck`         | Production entry points, JSX and CSS platform environments, public-type cases, Meowtail tests, stories, prototypes and Blocks, root scripts, examples, and the Showcase and docs apps                                             |
| `bun run test`              | JSX/CSS/UI/Slides unit tests, Slides MDX/build tool tests, Book's Bun/unit tests and lifecycle, Press unit tests, and root project script unit tests; `.spec.ts(x)` browser scenarios use Playwright separately                   |
| `bun run test:presentation` | Standalone browser contract for presentation components, including cross-slide signals, Reveal, activity permission, media, and cleanup; uses a dedicated local server and does not mix in the Meowbook component showcase config |
| `bun run check`             | Runs format:check → lint → typecheck → test in order; stops at the first failing step                                                                                                                                             |
| `bun run build`             | Builds ESM and declarations plus necessary resources for the six packages; cleans and updates each package's dist; does not publish                                                                                               |
| `bun run pack`              | Packs the current dist into local tarballs; does not build automatically and does not imply installed-state or browser acceptance                                                                                                 |

Checks exclude `node_modules`, `dist`, `artifacts`, Playwright reports, test results, and Book-generated directories. The formatter additionally skips Bun-generated lockfiles and the preserved-as-is `packages/meowtail/THIRD_PARTY_NOTICES.md`; packages or test directories are not ignored wholesale just because historical source has warnings. The exact boundaries are in `.oxlintrc.json` and `.oxfmtrc.json`.

Oxlint `no-restricted-imports` rejects `react`, `react-dom`, `react/jsx-runtime`, and `react/jsx-dev-runtime`. Components and JSX compile against `meowjsx`. The rule does not judge class names or inline styles; those conventions are the Meowtail [component model](../packages/meowtail/AGENTS.md#component-model-meowjsx-is-not-react) and [styling](../packages/meowtail/AGENTS.md#styling-meowcss-is-not-ordinary-css) sections.

Two JSON type/behavior test files set a `_`-prefix parameter placeholder convention for `no-unused-vars` so callback prop type inference is retained; other files keep Oxlint's default rule options, and unused imports still error. Signal reads in reactive effects have subscription semantics and cannot be deleted as ordinary no-op expressions.

`packages/meowtail/tests/browser/blocks/block-stories.spec.ts` opens every catalog block story at 390, 768 and 1280 pixels and fails on horizontal overflow or a console error; it runs with the Meowtail browser suite. The docs build separately fails for a block without a story or category, a missing file or a stray `block-*` story.

Real DOM attribute regressions for the Web renderer use `bun node_modules/@playwright/test/cli.js test --config packages/meowjsx/playwright.config.ts`. Build the current public exports first; the specs actually build plain IIFE, strict IIFE, and ESM and verify SVG readonly-attribute fallback, reactive updates, and HTML controls plus cleanup; DOM-free unit tests do not substitute for this.

Platform environment types cannot be merged: JSX core and CSS core do not load DOM/Bun types, Web and UI use the DOM, and Book's Bun/Playwright entries keep the host types they need. `bun scripts/build.ts --check --package <name>` checks only that package's production build config and does not include the root typecheck's additional environments and public-type cases.

See the [authoring example](../examples/presentation/README.md) for building and previewing the MDX authoring entry, and the [image-loading work](../examples/image-loading/README.md) for the complete custom explanation and asset acceptance. The presentation runtime contract `bun run test:presentation` uses a dedicated port; Meowbook presentation component tests use `bun node_modules/@playwright/test/cli.js test --config packages/meowslides/playwright.config.ts`, and MDX authoring browser tests use `bun node_modules/@playwright/test/cli.js test --config packages/meowslides/tests/browser/authoring/playwright.config.ts`; record their results separately.

The English Welcome courseware's classroom state and browser acceptance are described in the [courseware README](../examples/sunshine-welcome/README.md). Root typecheck includes the authoring components, the image-loading work, and both courseware projects; each work's browser specs still run independently under their own config. The official Web artifact and the component-contract browser tests are accepted separately; font/image ready, static images versus actual playback, and offline cold start are also recorded separately, with no item standing in for another.

Protecting pandas is another standalone courseware; its entry and build/browser checks are described in the [pandas courseware README](../examples/protecting-pandas/README.md). Root typecheck also covers its work project; its browser config uses the dedicated port `13034` and user previews use `13014`, without reusing or overwriting Sunshine's work and server.

## CI and release validation

`.github/workflows/checks.yml` is the development check workflow; it runs on main pushes, pull requests, or manual triggers with read-only repository permission. The `checks` job runs frozen install → build → docs build → `bun run check` (format, lint, typecheck, unit tests). The `plan` job runs `scripts/browser-suites.ts`, which owns the browser suite list: a pull request runs the suites its changed files reach through the workspace dependency graph (a change under a workspace's `tests/` stays with that workspace, Markdown selects nothing, and a file outside every workspace selects everything), while a push to main or a manual run runs them all. The `browser` job then runs one matrix entry per Playwright config for MeowJSX, Meowtail (the largest, split into four entries: its tests and its `@story-matrix` slices each as two `--shard`s), Meowbook, the three Meowslides suites, the showcase board and the three example works (each work is built first because its server serves the build output), each after its own package build, with `PLAYWRIGHT_CHANNEL=chromium` so the bundled Chromium replaces the system Chrome default; failed entries upload their `test-results` for 7 days. The workflow does not pack, tag, publish to npm, or deploy.

`.github/workflows/npm-release.yml` is the standalone manual release entry explicitly authorized by the user; regular pushes/PRs do not trigger it. The prepare job runs the checks and the tarball consumption acceptance for the exact SHA; the publish job then obtains OIDC permission and publishes the selected packages, pointing each selected package's `dev` alias at its published version. See the [release contract](releasing.md) for details; passing local config does not mean the workflow, npm trust, or Billing is actually available.

Run `bun run check` when a full local development check is needed. UI/interaction changes still require actually opening the affected scenarios; changes to public exports, resources, or packaging require a separate build → pack → install-and-consume in an independent directory. An old tarball's success belongs to the source at that time and does not automatically become this version's release acceptance because later formatting or engineering config changed.

## Fixes and evidence

First distinguish real defects, type expression, and tool-environment differences, then choose the smallest fix. Do not hide current problems by globally disabling valid rules, deleting failing assertions, loosening props, or using `skipLibCheck`. Necessary exceptions are limited to exact rules and scope, with the reason stated.

Check results should state the input version, actual command, and exit status. Format, lint, types, unit tests, browser observations, installed-state consumption, and official release are reported separately. When check scripts or CI themselves change, plant format, lint, type, or assertion errors in an isolated copy and verify the corresponding command returns non-zero; negative cases are not left in product source, and no production branch or persistent state is added for them.

Official behavior references: [Oxlint config](https://oxc.rs/docs/guide/usage/linter/config), [Oxlint CLI](https://oxc.rs/docs/guide/usage/linter/cli), [Oxfmt config](https://oxc.rs/docs/guide/usage/formatter/config).
