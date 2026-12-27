# Development checks

After building, run `bun scripts/size-budget.ts` to check the gzip budgets for every public
Meowtail entry, two minimal consumers (`consumer:Button` and `consumer:Button+core theme`), and
eight type-checked, runtime-tested consumer fixture files under
`packages/meowtail/tests/fixtures/size-budget/`:

- `consumer:form-groups` (`form-groups.tsx`): the same settings form page as `consumer:form`,
  assembled with `layoutStyleGroup`, `cardStyleGroup`, and `formStyleGroup` only.
- `consumer:dashboard-groups` (`dashboard-groups.tsx`): the same product dashboard page as
  `consumer:dashboard`, assembled with `buttonStyleGroup`, `cardStyleGroup`,
  `pageShellStyleGroup`, `statusStyleGroup`, and `dataDisplayStyleGroup` only.
- `consumer:form` (`form.tsx`): settings form with `Card`, `Form`, `Fieldset`, `Field`, `Input`,
  `Select`, `Textarea`, `Checkbox`, `Switch`, and `FormActions`.
- `consumer:dashboard` (`dashboard.tsx`): product dashboard with `PageFrame`, `PageHeader`, `Grid`,
  `Stat`, `Chart`, `Status`, and `Table`.
- `consumer:agent-session` (`agent-session.tsx`): agent session with `ChatFrame`, `ChatHeader`,
  `ChatStatus`, `AssistantView`, and `chatStyles` (syntax grammars load lazily).
- `consumer:desktop` (`desktop.tsx`): desktop shell with `WindowTitleBar`, `SidebarProvider`,
  `Sidebar`, `Command`/`CommandTrigger`, `SearchInput`, `Menu`, `AppBar`, `Drawer`, `PageFrame`,
  and `ToastRegion`.
- `consumer:json-full` (`json-full.ts`): the full `meowtail/json` catalog (`AssistantView`,
  `Button`, `Input`, and `Stack`) mounted through the shared JSON filter panel.
- `consumer:json-controls` (`json-controls.ts`): the controls-only catalog (`Button`, `Input`,
  and `Stack`) mounted through the same shared JSON filter panel.

Each fixture imports through public package exports, mounts and tears down the theme and Web
lifecycle, and is verified by unit tests: the six earlier fixtures by
`packages/meowtail/tests/unit/size-budget-consumers.test.ts` and the two JSON fixtures by
`packages/meowtail/tests/unit/json-controls.test.ts`. The two JSON fixtures share the same
`defineMeowtailTheme({ families: [chatStyles] })` theme so their measured difference isolates the
catalog and bundle difference rather than the theme. See `packages/meowtail/JSON.md` for the two
catalogs and their finite component sets. The six full-theme fixtures use `defineMeowtailTheme`;
the two group fixtures use `assembleMeowtailTheme` for the static groups their fixed page renders
and are verified to match their full-theme counterparts. This is a static known-page boundary: the group budgets cover only those exact form
and dashboard pages and group lists, not arbitrary pages or group combinations. Each target is
bundled with code splitting. `initial` is what loads with the import; `lazy` is what loads only
behind a dynamic `import()`, such as syntax grammars and the diagram renderer. Run it with
`--measure` to print the sizes without enforcing the limits in `packages/meowtail/size-budget.json`,
or pass `--attribute` (with optional `--entry <name>` and `--top <n>`) to inspect minified,
un-gzipped per-module attribution. The budget file holds the limits; take current sizes from a
`--measure` run rather than from this page. The four full-theme consumer budgets were baselined on
commit `af7459d9` with Bun 1.5.0 (~2% margin on `initial`; `consumer:agent-session` shares the
existing `lazy` limit with `meowtail/chat`). The two static group fixtures keep the same ~2%
initial margin with `lazy: 0`. `consumer:json-full` reuses the `183000` lazy budget shared with
`meowtail/chat` and `meowtail/json`; `consumer:json-controls` has no lazy chunk and keeps
`lazy: 0`.

