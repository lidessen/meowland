# Meowtail contract v2 review follow-up

This record hands off the review of the
[UI Foundations implementation](2026-12-01-meowtail-ui-foundations-acceptance.md) at `4bf769e`
and the changes made in response, `d83dcf3` through `d2df331`. It records local checks only.
Published-package acceptance belongs to the separate release workflow.

## Review findings and changes

- **MeowJSX wrote a MeowCSS attribute.** `normalizeHostVNode` in the MeowJSX root wrote
  `data-meowcss-part` for composed parts. MeowJSX now only exposes `appearanceParts` on the vnode,
  and the `meowcss/meowjsx` style plugin writes the attribute. Rendered Meowtail output is
  unchanged (`d83dcf3`).
- **The audit reported zero findings under a narrow rule set.** `scripts/contract-audit.ts` now
  also checks every `Child`-typed prop other than `children`, `label: string` accessible names,
  feature booleans and the controller rule. The code was changed to meet them:
  - Region content props became composition parts across Page, PageFrame, ResourceCard,
    WindowTitleBar, DetailSection, ProcessStep, Form, CodeBlock, MermaidDiagram, Sidebar,
    ActionRail, EmptyState, Disclosure, DescriptionItem, NavigationRailItem and the chat
    components.
  - Accessible-name labels became `aria-label`, and visible labels became children.
  - SegmentedControl, PathPicker, Menu, ContextMenu, Table, AssistantView and ComposerPanel gained
    controllers. `MenuController.select(value)` runs an open `MenuItem` by its `value` (`3fd4d46`).
  - The allowlists and their reasons are in the [contract](../../packages/meowtail/CONTRACT.md)
    "Exceptions" section: two feature booleans, CredentialSource without a controller, and four
    `Child` props that carry data or fill a region the component already owns.
- **Smaller corrections.** Retired props are no longer stripped at runtime; their `never` type
  markers remain. Badge sizes are `small` and `default`. Tag variants are `default` and `mono`.
- **The maintainer approved** the "Plain text is data, not markup" rule that was introduced during
  implementation.

## Visual comparison

Chromium screenshots at 1280px and 390px compared each changed scene pixel by pixel with the
previous revision.

- The first comparison covered 8 scenes against `4bf769e`. It found a ChatHeader regression: the
  description part rendered outside the title block, so controls moved between the title and the
  description at 390px and lost their alignment with the title at 1280px. `e1af17a` takes the
  description as a plain-text prop inside the title block again, and the scenes became identical.
- The second comparison covered 62 stories against `e1af17a`. 102 of 124 images were identical.
  Most of the others differed only by spinner or status-dot animation frames.
  - `description-list-composition` showed the key `copy.version` as a term, because a codemod
    dropped the braces around the expression. `6d1d8e1` fixes it, and the scene became identical.
  - The Assistant composer is 6px shorter. The composer used to keep an empty hint element that
    still received a 6px gap. The hint now renders only when it has content, so the space under
    the composer is about 22px instead of about 28px. The maintainer kept 22px.

## Verification

- `bun run build` and `bun run check` passed: format, lint, types and 1,326 unit tests.
  `tsc --noEmit -p packages/meowtail/tsconfig.json` also passed; `bun run check` does not
  typecheck test files, and `d2df331` fixes a test type error that only that step catches.
- **Chromium browser suites:**
  - The full Meowtail suite, 415 tests, passed once before the Menu change; the Menu and
    ContextMenu specs, 13 tests, passed after it.
  - MeowJSX 3, Meowbook 19, Meowslides 29, Meowslides authoring 8 and Meowslides presentation 33
    passed.
  - Meowpress 20, Showcase 2, Assistant 3 and Assistant agent 5 passed.
  - The examples passed after their sites were built: image-loading 4, protecting-pandas 13 and
    sunshine-welcome 11.
- The language sweep matched only the two approved Meowslides test files.

## Open items

- No component is Stable yet: 142 are Beta and 313 Experimental in the
  [status matrix](../../packages/meowtail/CONTRACT-STATUS.md). The next step is to take the most
  used components through the full definition of done.
- WebKit was not available in this environment, so the full WebKit suite has not run on these
  changes.
- Physical phone keyboards and screen-reader announcements remain unverified.
- Adding the package typecheck that covers tests to `bun run check` would catch test type errors
  before a browser run does.
