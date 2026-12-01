# Meowtail v2 acceptance after the handoff

This record covers `dcd0af5..51bf06c`. The [review follow-up](2026-12-01-meowtail-contract-v2-review-followup.md)
records the earlier implementation and its checks.

## Component and catalog changes

- Button and Input are Stable. The other entries are 140 Beta and 313 Experimental. The v2
  audit checked 455 components and parts and reported zero findings under its static rules.
  [Contract status](../../packages/meowtail/CONTRACT-STATUS.md)
- Input uses fixed single-line text modes. Textarea uses `defaultValue` and `readOnly` while
  retaining native multiline editing, form reset and controller actions. Badge displays numeric
  counts or host-formatted count strings. Label, work status and progress uses moved to the
  corresponding parts and components. [Changelog](../../packages/meowtail/CHANGELOG.md)
- All 168 component reference pages link to a gallery scenario. Markdown and HTML share the same
  nine reference sections. The gallery matrix covers seven themes, light and dark appearances,
  and 390px and 1100px widths.

## Verification at `51bf06c`

- `bun run build` and `bun run check` passed. The latter covers format, lint, workspace and public
  types, and 1,332 Bun tests. The docs build produced 197 pages. All 11 gzip checks passed,
  including 9,419 bytes for a Button-only import. The language sweep found only the two approved
  Meowslides fixtures.
- Chromium and WebKit passed the targeted Badge, contrast and Blocks checks, 15 tests per
  engine. Both passed the targeted Textarea and Field checks, 8 tests per engine. The full
  Meowtail suite passed all 498 tests in Chromium. WebKit passed 494 of 498, with four failures
  in `skeleton.spec.ts`.
- The exact local tarballs installed offline into a separate application. Runtime imports under
  Node and Bun, shared module identity, and strict TypeScript for both Bundler and NodeNext
  passed. The built site's registry installed eight Blocks and their shared source dependency.
  The installed files matched the served bytes and compiled through public exports.
- In Chromium and WebKit, the installed Task Workbench opened and closed details and restored
  focus. Form Card enforced its required field, then submitted. The installed bridge refused a
  write denied by the app's authorization hook and submitted an authorized write through the
  mounted Input and Button.

| Local tarball                 | SHA-256                                                            |
| ----------------------------- | ------------------------------------------------------------------ |
| `meowjsx-0.3.0-alpha.4.tgz`   | `bc677c16b8bf3716703199d77a7dfdd6fe11cb2a7126cbdc96174c5fd40a20a0` |
| `meowcss-0.3.0-alpha.4.tgz`   | `eca431a9418e985060a48273389f7438de9d716aa7637c14ff1217c11376b667` |
| `meowtail-0.4.0-alpha.12.tgz` | `e9a92c3ceec8edf5390a33c452da240f1966e7c2aa3a6a7e50f9efa75f623f65` |

## Open acceptance items

- WebKit leaves original Skeleton text visible in inert content. A reduced fixture reproduced
  the difference between the same highlight on active and inert text. Starting the range
  inside selectable text before the region restored paint in the fixture. A region at the
  start of the document had no such anchor, and the wider range changed pixels at the edge
  of excluded text. WebKit also tracks the Custom Highlight paint failure on text with
  selection disabled.
  [WebKit issue 278455](https://bugs.webkit.org/show_bug.cgi?id=278455)
- The isolated bridge check uses Task Workbench and Form Card. The Workcells console at
  `eff3072` still mounts `createMeowUI` and has no `meowtail/agent` import in its Web source.
  The coordinator query returned `needs_reconciliation` with no worker output. The host's
  scripted task and permission check remains unknown.
- Physical phone keyboards and screen-reader announcements remain unknown. npm publication
  and public package acceptance belong to the separate release workflow.
  [Release procedure](../releasing.md)