At commit `49781d86` under Bun 1.5.0, the measured `initial` sizes were ~166121, 140472, and
69206 bytes for `meowtail`, `meowtail/components`, and `meowtail/theme`, respectively. Those
three `initial` budgets were set with ~2% headroom rounded up to the nearest 500 bytes (169500,
143500, and 71000), not as automatic budget expansion; future growth involving noticeable
unnecessary dependencies should prioritize structural optimization first.

At commit `f89bb920` under Bun 1.5.0, `consumer:Button+core theme` measured 59067 gzip bytes
for `initial` after changes to Checkbox theme graphics and states. The same rule adds 2%
headroom and rounds up to the nearest 500 bytes (`59067 × 1.02 = 60248.34`, rounded up to `60500`).

At commit `221be21e` under Bun 1.5.0, `consumer:form-groups` measured 58629 gzip bytes for
`initial` after Select multi-word key handling and the popup/overlay scroll position fix, with no
new external dependencies. The same rule adds 2% headroom and rounds up to the nearest 500 bytes
(`58629 × 1.02 = 59801.58`, rounded up to `60000`).

An isolated build of `5a3dd77b` with Bun 1.5.0 measured `initial` gzip sizes of about
168828, 143143, and 48669 bytes for `meowtail`, `meowtail/components`, and
`consumer:dashboard-groups`. At `60a1effd`, those three `initial` gzip sizes were about 169772,
143905, and 48958 bytes, increasing by 944, 762, and 289 bytes. All three include code to reuse
fresh `derived` values on first subscription and track external Signals. The first two also include
code to retain `Terminal` lines and ANSI spans during streaming. No new dependencies were added.
Applying 2% headroom and rounding up to the nearest 500 bytes sets the updated `initial`
budgets to 173500, 147000, and 50000 bytes.

With Bun 1.5.0, sharing the streaming paragraph logic across Reasoning and Markdown increased
`consumer:json-full` initial gzip size from 147219 bytes at `31d455a7` to 147467 at `d3c5cfcb`.
Only this entry exceeded its limit. Adding 2% and rounding up to 500 bytes gives 150500.

With Bun 1.5.0, `consumer:Button+core theme` grew from 60298 initial gzip bytes at `c04c8ef8`
to 60774 at `6433ed91`. Its renderer now skips sibling scans for stable keys, limits moves to
the changed range and handles synchronous list updates during cleanup. Only this consumer
exceeded its limit. Adding 2% and rounding up to 500 bytes gives 62000.

### Size budget scopes and summary

A normal check run ends with a summary that counts passed and over-budget entries separately for
package targets (all public entries and assets whose names do not start with `consumer:`) and
consumer targets (entries whose names start with `consumer:`). There are currently 11 package
targets and 10 consumer targets (2 minimal consumers and 8 fixture targets). For example, with
placeholder counts:

```text
summary:
  package: <passed> passed, <over-budget> over budget
  consumer: <passed> passed, <over-budget> over budget
```

The numbers above are placeholders for whatever the current run reports, not a recorded result.

Pass `--scope package` or `--scope consumer` (or `--scope=package` / `--scope=consumer`) to check
only one group for diagnostics. The summary then prints only the selected group, rather than
reporting the unchecked group as zero. A missing or invalid `--scope` value, an empty selection,
and an `--entry` that belongs to the other scope are rejected. `--measure`, `--attribute`,
`--entry` and `--top` keep their existing filtering and output formats, and the budget file still
has to list exactly every configured target regardless of scope.

The build compacts the CSS inside every `css` template of the emitted JavaScript (comments,
indentation and spaces beside `{`, `}`, `;` and `,`), so source comments in style files cost
nothing in the browser.

Status: current; commands follow the root `package.json`. Checks and fixes are separate: a failing check returns non-zero and does not automatically change source, update golden files, or publish packages.

## Installation and versions

Use Bun 1.5.0; on first run or in CI, run `bun install --frozen-lockfile` first. Root dev dependencies pin Oxlint 1.88.0, Oxfmt 0.73.0, and TypeScript 7.0.2 exactly, and the resolution result is stored in the single `bun.lock`.

