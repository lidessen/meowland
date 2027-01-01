# Meowtail UI Foundations acceptance

The [UI Foundations plan](../designs/2026-12-01-meowtail-ui-foundations.md) was
implemented on top of `dba4c1e`. The acceptance inputs are pinned to
`2c28695f1bf0462837d75ed35b7560fd0c4d4fb8`.

## Decisions in the implementation

- MeowJSX reads component and part metadata from the rendered function.
  Meowtail replacement is explicit, and MeowCSS owns theme scopes and
  boundaries. The public Meowtail names, slot identities, consumers, and tools
  moved together in `dd497c3` and `53dc0d6`.
- MeowJSX Signals own UI state. Meowtail uses the UI SDK behavior references
  when implementing its native popup, listbox, roving focus, shortcut,
  scrolling, and announcement engines. The compatibility-context experiment
  and the text-matching helper remain documented selection decisions. Current
  filters have no matched-text rendering consumer that needs the helper.
  [Core validation](2026-11-27-upstream-core-validation.md)
- Popover defaults to an anchored, non-modal surface. Opting into automatic
  presentation switches to a focus-trapping sheet at 480px in the available
  container. Dialog uses the browser's native modal behavior by default.
- Parts expose native semantics, their own layout responsibilities, style
  states, and render bindings. Styled components compose those parts. The
  gallery and registry take Blocks from the same source, with the scenario
  supplying host data, actions, and layout choices. The static audit currently
  inspects 389 component and part entries with zero findings under its rules.
  [Component contract](../../packages/meowtail/CONTRACT.md)
  · [Generated matrix](../../packages/meowtail/CONTRACT-STATUS.md)
- The layer spike validated `theme, base, meowtail, utilities` across static
  CSS, runtime delivery, and Shadow DOM. Default delivery remains unlayered
  while the host CSS rule protects the scoped theme. The probe and its limits
  are recorded separately. [Cascade and scope evidence](2026-12-01-meowtail-cascade-scope-spike.md)
- The bridge offers actions declared by mounted owners and rechecks the
  action after host authorization. The same change path handles browser,
  controller, and authorized agent requests. [Agent and native dialog evidence](2026-12-01-meowtail-native-dialog-and-agent.md)

The [family integration record](2026-12-01-meowtail-family-integration.md)
covers the per-family calls, ownership, and browser regressions.

## Verification

- `bun run check` passed formatting, lint, public and workspace types, and
  1,290 Bun tests. The docs build produced 197 site pages. Per-entry gzip
  budgets passed, including the 9,431-byte standalone Button import. The
  language sweep matched the two approved Meowslides fixtures.
- Chromium passed the full set of 415 Meowtail browser scenarios. WebKit passed
  50 targeted scenarios. The Assistant and TaskWorkbench
  check equal-width embedded and narrow-window layouts in both supported
  densities. Browser assertions cover reflow, the scroll owners, focus return,
  retention of drafts and the first visible message, and 390px overflow.
- The Showcase gallery checked all samples at 390px and reported zero
  items with notes. Separate Chromium suites passed 3 MeowJSX, 19 Meowbook,
  20 Meowpress, and 2 Showcase scenarios. The MeowJSX and Meowbook runs used
  `f0e60c2`; the last implementation commit changed only Block source, stories,
  and their regression checks.

## Clean Blocks consumer

A detached checkout built the site and packed MeowJSX, MeowCSS, and Meowtail
with `npm pack --ignore-scripts`. A separate project installed the tarballs
with Bun offline. Installed package directories were checked for workspace
symlinks. The fixture used strict TypeScript and checked dependency declarations
with the `ESNext.Disposable` library definitions needed by Shiki.

The fixture downloaded `/registry/install.mjs` from the built site served on
loopback, then installed Task Workbench, Form Card, Docs Shell, Workbench Shell,
Console Shell, List and Detail, Agent Chat, and Run Detail. The file paths and
bytes, including `console-parts` and `navigation-data`, matched the served
registry. The installed sources compiled together, and the consumer bundle
imported the installed packages' public entries.

Chromium and WebKit verified Task Workbench selection and focus return,
required-field validation and native Form Card submission, Agent Chat resize
and send, and Run Detail output and native progress. Chromium also verified
that the built catalog opens the same Task Workbench scene in a 390px embedded
region inside a wide viewport and in the full gallery. Its narrow preview
opened a record and returned focus to the record's trigger. There were no
preview resource failures.

| Tarball                       | SHA-256                                                            |
| ----------------------------- | ------------------------------------------------------------------ |
| `meowjsx-0.3.0-alpha.4.tgz`   | `fc801747ec2e40a2f6b36c4d55d026d4295aed095b9324f7566f56f78f4c212e` |
| `meowcss-0.3.0-alpha.4.tgz`   | `67cc020c533074dc60df88f8223bf8858e7cf981c9c0e267f03d4e31ea6f35b1` |
| `meowtail-0.4.0-alpha.12.tgz` | `c148d0364b2fad0e56d9a07d30e8a17d06ea6a566a16c3f0715868aa5be9deeb` |

- Static registry SHA-256 `7a42a94b88aed04cebd0d95f3bae564e5150da42d88d074b7437a2e1749a8f0c`
- Installer SHA-256 `c9d7b8947f3a87d96b231c5302f656915b1fe70e250bee5b630bbe873c11295d`

Physical phone keyboards and actual screen-reader announcements remain
unverified. This receipt records local tarballs and loopback delivery.
Published-package acceptance belongs to the separate release workflow.
