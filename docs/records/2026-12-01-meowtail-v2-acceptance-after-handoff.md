# Meowtail v2 acceptance after the handoff

This record covers `dcd0af5..7be48c2`. Its sections were appended in order, so a later section can
supersede an earlier one; the current status below summarizes them. The
[review follow-up](2026-12-01-meowtail-contract-v2-review-followup.md) records the earlier
implementation and its checks.

## Current status at `7be48c2`

- **Checks.** `bun run build` and `bun run check` pass, with 1,408 Bun tests; the typecheck covers
  the Meowtail tests. The standard Meowtail browser project passed 516 of 516 in Chromium and 512
  of 516 in WebKit at `91e232a`.
- **Tiers.** Button and Input are Stable; 140 entries are Beta and 314 Experimental.
- **Release.** npm has `meowtail@0.4.0-alpha.13` with `meowjsx` and `meowcss` `0.3.0-alpha.5`
  under the `alpha` and `dev` tags; `latest` is still `0.1.0`.
- **Workcells.** Its Web console uses the published packages through `createMeowtail` and
  `createMeowtailTheme` (Workcells `7241f9a`). It does not mount the agent bridge yet.

Open items:

- The four WebKit Skeleton pixel failures remain. They trace to WebKit's Custom Highlight paint
  on inert or nonselectable text ([WebKit issue 278455](https://bugs.webkit.org/show_bug.cgi?id=278455)).
  A WebKit patch is drafted but not built or verified.
- Workcells does not mount `meowtail/agent`, so an agent cannot yet operate the Workcells console
  through declared actions.
- Orca with Chromium on Linux was verified. VoiceOver, NVDA, physical phone keyboards, and
  automatic announcement of a dialog's title and description remain unverified.
- Promoting more components to Stable is not the current priority. The current focus is the
  component architecture and component design: the contract, shared engines and parts.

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

## Open acceptance items at `51bf06c`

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

## Editable suggestion popup acceptance at `058a1b9`

The independent review separated the owner's open state from suggestion visibility in
Autocomplete and Combobox. A host can accept a close after the list disappears. Until the host
accepts the close, the active suggestion stays in place while the list is visible. A completed
session reports the accepted close reason and input source. Its result also settles on abort or
unmount. Autocomplete normalizes free text before controller proposals and native form submission.

Controlled-close regressions cover synchronous and deferred updates, a canceled proposal,
abort and unmount. `bun run check` passed 1,340 tests. The docs build produced 197 pages,
the contract audit found zero findings in 456 entries, and all 11 gzip budgets passed.
The complete Meowtail browser suite passed 502 tests in Chromium. WebKit passed 498 of 502,
with the same four Skeleton paint failures recorded earlier.

Four exact local tarballs installed offline at this source SHA. The Meowtail tarball SHA-256 is
`6b5f2cd0de40a6c5b3230c11cf1b170fc69bceb72c9807b71baaec98033376f4`. The three peer tarball
hashes match those tested at `5f1636f`. Chromium and WebKit both ran the fixture using
installed public exports. For both components, Escape requested a close, the suggestion
surface disappeared, and the pending result resolved with `escape-key` and `keyboard` when
the host closed the session. The same clean consumer installed eight Registry Blocks plus
their shared source dependency and typechecked their public imports. Both browsers passed
Task Workbench focus restoration, Form Card submission, static and changing NativeSelect
values, and the mounted bridge's permission checks.

A separate mounted probe at `058a1b9` reproduced lost close details in Popover, Select and
Dialog. When the owner accepted Escape in a synchronous Signal batch, each controller
reported `imperative` and `programmatic`. The Dialog probe also lost the explicit return
value. Independent review identified close settlement as the shared mechanism. Dialog and
Popover need to carry each accepted proposal's return value with its session. The overlay
itself still owns its anchor, focus, modality, presence and native controls.

The host did not expose an iOS device tool or `adb`, and the local USB inventory reported
no matching phone or tablet. Physical keyboard and screen-reader acceptance remains unknown.

## Shared popup controller acceptance at `3baecc2`

Autocomplete, Combobox, Dialog, Popover and Select now share controller settlement. The
owner's actual close resolves the session. The result retains the accepted cause and input
source, and Dialog and Popover retain the accepted proposal's return value. Tests cover
controlled batches, deferred and canceled closes, a replaced session and abort handling.
The Dialog story batches owner updates when a native form submits.

`bun run check` passed 1,345 tests. Chromium and WebKit passed 50 targeted cases each. The
docs build produced 197 pages, and all 11 gzip budgets passed. Four exact local candidates
installed offline. The Meowtail SHA-256 is
`776d7ac915119c34a31707cb9f708d058b0aa5a9c2d8a1edca0e1d5b9922097a`. The peer tarballs match
`058a1b9`. In both browsers, the installed public exports preserved `form-submit` and `saved`
through a native Dialog form and `escape-key` and `keyboard` through Popover and Select.

The earlier Workcells action eventually delivered a terminal runner response. The runner
reported a hard timeout, termination by `SIGTERM` and zero bytes on both output streams.
The coordinator received that response. The handler produced no task-host fixture receipt,
so the Workcells acceptance remains unknown.

## Search input and text control acceptance at `408e216`

SearchInput uses the same cancelable value path as Input and Textarea. Meowbook, Task
Workbench and List and Detail now receive query values through that path. The shared
control keeps composition text visible while the host updates a controlled value, proposes
the completed edit once, and restores the selection after a veto. It checks the current
form owner at reset time, including after the external form is replaced.

`bun run check` passed 1,345 tests. Chromium and WebKit passed 13 targeted cases each,
including composition, cancellation, Field associations, native reset and disabled
fieldset behavior. The Meowbook browser suite passed 19 cases in Chromium. The docs build
produced 197 pages, the contract audit found zero findings in 456 entries, and all 11 gzip
budgets passed.

Four exact local candidates installed offline. Chromium and WebKit verified composition,
agent writes, external reset and the built docs sidebar. The same consumer installed eight
Registry Blocks and their shared source dependency. The mounted Task Workbench and List and
Detail both passed the controlled search callback check in both browsers.

| Local tarball                 | SHA-256                                                            |
| ----------------------------- | ------------------------------------------------------------------ |
| `meowtail-0.4.0-alpha.13.tgz` | `2a3f7d091b2b9df5d9af4318b01397b8bcece04243cee104b09bf1b6871c53fd` |
| `meowbook-0.3.0-alpha.2.tgz`  | `922b4a8ab472e257113b381fad9b84bb59340bbd3e93c1f167a2e63d42de7739` |

The MeowJSX and MeowCSS tarball hashes match those tested at `5f1636f`.

The WebKit Skeleton probe found that per-element highlight rules with a selectable prefix
still left inert text unpainted in a rotated, clipped block. A separate MeowJSX renderer
probe temporarily wrapped the text of a keyed row. Removing that row left the wrapper in
the surviving list. Both approaches remain unfit for the current layout and cleanup contract.
[WebKit issue 278455](https://bugs.webkit.org/show_bug.cgi?id=278455)

The alternate Workcells runner was killed after reaching a 2 MiB stdout limit. Workcells
reported the runner's terminal response with incomplete output. The coordinator's delivery
file was empty, and no fixture receipt was confirmed. The isolated task-host result remains
unknown.

## Isolated Workcells task-host acceptance at `408e216`

The coordinator handed startup and shutdown to a worker. The task plugin and foreground
HTTP host ran under a fresh Workcells configuration. The verifier used Chromium
`153.0.8010.12` and bundled `ApiClient` from Workcells `eff3072` with the exact Meowland
candidate packages. Preflight and independent verification matched ten artifact digests.

The mounted agent bridge set the title through Input with source `agent`. The host's first
authorization decision denied Button activation. The browser sent zero task creation requests
and the real Workcells task list stayed empty. The second decision approved activation.
`ApiClient.createTask` sent one `POST /api/v1/tasks`, which returned HTTP 200 with outcome
`applied`. The task list and detail both returned the same synthetic task in `draft` status.
The worker stopped the HTTP host and daemon. The verifier confirmed both processes had exited
and the isolated control socket was removed.

The Workcells binary reported `0.1.0-dev` with SHA-256
`f13f3db919401d180a9496a05b98629692e282597ddd8ce778606997abbb60ca`. Coordinator run
`e4216669-a682-4043-a776-fd45e796ac24` delivered the fixture receipt. This closes the scripted
Workcells task and permission check for the isolated host. Workcells `eff3072` still uses
the v1 component API in its production console.

## NumberInput acceptance at `33d2606`

The browser calculates stepped proposals on a detached native number input with the same
limits, step and default-value base. A refused arrow step, controller write or agent write
leaves the original draft intact, including a lone minus sign. An accepted write settles the
draft to the committed value. NumberInput listens for reset in its mounted root and finds its
current form owner when reset is dispatched. A late Field error also marks the static native
input with `aria-invalid` and `data-invalid`.

The Chromium baseline lost the unfinished draft and kept `8` in the controller after the
Shadow DOM form had reset the input to `2`. Chromium and WebKit each passed all six numeric
control cases after the change. `bun run check` passed 1,346 tests. The docs build produced
197 pages, the contract audit found zero violations across 456 entries, and all 11 gzip budgets
passed. The language sweep found only the two approved Meowslides fixtures.

Four exact local tarballs installed offline in a separate consumer. Both engines repeated the
refused-write and Shadow DOM reset cases using public package exports. The Meowtail tarball
SHA-256 is `c95be71ffa61fb6edbddb488e0d5c240bfa3621aa79824fe24ba8a42c2626efc`. The MeowJSX,
MeowCSS and Meowbook hashes match those tested at `408e216`.

The full browser runs for this candidate were interrupted by a macOS WindowServer crash
while both engines were active. The last Chromium output recorded 446 passes. The last
WebKit output recorded 399 passes, four known Skeleton failures, and a Toast retry test
that observed two attempts after expecting one. The Toast fixture rejects its pending
action on a 100 ms timer. Each run had 506 planned tests and produced no terminal report.

## Decimal step acceptance at `1e80aee`

NumberInput and Slider calculate adjacent steps from the decimal representation of their
inputs. They round ties toward the higher in-range step, retain the largest safe integer
with a step of `1`, and keep a finite result when a floating-point step quotient would
overflow. The returned value still has JavaScript `number` precision. In a reduced probe,
both native range controls exposed `0` for a proposed value of `0.3` with limits of
`-Number.MAX_VALUE` and `Number.MAX_VALUE` and a step of `0.1`. That browser behavior
remains unresolved.

`bun run check` passed 1,355 tests. The docs build produced 197 pages, the contract audit
found zero violations across 456 entries, and all 11 gzip budgets passed. The language
sweep found only the two approved Meowslides fixtures. Four exact candidates installed
offline. The installed exports passed five NumberInput controller checks and four Slider
static markup checks under both Bun and Node using a simulated DOM. No browser suite was
run at this revision.

The Meowtail tarball SHA-256 is
`65c17c6c67e337847ed204b5589b7a953360d456b0c7ffcd5dc43a1265c78ac8`. The MeowJSX, MeowCSS
and Meowbook hashes match those tested at `408e216`.

## Menu roving focus acceptance at `8f45d8d`

Menu and ContextMenu use the shared vertical roving focus behavior. Each open menu uses
its own rows in DOM order. Initial focus, arrow navigation, Home, End and typeahead
share the same eligible set. Submenu open and close keys and native Tab order remain
with the menu. A challenger identified Shift-modified arrows and entry from a focused
menu surface as cases where the default shared behavior would otherwise change navigation.

Before the change, a fixture with a hidden first action focused that action on entry.
The corrected fixtures passed keyboard entry, live visibility, disabled and inert rows,
vertical navigation under RTL, and submenu focus return. They also confirmed that
Shift+F10 opens ContextMenu and focuses the first available action. The generated
manifest lists `createRovingFocus` for Menu.

The targeted simulated DOM and behavior checks passed 25 tests. `bun run check` passed
1,358 tests. The docs build produced 197 pages, the contract audit found zero violations
across 456 entries, and all 11 gzip budgets passed. The language sweep found only the
two approved Meowslides fixtures. Native browser focus and tab order at this revision
remain unverified.

## Menu controller and submenu state acceptance

At `c73e35f`, Menu and ContextMenu use the same controller session as Dialog, Popover,
Select, Autocomplete, and Combobox. Before the change, a keyboard close applied inside
the owner's Signal batch settled as `imperative` with source `programmatic`. Both menus
now retain `escape-key` and `keyboard` through the batch. Menu retains those details
through a deferred owner update as well. A pre-aborted request leaves the active session
and context-menu point in place. A refused open restores that point. Controller selection
also skips closed submenus when the same action value appears in separate branches.

At `d47bb1b`, menu tree coordination follows committed open state. A deferred submenu
open leaves its sibling in place, and a deferred parent close leaves its child open.
When a sibling vetoes a close, it receives one proposal from the committed transition.
All three regressions reproduced before the change and passed afterward.

The targeted Menu, ContextMenu and popup session suites passed 26 simulated DOM tests.
`bun run check` passed 1,366 tests. The docs build produced 197 pages, the contract audit
found zero violations across 456 entries, and all 11 gzip budgets passed. The language
sweep found only the two approved Meowslides fixtures. Native popup placement and focus
for these revisions remain unverified.

## Slider form acceptance at `00637ba`

The simulated Shadow DOM baseline returned `20` from the native range after reset and
`50` from its controller. A separate static fixture emitted `aria-invalid="true"` on the
range and omitted `data-invalid` when the Field error appeared after the control.

Slider and NumberInput share the reset listener. It receives document form events from
attachment, then switches to the mounted root after insertion. It reads the current form
owner and ignores canceled resets or resets superseded by a controller write. The static
validity bindings use the final Field state for both attributes. The fixtures verify the
two regressions, an immediate document reset, cancellation, and a later controller write.

The Slider, NumberInput and Field unit suites passed 41 tests. `bun run check` passed
1,369 tests. The docs build produced 197 pages, the contract audit found zero violations
across 456 entries, and all 11 gzip budgets passed. The language sweep found only the
two approved Meowslides fixtures. Native browser acceptance at this revision remains
unverified. The Shadow DOM reset fixture runs after the first mount microtask.

## Keyboard reference and manifest delivery

At `df0b7ea`, keyboard rows come from the owning declaration's JSDoc. The docs reader
resolves explicit delegation such as ContextMenu sharing MenuContent navigation. It keeps
the keyboard tags out of component summaries. Component HTML, Markdown, the generated
manifest and local CLI lookup use those rows. The build writes `/components-manifest.json`
alongside the existing `/registry/registry.json` for Blocks. The agent guide links to both.

The build produced 197 pages. The static component JSON matched the checked-in manifest
byte for byte. All 155 rows in 50 of the 163 manifest entries appeared in the corresponding
HTML and Markdown sections. Every entry with declared agent actions had keyboard rows.
The other 113 entries carry an empty keyboard array. Their docs use an explicit undocumented
state where no keyboard rows are present. The CLI found ContextMenu by `Shift+F10` and
returned its rows on `view`.

At `3fe0ebc`, `meowtail/components-manifest.json` became a versioned package export. The four
exact local candidates installed offline. Bun `1.4.2` and Node `26.12.0` imported the JSON,
and strict TypeScript resolved it under Bundler and NodeNext. The installed file matched
the checked-in bytes. Its SHA-256 is
`82ff077e3a07daf943fb0b5178580dab7372bc706a49ba7a8a9129f43f2b2061`. The
`meowtail-0.4.0-alpha.13.tgz` SHA-256 is
`54427a0bad013e7387ebaede965deb17ad4832c3c12eadebd3c9ae270543bc98`.

`bun run check` passed 1,370 tests. The 456-entry contract audit found zero violations.
All 12 gzip checks passed. The JSON resource was 33,729 bytes under a 40,000-byte budget.
The language sweep found only the two approved Meowslides fixtures. Browser rendering,
public site deployment and registry publication remain unverified for these revisions.

## Checkbox and Switch form acceptance at `7b84e4a`

The baseline static controls omitted `data-invalid` when the Field error followed the
input. In the simulated DOM, a shadow form reset left both toggle controllers at their
previous values, and a document form reset could overwrite a later controller write.

Checkbox and Switch use the same root-aware reset listener as Slider and NumberInput.
They retain task scheduling to reconcile checked and mixed state after native reset.
An accepted uncontrolled write after reset capture supersedes restoration of the default.
The listener still synchronizes the native input with the current state when a write
happens in a reset listener before the browser applies its default. The test models that
ordering explicitly because the simulator applies its default before dispatch.
[HTML Standard form reset](https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#resetting-a-form)

Independent review found that a second, canceled reset could discard an earlier accepted
one while the task was pending. At `57d8000`, both events retain their own cancellation
checks. The regression confirmed that the accepted reset still restores the controller.

The Toggle, NumberInput, Slider and Field suites passed 52 tests, including cancellation
and the mixed checkbox reset. `bun run check` passed 1,375 tests. The docs build produced
197 pages, the contract audit found zero violations across 456 entries, and all 12 gzip
checks passed. The language sweep found only the two approved Meowslides fixtures.
Native browser acceptance at this revision remains unverified.

## Radio and segmented form acceptance at `7d4c82c`

The baseline kept old controller values after a Shadow DOM reset and could overwrite
a later accepted selection. A controlled group without a change callback also reported
successful writes without asking an owner. The same tests now verify rejection without
a callback and agreement among the controllers, native radios, and submitted form data.

RadioGroup, SegmentedControl, Checkbox, and Switch use the native initial selection as
their reset default. Later controlled and local writes update the checked property and
leave the default intact. RadioGroup also exposes the final Field error on the static
fieldset. Its form reset logic recognizes the current fieldset or item form owner and
preserves a newer accepted local write.

An independent probe found that rendering into a detached container could leave the
form reset listener in the wrong tree. The shared listener now keeps the owner document
and listens separately in the mounted root when needed. The regression mounts first,
then inserts the container into its eventual document form and resets it. Initial shadow
mount and detached insertion into a document are covered by the simulated DOM fixtures.

The targeted form suites passed 64 tests and `bun run check` passed 1,380. The docs build
produced 197 pages, all 12 gzip checks passed, and the contract audit found zero violations
across 456 entries. The language sweep found only the two approved Meowslides fixtures.
Native browser acceptance at this revision remains unverified.

## Selection form acceptance at `14811cf`

After an external form was replaced, the simulated reset left NativeSelect's value Signal
at `review` and Select's popup open. Both components now use the shared listener to resolve
the current form at reset time. The fixtures verify the restored `draft` selection and
check that Select's validation control and named submission input agree with its controller.

An accepted local write in a reset listener or after `form.reset()` returns can supersede
the reset default. The fixtures cover both orders. NativeSelect compares controller and
agent requests with the current native selection, so a request can restore the previous
choice when the native control has already applied the reset. Native edit events still
compare with the last observed selection because those events follow the native edit.
Select keeps its existing cancelable close request on reset.

The targeted selection suites passed 23 tests and `bun run check` passed 1,382. The docs
build produced 197 pages after the package build finished. All 12 gzip checks passed, the
contract audit found zero violations across 456 entries, and the language sweep found only
the two approved fixtures. This run used a simulated DOM for the new regressions. Native
browser acceptance at this revision remains unverified.

## Isolated Linux browser acceptance at `3b531ed`

The Playwright 1.63.0 Noble arm64 image ran the committed source with Bun 1.4.2 and
dependencies from `bun.lock`. The container had no external network or GPU device, used
software rendering, and ran the browser engines sequentially with one Playwright worker.
The image digest was `sha256:eff16c30e6f3f4af0a03fa4b706120d5e9b0891c344a27d64559aff5900a4a27`.

The run covered Select, Popover, selection feedback, Skeleton, and Web observation.

| Engine   | Passed | Failed |
| -------- | -----: | -----: |
| Chromium |     35 |      0 |
| WebKit   |     31 |      4 |

Both engines passed the new form-owner cases and the existing selection suites. The
controlled NativeSelect restored its caller-owned value and submitted it through the
replacement form. The custom Select restored its default, closed its popup, and submitted
the restored value through its new form. Both cases failed in both engines when the three
implementation files were restored to their pre-fix revisions from `14811cf^`.

Linux WebKit focuses an external button on pointer click in the Popover scenario. The
test now checks the focus outcome of clicking that same button with the popup closed,
then requires the same outcome when the click dismisses the popup. That check passes in
both engines.

The remaining four failures reproduce the Skeleton paint defect. A small WebKit probe
painted the custom highlight with `inert` off. With `inert` on, explicit prefixed and
unprefixed `user-select`, including `all`, and `interactivity: auto` still left the
highlight unpainted. Focus remained outside the inert region in each of these probes.
The full browser matrix and native macOS Safari acceptance remain open.
[WebKit issue 278455](https://bugs.webkit.org/show_bug.cgi?id=278455)

## Skeleton text paint follow-up

In isolated Linux WebKit, the inert text remained unpainted with Range boundaries on the
text itself, its parent offsets, the enclosing element, or an existing comment marker.
An independent review identified a DOM change caused by inserting an inline wrapper for
the text. The probe confirmed that an excluded sibling span stopped matching
`:first-child` and changed from `rgb(180, 0, 0)` to `rgb(0, 0, 0)`. A renderer projection
would still leave the wrapper visible to CSS selectors and host DOM observers. The four
Skeleton failures remain open.

### Static highlight ranges in WebKit

An isolated Playwright 1.63.0 WebKit probe painted both `Range` and `StaticRange`
on selectable text. When a `StaticRange` painted before the scope became inert,
the paint survived the transition, the rotated and clipped line kept its geometry,
the excluded inline text kept its original pixels, and focus stayed outside the
inert scope. A live range lost its paint on the same transition.

Creating a new `StaticRange` inside an already-inert scope produced no paint.
Text appended after activation showed the same failure, although the previously
painted static range remained visible. `contenteditable` and the `spelling-error`
highlight type also produced no paint under inert. Static ranges likewise failed
on text with explicit `user-select: none` outside an inert scope.

WebKit resolves highlight endpoints through `VisibleSelection` and caches
resolved static positions. The result explains why warming a range works for
existing selectable content and leaves the dynamic and caller-owned inert cases
open. The controller still uses live ranges and preserves native inert throughout
loading. [WebKit endpoint resolution](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/dom/Document.cpp#L3658-L3716)

Synchronous geometry reads, ordinary hit testing, and `highlightsFromPoint` all
left the newly registered range unpainted when native inert was restored in the
same call. Waiting for a rendering update initialized the range. WebKit updates
highlight positions during its per-frame rendering work.
[WebKit rendering update](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/page/Page.cpp#L2478-L2504)

A separate prototype painted each line as a background layer on its text parent
and hid the original ink. It passed all five existing Skeleton lifecycle tests
in each engine, including late content. Two additional WebKit checks rejected
the prototype. Text extending past a narrow parent with `overflow: visible`
disappeared outside the parent's background box. An excluded inline span that
used `currentColor` for its fill froze at its original color while `color`
animated. An explicit animation of the span's text fill still worked. These
failures leave the general fallback open. All browser trials ran with one worker
at a time in a Linux container with software rendering.

## Suggestion form acceptance at `fddecd8`

The baseline kept the old controller value after resetting a replacement form and hid
the Combobox native select when the editable input was absent. Autocomplete now binds
reset to the visible input, and Combobox binds to the select that submits the confirmed
choice. The native select remains visible until the editable input mounts and returns
when that input unmounts.

In isolated Linux Chromium and WebKit, the temporary DOM fixture verified replacement
owners, default restoration, an accepted Autocomplete write after `form.reset()`, and
a Combobox draft typed in a reset listener. The Combobox retained that draft and rejected
submission of the earlier confirmed choice. The native fallback submitted its default
through the replacement form without an editable input. The maintained browser suites
passed six tests per engine. Reset overlapping an active IME composition remains open.

The targeted unit suites passed 33 tests and `bun run check` passed 1,385. The docs build
produced 197 pages. All 12 gzip checks passed, the static contract audit found zero
violations across 456 entries, and the language sweep found only the approved fixtures.

## Suggestion composition and reset acceptance at `0f43da5`

The baseline replayed a pre-reset composition when the late `compositionend` arrived and
overwrote newer composing text received during reset. The shared suggestion input code now
buffers native composing text. A composition ending while reset is pending waits for the
form's reset decision. Uncanceled reset discards older composition events, canceled reset
allows the pending commit, and an ordinary edit after either outcome still reaches the
component. The committed value and composing draft each keep their own update order.

Autocomplete restores the committed default while preserving a newer visible draft.
Combobox also removes the old confirmed choice from form data while the newer draft is
unconfirmed. The regression suite covers both reset decisions, repeated resets,
composition updates during the event, a late `compositionend`, and the final input from a
composition that ended just before reset. The unit fixture dispatches the cancelable event
before applying the default because Happy DOM's `reset()` does those steps in reverse.

Isolated Linux Chromium and WebKit each passed 14 scripted composition scenarios using
native `form.reset()` and `FormData`, plus 21 maintained form and choice browser tests.
The targeted unit suites passed 45 tests and `bun run check` passed 1,401. The docs build
produced 197 pages. All 12 gzip checks passed, the static contract audit found zero
violations across 456 entries, and the language sweep found only the approved fixtures.
The browser probe uses scripted events. Physical IME devices and the full browser matrix
remain unverified.

## Complete Meowtail Playwright project at `32e329d`

Both engines completed the standard Meowtail Playwright project, including the story
matrix, using Playwright 1.63.0 on isolated arm64 Linux. The engines ran sequentially
with one worker, software rendering, and no external network.

| Engine   | Passed | Failed | Total |
| -------- | -----: | -----: | ----: |
| Chromium |    508 |      0 |   508 |
| WebKit   |    476 |     32 |   508 |

WebKit failed four Skeleton paint cases and two Assistant transcript cases. At both
375 and 900 pixels the Assistant viewport stopped 18 pixels from the bottom before the
test attempted any keyboard interaction. The 390px story matrix failed the document
width assertion on `choice-select` in 14 theme and appearance combinations and
`choice-select-width` in 12. Each affected shard stopped at the first failed story,
leaving later stories in that shard unverified. The result covers the standard Meowtail
project with its configured presentation exclusion.

A separate WebKit probe at `c581221` reproduced the 18-pixel offset at 375px while
the ScrollArea still marked itself as following. The viewport initially reached the
bottom at `scrollTop = 1280`, then moved to `1262` without another application write to
`scrollTop`. Setting the same viewport to the bottom again reached `1280`. The 900px
probe stayed at the bottom in this run. These observations narrow the defect to the
initial viewport lifecycle and leave its cause open.

## TokenField and read-only Select acceptance at `c581221`

TokenField at `f917993` listens in its native draft input's form and mounted root. A
reset restores the default selection and clears the old draft unless a newer write has
updated the respective value. The shared editable input code prevents a pending or late
composition event from turning discarded text into a token. The Shadow DOM browser case
also verifies repeated form values and a typed insertion at the retained caret.

Custom Select at `c581221` retains its focusable button, form value, and controlled owner
while read-only. Its validation select is disabled, its popup is hidden, and edit or open
requests are refused without replacing an existing controlled popup session. No selection
omits the field from submission. An empty key still submits as an empty string. The
Meowbook story's toggle demonstrates unlocking and choosing a new value. The shared theme cursor
and hover rules changed the generated stylesheet fingerprint in Meowpress snapshots.

Chromium and WebKit each passed 35 maintained tests across the TokenField, Autocomplete,
Combobox, and Select suites. A separate installed-package probe verified Shadow DOM reset
and later writes for TokenField at `f917993`. Static HTML from the installed Select at
`c581221` submitted `review` and excluded the readonly validation select from constraints
in both engines with page scripts disabled.

The later revision passed 1,407 unit tests, all 12 gzip checks, and the contract audit with
zero static violations across 456 entries. The docs build produced 197 pages. The language
sweep found only the approved fixtures. NativeSelect, RadioGroup, and SegmentedControl
still need explicit read-only behavior under the form contract.

### Local package candidates

Both revisions were packed and installed offline outside the repository using Bun 1.4.2
and Node v26.12.0 on arm64 macOS. The consumer verified package identity, public imports,
strict Bundler and NodeNext declaration builds, and the installed Meowbook CLI. The
later candidate also typechecked the new Select props and state with the ESNext library
under both resolutions and verified `readOnly` in the installed public component manifest.

| Candidate                              | SHA-256                                                            |
| -------------------------------------- | ------------------------------------------------------------------ |
| `meowjsx-0.3.0-alpha.5.tgz`            | `e953c54346f2420fc69ab81266ca730cac55979d85fae49c84eb315e48cbace8` |
| `meowcss-0.3.0-alpha.5.tgz`            | `5c4c903e229c33e03953a8de5fbfbf6ee71ca4731de1e87fbd4cc8e6ae549748` |
| `meowbook-0.3.0-alpha.2.tgz`           | `922b4a8ab472e257113b381fad9b84bb59340bbd3e93c1f167a2e63d42de7739` |
| Meowtail `0.4.0-alpha.13` at `f917993` | `41ba8ddc1a2090ea882736efcb7cb1267f5a2bb94ba564935bb7c6fc5993413b` |
| Meowtail `0.4.0-alpha.13` at `c581221` | `e73a79a33c07ed9ad4d20bede58274aa58557fcd19d43fe700eebcaf605abf51` |

## Select narrow layout acceptance at `34ccede`

In Linux WebKit, the Standard theme initially produced document widths of 481px for
`choice-select` and 421px for `choice-select-width` in a 390px viewport. The validation
select had a one-pixel box, but hiding it removed the extra scrollable width. A fresh
page confirmed that paint containment within that box kept both initial widths at
390px. Repositioning the select or setting its minimum width still let the document
overflow on initial render. The regression assertions failed at 481px and 421px on
the earlier stylesheet and passed after adding containment.

Chromium and WebKit each passed 47 tests in the isolated Linux container. The runs
included 28 live combinations of the two stories, seven themes, and two appearances.
Each opened the popup and checked width before and after opening. The remaining 19
tests exercised Popover and Select, including native required validation, focus,
submission, reset, and read-only behavior. WebKit also passed both previously failing
Standard light 390px story matrix shards. The complete matrix at this revision remains
unverified.

The package and docs builds passed and the latter produced 197 pages. `bun run check`
passed 1,407 unit tests, all 12 gzip checks passed, and the contract audit reported
zero static violations across 456 entries. The 19 downstream Meowpress snapshots
changed only their generated stylesheet fingerprint. The language sweep found only
the approved fixtures.

## Assistant initial transcript placement at `802fdee`

Repeated traces at 375px and 900px showed WebKit moving the initial transcript 18px
from the bottom with unchanged scroll dimensions and focus. The trace intercepted
application scroll writes, and the browser's change arrived after the only initial
write. Adjusting the scrollbar gutter, transcript mask, or synchronous scroll target
still reproduced the offset. In paired runs on the earlier source, the original timing
showed the offset in 8 of 18 trials. Moving only the first write to the next animation
frame reached the exact end in all 18 trials.

The Assistant now schedules its first automatic placement once there is overflow. A
host or reader position established during mount takes precedence, as do explicit
scroll commands and dragging the vertical scrollbar. A resize notification that leaves
the scroll height and viewport height unchanged preserves the existing reading position.
Actual growth still follows the end for a transcript already within its follow threshold.

The committed source reached the exact end in all 12 repeated WebKit startup probes.
Chromium and WebKit each passed 28 maintained browser cases covering Assistant startup,
reading position, prepending, return to the latest message, keyboard focus, fades, and
the shared ScrollArea. Both engines verified that a non-scrolling pointer press still
allows first placement and that a host's 18px offset survives mount, then follows the
next appended message. Browsers ran sequentially with one worker, software rendering,
and no external network in the isolated Linux container.

The package and docs builds passed, with 197 docs pages generated. `bun run check`
passed 1,407 unit tests, all 12 gzip checks passed, and the contract audit reported
zero static violations across 456 entries. The complete story matrix, installed package
acceptance, and physical-device verification remain open for this revision.

## RadioGroup and SegmentedControl read-only acceptance at `ea69fc1`

Both components use the same native radio owner and named `radiogroup` fieldset. Their
live `readOnly` state retains focus and form submission and suspends required validation.
Clicks, label activation, Space, direction keys, controller writes, and agent writes
leave the selection unchanged while read-only. Controlled Signals can still write the
value. Static HTML can submit the initial selection. Editing is locked when the
component mounts.

Chromium and WebKit each passed 20 cases in the isolated Linux container, using one
worker per engine and software rendering. The runs covered static submission, an empty
read-only required group, an enclosing disabled fieldset, unlocking and revalidating,
radio focus and activation, an external form reset, and the toolbar and dialog
compositions. The generated API and public manifest report both the prop and the DOM
state for each component. They read the segmented control's state attributes from its
shared radio owner.

`bun run check` passed 1,407 unit tests. The contract audit reported zero static
violations across 456 entries, all 12 gzip budgets passed, and the docs build generated
197 pages. The 19 changed Meowpress snapshots contain the new theme asset fingerprint.

An independent consumer installed the four candidates from local archives and compared
their installed files against the archive contents. The frozen offline install used
the repository's cached Babel parser 7.29.9, types 7.29.8, and helper string parser
7.29.7. Bun 1.4.2 and Node v26.12.0 imported the public entries on arm64 macOS. The
consumer passed strict Bundler and NodeNext type checks for both radio families,
verified read-only static markup and the installed manifest, and ran the installed
Meowbook CLI's list and check commands. The Meowtail 0.4.0-alpha.13 candidate's SHA-256
was `8153579802c414fdb733f72e36d00d70ff73b8e0b306e3597b1eef869df24bfd`.
Physical-device and screen-reader verification remain open.

## NativeSelect read-only acceptance at `3e4d7df`

Single and multiple selection retain the focusable native select and its normal form
submission. A live read-only state suspends required validation and rejects value and
clear requests. The mounted control blocks common picker and keyboard edits and
restores the committed selection if a native input or change event still arrives.
When the browser supplied the initial selection, the control restores that value.
The host's controlled value and native form reset still update the selection.
Static HTML submits the authored selection. The edit lock requires a mounted control.

Chromium and WebKit each passed 37 targeted cases in the isolated Linux container
with sequential single workers and software rendering. Both engines also passed the
final six NativeSelect cases after adding an assertion that a read-only multi-select
can scroll with the mouse wheel, accept focus, and preserve its selected values.
The maintained cases exercise controlled and browser-default selections, a standalone
input event, required validation after unlock, a reset through an external form,
controller and agent requests, and the themed Meowbook scene. Real mobile pickers and
screen-reader announcements remain unverified.

The docs build generated 197 pages, `bun run check` passed 1,407 unit tests, and
all 12 gzip budgets passed. The contract audit reported zero static violations across
456 entries. The public manifest describes the live prop, the DOM state, and the
editable keyboard behavior. The 19 downstream Meowpress snapshot changes reflect
the generated theme asset fingerprint.

An independent consumer installed the four local archives offline with a frozen lock
and verified that the installed package files match the archives. Bun 1.4.2 and Node
v26.12.0 imported the public runtime entries on arm64 macOS. The consumer passed strict
Bundler and NodeNext type checks and verified the installed NativeSelect static markup
and manifest. The Meowtail 0.4.0-alpha.13 candidate's SHA-256 was
`0823019fb1749e7800c11a3377619f0d53707f816b3c5892bc43b81e6db6c351`.

## Documentation and registry delivery at `eefa7c9`

The site built 197 pages. All 168 component references carried the nine reference
sections and installation instructions in HTML and Markdown. Each HTML page
embedded a story present in the built gallery manifest. The reference pages linked
193 distinct stories out of the gallery's 209. The static component manifest held
163 registered component entries and matched the packaged component manifest byte for byte.

The independent consumer used the four offline archives verified for NativeSelect.
It downloaded the installer and both discovery resources from the built site over
loopback, then installed all 15 Blocks and three theme presets. All 18 item routes
matched the registry index, and the 19 distinct installed files matched the served
source. Strict TypeScript with Bundler resolution checked all 16 source files, and
Bun bundled their browser entry through the installed packages. The local lookup
CLI also found ContextMenu by `Shift+F10` and returned NativeSelect's read-only API.

| Static resource      | SHA-256                                                            |
| -------------------- | ------------------------------------------------------------------ |
| Component manifest   | `0ce7733e74a6c8631e7df3e3e52c6b44084e5d7726d0b84ef7eeca69142efbe6` |
| Registry index       | `6ba547803bcccc2a979aa665cc46564ece4573b6758d04125e7b33565a38828e` |
| Standalone installer | `c9d7b8947f3a87d96b231c5302f656915b1fe70e250bee5b630bbe873c11295d` |

## Complete standard Meowtail browser project at `eefa7c9`

A clean Git archive used the existing Linux dependency install with an identical
Bun lockfile. Playwright 1.63.0 ran the standard project on isolated arm64 Linux,
with one worker per engine, software rendering, and no external network. Chromium
and WebKit ran sequentially. The totals include the project's story matrix and
follow its configured presentation exclusion.

| Engine   | Passed | Failed | Total |
| -------- | -----: | -----: | ----: |
| Chromium |    516 |      0 |   516 |
| WebKit   |    512 |      4 |   516 |

Both engines passed all 112 story-matrix shards, including all 56 at 390px, and both
Assistant latest-layout cases. The 26 narrow Select shard failures and two Assistant
startup failures from `32e329d` did not recur. WebKit's four failures were the
existing Skeleton screenshot assertions. Text that should be skeletonized rendered
with the same pixels as the comparison image in each case. The reduced inert-text
probes above describe the same rendering difference. WebKit still tracks Custom
Highlight paint on text where selection is disabled.
[WebKit issue 278455](https://bugs.webkit.org/show_bug.cgi?id=278455)

## Workcells Web console migration baseline

The Workcells `main` checkout at `eff3072b457b2db55874386772ca6d21dfbf3dca` still
locks Meowtail 0.4.0-alpha.11 and mounts `createMeowUI` and `createMeowUITheme` in
`web/src/main.tsx`. To measure the upgrade, a clean copy of that revision's Web
source ran `tsc --noEmit --pretty false -p tsconfig.json` with the console's
TypeScript 5.9.3 and original configuration. The candidate dependency set used
the exact MeowJSX, MeowCSS, and Meowtail archives from the NativeSelect acceptance.
No global compiler diagnostics appeared in any run.

| Scratch inputs                                           | Type diagnostics | Affected files |
| -------------------------------------------------------- | ---------------: | -------------: |
| Current Web source and lockfile versions                 |                0 |              0 |
| Current Web source with the three v2 candidate packages  |              272 |             19 |
| v2 packages and exact copies of 11 vendored Blocks       |               84 |              9 |
| v2 packages, refreshed Blocks, and `navigation-data.tsx` |               83 |              8 |

The last run used the console shell's complete source from the registry built at
`eefa7c9`. It typechecked the refreshed Blocks. All 83 remaining diagnostics came
from the console's own application files. They include the old runtime and theme
factories, old selection and dialog exports, and callers that still use the old
props, state values, and part APIs.

`web/src/tasks.tsx` owns the draft, references, and pending state. Its existing
**Save as draft** action calls `ApiClient.createTask` and sends
`POST /api/v1/tasks`. **Create & run** instead calls `dispatchTask` and sends
`POST /api/v1/tasks/dispatch`. After the console compiles against v2, the actual
host acceptance is to authorize the mounted draft action, observe zero creation
requests when authorization denies it, and observe one creation request and a
readable draft when it approves. The test uses the console's existing submit path
and an isolated Workcells task host.

Coordination task `#213` tracked the preflight. The Claude and Pi coordinator runs
`5f659e6b-e539-4f90-810c-6a248a6f32a2` and
`4d0c9f54-6035-41cd-9020-2fd16fb4b718` produced no worker verification artifacts.
Both Actions reported `needs_reconciliation` after cancellation requests. The
table reports independently verified static checks in a temporary copy. The real
console's migrated runtime and its browser authorization check remain open.

### Draft menu authorization in TaskComposer

A menu item activation now carries its source into every menu closure it causes.
In the nested menu regression, denial leaves both menus open and invokes no
action. Approval invokes the item and closes both menus with `source: "agent"`.
The closure callback still receives the click and can prevent native link
navigation. Selecting an item through a menu controller settles its open request
with `source: "programmatic"`.

A temporary browser fixture mounted the unmodified registry `TaskComposer` with
public Meowtail imports and the standard theme. The bridge set the controlled
draft, then called the confirmation-gated **Save as draft** menu item. Denial
kept the menu open and called neither host handler. Approval called the draft
handler once with the current text and `source: "agent"` and closed the menu.
A separate click on **Create & run** called only the submit handler. The fixture
recorded host callbacks in memory. The Workcells API acceptance remains open.

The fixture and the menu and composer suites passed all 21 cases in each of
Chromium and WebKit. Playwright 1.63.0 ran in one Linux container with software
rendering, no external network, and one worker per engine in sequence.
`bun run check` passed 1,408 tests. The contract audit reported zero violations
across 456 entries, all 12 size budgets passed, and the language sweep found only
the two approved Meowslides fixtures.

### Workcells registry and runtime cutover at `c7bc185`

The Workcells migration uses separate artifacts for the runtime and registry.
The Meowtail npm tarball includes the component manifest. The Meowland registry
installer supplied 12 Block files for the ten installed entries, including their
shared parts and `navigation-data.tsx`. Each installed file matched the source at
`8bda00a` byte for byte. The registry archive SHA-256 is
`3f7f68578101173823c39241db550ed95fc4267e6e4fc6266c9f9a1fcd1db5ba`.

Workcells `c7bc1856c414f79efc7924097b71ba46cac84b8d` updates those 12 files,
installs the v2 runtime and theme factories in `web/src/main.tsx`, and removes
the curated component list from `web/src/App.tsx`. The commit is on an isolated
branch. The Pi worker reached the Herdr 2 MiB output limit after it committed the
slice. The committed files and registry bytes were checked independently.

A clean archive of that Workcells commit installed the two pinned MeowJSX and
MeowCSS packages from the NativeSelect acceptance and Meowtail
`0.4.0-alpha.13` with the menu fix at `8bda00a`, SHA-256
`9e8fa4ce334434ab16ff4ef5ffafb7d2935a8e5179395ce29afa9887d8ec78cb`.
TypeScript 5.9.3 reported zero diagnostics in the registry files and the entry
point. The 78 remaining diagnostics were in seven application files. The Vite
build stopped at the removed `ChoiceSelect` import in `src/tasks.tsx`.
The console tests also still import the removed curated list. The host adapter,
dependency cutover, and authorized draft request from the mounted Workcells
console remain open in coordination task `#214`.

### Workcells shell, shared views, and draft menu at `5e8b09d`

The isolated Workcells branch builds on `c7bc185`. Commit `a568152` ports the
console shell and conversation entry. It keeps the theme and shell interactions,
the live connection labels, and the existing follow-up request. Commit `5e8b09d`
ports the shared feedback and raw-data components. It also mounts an actual v2
`MenuItem` marked `data-agent-confirm` for **Save as draft**. The item calls the
existing draft submit handler, which uses `createTask`. The primary composer
action still uses `dispatchTask`.

An independent TypeScript 5.9.3 check of `5e8b09d` with the exact local v2
packages reported zero diagnostics in `App.tsx`, `thread.tsx`, and `shared.tsx`.
The overall count fell from 78 to 59 across `cells.tsx` (19), `pages.tsx` (11),
`runs.tsx` (7), and `tasks.tsx` (22). The project filters still import the retired
`ChoiceSelect`. The remaining adapters, host tests, and mounted draft acceptance
are tracked in Workcells task `#214`.

The first task-view worker hit its stdout cap before altering the worktree. The
alternate FX worker exited with code 1 and no changes. A pinned source command
then delivered `5e8b09d` on an isolated branch. This slice used static checks only.

### Workcells Web build and console tests at `c308019`

Workcells `2041713` ports the task and run views, using a shared v2 Select for
the project filters. It brings the remaining compiler diagnostics from 59 to 30. Workcells `7cea32d` ports Cells and the remaining pages, including the
Cells dialog, native selects, and action menus. Workcells `7aecc43` and
`c308019` move the console tests to the v2 runtime and check the v2 filter
labels. These commits are on an isolated branch.

A clean archive of `c308019c5e7f54ce6b5aad1742d888fbadbf352b` installed the same
three local candidate archives as `c7bc185`. TypeScript 5.9.3 reported zero
diagnostics, and the Vite 7.3.8 production build succeeded. Vite warned that
the main JavaScript chunk was 617.67 kB minified and 162.68 kB gzipped.
All 20 Bun console tests passed, including checks of server-rendered route
markup and API requests. Browser authorization against the Workcells Task
host and dependency cutover on Workcells `main` remain open in task `#214`.

### Mounted draft authorization at `123dc94`

Workcells `123dc946f8f76056b940b443d9d074c703cbaf90` verifies that the v2 filter
label omits the count when task data is unavailable and shows zero when the
list is empty. TypeScript 5.9.3 reported zero diagnostics and all 20 Bun
console tests passed with the same three candidate archives. Preflight
matched their SHA-256 digests and the arm64 Linux Bun executable's digest.

The verifier built the actual Workcells console with Vite. Its only browser
fixture code attached the public Meowtail agent bridge to the console in the
same module graph. Chromium 153.0.8010.12 ran headlessly in an arm64 Linux
container with software rendering, no external network, two CPUs, and a
4 GiB memory limit. A Go build overlay restricted the built-in package list
to Task for the test distribution. The Web host, route handlers, task client,
and the Task plugin's executable and store used the Workcells source.

The bridge set the mounted composer value with source `agent`. Denying
**Save as draft** kept the menu open, sent zero task creation requests, and
left the real Task list empty. Approving the action closed the menu and sent
exactly one `POST /api/v1/tasks`. The host returned HTTP 200 with outcome
`applied`. The list and detail returned the same task ID and title in
`draft` status. No dispatch request was sent. The host and daemon exited
and the container was removed. The result receipt SHA-256 was
`43cced45fe38341c87711c936c31ce1b06f6b6dff725284fc338e3bf84b8f125`.
Coordinator run `1a2e454a-9090-4ca3-9954-1737219781f7` delivered the result.

The official npm registry returned HTTP 404 for the exact MeowJSX
`0.3.0-alpha.5`, MeowCSS `0.3.0-alpha.5`, and Meowtail `0.4.0-alpha.13`
versions during this verification. The mounted acceptance passed with the
local artifacts. The dependency cutover and registry installation check
remain open in task `#214`.

## WebKit Skeleton paint and cascade counterexamples

A plain HTML fixture registered an independent Custom Highlight for each of four
text nodes. The first was selectable, the second used `user-select: none`, and
the last two were inside an inert subtree. The fixture appended the fourth text
node after the inert subtree existed. After two animation frames, Linux WebKit
26.6 painted 2,536 highlight-colored pixels on selectable text and zero on each
of the other three nodes. Chromium 153.0.8010.12 painted all four. A focus request
to the inert button left focus on the outside button in both engines. The
reproduction requires only platform APIs. WebKit resolves these highlight
endpoints through `VisibleSelection`.
[WebKit endpoint resolution](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/dom/Document.cpp#L3658-L3716)

An SVG border image with `border-image-outset` painted the covered text beyond
its parent box and respected the outer overflow clip. Drawing the bars behind
glyphs still requires suppressing the original text fill. In both engines, CSSOM
and Typed OM reported the same initial RGB for a span using animated
`currentColor` and a span inheriting a fixed fill. Forcing both to
`currentColor` changed the fixed fill when the foreground color animated.

An anchored absolute pseudo-element can draw above glyphs without changing
their text fill. In both engines, it painted outside an unpositioned
`overflow: hidden` ancestor. In WebKit it increased the inline anchor's
bounding box height from 25 to 27.5 pixels. Independent review also identified
an existing author pseudo-element as a counterexample. Both engines replaced
the author's `::after` text with an empty string in that fixture.

These failures rule out both paint prototypes as general solutions for the
current Skeleton controller. The application browser suite's four WebKit
failures remain open. The probes ran in the Playwright 1.63.0 arm64 Linux image
with no external network and one headless browser at a time.
[WebKit issue 278455](https://bugs.webkit.org/show_bug.cgi?id=278455)

### Selectable endpoints on both sides of the inert subtree

WebKit painted a native Custom Highlight inside an inert region when both
range endpoints belonged to selectable text outside it. Live and static
ranges both painted the text in a rotated, clipped region without changing
its layout or allowing focus into the inert subtree. A rule limited the
tint to the selected element.

The wider range still included the excluded inline content. In an
untransformed fixture, resetting its highlight to a transparent background
and `currentColor` changed 1,058 pixels on the excluded shadow example and
586 on the stroke example. Copying the computed shadow restored the
shadow pixels. Copying `-webkit-text-stroke` into the highlight declaration
left the stroke difference. An originating-element custom property produced
the same difference as the transparent highlight. Chromium likewise
changed excluded stroke pixels when given the wider range. Separate ranges
at the actual text boundaries are needed to leave excluded paint outside
the highlight.

WebKit's `VisiblePosition` already has an `AllowUserSelectNone` option.
`VisibleSelection` canonicalizes its endpoints with the default that skips
those positions. The author highlight registry is separate from internal
highlight registries. Those paths identify where to test independent
endpoint resolution in the engine while retaining native focus handling.
[WebKit's VisibleSelection](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/editing/VisibleSelection.cpp#L254-L275)

### Platform reference case

The reduced case compares separate HTML documents containing the same text
and explicit Custom Highlight ranges. The test disables user selection or
makes the relevant subtree inert. It also inserts a text node under that
subtree and leaves a nested span out of the ranges. The reference leaves
everything selectable. Both documents finish their first highlight paint
before capture.

Chromium 153.0.8010.12 matched the reference exactly, with 8,529
highlight-colored pixels on each side. Linux WebKit 26.6 painted zero in the
test and 11,672 in the reference. This case can exercise an engine change
without a Meowland dependency.

## Complete standard browser project at `91e232a`

A clean archive of `91e232a4510344c0a81b85d8084f672ae259e8b0` built against an
offline Linux dependency install with an identical Bun lockfile. The
standard Meowtail Playwright project ran in the arm64 Linux image with
software rendering, two CPUs and a 4 GiB limit, networking disabled, and
one worker per engine in sequence.

| Engine   | Passed | Failed | Skipped | Flaky |
| -------- | -----: | -----: | ------: | ----: |
| Chromium |    516 |      0 |       0 |     0 |
| WebKit   |    512 |      4 |       0 |     0 |

Both engines passed all 13 menu cases and all 113 checks in the story
matrix file. All four WebKit failures were the existing Skeleton pixel
comparisons in `skeleton.spec.ts`. The reports recorded zero runner errors.
The temporary suite container was removed before the platform reference
case ran.

## WebKit author highlight range draft

The expanded platform reference case covers live and static ranges,
nonselectable text, content added while inert, and a stroke on an excluded
inline span. A range with endpoints on a selectable parent covers a child
with `display: contents` and native `inert`. In isolation, WebKit 26.6 painted
zero highlight pixels on the child and 860 on the following, unrelated row.
Chromium 153.0.8010.12 matched the selectable reference, with zero highlight
pixels in the following row. Both browsers cleared an initially painted
`StaticRange` when a text edit shortened its node past the end offset.
Focus stayed on the outside button when the test tried to focus the inert
button.

The local WebKit draft resolves author ranges without the selection policy
used for interactive text input. It finds the start forward and the end
backward when the original positions are unsuitable for rendering. It
rejects positions outside the original boundaries, in a different tree
scope, or in the wrong order. The existing selection path still serves
the internal highlight registries.

The patch applies cleanly to the pinned WebKit source with
`git apply --check --whitespace=error`. Its SHA-256 is
`0fbbad6196a0ee0e99befdebe26e46d7229e49bab7c32da2622c39e1078d082f`.
The reference case ran against the stock browsers in the isolated arm64
Linux Playwright image. Compilation and rendering in a patched WebKit
build remain unverified. All four application Skeleton failures remain
open.
[Pinned WebKit source](https://github.com/WebKit/WebKit/commit/922fc4c7669188077a5ce49c938fe5905b622544)

## Orca speech through installed Meowtail packages

Orca read the required Project name field and its help text when Tab reached the input.
After validation, Shift+Tab returned to the same input and Orca read its invalid state and
error message. Activating Refresh account produced the live announcement “Loading account
details”. The next Tab skipped the inert content and reached Select. ArrowDown moved focus
to Production cluster and Orca read that option. Enter selected it and returned focus to
the Select trigger.

Meowtail Dialog and two native `<dialog>` references exposed the same accessible name and
description. One reference was already mounted and the other was inserted on open. In all
three fixtures, Orca read “Keep current access” on opening and “Review access” after Escape
returned focus to the trigger. The opening speech contained only the focused button in all
three fixtures. Automatic announcement of the title and description remains unverified.

The fixture used the public exports of MeowJSX `0.3.0-alpha.5`, MeowCSS
`0.3.0-alpha.5`, and Meowtail `0.4.0-alpha.13` from the exact local tarballs at
`8bda00a`. Chromium `153.0.8010.12` ran with Orca `46.1-1ubuntu1`, AT-SPI
`2.52.0-1build1`, and Speech Dispatcher `0.12.0~rc2-2build3` inside Xvfb in the
offline arm64 Linux container. The harness recorded Orca's line-buffered speech output
and checked DOM focus after each keyboard action. Speech Dispatcher used a dummy audio
sink. VoiceOver, NVDA, and physical mobile keyboard behavior remain unverified.

The evidence stays outside the repository, in the maintainer's ignored
`artifacts/orca-chromium-acceptance/` directory; it is not committed. Its receipt SHA-256 is
`9d2c7efc71fdad95ab46caa0608451cf299bdea017bb55641832ca790d852ac4`. The provenance
file records the image, fixture, and package hashes.