On a first check, run `bun run build` before `bun run check`. Cross-package public exports point at dist, and the existing typecheck and unit tests actually consume those entry points; after source or export changes, rebuild and do not let an old dist stand in for the current source. `check` itself never generates artifacts implicitly.

On 2026-10-16, versions were cross-checked against the official npm registry metadata for [Oxlint](https://registry.npmjs.org/oxlint/1.88.0) and [Oxfmt](https://registry.npmjs.org/oxfmt/0.73.0). Upstream declares Node `^20.19.0 || >=22.12.0`; this repository's scripts explicitly run the JS launcher with Bun and then call its platform native binding, without relying on Node on PATH. Compatibility is determined by this version's actual run results.

Oxfmt `0.73.0` runs its external-services worker pool via `tinypool@2.2.0` with `runtime: "child_process"` by default. In unpatched `tinypool@2.2.0`, `ProcessWorker.terminate()` calls `this.process.kill()` without guarding `this.isTerminating` or `ThreadPool`'s teardown state; if `ChildProcess.prototype.kill` synchronously emits `"error"` (for example `EPERM` in Node.js, or any thrown `kill` error in Bun 1.5), `ThreadPool`'s `worker.on("error")` handler re-enters `_removeWorker()` → `WorkerInfo.destroy()` → `ProcessWorker.terminate()` recursively until `RangeError: Maximum call stack size exceeded` and can re-spawn workers during shutdown. The root `package.json` applies the one-line `patches/oxfmt@0.73.0.patch` via `patchedDependencies` to switch `dist/cli.js` from `runtime: "child_process"` to `runtime: "worker_threads"` (matching upstream `oxfmt@0.77.0+`, PR #28787), avoiding `ProcessWorker` across `format:check`, `format`, `scripts/tailwind-theme.ts`, and direct CLI calls without upgrading `oxfmt` away from the pinned `0.73.0` formatting baseline. The patch can be removed when a future deliberate `oxfmt` upgrade to `0.77.0+` passes full-repo formatting verification.

## Local commands and scope

| Command                     | Scope and purpose                                                                                                                                                                                                                                                |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bun run lint`              | Oxlint correctness rules and default plugins covering source, unit tests, browser specs, examples, scripts, and TS config; warnings also fail                                                                                                                    |
| `bun run lint:fix`          | Plain `--fix` for the same rules; suggestions and dangerous fixes are not enabled, and the diff still needs review after changes                                                                                                                                 |
| `bun run format:check`      | Oxfmt checks supported source, docs, and config; does not write files                                                                                                                                                                                            |
| `bun run format`            | Oxfmt writes formatting; for local tasks prefer passing the exact paths changed this time, to avoid overwriting other authors' WIP                                                                                                                               |
| `bun run typecheck`         | Production entry points, JSX and CSS platform environments, public-type cases, Meowtail and Meowbook tests, stories, prototypes and Blocks, root scripts, examples, and the Showcase and docs apps; uses native `bun check` on Bun 1.5.0+ and `tsc` on older Bun |
| `bun run typecheck:tsc`     | Same scope with TypeScript 7 `tsc` forced; the authoritative fallback and defense retained for release and older Bun                                                                                                                                             |
| `bun run typecheck:bun`     | Same scope with native `bun check` forced; refuses Bun older than 1.5.0                                                                                                                                                                                          |
| `bun run test`              | JSX/CSS/UI/Slides unit tests, Slides MDX/build tool tests, Book's Bun/unit tests and lifecycle, Press unit tests, and root project script unit tests; `.spec.ts(x)` browser scenarios use Playwright separately                                                  |
| `bun run test:presentation` | Standalone browser contract for presentation components, including cross-slide signals, Reveal, activity permission, media, and cleanup; uses a dedicated local server and does not mix in the Meowbook component showcase config                                |
| `bun run check`             | Runs format:check → lint → typecheck → test in order; stops at the first failing step                                                                                                                                                                            |
| `bun run build`             | Builds ESM and declarations plus necessary resources for the six packages; cleans and updates each package's dist; does not publish                                                                                                                              |
| `bun run pack`              | Packs the current dist into local tarballs; does not build automatically and does not imply installed-state or browser acceptance                                                                                                                                |

Checks exclude `node_modules`, `dist`, `artifacts`, Playwright reports, test results, and Book-generated directories. The formatter additionally skips Bun-generated lockfiles and the preserved-as-is `packages/meowtail/THIRD_PARTY_NOTICES.md`; packages or test directories are not ignored wholesale just because historical source has warnings. The exact boundaries are in `.oxlintrc.json` and `.oxfmtrc.json`.

Oxlint `no-restricted-imports` rejects `react`, `react-dom`, `react/jsx-runtime`, and `react/jsx-dev-runtime`. Components and JSX compile against `meowjsx`. The rule does not judge class names or inline styles; those conventions are the Meowtail [component model](../packages/meowtail/AGENTS.md#component-model-meowjsx-is-not-react) and [styling](../packages/meowtail/AGENTS.md#styling-meowcss-is-not-ordinary-css) sections.

Two JSON type/behavior test files set a `_`-prefix parameter placeholder convention for `no-unused-vars` so callback prop type inference is retained; other files keep Oxlint's default rule options, and unused imports still error. Signal reads in reactive effects have subscription semantics and cannot be deleted as ordinary no-op expressions.

`packages/meowtail/tests/browser/blocks/block-stories.spec.ts` opens every catalog block story at 390, 768 and 1280 pixels and fails on horizontal overflow or a console error; it runs with the Meowtail browser suite. The docs build separately fails for a block without a story or category, a missing file or a stray `block-*` story.

Real DOM attribute regressions for the Web renderer use `bun node_modules/@playwright/test/cli.js test --config packages/meowjsx/playwright.config.ts`. Build the current public exports first; the specs actually build plain IIFE, strict IIFE, and ESM and verify SVG readonly-attribute fallback, reactive updates, and HTML controls plus cleanup; DOM-free unit tests do not substitute for this.

Platform environment types cannot be merged: JSX core and CSS core do not load DOM/Bun types, Web and UI use the DOM, and Book's Bun/Playwright entries keep the host types they need. `bun scripts/build.ts --check --package <name>` checks only that package's production build config and does not include the root typecheck's additional environments and public-type cases.

See the [authoring example](../examples/presentation/README.md) for building and previewing the MDX authoring entry, and the [image-loading work](../examples/image-loading/README.md) for the complete custom explanation and asset acceptance. The presentation runtime contract `bun run test:presentation` uses a dedicated port; Meowbook presentation component tests use `bun node_modules/@playwright/test/cli.js test --config packages/meowslides/playwright.config.ts`, and MDX authoring browser tests use `bun node_modules/@playwright/test/cli.js test --config packages/meowslides/tests/browser/authoring/playwright.config.ts`; record their results separately.

The English Welcome courseware's classroom state and browser acceptance are described in the [courseware README](../examples/sunshine-welcome/README.md). Root typecheck includes the authoring components, the image-loading work, and both courseware projects; each work's browser specs still run independently under their own config. The official Web artifact and the component-contract browser tests are accepted separately; font/image ready, static images versus actual playback, and offline cold start are also recorded separately, with no item standing in for another.

Protecting pandas is another standalone courseware; its entry and build/browser checks are described in the [pandas courseware README](../examples/protecting-pandas/README.md). Root typecheck also covers its work project; its browser config uses the dedicated port `13034` and user previews use `13014`, without reusing or overwriting Sunshine's work and server.

## Binding performance

`bun run check` tests the same change at 8 and 128 rows. In `binding-performance.test.ts`,
mounting N rows takes N evaluations. A batch changing one row costs one evaluation, one attribute
write and one text write. An unchanged result costs no writes. Unmount stops further work.

In `terminal.test.tsx`, appending one entry must leave the earlier Terminal lines, Reasoning
paragraphs and Markdown blocks in place and untouched. Editing a plain last line in Terminal costs
one text write and at most one sibling lookup. Comparing the prefix still depends on its length.
The Reasoning and Markdown tests edit the last of 8 or 128 single-line paragraphs that start
with a letter. They require one write and no sibling lookups. Adding blocks triggers a full parse.
Measure update time with `bun run build` and `bun run scripts/benchmark-bindings.ts`
with Playwright Chromium installed.

The benchmark alternates equal-length values on the last row of a direct binding, or in the last
line or paragraph of an uncapped Terminal, an active Reasoning component, or a streaming Markdown
component. Terminal and Reasoning use 1,001 updates per batch. Markdown uses 101 to keep slower
baselines practical. Each case verifies that all row or paragraph elements keep
their DOM identity, that the first and last entries have the expected content, and that existing
text nodes stay in place except for Markdown's rewritten last paragraph.

At 8 and 128 rows, `keyed-array-edit` and `keyed-array-edit-all-new-objects` alternate between two
prebuilt arrays with the same keys in the same order. Only the middle label changes. The first
case shares every unchanged row object across both arrays. The second uses distinct objects for
every row. The timed operation assigns the array in a batch and includes reconciliation and the
derived text update. Both cases verify the identity of every row element and text node, and check
the first, middle and last labels after warmup and measurement.

The benchmark times synchronous updates through the DOM write, excluding setup, verification and
teardown. After five warmup batches, it reports the median and p95 of 25 batch averages in
microseconds per update. Compare runs on the same machine under similar load. Elapsed time is
diagnostic only. Layout, paint and frame rate require a separate browser profile.

## CI and release validation

`.github/workflows/checks.yml` is the development check workflow; it runs on main pushes, pull requests, or manual triggers with read-only repository permission. The `checks` job runs frozen install → build → docs build → `bun run check` (format, lint, typecheck, unit tests). The `plan` job runs `scripts/browser-suites.ts`, which owns the browser suite list: a pull request runs the suites its changed files reach through the workspace dependency graph (a change under a workspace's `tests/` stays with that workspace, Markdown selects nothing, and a file outside every workspace selects everything), while a push to main or a manual run runs them all. The `browser` job then runs one matrix entry per Playwright config for MeowJSX, Meowtail (the largest, split into four entries: its tests and its `@story-matrix` slices each as two `--shard`s), Meowbook, the three Meowslides suites, the showcase board and the three example works (each work is built first because its server serves the build output), each after its own package build, with `PLAYWRIGHT_CHANNEL=chromium` so the bundled Chromium replaces the system Chrome default; failed entries upload their `test-results` for 7 days. The workflow does not pack, tag, publish to npm, or deploy.

`.github/workflows/npm-release.yml` is the standalone manual release entry explicitly authorized by the user; regular pushes/PRs do not trigger it. The prepare job runs the checks and the tarball consumption acceptance for the exact SHA; the publish job then obtains OIDC permission and publishes the selected packages, pointing each selected package's `dev` alias at its published version. See the [release contract](releasing.md) for details; passing local config does not mean the workflow, npm trust, or Billing is actually available.

Run `bun run check` when a full local development check is needed. UI/interaction changes still require actually opening the affected scenarios; changes to public exports, resources, or packaging require a separate build → pack → install-and-consume in an independent directory. An old tarball's success belongs to the source at that time and does not automatically become this version's release acceptance because later formatting or engineering config changed.

## Fixes and evidence

First distinguish real defects, type expression, and tool-environment differences, then choose the smallest fix. Do not hide current problems by globally disabling valid rules, deleting failing assertions, loosening props, or using `skipLibCheck`. Necessary exceptions are limited to exact rules and scope, with the reason stated.

Check results should state the input version, actual command, and exit status. Format, lint, types, unit tests, browser observations, installed-state consumption, and official release are reported separately. When check scripts or CI themselves change, plant format, lint, type, or assertion errors in an isolated copy and verify the corresponding command returns non-zero; negative cases are not left in product source, and no production branch or persistent state is added for them.

## Bun 1.5 check and build evaluation

Measured on macOS arm64 (Darwin 27.2.0) with Bun 1.5.0 (`9749a871a`), TypeScript 7.0.2, and a warm filesystem cache; no persistent incremental cache was enabled for either checker. On the baseline `e7ca7cce`, `bun run build` took 1.18 s and `bun run typecheck` passed. `bun run check` passed format, lint and typecheck, then failed two Meowpress output snapshots because Bun 1.5's CSS minifier changed the generated stylesheet content hash (`chunk-rb8ft3vb.css` to `chunk-qahr20qa.css`); the same snapshot test passes under Bun 1.4.2, so this is a Bun-version baseline difference rather than a source regression. No asynchronous assertion required an `await` change. `scripts/size-budget.ts` reported `consumer:Button+core theme` at 58909 / 58800 gzip bytes under Bun 1.5.0, while the same build measured 58714 / 58800 under Bun 1.4.2, another Bun-version bundler difference. The Showcase and docs scripts call `packages/meowbook/dist/src/cli.js` directly because a fresh `bun install --frozen-lockfile` before the first build did not create the `node_modules/.bin/meowbook` link under Bun 1.5.0 until a later install.

Native `bun check` was compared with the current `tsc` command on every type-checking entry: `bun node_modules/typescript/bin/tsc -p <config>` (with `--noEmit` for `tsconfig.build.json`) and `bun check --no-script -p <config>`. Each value is the median wall time of five interleaved runs after one warmup run. All commands exited 0 with zero diagnostics.

| Config / command                                 | tsc ms | Bun check ms | Speedup |
| ------------------------------------------------ | -----: | -----------: | ------: |
| `tsconfig.scripts.json`                          |   65.6 |         36.0 |   1.82× |
| `packages/meowjsx/tsconfig.core.json`            |   31.6 |         14.0 |   2.26× |
| `packages/meowjsx/tsconfig.renderer.json`        |   26.4 |         12.6 |   2.10× |
| `packages/meowjsx/tsconfig.web.json`             |   65.3 |         20.6 |   3.17× |
| `packages/meowjsx/tsconfig.web-automatic.json`   |   68.0 |         21.6 |   3.15× |
| `packages/meowjsx/tsconfig.json`                 |   46.4 |         19.4 |   2.40× |
| `packages/meowcss/tsconfig.core.json`            |   22.6 |         11.6 |   1.95× |
| `packages/meowcss/tsconfig.types.json`           |   25.0 |         11.4 |   2.18× |
| `packages/meowtail/tsconfig.json`                |  343.9 |         87.6 |   3.93× |
| `packages/meowtail/tsconfig.types.json`          |  221.9 |         59.4 |   3.74× |
| `packages/meowtail/tsconfig.build.json`          |  254.6 |         48.7 |   5.23× |
| `packages/meowslides/tsconfig.json`              |   91.3 |         40.2 |   2.27× |
| `packages/meowslides/tsconfig.types.json`        |  119.1 |         45.0 |   2.64× |
| `packages/meowslides/tsconfig.build.json`        |   70.6 |         35.1 |   2.01× |
| `packages/meowbook/tsconfig.json`                |  123.2 |         38.9 |   3.17× |
| `packages/meowbook/tsconfig.build.json`          |  102.0 |         36.9 |   2.77× |
| `packages/meowpress/tsconfig.json`               |   88.2 |         46.1 |   1.91× |
| `packages/meowpress/tsconfig.build.json`         |   80.9 |         37.5 |   2.16× |
| `packages/meowjsx/tsconfig.build.json`           |   81.9 |         28.8 |   2.84× |
| `packages/meowcss/tsconfig.build.json`           |   43.8 |         17.6 |   2.49× |
| `examples/browser/tsconfig.json`                 |  121.2 |         43.1 |   2.81× |
| `examples/presentation/tsconfig.json`            |   42.2 |         18.9 |   2.24× |
| `examples/image-loading/tsconfig.json`           |   55.9 |         32.9 |   1.70× |
| `examples/sunshine-welcome/tsconfig.json`        |   51.3 |         29.8 |   1.72× |
| `examples/protecting-pandas/tsconfig.json`       |   54.8 |         29.8 |   1.84× |
| `examples/image-loading/tests/tsconfig.json`     |   46.1 |         21.5 |   2.14× |
| `examples/sunshine-welcome/tests/tsconfig.json`  |   87.1 |         29.9 |   2.91× |
| `examples/protecting-pandas/tests/tsconfig.json` |   67.1 |         20.4 |   3.30× |
| `apps/showcase/tsconfig.json`                    |   46.1 |         24.1 |   1.91× |
| `apps/docs/tsconfig.json`                        |   87.8 |         43.9 |   2.00× |
| `bun run typecheck:tsc` / `bun run typecheck`    | 2531.9 |        923.9 |   2.74× |

The last row compares the full 22-config root `typecheck` command at that baseline with five interleaved runs under the same conditions; root typecheck now covers 23 configs after adding `packages/meowbook/tsconfig.json` for Meowbook tests. Diagnostic parity was checked on all 30 configurations with planted errors in an isolated copy: TS2304, TS2307, TS2322, TS2339, TS2584, TS2578, TS2741, TS2874, TS7006, TS1039 (including `skipLibCheck: false` and `true`), and TS2882 under `noUncheckedSideEffectImports` produced identical normalized file/line/column/code/text lines and matching non-zero exit codes. `scripts/typecheck.ts` therefore selects native `bun check` on Bun 1.5.0+ (including CI), keeps `tsc` on older Bun, and keeps `bun run typecheck:tsc` as the explicit fallback; production builds still use `tsc` for emission and declaration checking.

`bun build --dts` and `bun build --library` were also compared on representative packages via real artifacts and three-run medians; the current `scripts/build.ts --package <name>` path stays:

| Package  |                           Current build |                           Bun `--dts` |                         Bun `--library` | Decision reason                                                                                                                                                                                                                           |
| -------- | --------------------------------------: | ------------------------------------: | --------------------------------------: | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| meowcss  |    54.7 ms (14 JS, 14 `.d.ts`, 53.5 KB) |            22.6 ms (4 JS, 14 `.d.ts`) |                                 66.0 ms | `--dts --no-bundle` emits only entry JS with extensionless imports to missing internal modules; `--dts` adds a bundled `index.js` and `.aot.ts`; layout and exports differ                                                                |
| meowjsx  |            106.3 ms (34 JS, 34 `.d.ts`) |           31.7 ms (11 JS, 31 `.d.ts`) |                                158.0 ms | `--dts` omits internal JS modules and 3 declarations and keeps extensionless imports; `--library` generates wrong export keys (`./src` instead of `.`) and a consumer typecheck fails with TS2307 for `meowjsx` and `meowjsx/signal`      |
| meowtail | 443.8 ms (391 JS, 391 `.d.ts`, 2.11 MB) | 1541.5 ms (1 bundled JS, 245 `.d.ts`) | 1086.3 ms (10 JS, 389 `.d.ts`, 4.15 MB) | `--dts` drops subpath files and emits no per-module JS; `--library` duplicates internal modules across five bundles (`createMeowtail`, `readPopupAnchor`), drops the `./components-manifest.json` export, and flattens the package layout |

The current tsconfig emits no sourcemaps, so neither migration preserves or adds one; Bun `--library` also warns about type errors in its generated `.aot.ts` on clean sources. Because neither Bun output preserves the per-module `dist/src` layout, extension-complete ESM specifiers, CSS template compaction, copied resources, or the public export map, no Bun bundler migration is adopted.

Official behavior references: [Oxlint config](https://oxc.rs/docs/guide/usage/linter/config), [Oxlint CLI](https://oxc.rs/docs/guide/usage/linter/cli), [Oxfmt config](https://oxfmt.dev/docs/guide/usage/formatter/config), [Bun check](https://bun.com/docs/runtime/check).
