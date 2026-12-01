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

## Text control and API reference follow-up

At `89cae9d`, Input and Textarea emit presence attributes for required and explicitly invalid
fields, including a Field error that appears later in static markup. Native validity and
reset still work in Chromium and WebKit. The generated API pages and machine manifest read
the component's binding objects, including the shared text control bindings. Both browsers
displayed the Button and Input tables at 390px and 1280px. The docs build produced 197 pages and
`bun run check` passed 1,334 tests.

The offline install and mounted Blocks checks also passed at `89cae9d`. The MeowJSX and MeowCSS
tarballs kept the hashes above. The Meowtail tarball SHA-256 is
`032149e8d998a82e8188c84033b3478a20c3a55be60695b10fade5b1dc325453`. The complete browser
suite results above still belong to `51bf06c`.

### NativeSelect

The current Web renderer applies a select's value after synchronous options mount. In static
HTML, however, a NativeSelect with `value="review"` emits that value on the `select` element.
With JavaScript disabled, both browser engines submit the sibling `draft` option that appears
first. Both engines can also lose a controlled selection when a Signal replaces the options.

The migration design uses a `NativeSelectOption` part with a fixed string value. This part
can emit native `selected` markup and still compose inside an `optgroup`. The select owns value
changes, while its options retain their initial `defaultSelected` state for native reset.
An explicit empty selection in a single-row control requires an identified, disabled placeholder.
Identifying that node separately preserves a genuine option with an empty string value.
The controlled selection must recover when its option arrives, and user and controller requests
must reject disabled options. The migration and browser acceptance remain open.
[NativeSelect source](../../packages/meowtail/src/components/native-select.tsx)

### NativeSelect acceptance at `7247670`

The migration adds `NativeSelectOption` and moves the gallery, Form Card, Credential Source,
settings and Assistant callers to the new selection API. Chromium and WebKit submitted the
chosen option before page scripts ran. After mounting, both restored a controlled selection
when its options arrived or were replaced, kept the prior selection after a veto, rejected a
controller request for a disabled option, and restored the uncontrolled multi-selection on
form reset. The installed bridge reported the agent origin through the same change path.

The targeted Meowtail suites passed 13 tests per engine. Both engines also exercised the
select story in seven themes, two appearances and two viewport widths, and ran the settings,
Credential Source and Assistant callers. The Meowbook fixture suite passed 19 tests in Chromium.
`bun run check` passed 1,334 tests. The docs build produced 197 pages, all 11 size checks passed,
and the static audit found zero findings in 456 entries.

The four prerelease candidates and workspace lockfile set the peer baselines for the v2
packages. A temporary cache fetched the missing public dependencies, then a fresh consumer
installed the same tarballs offline. The package checks covered shared module identity,
public imports, strict Bundler and NodeNext declarations, and the installed Meowbook CLI.
It also installed eight Blocks through the built registry and verified Form Card's changing
options, no-script NativeSelect form data and Agent Bridge authorization in both browsers.
The tested source commit was `72476707dc2b06dc7e3c0e32543ccfbb392cfffb`.

| Local tarball                 | SHA-256                                                            |
| ----------------------------- | ------------------------------------------------------------------ |
| `meowjsx-0.3.0-alpha.5.tgz`   | `bb0642e06cc6a6db777ab5c9a8233854eb30fc6a69d92f5ece03a3e7b98d711b` |
| `meowcss-0.3.0-alpha.5.tgz`   | `2a73a3df3d4f44bd71fab00f20272bc4fb033073d3e43a273457adf9f2de4102` |
| `meowtail-0.4.0-alpha.13.tgz` | `fc819ecdeb21d5fbe02b93ab24e6fd6fd67f8526dd0d76a1ffb245f88f47fc7e` |
| `meowbook-0.3.0-alpha.2.tgz`  | `283d23c56b8272ae6109687f04be5cd05a9f549d3e97aac3f2bb1c4bed2dafac` |

## Skeleton and Workcells follow-up

The WebKit paint probe used clipped, rotated text with an inline exclusion. A thick
decoration painted over excluded text. A wide text stroke preserved the excluded pixels
but left visible glyph outlines. A separate probe using `-webkit-text-security` changed line
breaks and moved the excluded text. The four browser failures remain open.

The Workcells coordinator accepted an isolated loopback task-host run at Workcells
`eff3072`, using the candidate packages above. Its acceptance criteria require zero tasks
after a denied bridge submission and exactly one synthetic draft after an approved
submission. The four-minute wait timed out. The coordinator marked the run stalled, with
the underlying action still running and no delivery receipt. The actual task-host result
remains unknown.

## TokenField acceptance at `5f1636f`

The independent review chose selected string values and separate item metadata. The host
can update labels and validity independently of selection. Each paste proposes one selection,
so a controlled owner can apply the full batch later. The agent's `add` action resolves text
through the same path as Enter. Focus repair runs when the removed token still held focus.

Chromium and WebKit passed four TokenField tests per engine. They exercised the Meowbook
story and a mounted fixture for composition events, right-to-left navigation, deferred and
canceled edits, required validity, external form association, read-only and disabled states,
reset and agent change details. Static HTML submitted repeated selected values, and an empty
required field blocked submission with unresolved draft text.

`bun run check` passed 1,334 tests, the docs build generated 197 pages, the contract audit
reported zero findings, and all 11 gzip budgets passed. The four local candidates installed
offline for strict Bundler and NodeNext type checks, public imports, shared module identity
and the Meowbook CLI. A browser fixture built with that installed Meowtail passed the veto,
agent resolution and controlled form data checks in Chromium and WebKit.

| Local tarball                 | SHA-256                                                            |
| ----------------------------- | ------------------------------------------------------------------ |
| `meowjsx-0.3.0-alpha.5.tgz`   | `e953c54346f2420fc69ab81266ca730cac55979d85fae49c84eb315e48cbace8` |
| `meowcss-0.3.0-alpha.5.tgz`   | `5c4c903e229c33e03953a8de5fbfbf6ee71ca4731de1e87fbd4cc8e6ae549748` |
| `meowtail-0.4.0-alpha.13.tgz` | `5e02f7543f09833f9b0fcb0c3f7517300c45a3ce25e0f2b374c09473d63e7d4a` |
| `meowbook-0.3.0-alpha.2.tgz`  | `5b4292734d2422e6adab7e92c859d08ff559e17c033c187ff67df3fdd338c06f` |
