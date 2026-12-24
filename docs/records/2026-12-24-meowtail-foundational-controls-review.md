# Meowtail foundational controls review (`f4f165fb`)

> **Verified at `fa00721c`.** The findings below describe earlier snapshots. Button press feedback (`cef3dbbd`), RadioGroup keyboard events (`8ea420d1`), text reset ordering (`f151c6ce`), field states, touch sizing and Slider feedback (`52a8dea7` through `72c72b19`) passed 95 targeted Chromium cases, including all 12 form probes with both sliders set to 30. The package passed 1,030 unit tests. WebKit replay covered radio events only. Seven gzip budgets remain over their limits.

- Date: 2026-12-24 (refined the same day into this actionable handoff baseline).
- Meowland source: reviewed at `f4f165fb` (`packages/meowtail`). The Tabs P0 follow-up shipped separately in `857b4623` and was replay-verified on the host (see [1. Tabs](#1-tabs)); the findings below are a dated baseline with verification paths, not a claim that open items are resolved.
- Upstream reference: `vercel-labs/ui` @ [tree `d85944b9462a77849e8809ce5025a7ef3f87b7eb`](https://github.com/vercel-labs/ui/tree/d85944b9462a77849e8809ce5025a7ef3f87b7eb) (shorthand `d85944b9`; file links below pin this commit), host-verified directly against source. Earlier contract basis at `6965fac689a248d9385d23afae296f30ed2e44ac` in [CONTRACT.md](../../packages/meowtail/CONTRACT.md) and [UI foundations](../designs/2026-12-01-meowtail-ui-foundations.md).
- Browser runs: **`#2012`** isolated Chromium baseline (real Vercel UI SDK Web @ `d85944b9` + Meowtail Standard @ `f4f165fb`); **`06cfb078`** component-harness Chromium baseline (real Meowtail components: geometry across all 7 themes — standard, journal, meow, ottr, doodle, pine, iris — in both light and dark schemes, and full interactive states in Standard light & dark); **`857b4623`** host replay ([1. Tabs](#1-tabs)).
- Scope: documentation-only review. No component source, styles, tests, themes, or upstream reference files were changed by this review.

> **Reference boundary.** Vercel UI SDK is referenced strictly for implementation mechanics,
> geometry, keyboard and accessibility behavior, interaction contracts, state ownership, and
> structural patterns—never for visual imitation or new theme creation. Existing Meowtail themes
> remain intact.

## Evidence labels

- **Code observation**: read directly from Meowland source, styles, catalog, or test files at `f4f165fb` (marked where superseded by `857b4623`), or host-verified directly against [`vercel-labs/ui` @ `d85944b9462a77849e8809ce5025a7ef3f87b7eb`](https://github.com/vercel-labs/ui/tree/d85944b9462a77849e8809ce5025a7ef3f87b7eb).
- **Rendered fact**: measured in a real browser; each fact names its run (`#2012`, `06cfb078`, or the `857b4623` host replay).
- **Existing test coverage**: assertions present in repository unit or Playwright specs (not re-executed in this documentation-only pass).
- **Not verified**: behavior not yet observed in a real browser.

Priorities: **P0** broken interaction, accessibility, or geometry contract in user-facing behavior; **P1** concrete bug, drift, or missing browser verification on a real edge case; **P2** consistency, cleanup, or speculative hardening.

---

## Summary of priorities

| Control          | Exported root                      | Key priority items                                                                                                                                                                                                                                                                                                                                              |
| ---------------- | ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tabs             | `Tabs`                             | Shipped in `857b4623` (indicator relationship math + keyboard reveal); `857b4623` host replay: 480px intrinsic +12px gap left error 38.5px → 0px, `End` fully reveals the last tab at 320px. **P1 open**: changing gap after `End` clips the last item by 24px (follow-up test underway). **P2**: unconditional `TabsPanel` `tabIndex={0}`, `hiddenUntilFound`. |
| SegmentedControl | `SegmentedControl`                 | **P1**: 4 labels overlap at 220px (`06cfb078`); inherited `RadioGroup` comparator bug. **P2**: track height 34px vs 32px for adjacent inputs in Ottr/Iris (`06cfb078`); explicit `inset: 0` on overlaid radio `<input>`; coarse-pointer/narrow browser check.                                                                                                   |
| Button           | `Button`                           | **P1**: stale `CONTRACT-STATUS.md` / `contract-baseline.json` `literal-copy: fallback: "Button"` entry. **P2**: solid/soft hover-vs-press delta is subtle (`06cfb078`); `focusableWhenDisabled` / delayed `pendingAnnouncement`; `forced-colors` contrast; reactive `warnWithoutName`. Icon-only accessible naming verified OK (`06cfb078`).                    |
| IconButton       | _(merged into `Button`)_           | **P1**: stale `COMPONENTS.md` line 167 prose telling readers to "use IconButton". **P2**: verify `icon-small`/`icon-large` centering & touch coverage (icon naming already verified OK in `06cfb078`).                                                                                                                                                          |
| Input            | `Input`                            | **P1**: browser verification of IME composition, controlled rejection + caret preservation across `type="email"` (no standalone regression seen in `06cfb078`, which did not exercise IME). **P2**: `data-filled` parity; `form` liveness alignment; `inputTypes` export documentation.                                                                         |
| Checkbox         | `Checkbox`                         | **P1**: reconcile `data-unchecked` absence vs `CONTRACT.md` / `checkedAttrs`; decide multi-line label alignment — a 4-line label places the control 30px below the first line (`06cfb078`). **P2**: label-less coarse-pointer hit area, dark disabled contrast, `aria-readonly` AT check.                                                                       |
| Radio            | `RadioGroup` _(no `Radio` export)_ | **P1**: comparator bug in `radio-group.tsx`; contract question — arrow keys change value with no native `input`/`change` event while click fires `change` (`06cfb078`). **P2**: `prefers-reduced-motion` / `forced-colors` rules, `data-unchecked` parity, `name`/`form` liveness.                                                                              |
| Switch           | `Switch`                           | **P1**: coarse-pointer hit area of `input` (20px tall inside 44px `root`); decide wrapped-label alignment — the control sits 20px below the first line (`06cfb078`). **P2**: explicit `aria-checked="true" \| "false"` parity; `data-unchecked` parity; disabled dark contrast.                                                                                 |

---

## 1. Tabs

> **Status.** The two `#2012` P0s (indicator misalignment, keyboard reveal) were implemented
> separately and shipped locally in `857b4623` ("Refactor Tabs layout, indicator, and keyboard
> reveal", 6 files, +605/−53), then replay-verified on the host. One replay follow-up is open
> (gap change after `End`); it is not resolved by this documentation-only change.

- **Exported names** ([tabs.tsx](../../packages/meowtail/src/components/tabs.tsx), [index.ts](../../packages/meowtail/src/components/index.ts), [tabs.options.ts](../../packages/meowtail/src/components/tabs.options.ts)): parts `Tabs`, `TabsList`, `TabsIndicator`, `TabsTab`, `TabsPanel`; controller & token refs `createTabsController`, `tabsCount`, `tabsIndex`; prop/state types (`TabsProps`, `TabsState`, `TabsTabProps`, `TabsPanelProps`, …) re-exported from `index.ts`.
- **Source & theme files**: [tabs.tsx](../../packages/meowtail/src/components/tabs.tsx), [tabs.options.ts](../../packages/meowtail/src/components/tabs.options.ts), [tabs.layout.ts](../../packages/meowtail/src/components/tabs.layout.ts) (new in `857b4623`), [tabs.styles.ts](../../packages/meowtail/src/theme/components/tabs.styles.ts), [roving-focus.ts](../../packages/meowtail/src/behaviors/roving-focus.ts).
- **Vercel UI SDK counterpart (`d85944b9`, host-verified)**:
  - Files: [tabs.ts](https://github.com/vercel-labs/ui/blob/d85944b9462a77849e8809ce5025a7ef3f87b7eb/packages/core/src/components/tabs/tabs.ts), [tabs-parts.ts](https://github.com/vercel-labs/ui/blob/d85944b9462a77849e8809ce5025a7ef3f87b7eb/packages/core/src/components/tabs/tabs-parts.ts), [indicator.ts](https://github.com/vercel-labs/ui/blob/d85944b9462a77849e8809ce5025a7ef3f87b7eb/packages/core/src/foundation/selection/indicator.ts), [entries/tabs.ts](https://github.com/vercel-labs/ui/blob/d85944b9462a77849e8809ce5025a7ef3f87b7eb/packages/web/src/entries/tabs.ts).
  - Exports/slots: `tabs` primitive, `createTabsController`; slots `root`, `list`, `tab`, `panel`, `indicator`, `tab-icon`; web entry defines `<ui-tabs>`.
  - Code observations: `tabsIndicator` uses `bindIndicator` ([indicator.ts](https://github.com/vercel-labs/ui/blob/d85944b9462a77849e8809ce5025a7ef3f87b7eb/packages/core/src/foundation/selection/indicator.ts)), measuring `layoutBox(item, list)` via `ResizeObserver` on `[list, ...items]`, `MutationObserver` on `dir`, and `onTabsChange`, batched via `queueMicrotask`. It writes `--active-tab-{left,right,top,bottom,width,height}`, `data-visible`, and `data-activation-direction`. Because `bindIndicator` does not observe CSS `gap`/style changes on a fixed-size list when neither the list nor any item resizes, a live gap-only change leaves a stale position—matching the `#2012` rendered fact (8px stale position). Uses `createRovingFocus` + `scrollToShow`, RTL via `isRTL`, and supports `activation: "automatic" | "manual"`, `hiddenUntilFound`, and `keepMounted`.

### What `857b4623` shipped

- New [tabs.layout.ts](../../packages/meowtail/src/components/tabs.layout.ts): `tabKeyTarget` resolves `Home`/`End`/arrow targets (RTL-aware; ignores modified/composing events); `focusTabInList` focuses with `preventScroll` and reveals the tab through list `scrollBy` honoring `scroll-padding-*`; `observeTabsIndicator` measures the selected tab in the list's padding box in unscrolled coordinates, writes `--tabs-indicator-{x,y,width,height}` plus `data-measured`, and invalidates on list/tab resizes, list and ancestor attribute changes, document `<head>` style mutations, and window resize (rAF-batched; returns a cleanup).
- [tabs.tsx](../../packages/meowtail/src/components/tabs.tsx): keydown routes through `tabKeyTarget` + `focusTabInList` (`preventDefault`; selects on automatic activation); `TabsIndicator` mounts `observeTabsIndicator`.
- [tabs.styles.ts](../../packages/meowtail/src/theme/components/tabs.styles.ts): the equal-division grid became a flex track (`flex: 0 0 auto` tabs, ellipsis removed → intrinsic widths) with `overflow: auto` on the list; the indicator is driven by `--tabs-indicator-*` custom properties; a CSS-only selected edge (`::after`) shows when no measured indicator is present (`:has` guard), including forced-colors `Highlight` and vertical/RTL variants; coarse-pointer tabs gain `min-width: 44px`; focus outline offset accounts for the 2px edge.
- Tests: new [tabs-layout.fixture.tsx](../../packages/meowtail/tests/browser/components/tabs-layout.fixture.tsx); [tabs-layout.spec.ts](../../packages/meowtail/tests/browser/components/tabs-layout.spec.ts) expanded to 15 browser tests (indicator follows selection incl. RTL and reduced motion; intrinsic alignment through gap, padding, content, and keyed changes; equal flex tracks and inherited direction changes; keyboard reveal in all four orientation × direction combinations in manual mode; CSS-only selected edge incl. forced colors; one smoke test per theme); [tabs.test.tsx](../../packages/meowtail/tests/unit/components/tabs.test.tsx) now holds 8 unit tests.

### Host replay facts (`857b4623`, rendered)

- At 480px intrinsic width with a +12px gap, indicator left error went from **38.5px** (`#2012` at `f4f165fb`) to **0px**.
- At 320px, pressing `End` fully reveals the last tab.
- **Open**: changing the gap after `End` on `857b4623` clips the last item by **24px**. A follow-up test is underway; re-run this replay after it lands before treating the clip as resolved.

### Baseline rendered facts (`#2012`, at `f4f165fb`)

Tested real UI SDK Web @ `d85944b9` and Meowtail Standard @ `f4f165fb` in isolated Chromium:

- Selection should be treated as a relationship to the rendered tab: CSS selected edge for simple states, optional measured indicator for animated ones.
- On three equal tabs with a 12px gap, the third tab's indicator started 8px off.
- Under intrinsic widths, the active button measured 183.48px vs indicator line 119.81px (left error +38.50px, right error −25.17px).
- Vercel UI SDK aligned at rest, but changing gap alone on a live fixed-size list produced an 8px stale position.
- CSS alone did not fully reveal the last tab on `End` key navigation.

### Code observations (at `f4f165fb`; geometry items superseded by `857b4623`)

- **Indicator geometry (superseded)**: `tabsStyles` used `grid-template-columns: repeat(${tabsCount}, minmax(0, 1fr))` with `width: fit-content; max-width: 100%` and positioned the indicator via `width: calc(100% / ${tabsCount})` + `transform: translateX(calc(${tabsIndex} * 100%))` (mirrored for `:dir(rtl)`). Both width and offset assumed equal columns with zero gap, which produced the `#2012` error.
- **No scroll overflow / reveal (superseded)**: `TabsList` had no horizontal scroll container and no overflow reveal logic on focus.
- **Manual vs automatic activation**: `Tabs` supports `activation?: MaybeSignal<"automatic" | "manual">` (default `"automatic"`). `createRovingFocus` handles `ArrowRight`/`ArrowLeft` (RTL-aware via `getComputedStyle(el).direction`), `ArrowDown`/`ArrowUp`, `Home`, and `End`.
- **DOM order & SSR**: `refreshOrder()` sorts with proper `FOLLOWING`/`PRECEDING`/`0` comparison (`MutationObserver` + `queueMicrotask`). `tabsCount` and `tabsIndex` are written via `deferStaticAttribute` on `TabsList`.
- **ARIA & slots**: `Tabs` renders `data-slot="tabs"`, `role="tablist"`, `role="tab"` (`aria-controls`, `aria-selected`, `aria-disabled`, `data-selected`, `data-disabled`, roving `tabIndex`), `aria-hidden="true"` indicator, and `role="tabpanel"` (`aria-labelledby`, `hidden`). `TabsPanel` sets `tabIndex: props.tabIndex ?? 0` unconditionally, even when it holds focusable descendants.
- **Stationary labels**: Commit `fb8744ee` removed `font-weight: semibold` on selected tabs so label width does not shift on selection.

### Preserve

- Public slots (`tabs`, `tabs-list`, `tabs-indicator`, `tabs-tab`, `tabs-panel`), `createTabsController`, and `agent: ["setValue"]`.
- Manual and automatic activation modes (`activation`), mounted panel state retention (`hidden`), ShadowRoot-safe focus, RTL arrow mirroring, and `deferStaticAttribute` SSR output.
- Non-shifting font weight on selection (`fb8744ee`) and `prefers-reduced-motion` / `forced-colors` rules.

### Fix or verify

| Priority | Action                                                                                                                                                                                                                       | Basis                                                                                                                                                                                      |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **P1**   | Close the gap-change-after-`End` clip: repro at 320px on `857b4623` (press `End`, then change the list gap on the live list; the last item clips 24px). Land the follow-up test that is underway and re-run the host replay. | `857b4623` host replay (rendered)                                                                                                                                                          |
| **P1**   | Confirm indicator invalidation for dynamic tab insertion/removal beyond the keyed fixture changes in `tabs-layout.spec.ts`; keep RTL and reduced motion covered when touching the layout module.                             | `tabs-layout.spec.ts`; `d85944b9` [indicator.ts](https://github.com/vercel-labs/ui/blob/d85944b9462a77849e8809ce5025a7ef3f87b7eb/packages/core/src/foundation/selection/indicator.ts)      |
| **P2**   | Verify whether unconditional `TabsPanel` `tabIndex={0}` matches intended focus order when panels contain focusable controls, and whether `hiddenUntilFound` is needed beyond `hidden`.                                       | Code observation (`tabs.tsx`; `d85944b9` [tabs-parts.ts](https://github.com/vercel-labs/ui/blob/d85944b9462a77849e8809ce5025a7ef3f87b7eb/packages/core/src/components/tabs/tabs-parts.ts)) |

---

## 2. Foundational controls

### 2.1 SegmentedControl

- **Exported names** ([segmented-control.tsx](../../packages/meowtail/src/components/segmented-control.tsx), [index.ts](../../packages/meowtail/src/components/index.ts)): parts `SegmentedControl`, `SegmentedControlLabel`, `SegmentedControlList`, `SegmentedControlItem`, `SegmentedControlItemLabel`, `SegmentedControlItemCount`; controller `createSegmentedControlController`; prop/state types re-exported from `index.ts`. `SegmentedControl.meta.parts` also declares `itemContent` / `itemDescription` (painted through `RadioGroup` delegation) with no separate exported components.
- **Source & theme files**: [segmented-control.tsx](../../packages/meowtail/src/components/segmented-control.tsx) (delegates to [radio-group.tsx](../../packages/meowtail/src/components/radio-group.tsx)), [segmented-control.styles.ts](../../packages/meowtail/src/theme/components/segmented-control.styles.ts).
- **Vercel UI SDK counterpart (`d85944b9`, host-verified)**:
  - Files: [segmented-control.ts](https://github.com/vercel-labs/ui/blob/d85944b9462a77849e8809ce5025a7ef3f87b7eb/packages/core/src/components/segmented-control/segmented-control.ts), [indicator.ts](https://github.com/vercel-labs/ui/blob/d85944b9462a77849e8809ce5025a7ef3f87b7eb/packages/core/src/foundation/selection/indicator.ts), [entries/segmented-control.ts](https://github.com/vercel-labs/ui/blob/d85944b9462a77849e8809ce5025a7ef3f87b7eb/packages/web/src/entries/segmented-control.ts).
  - Exports/slots: `@experimental` `segmentedControl` primitive, `createSegmentedControlController`; slots `root`, `item`, `input`, `indicator`; web entry defines `<ui-segmented-control>`.
  - Code observations: composes `radioGroupApi` + `radioSlots` (`role="radiogroup"` / `role="radio"`, both arrow axes move, disabled items skipped, hidden native `<input type="radio">` for form submit/reset/validation) plus `bindIndicator` writing `--segmented-control-indicator-{left,right,top,bottom,width,height}`, `data-visible`, `data-activation-direction`, and optional `followHover`. Meowtail similarly delegates to `RadioGroup`, but paints the selected thumb directly on `item[data-checked]` rather than driving a measured indicator.

#### Code observations

- Reuses `RadioGroup` via `radioGroupPresentation.Provider`, inheriting native `<fieldset>` + `<input type="radio">`, `role="radiogroup"`, roving focus, cancelable `onValueChange`, `readOnly` support, form reset, and `agent: ["setValue"]`.
- `SegmentedControlLabel` is visually hidden (`clip-path: inset(50%)`); `SegmentedControlItemCount` prepends `" "` inside the radio label so the count stays part of the accessible name.
- `SegmentedControlList` is a flex track (`gap: 2px; padding: uiTokens.control.trackInset`) with concentric radii. Unlike Tabs there is **no sliding indicator**: each selected `itemContent` paints `control.thumb` + `shadow.thumb` directly when `item[data-checked]`, so it avoids indicator drift by construction.
- Total track height at default density is `30px` (`calc(control.regular - 2 * trackInset)`) + `2 * 3px` = `36px`, matching the `control.regular` ladder.
- The overlaid `<input type="radio">` uses `position: absolute; opacity: 0; width: 100%; height: 100%` without explicit `inset: 0` (relies on static position at top-start of `item`).
- Inherits `RadioGroup`'s `compareDocumentPosition` comparator and fixed-for-mount `name`/`form` typing (see [2.6 Radio](#26-radio-radiogroup)).
- No `@media (pointer: coarse)` height rule exists in `segmented-control.styles.ts`.

#### Rendered facts (`06cfb078`)

- At **220px width, 4 labels overlap** — a concrete geometry failure on real narrow-width content.
- In the **Ottr and Iris** themes the track measures **34px vs 32px for adjacent inputs** — height drift against the field ladder.
- **Existing test coverage**: [segmented-control-v2.test.tsx](../../packages/meowtail/tests/unit/components/segmented-control-v2.test.tsx) (2 tests), [toolbar-segmented.spec.ts](../../packages/meowtail/tests/browser/components/toolbar-segmented.spec.ts) (3 tests covering embedded toolbar key separation, RTL arrow navigation, external `form` reassignment reset, and Shift+Tab entry into an unselected group).

#### Preserve

- Full delegation to native `RadioGroup` semantics, form submission/reset, and `readOnly` handling.
- Direct thumb painting on `item[data-checked]` (stationary, no stale transform geometry) and concentric track/thumb radii.
- Non-shifting selected font weight (`fb8744ee`) and count inclusion in accessible name.

#### Fix or verify

| Priority | Action                                                                                                                                                                                                                                                              | Basis                                                                                                                                                                                                                        |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **P1**   | Fix the 220px four-label overlap (repro in the `06cfb078` harness scenario; then protect the outcome in a geometry spec such as `controls-optics.spec.ts`). Also fix the inherited `compareDocumentPosition` comparator in `radio-group.tsx` (tracked under Radio). | `06cfb078` rendered fact; code observation ([radio-group.tsx#L166](../../packages/meowtail/src/components/radio-group.tsx#L166))                                                                                             |
| **P2**   | Reconcile the 34px vs 32px track height in Ottr/Iris against adjacent inputs (re-measure in `06cfb078` harness scenes).                                                                                                                                             | `06cfb078` rendered fact                                                                                                                                                                                                     |
| **P2**   | Add explicit `inset: 0` on `${part.item} > input` so static-position drift cannot occur if `item` gains padding or leading content.                                                                                                                                 | Code observation (`segmented-control.styles.ts`)                                                                                                                                                                             |
| **P2**   | Verify coarse-pointer hit area and long-label / overflow behavior at 375px–390px in a real browser; note `d85944b9`'s `bindIndicator`/`followHover` if an animated thumb is ever proposed.                                                                          | Not verified in browser; `d85944b9` [segmented-control.ts](https://github.com/vercel-labs/ui/blob/d85944b9462a77849e8809ce5025a7ef3f87b7eb/packages/core/src/components/segmented-control/segmented-control.ts) (code basis) |

---

### 2.2 Button

- **Exported names** ([button.tsx](../../packages/meowtail/src/components/button.tsx), [index.ts](../../packages/meowtail/src/components/index.ts)): component `Button`; options & controller `buttonOptions`, `createButtonController`; prop/state types re-exported from `index.ts`.
- **Source & theme files**: [button.tsx](../../packages/meowtail/src/components/button.tsx), [button.options.ts](../../packages/meowtail/src/components/button.options.ts), [button.styles.ts](../../packages/meowtail/src/theme/components/button.styles.ts).
- **Vercel UI SDK counterpart (`d85944b9`, host-verified)**:
  - Files: [button.ts](https://github.com/vercel-labs/ui/blob/d85944b9462a77849e8809ce5025a7ef3f87b7eb/packages/core/src/components/button/button.ts), [entries/button.ts](https://github.com/vercel-labs/ui/blob/d85944b9462a77849e8809ce5025a7ef3f87b7eb/packages/web/src/entries/button.ts).
  - Exports/slots: `@stable` `button` primitive; slot `root`; web entry defines `<ui-button>`.
  - Code observations: supports `disabled`, `focusableWhenDisabled` (uses `aria-disabled` instead of native `disabled` so focus and tooltips remain intact), `type`, async pending state (`aria-disabled="true"`, `aria-busy="true"`, `data-pending`, `pendingAnnouncement` defaulting to `"Loading"` after 1s), error state, and `watchFormDisabled` for ancestor `<fieldset disabled>`. Both systems keep focus while pending; Meowtail uses native `disabled` when disabled on `<button>` (and `aria-disabled` + `tabIndex: -1` under `render`) and announces failures immediately with `actionError`.

#### Code observations

- Renders native `<button type="button">` by default with `variant` (`solid`, `soft`, `outline`, `quiet`), `tone` (`neutral`, `accent`, `danger`), and `size` (`small`, `default`, `large`, `icon`, `icon-small`, `icon-large`).
- Supports `render(props, state)` polymorphism. When `render` is provided, `Button` adds `aria-disabled` and `tabIndex: -1` while disabled; the caller's `render` callback owns stripping `href` or adding `role="link"`/`role="button"` as needed.
- Async `onAction` sets `data-pending` and `aria-busy="true"` without native `disabled` (preserving focus), ignores repeat clicks/keys during pending/invoking, and announces rejections assertively via `createAnnouncements` with `unwrap(labels)?.actionError ?? "Action failed."` ([button.tsx#L62](../../packages/meowtail/src/components/button.tsx#L62)).
- `createButtonController()` exposes `press()`, `focus()`, `isPending()`; root declares `agent: ["press", "focus"]`.
- `button.styles.ts` uses zero-specificity `:where(...)` base rules, `uiTokens.button.*` press offset/strokes/shadows, and `prefers-reduced-motion: reduce`. No dedicated `@media (forced-colors: active)` block (system defaults + outline focus ring) and no `@media (pointer: coarse)` 44px rule — per [packages/meowtail/AGENTS.md](../../packages/meowtail/AGENTS.md), page compositions own touch sizing (`page-actions-touch.spec.ts` enforces 44px on key compositions).
- **Stale audit baseline**: [CONTRACT-STATUS.md#L63](../../packages/meowtail/CONTRACT-STATUS.md#L63) and [contract-baseline.json#L2151-L2155](../../packages/meowtail/tests/unit/contract-baseline.json#L2151-L2155) still list `literal-copy: fallback: "Button"` for `button`, even though `button.tsx` currently contains no `?? "Button"` fallback (line 62 uses `"Action failed."`).

#### Rendered facts (`06cfb078`)

- Solid/soft **hover-vs-press delta is subtle** — the visual state ladder between hover and press needs judgment in real compositions rather than a bulk restyle.
- **Icon-only accessible naming is OK** (closes the naming question for `size="icon*"` in Standard).
- **Existing test coverage**: [button.test.tsx](../../packages/meowtail/tests/unit/components/button.test.tsx) (2 tests), [foundation.spec.ts](../../packages/meowtail/tests/browser/components/foundation.spec.ts) (pending focus retention, failure alert, recovery, disabled, RTL order), [controls-optics.spec.ts](../../packages/meowtail/tests/browser/geometry/controls-optics.spec.ts) (single-line centering within <1px and shared row height at 1280px and 375px), [page-actions-touch.spec.ts](../../packages/meowtail/tests/browser/components/page-actions-touch.spec.ts) (44px touch area on output/code/page-header/toolbar actions).

#### Preserve

- Independent `variant` × `tone` × `size` option axes and zero-specificity base rules.
- Pending state keeping focus without native `disabled`, swallowing repeat activation, and announcing failures via the shared announcer.
- `render(props, state)` polymorphism, controller cancellation, and `agent: ["press", "focus"]`.

#### Fix or verify

| Priority | Action                                                                                                                                                                                                                                                                                                                                              | Basis                                                                                                                                                                |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **P1**   | Reconcile stale `literal-copy: fallback: "Button"` in `CONTRACT-STATUS.md` / `contract-baseline.json` (and verify whether `?? "Action failed."` satisfies the `labels` rule).                                                                                                                                                                       | Code observation ([button.tsx#L62](../../packages/meowtail/src/components/button.tsx#L62), [CONTRACT-STATUS.md#L63](../../packages/meowtail/CONTRACT-STATUS.md#L63)) |
| **P2**   | Judge the subtle solid/soft hover-vs-press delta in real compositions (state ladder, not a bulk restyle); measure press offset/shadow against `uiTokens.state.active` and `shadow.pressed` intent.                                                                                                                                                  | `06cfb078` rendered fact                                                                                                                                             |
| **P2**   | Evaluate whether `focusableWhenDisabled` and delayed `pendingAnnouncement` (as in `d85944b9` [button.ts](https://github.com/vercel-labs/ui/blob/d85944b9462a77849e8809ce5025a7ef3f87b7eb/packages/core/src/components/button/button.ts)) are needed for tooltip/focusable-disabled actions, and check `watchFormDisabled` parity on `render` links. | Code observation (`button.tsx`; `d85944b9` `button.ts`)                                                                                                              |
| **P2**   | Verify `forced-colors: active` contrast for `solid` and `soft` variants in a real browser (no explicit forced-colors block in `button.styles.ts`).                                                                                                                                                                                                  | Code observation (`button.styles.ts`); not verified in browser                                                                                                       |
| **P2**   | Consider whether `warnWithoutName` should observe reactive `size` signals or live `aria-label` updates (currently setup-time only).                                                                                                                                                                                                                 | Code observation ([button.tsx#L87](../../packages/meowtail/src/components/button.tsx#L87), `accessible-name.ts`)                                                     |

---

### 2.3 IconButton

- **Exported names**: **None.** `IconButton` is not exported from Meowtail; it was merged into `Button` using `size="icon" | "icon-small" | "icon-large"` ([COMPONENTS.md#L81](../../packages/meowtail/COMPONENTS.md#L81), [button.options.ts](../../packages/meowtail/src/components/button.options.ts), [button.tsx](../../packages/meowtail/src/components/button.tsx#L67)).
- **Vercel UI SDK counterpart (`d85944b9`, host-verified)**: **No standalone counterpart** — no `*icon*button*` component or entry exists in `vercel-labs/ui` @ `d85944b9`. Icon-only buttons use the `button` primitive with an accessible name, aligning with Meowtail's merge decision.

#### Code observations

- Square dimensions for `icon` (`control.regular`), `icon-small` (`control.small`), and `icon-large` (`control.large`) live in [button.styles.ts#L36-L46](../../packages/meowtail/src/theme/components/button.styles.ts#L36-L46) and [L173-L191](../../packages/meowtail/src/theme/components/button.styles.ts#L173-L191), with `padding: 0` and `flex-shrink: 0`.
- `quiet` + `neutral` + any `icon*` size uses `ink.secondary` at rest and promotes to `ink.primary` on hover.
- [button.tsx#L87](../../packages/meowtail/src/components/button.tsx#L87) runs `if (String(unwrap(size) ?? "").startsWith("icon")) warnWithoutName("Button", props);` once during setup.
- **Stale catalog prose**: [COMPONENTS.md#L167](../../packages/meowtail/COMPONENTS.md#L167) still reads "use IconButton for compact icon actions" despite the merge recorded on line 81 of the same file.

#### Rendered facts (`06cfb078`)

- **Icon-only accessible naming is OK** in the component harness (Standard).
- **Existing test coverage**: [controls-optics.spec.ts#L40](../../packages/meowtail/tests/browser/geometry/controls-optics.spec.ts#L40) checks `[data-batch1="icon-button"]` icon centering (<1px) and zero resting transform; [page-actions-touch.spec.ts](../../packages/meowtail/tests/browser/components/page-actions-touch.spec.ts) checks 44px touch targets on key composed action clusters.

#### Preserve

- Single `Button` export covering labeled and icon-only buttons, avoiding duplicate action contracts.
- Dev-time accessible-name warning when an icon-sized button lacks `aria-label` / `aria-labelledby`.

#### Fix or verify

| Priority | Action                                                                                                                                                                                              | Basis                                                                              |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| **P1**   | Update stale prose in [COMPONENTS.md#L167](../../packages/meowtail/COMPONENTS.md#L167) to reference `Button` with `size="icon"` (no `IconButton` export exists).                                    | Code observation (`COMPONENTS.md#L167` vs `#L81`)                                  |
| **P2**   | Verify `icon-small` (28px) and `icon-large` (44px) centering and touch-target coverage in `controls-optics.spec.ts` / `page-actions-touch.spec.ts` (icon naming already verified OK in `06cfb078`). | Code observation (`button.styles.ts`); naming verified in `06cfb078`, geometry not |

---

### 2.4 Input

- **Exported names** ([input.tsx](../../packages/meowtail/src/components/input.tsx), [index.ts](../../packages/meowtail/src/components/index.ts)): component `Input`; controller `createInputController`; prop/state types re-exported from `index.ts`. Note: `inputTypes` (`["text", "search", "tel", "url", "email", "password"] as const`) is exported from `src/components/input.tsx` but not re-exported from the barrel.
- **Source & theme files**: [input.tsx](../../packages/meowtail/src/components/input.tsx), [text-control.ts](../../packages/meowtail/src/internal/text-control.ts), [field-surface.styles.ts](../../packages/meowtail/src/theme/shared/field-surface.styles.ts), [native-input.styles.ts](../../packages/meowtail/src/theme/components/native-input.styles.ts).
- **Vercel UI SDK counterpart (`d85944b9`, host-verified)**:
  - Files: [input.ts](https://github.com/vercel-labs/ui/blob/d85944b9462a77849e8809ce5025a7ef3f87b7eb/packages/core/src/components/input/input.ts), [text-field.ts](https://github.com/vercel-labs/ui/blob/d85944b9462a77849e8809ce5025a7ef3f87b7eb/packages/core/src/foundation/forms/text-field.ts), [entries/input.ts](https://github.com/vercel-labs/ui/blob/d85944b9462a77849e8809ce5025a7ef3f87b7eb/packages/web/src/entries/input.ts).
  - Exports/slots: `@stable` `input` primitive, `createInputController`; slot `root` (`live: ["value"]`, `formField: true`); web entry defines `<ui-input>`.
  - Code observations: emits `data-filled`, `data-disabled`, `data-readonly`, `data-required`; guards IME composition via `isComposing`; controller exposes `getValue`, `setValue`, `clear`, `focus`. Controller API matches Meowtail's `createInputController`. Notable difference: Meowtail does not emit `data-filled`.

#### Code observations

- Renders native `<input>` with fixed-for-mount `type` and `multiple` (restricted to `type="email"`). Throws on invalid `type` or invalid `multiple`.
- Normalizes line breaks out of single-line text and trims ASCII whitespace on `email` (including comma-separated entries when `multiple`) and `url`.
- `createTextControl` handles IME composition (`compositionstart`, `compositionend`, duplicate `insertCompositionText`/`insertFromComposition` guard), preserves selection on rejected controlled edits (`setSelectionRange` guarded by `selection?.start != null && selection.end != null`), and attaches capture-phase `reset` listener on `control.getRootNode()` (ShadowRoot-safe).
- Emits `data-disabled`, `data-readonly`, `data-required`, `data-invalid` (via `deferStaticAttribute`), and `aria-invalid`. `name` is `MaybeSignal<string | undefined>` while `form` is fixed `string` (unlike `Checkbox`/`Switch` where both are `MaybeSignal`).
- Shared [field-surface.styles.ts](../../packages/meowtail/src/theme/shared/field-surface.styles.ts) owns box, `control.regular` height, hover, `readOnly` fill surface, focus ring, `invalid` border/ring, `disabled` colors, `forced-colors` outline, `prefers-reduced-motion`, and `@media (pointer: coarse)` (`16px` `type.touchField` to avoid iOS zoom + `control.large` 44px height). Commit `fb8744ee` removed the `background-color` transition so field contrast switches immediately.
- [native-input.styles.ts](../../packages/meowtail/src/theme/components/native-input.styles.ts) sets `width: 100%; padding: 0 uiTokens.control.fieldInset;`, `::placeholder` in `ink.secondary`, and `:disabled { opacity: 1 }`.
- `onBeforeInput` reads `selectionStart`/`selectionEnd` (which return `null` on `type="email"` per HTML spec, preventing `setSelectionRange` throws on compliant browsers).

#### Rendered facts (`06cfb078`)

- **No standalone regression observed** in the harness run; the IME and controlled-rejection paths were not exercised there and remain unverified.
- **Existing test coverage**: [input.test.tsx](../../packages/meowtail/tests/unit/components/input.test.tsx) (2 tests), [input-reset.spec.ts](../../packages/meowtail/tests/browser/components/input-reset.spec.ts) (2 tests covering reset ownership, canceled reset, and normalized `email` `multiple` writes), [controls-optics.spec.ts](../../packages/meowtail/tests/browser/geometry/controls-optics.spec.ts) (symmetric block padding/border and shared row height), [placeholder-contrast.spec.ts](../../packages/meowtail/tests/browser/theme/placeholder-contrast.spec.ts).

#### Preserve

- Native `<input>` semantics, shared `fieldSurfaceStyles` contract, immediate contrast switch (`fb8744ee`), and `@media (pointer: coarse)` 16px/44px rules.
- IME composition guards, ShadowRoot-safe capture-phase form reset, `email` / `url` normalization, and cancelable `onValueChange` + `createInputController` + `agent: ["setValue", "clear", "focus"]`.

#### Fix or verify

| Priority | Action                                                                                                                                                                                                                                                 | Basis                                                       |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------- |
| **P1**   | Verify IME composition, controlled rejection caret preservation, and `type="email"` behavior in real browsers (Chromium + WebKit); `06cfb078` did not cover these paths.                                                                               | Not verified in browser                                     |
| **P2**   | Decide whether to add `data-filled` presence parity (as in `d85944b9` [input.ts](https://github.com/vercel-labs/ui/blob/d85944b9462a77849e8809ce5025a7ef3f87b7eb/packages/core/src/components/input/input.ts)) if styling needs non-empty field state. | Code observation (`text-control.ts`; `d85944b9` `input.ts`) |
| **P2**   | Align `form` liveness typing across `Input` (fixed `string`), `RadioGroup` (fixed `name`/`form`), and `Checkbox`/`Switch` (`MaybeSignal`).                                                                                                             | Code observation                                            |
| **P2**   | Check whether `inputTypes` should stay internal to `src/components/input.tsx` or be documented as unexported from the barrel.                                                                                                                          | Code observation (`index.ts`)                               |

---

### 2.5 Checkbox

- **Exported names** ([checkbox.tsx](../../packages/meowtail/src/components/checkbox.tsx), [index.ts](../../packages/meowtail/src/components/index.ts)): parts `Checkbox`, `CheckboxInput`, `CheckboxLabel`; controller `createCheckboxController`; prop/state types re-exported from `index.ts`.
- **Source & theme files**: [checkbox.tsx](../../packages/meowtail/src/components/checkbox.tsx), [toggle.ts](../../packages/meowtail/src/internal/toggle.ts), [checkbox-switch.styles.ts](../../packages/meowtail/src/theme/components/checkbox-switch.styles.ts).
- **Vercel UI SDK counterpart (`d85944b9`, host-verified)**:
  - Files: [checkbox.ts](https://github.com/vercel-labs/ui/blob/d85944b9462a77849e8809ce5025a7ef3f87b7eb/packages/core/src/components/checkbox/checkbox.ts), [checkbox-group.ts](https://github.com/vercel-labs/ui/blob/d85944b9462a77849e8809ce5025a7ef3f87b7eb/packages/core/src/components/checkbox/checkbox-group.ts), [toggle-control.ts](https://github.com/vercel-labs/ui/blob/d85944b9462a77849e8809ce5025a7ef3f87b7eb/packages/core/src/foundation/forms/toggle-control.ts), [attrs.ts](https://github.com/vercel-labs/ui/blob/d85944b9462a77849e8809ce5025a7ef3f87b7eb/packages/core/src/foundation/kernel/attrs.ts), [entries/checkbox.ts](https://github.com/vercel-labs/ui/blob/d85944b9462a77849e8809ce5025a7ef3f87b7eb/packages/web/src/entries/checkbox.ts).
  - Exports/slots: `@stable` `checkbox` primitive, `createCheckboxController`; slots `root` (`role="checkbox"`), `indicator` (`keepMounted` + exit animation), `input` (hidden native `<input type="checkbox">` or `ElementInternals` via `bindInternals`); web entry defines `<ui-checkbox>`.
  - Code observations: uses `checkedAttrs` ([attrs.ts](https://github.com/vercel-labs/ui/blob/d85944b9462a77849e8809ce5025a7ef3f87b7eb/packages/core/src/foundation/kernel/attrs.ts)) to emit mutually exclusive `data-checked`, `data-unchecked`, or `data-indeterminate`; sets `aria-checked="true" | "false" | "mixed"`, `aria-readonly`, `aria-required`, `aria-disabled`; `Enter` submits form implicitly (never toggles); `Space` toggles on `keyup` for non-native-button elements; supports parent/group tri-state via `checkbox-group.ts`. Contrast with Meowtail: Meowtail renders a visible native `<input type="checkbox">`, omits `data-unchecked`, relies on native `checked` for non-mixed `aria-checked`, and has no `CheckboxGroup` primitive yet.

#### Code observations

- Renders a `<span>` root (`data-slot="checkbox"`) wrapping a native `<input type="checkbox">` (`CheckboxInput`) and `<label htmlFor=...>` (`CheckboxLabel`). Unknown root props (`aria-label`, `aria-labelledby`, `aria-describedby`, `aria-invalid`, event handlers) are forwarded onto the native `<input>` via `toggleInputBindings`, while `className` and `ref` stay on the `<span>` root.
- `checked` is `boolean | "indeterminate"`; native `input.indeterminate` and `aria-checked="mixed"` are synchronized via `state.checked.subscribe(sync)` and rolled back on rejected/canceled `onChange`.
- `readOnly` is simulated on the native input using `aria-readonly="true"`, `data-readonly`, and `event.preventDefault()` on click.
- Emits `data-checked`, `data-indeterminate`, `data-disabled`, `data-readonly`, `data-required`, `data-invalid`. Does **not** emit `data-unchecked` (compare with [CONTRACT.md](../../packages/meowtail/CONTRACT.md), which mentions `data-checked / data-unchecked / data-indeterminate` pairs where both sides are styled).
- Retired props (`label`, `labelHidden`, `indeterminate`, `onChange`) are typed `never`. Dev-time warning fires if both `checked` and `defaultChecked` are supplied, or if the connected `<input>` has no label/`aria-label`/`aria-labelledby`.
- Styled as a 16×16 native checkbox with `accent-color: uiTokens.action.primary`, `min-height: 44px` on `root` under `@media (pointer: coarse)`, `prefers-reduced-motion: reduce`, and `opacity: 0.5` when disabled.

#### Rendered facts (`06cfb078`)

- A **4-line label places the control 30px below the first line** — the control centers against the whole label block instead of the first line. Whether first-line alignment is intended is an open decision on real content.
- **Existing test coverage**: [checkbox-switch.test.tsx](../../packages/meowtail/tests/unit/components/checkbox-switch.test.tsx) (9 tests including mixed form omission, shadow form reset, deferred reset precedence, and agent cancellation), [toggles.spec.ts](../../packages/meowtail/tests/browser/components/toggles.spec.ts) (3 tests covering labels, keyboard Space, controlled rejection, reassigned form owner reset, mixed `valueMissing`, `readOnly`, and disabled fieldset).

#### Preserve

- Native `<input type="checkbox">` form submission, required validation, mixed state omission from `FormData`, and ShadowRoot-safe deferred reset handling.
- Forwarding `aria-*` props to the native input while keeping `className`/`ref` on the root wrapper, plus `agent: ["setChecked", "focus"]`.
- Explicit `never` markers on retired v1 props.

#### Fix or verify

| Priority | Action                                                                                                                                                                                                                                                                                                                                                             | Basis                                                                                                                              |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| **P1**   | Decide the intended alignment of the control against multi-line labels (currently 30px below the first line on a 4-line label in `06cfb078`); if first-line alignment is intended, align and cover it in a geometry spec. Reconcile `data-unchecked` absence against `CONTRACT.md` and `checkedAttrs`; verify `Enter` submits without toggling on native checkbox. | `06cfb078` rendered fact; code observation (`CONTRACT.md`, `checkbox.tsx`, `d85944b9` `attrs.ts`); alignment decision not yet made |
| **P2**   | Verify coarse-pointer hit area when `Checkbox` is rendered **without** a `CheckboxLabel` (root grows to 44px, native input remains 16×16).                                                                                                                                                                                                                         | Code observation (`checkbox-switch.styles.ts`); not verified in browser                                                            |
| **P2**   | Check disabled `opacity: 0.5` contrast in dark mode and screen-reader announcements for `aria-readonly` on native checkboxes.                                                                                                                                                                                                                                      | Code observation; not verified in browser                                                                                          |

---

### 2.6 Radio (`RadioGroup`)

- **Exported names** ([radio-group.tsx](../../packages/meowtail/src/components/radio-group.tsx), [index.ts](../../packages/meowtail/src/components/index.ts)): **no standalone `Radio` or `RadioItem` export** — the exported family is `RadioGroup`: parts `RadioGroup`, `RadioGroupLabel`, `RadioGroupItem`, `RadioGroupItemLabel`, `RadioGroupItemDescription`; controller `createRadioGroupController`; prop/state types re-exported from `index.ts`.
- **Source & theme files**: [radio-group.tsx](../../packages/meowtail/src/components/radio-group.tsx), [radio-group.styles.ts](../../packages/meowtail/src/theme/components/radio-group.styles.ts).
- **Vercel UI SDK counterpart (`d85944b9`, host-verified)**:
  - Files: [radio.ts](https://github.com/vercel-labs/ui/blob/d85944b9462a77849e8809ce5025a7ef3f87b7eb/packages/core/src/components/radio/radio.ts), [radio-api.ts](https://github.com/vercel-labs/ui/blob/d85944b9462a77849e8809ce5025a7ef3f87b7eb/packages/core/src/components/radio/radio-api.ts), [radio-parts.ts](https://github.com/vercel-labs/ui/blob/d85944b9462a77849e8809ce5025a7ef3f87b7eb/packages/core/src/components/radio/radio-parts.ts), [entries/radio.ts](https://github.com/vercel-labs/ui/blob/d85944b9462a77849e8809ce5025a7ef3f87b7eb/packages/web/src/entries/radio.ts).
  - Exports/slots: `@stable` `radioGroup` primitive, `createRadioGroupController`; slots `group` (`role="radiogroup"`), `root`/`item` (`role="radio"`), `indicator` (`keepMounted`), `input` (hidden native `<input type="radio">` per item); web entry defines radio elements.
  - Code observations: uses `createRovingFocus` with `radioStep` (both arrow axes, RTL-aware, skips disabled items), `bindInternals` + `bindHiddenInput` for form validation/reset/restore, `nameFromLegend` / `nameFromLabels`, toolbar roving scope integration, and prevents `<label>` double-click and disabled-label focus. Meowtail similarly pairs `createRovingFocus` with native `<input type="radio">`, though it keeps the native radio visible rather than hiding it behind a custom `role="radio"` item.

#### Code observations

- Renders `<fieldset role="radiogroup">` with `<legend>` (`RadioGroupLabel`), `<label>` wrappers (`RadioGroupItem`) containing native `<input type="radio" data-agent-hidden="">`, and `<span ref={itemContent}>` wrapping `RadioGroupItemLabel` and `RadioGroupItemDescription` (auto-wired via `aria-labelledby` / `aria-describedby` with author `id` taking precedence).
- **Comparator bug**: [radio-group.tsx#L166](../../packages/meowtail/src/components/radio-group.tsx#L166) sorts items using `sort((a, b) => (a.el.compareDocumentPosition(b.el) & 4 ? -1 : 1))`. When `a === b`, `compareDocumentPosition` returns `0`, so the comparator returns `1` instead of `0` (violating strict weak ordering). Compare with `tabs.tsx`, which checks both `DOCUMENT_POSITION_FOLLOWING` and `DOCUMENT_POSITION_PRECEDING` and returns `0` for equality.
- `readOnly` keeps native focus and form submission, blocks Arrow/Space/click edits, and derives `required = !state.readOnly.value && !!unwrap(required)` to suspend required validation while read-only.
- Uses `createRovingFocus` for Arrow keys (RTL-aware) and tracks `Space` keyboard origin through `setTimeout(..., 0)` so `change` events report `source: "keyboard"`.
- Emits `data-checked` on `RadioGroupItem` (no `data-unchecked`), plus `data-disabled`, `data-readonly`, `data-required`, `data-invalid`.
- `RadioGroupProps.name` and `form` are typed as fixed `string` (unlike `MaybeSignal` on `Checkbox`/`Switch`).
- `radio-group.styles.ts` uses native `<input type="radio">` (`16×16`, `accent-color: uiTokens.ink.primary`), highlights checked rows with `accent.line` + `accent.selected`, and has no `@media (forced-colors: active)` or `@media (prefers-reduced-motion: reduce)` block (the `item` background/border transition stays active under reduced motion).

#### Rendered facts (`06cfb078`)

- **Contract question — change events**: **arrow keys change the value with no native `input`/`change` event fired, while a click fires `change`.** This is a contract divergence between native form events and the framework's value-change notification. Record it as an explicit contract question; it is **not** a reason to synthesize native DOM events.
- **Existing test coverage**: [radio-group.test.tsx](../../packages/meowtail/tests/unit/components/radio-group.test.tsx) (12 tests including SSR, shadow form reset, deferred reset precedence, and Space keyboard origin), [radio-group.spec.ts](../../packages/meowtail/tests/browser/components/radio-group.spec.ts) (4 tests covering static HTML read-only submission, keyboard origin/cancellation, read-only validation suspension, and uncontrolled form reset).

#### Preserve

- Native `<fieldset>`/`<legend>`/`<input type="radio">` semantics, automatic label/description wiring, and static HTML submission including read-only groups.
- `readOnly` suspending required validation while preserving focus and submission.
- Shared `radioGroupPresentation` hook letting `SegmentedControl` reuse the exact same owner.

#### Fix or verify

| Priority | Action                                                                                                                                                                                                                                                                                                                                                                                                 | Basis                                                                 |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------- |
| **P1**   | Fix the `compareDocumentPosition` comparator at [radio-group.tsx#L166](../../packages/meowtail/src/components/radio-group.tsx#L166) to return `0` for equal/disconnected nodes (matching `tabs.tsx`).                                                                                                                                                                                                  | Code observation (`radio-group.tsx#L166`)                             |
| **P1**   | **Contract question (decision, not event synthesis):** decide and document whether arrow-key value changes are intentionally framework-notified only (via `onValueChange` with `source`), with native `input`/`change` events firing only on click. Do **not** synthesize native DOM events to paper over the difference; align the contract docs and `radio-group.spec.ts` expectations once decided. | `06cfb078` rendered fact; code observation (`radio-group.tsx`)        |
| **P2**   | Verify `<label>` double-click / disabled-label focus edge cases and toolbar roving integration against `d85944b9` [radio-api.ts](https://github.com/vercel-labs/ui/blob/d85944b9462a77849e8809ce5025a7ef3f87b7eb/packages/core/src/components/radio/radio-api.ts) in a real browser.                                                                                                                   | Code observation (`d85944b9` `radio-api.ts`); not verified in browser |
| **P2**   | Add `@media (prefers-reduced-motion: reduce)` and `@media (forced-colors: active)` rules in `radio-group.styles.ts`.                                                                                                                                                                                                                                                                                   | Code observation (`radio-group.styles.ts`)                            |
| **P2**   | Check whether `data-unchecked` should be omitted or added to match `CONTRACT.md`, and align `name`/`form` liveness across form controls.                                                                                                                                                                                                                                                               | Code observation                                                      |

---

### 2.7 Switch

- **Exported names** ([switch.tsx](../../packages/meowtail/src/components/switch.tsx), [index.ts](../../packages/meowtail/src/components/index.ts)): parts `Switch`, `SwitchInput`, `SwitchTrack`, `SwitchThumb`, `SwitchLabel`; controller `createSwitchController`; prop/state types re-exported from `index.ts`.
- **Source & theme files**: [switch.tsx](../../packages/meowtail/src/components/switch.tsx), [toggle.ts](../../packages/meowtail/src/internal/toggle.ts), [checkbox-switch.styles.ts](../../packages/meowtail/src/theme/components/checkbox-switch.styles.ts).
- **Vercel UI SDK counterpart (`d85944b9`, host-verified)**:
  - Files: [switch.ts](https://github.com/vercel-labs/ui/blob/d85944b9462a77849e8809ce5025a7ef3f87b7eb/packages/core/src/components/switch/switch.ts), [toggle-control.ts](https://github.com/vercel-labs/ui/blob/d85944b9462a77849e8809ce5025a7ef3f87b7eb/packages/core/src/foundation/forms/toggle-control.ts), [entries/switch.ts](https://github.com/vercel-labs/ui/blob/d85944b9462a77849e8809ce5025a7ef3f87b7eb/packages/web/src/entries/switch.ts).
  - Exports/slots: `@stable` `switchPrimitive`, `createSwitchController`; slots `root` (`role="switch"`), `thumb`, `input`; web entry defines `<ui-switch>`.
  - Code observations: shares `toggleSlots("switch", ...)` and `toggleDataAttrs` with `Checkbox`; explicitly sets `aria-checked="true" | "false"` (boolean only, no indeterminate), `aria-readonly`, `aria-required`, `aria-disabled`, `data-checked` / `data-unchecked`, and `bindInternals` / hidden `<input type="checkbox">` for form submission/reset/restore. Contrast with Meowtail: Meowtail omits explicit `aria-checked="true" | "false"` (relying on native checkbox checked state) and omits `data-unchecked`.

#### Code observations

- Renders `<span data-slot="switch">` wrapping `<input type="checkbox" role="switch">` (`SwitchInput`), `aria-hidden="true"` `SwitchTrack` (with `data-checked`) and `SwitchThumb`, and `<label htmlFor=...>` (`SwitchLabel`). Same `createToggle` owner as `Checkbox`, with `mixed = false` and boolean-only `checked`.
- Relies on native `<input type="checkbox">` checked state for `role="switch"`; [toggle.ts#L231-L233](../../packages/meowtail/src/internal/toggle.ts#L231-L233) only sets `aria-checked="mixed"` when `scope.mixed` is true.
- **Coarse-pointer hit target mismatch**: [checkbox-switch.styles.ts#L33-L39](../../packages/meowtail/src/theme/components/checkbox-switch.styles.ts#L33-L39) and [#L106-L110](../../packages/meowtail/src/theme/components/checkbox-switch.styles.ts#L106-L110) grow `switchPartRefs.root` (`<span>`, not `<label>`) to `min-height: 44px` under `@media (pointer: coarse)`, while `switchPartRefs.input` remains `width: 36px; height: 20px; position: absolute; inset-inline-start: 0;` with no block expansion. Without tapping the `<label>`, the top/bottom 12px of a 44px tall switch row sits outside the `<input>` hit box.
- Thumb translation uses `translateX(16px)` / `translateX(-16px)` under `:dir(rtl)` with `corner-shape: round`, `forced-colors: active` rules, and `prefers-reduced-motion: reduce`.
- Emits `data-checked`, `data-disabled`, `data-readonly`, `data-required`, `data-invalid` (no `data-unchecked`). Retired props (`label`, `labelHidden`, `indeterminate`, `onChange`) are typed `never`.

#### Rendered facts (`06cfb078`)

- A **wrapped label places the control 20px below the first line** — same centering-vs-first-line question as Checkbox, on real content.
- **Existing test coverage**: [checkbox-switch.test.tsx](../../packages/meowtail/tests/unit/components/checkbox-switch.test.tsx), [toggles.spec.ts](../../packages/meowtail/tests/browser/components/toggles.spec.ts) (Space toggle, controlled rejection, reset, disabled, reassigned form owner). Coarse-pointer hit testing for label-less `Switch` and multi-line label geometry are not covered.

#### Preserve

- Native `<input type="checkbox" role="switch">` form participation, reset handling, `readOnly` support, and shared `createToggle` ownership.
- RTL thumb mirroring (`:dir(rtl)`), `forced-colors: active`, `prefers-reduced-motion: reduce`, and `agent: ["setChecked", "focus"]`.

#### Fix or verify

| Priority | Action                                                                                                                                                                                                                                                                                                                | Basis                                                                                                                                                                                                                                                           |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **P1**   | Verify coarse-pointer hit area on label-less and labeled `Switch` in a real touch viewport; ensure the `input` hit box covers the intended 44px height if the row claims a 44px target.                                                                                                                               | Code observation ([checkbox-switch.styles.ts#L33-L39](../../packages/meowtail/src/theme/components/checkbox-switch.styles.ts#L33-L39), [#L106-L110](../../packages/meowtail/src/theme/components/checkbox-switch.styles.ts#L106-L110)); not verified in browser |
| **P1**   | Decide the intended alignment of the control against wrapped labels (currently 20px below the first line in `06cfb078`); decide together with the Checkbox question so both toggles answer the same way.                                                                                                              | `06cfb078` rendered fact; alignment decision not yet made                                                                                                                                                                                                       |
| **P1**   | Verify `role="switch"` announcement without explicit `aria-checked` across assistive technologies (or emit explicit `aria-checked="true" \| "false"` to match `d85944b9` [switch.ts](https://github.com/vercel-labs/ui/blob/d85944b9462a77849e8809ce5025a7ef3f87b7eb/packages/core/src/components/switch/switch.ts)). | Code observation ([toggle.ts#L231-L233](../../packages/meowtail/src/internal/toggle.ts#L231-L233), `d85944b9` `switch.ts`); not verified in browser                                                                                                             |
| **P2**   | Reconcile `data-unchecked` absence against `CONTRACT.md` / `d85944b9` `toggleDataAttrs`, and check disabled `opacity: 0.5` dark-mode contrast.                                                                                                                                                                        | Code observation (`checkbox-switch.styles.ts`, `d85944b9` `switch.ts`); not verified in browser                                                                                                                                                                 |

---

## 3. Next-pass catalog queue

Remaining foundational and core interactive controls from [packages/meowtail/src/components/index.ts](../../packages/meowtail/src/components/index.ts) and [COMPONENTS.md](../../packages/meowtail/COMPONENTS.md), ordered from L0 form/action elements to L1 interaction patterns:

1. **Form text & numeric elements (L0)**: `Textarea` (`createTextareaController`), `SearchInput` (`createSearchInputController`), `NumberInput` (`NumberInputControl`, `NumberInputDecrement`, `NumberInputIncrement`, `NumberInputValue`, `createNumberInputController`), `Slider` (`SliderControl`, `SliderTrack`, `SliderThumb`, `SliderValue`, `createSliderController`).
2. **Form wiring & native pickers (L0)**: `Field` (`FieldLabel`, `FieldDescription`, `FieldControl`, `FieldError`), `Fieldset` (`FieldsetLegend`, `FieldsetDescription`, `FieldsetContent`), `NativeSelect` (`NativeSelectOption`, `createNativeSelectController`).
3. **Action toggles & marks (L0)**: `Toggle` (`createToggleController`), `Badge`, `Link`, `Progress`, `Spinner`, `Avatar`, `StatusDot`.
4. **Selection & input patterns (L1)**: `Select` (`SelectTrigger`, `SelectValue`, `SelectIcon`, `SelectIndicator`, `SelectContent`, `SelectList`, `SelectItem`, `SelectItemLabel`, `SelectItemDescription`, `SelectGroup`, `SelectGroupLabel`, `SelectSearch`, `SelectEmpty`, `createSelectController`), `Combobox` (`ComboboxInput`, `ComboboxTrigger`, `ComboboxContent`, `ComboboxList`, `ComboboxItem`, `ComboboxItemLabel`, `ComboboxItemDescription`, `ComboboxEmpty`, `ComboboxStatus`, `createComboboxController`), `Autocomplete` (`AutocompleteInput`, `AutocompleteTrigger`, `AutocompleteContent`, `AutocompleteList`, `AutocompleteItem`, `AutocompleteItemLabel`, `AutocompleteItemDescription`, `AutocompleteEmpty`, `AutocompleteStatus`, `createAutocompleteController`), `TokenInput` (`createTokenInputController`).
5. **Disclosure, toolbar & overlays (L0/L1)**: `Collapsible` (`CollapsibleSummary`), `Accordion` (`AccordionItem`, `AccordionTrigger`, `AccordionIndicator`, `AccordionContent`, `createAccordionController`), `Toolbar` (`ToolbarGroup`, `ToolbarItem`, `ToolbarSeparator`), `Tooltip` (`TooltipTrigger`, `TooltipContent`, `createTooltipController`), `Popover` (`PopoverTrigger`, `PopoverContent`, `PopoverTitle`, `PopoverDescription`, `PopoverClose`, `createPopoverController`), `Dialog` (`DialogTrigger`, `DialogContent`, `DialogTitle`, `DialogDescription`, `DialogClose`, `DialogHeader`, `DialogPanel`, `DialogFooter`, `createDialogController`), `AlertDialog` (`AlertDialogTrigger`, `AlertDialogContent`, `AlertDialogTitle`, `AlertDialogDescription`, `AlertDialogCancel`, `AlertDialogAction`, `createAlertDialogController`), `Menu` (`MenuTrigger`, `MenuContent`, `MenuItem`, `MenuGroup`, `MenuGroupLabel`, `MenuSeparator`, `MenuSub`, `MenuSubTrigger`, `MenuSubContent`, `MenuLabel`, `MenuIcon`, `MenuShortcut`, `createMenuController`).

---

## 4. Remaining L0 form controls review (`64151be4`)

> **Preserved baseline & post-baseline fixes.** Sections 1–3 above remain the untouched `f4f165fb`
> historical baseline (`#2012`, `06cfb078`, and `857b4623` host replay). Subsequent local commits
> shipped before this addendum:
>
> - **Tabs** through `6462dce1` (including `a7d12550` keeping active/focused tabs revealed across layout/selection changes, `3eb26464` preserving imperative inline styles on `TabsList` when updating CSS tokens, and `6462dce1` distinguishing programmatic reveals from deliberate user scroll).
> - **SegmentedControl** in `ba0cb059` (scrolling focused pills into view inside the track, `flex: 1 0 auto` so pills do not overlap at narrow widths, explicit `inset: 0` on overlaid radios, computed ladder block padding for 36px/32px, and 44px coarse-pointer target rules).
> - **Checkbox / Switch** in `64151be4` (inline-grid layout aligning controls to the first line of multiline labels while centering single-line rows in 44px coarse-pointer targets, with `Switch` input anchored to cell `1 / 1` and RTL-safe; covered by `toggle-alignment.spec.ts`).

- **Meowland source reviewed**: `64151be4` (`packages/meowtail`), covering the 7 remaining L0 form controls from Section 3 items 1–2: `Textarea`, `SearchInput`, `NumberInput`, `Slider`, `Field`, `Fieldset`, and `NativeSelect`.
- **Browser coverage (all plain `test(...)` contract assertions; no `test.fail()`, no arbitrary waits)**:
  - Fixture: [foundational-form-controls.fixture.tsx](../../packages/meowtail/tests/browser/components/foundational-form-controls.fixture.tsx) (mounts all 7 controls together with `defineMeowtailTheme()` and `standardOptions`, plus state specimens; editable `Volume` and `Read-only volume` both use `defaultValue={30}`).
  - Spec: [foundational-form-controls.spec.ts](../../packages/meowtail/tests/browser/components/foundational-form-controls.spec.ts) (12 plain Playwright `test(...)` cases with `{ exact: true }` strict-mode locators and deterministic `flushResetTasks` task draining instead of `waitForTimeout`).
- **Evidence note**: Findings below separate source-level **code observations** at `64151be4` from the **host Chromium `64151be4` baseline run** recorded in Section 4.1. Runtime fixes for reset, `readOnly`/`disabled`, `multiple` focus, coarse targets, and `Slider` hover are tracked in separate workers (no runtime edits in this pass).
- **Reference boundary**: Visual hierarchy and interaction state-ladder checks follow the repo's `ui-development` and `visual-language` skills (existing Meowtail themes preserved; no new theme or `frosted-ui` runtime changes). Ongoing mechanics/ownership reference stays pinned to `vercel-labs/ui` @ `d85944b9` where previously recorded in Sections 1–2.

### 4.1 Host Chromium `64151be4` baseline (separate from upcoming runtime fixes)

On the earlier `68eb465c` revision of [foundational-form-controls.spec.ts](../../packages/meowtail/tests/browser/components/foundational-form-controls.spec.ts) run on host Chromium at `64151be4` with exact matching and no `test.fail()`, the suite reported **5 passed, 7 genuine failures**:

- **Passed (5)**
  1. `Fieldset and Field propagate labels, live errors, and disabled state across all controls`
  2. `single-line controls share outer height across schemes and densities while keeping drafts`
  3. `NumberInput, Slider, and NativeSelect keep a write made immediately after form.reset()`
  4. `field-surface roots hit 44px height and 16px font size` (coarse pointer)
  5. `readOnly Slider is visually distinguishable from an editable Slider` _(audit note: on `68eb465c`, `Read-only volume` had `defaultValue={40}` vs editable `Volume` `defaultValue={30}`, so `trackBackground` differed by fill stop; the updated fixture/spec now sets both to `30` and asserts matching values before comparing state styles, removing that false-positive path — re-run pending on host)_
- **Failed (7)**
  1. `Textarea and SearchInput keep a write made immediately after form.reset()` (`text-control.ts#L190-L210` lacks `bindFormReset` revision check)
  2. `readOnly NumberInput with steppers keeps read-only contrast and cursor` (`field-surface.styles.ts#L44,#L104` `:has(:disabled)` matches disabled steppers)
  3. `readOnly NativeSelect uses the read-only field surface` (`field-surface.styles.ts#L43` omits `${select}[data-readonly]`)
  4. `disabled single-line NativeSelect shows not-allowed cursor` (`native-input.styles.ts#L44` after `fieldSurfaceStyles` in `theme/index.ts`)
  5. `multiple NativeSelect keeps a visible focus ring on keyboard focus` (`native-input.styles.ts#L55` `box-shadow: none` after `fieldSurfaceStyles` in `theme/index.ts`)
  6. `Slider thumb shows a visible hover change` (`slider.styles.ts#L63,#L83-L87` repeats resting `uiTokens.shadow.knob`)
  7. `SearchInput control, NumberInput steppers, and Slider control meet coarse-pointer targets` (`search-input.styles.ts#L25-L32`, `number-input.styles.ts#L49-L50`, `slider.styles.ts#L32`)

Runtime fixes for these failures are owned by separate follow-up workers; this review doc records the `64151be4` baseline only.

### 4.2 Priority summary (sequenced for follow-up fixes)

| Priority | Scope                                     | Concrete issue at `64151be4`                                                                                                                                                                                                                                                                                           | Spec assertion (`foundational-form-controls.spec.ts`)                                                                                 |
| -------- | ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| **P1**   | `NumberInput` / `field-surface`           | `readOnly` `NumberInput` with steppers renders as **disabled** (`ink.tertiary`, `line.divider`, `cursor: not-allowed`): steppers get native `disabled`, matching `:has(:disabled)` after `:has([readonly])` (`field-surface.styles.ts#L44,#L104`).                                                                     | `readOnly NumberInput with steppers keeps read-only contrast and cursor`                                                              |
| **P1**   | `NativeSelect` / `field-surface`          | `readOnly` `NativeSelect` is missing from the `readOnly` selector (`field-surface.styles.ts#L43`), keeping interactive `surface.field`, `line.control`, `shadow.field`, and hover border darkening.                                                                                                                    | `readOnly NativeSelect uses the read-only field surface`                                                                              |
| **P1**   | `NativeSelect` / `theme/index.ts`         | `nativeInputStyles` (mounted at `theme/index.ts#L260`) comes **after** `fieldSurfaceStyles` (`#L214`) at zero specificity: single-line `cursor: pointer` overrides `:disabled { cursor: not-allowed }`, and `box-shadow: none` wipes out the focus ring/invalid halo on `multiple`/`size > 1`.                         | `disabled single-line NativeSelect shows not-allowed cursor` & `multiple NativeSelect keeps a visible focus ring on keyboard focus`   |
| **P1**   | `Textarea`, `SearchInput`                 | `createTextControl` (`text-control.ts#L190-L210`) does not use `bindFormReset`: its `queueMicrotask` attach misses synchronous post-mount resets, and its `setTimeout(..., 0)` reset has no `revision` guard, overwriting writes issued right after `form.reset()`.                                                    | `Textarea and SearchInput keep a write made immediately after form.reset()`                                                           |
| **P1**   | `SearchInput` (coarse pointer)            | `search-input.styles.ts#L25-L32` sets `min-height: calc(control.regular - 2px)` and hardcodes `font: type.body` (`14px`) on `<input>` rather than inheriting `touchField` (`16px`) and `control.large` (`44px`), risking iOS auto-zoom and dead top/bottom bands inside the 44px root.                                 | `SearchInput control, NumberInput steppers, and Slider control meet coarse-pointer targets`                                           |
| **P1**   | `NumberInput`, `Slider` (coarse)          | `NumberInput` steppers stay `28px` (`number-input.styles.ts#L49-L50`) and `Slider` control stays `36px`/`32px` (`slider.styles.ts#L32`) with no `@media (pointer: coarse)` rules.                                                                                                                                      | `SearchInput control, NumberInput steppers, and Slider control meet coarse-pointer targets`                                           |
| **P1**   | `Slider` (`hover`, `invalid`, `readOnly`) | Hover repeats resting `shadow.knob` (zero visual delta, `slider.styles.ts#L63,#L83-L87`); no `aria-invalid`/`data-invalid` track/thumb styling; no `[data-readonly]`/`[aria-readonly]` style rule in `slider.styles.ts` (previous host pass was confounded by `defaultValue` `40` vs `30`; re-verify at matched `30`). | `Slider thumb shows a visible hover change` & `readOnly Slider is visually distinguishable from an editable Slider at the same value` |
| **P1**   | `Slider` (RTL `step="any"`)               | `slider.tsx#L342-L350` computes `(unwrap(max) - unwrap(min)) / 100` without the finite-value fallback used in `normalize` (`#L140-L143`) and `fill` (`#L243-L246`).                                                                                                                                                    | Unit follow-up (not in browser spec)                                                                                                  |
| **P2**   | `NumberInput`                             | `NumberInputControl` binds static setup-time `value` (`number-input.tsx#L450`, relying on `sync()` subscription rather than `derived` like `SliderControl`); no `min`/`max`/`step` live reconciliation (unlike `Slider`); fixed `4.5rem` input width; nested focus ring when stepper focused while invalid.            | Follow-up unit/geometry check                                                                                                         |
| **P2**   | `Textarea`                                | `padding-block: 7px` (`native-input.styles.ts#L24`) places the first line 1px lower than single-line fields in `comfortable` (`8px` vs `7px`) and 2px lower in `compact` (`8px` vs `6px`); missing `data-filled` and dev-time accessible-name warning; `form` is fixed `string`.                                       | Visual check in `comfortable` + `compact`                                                                                             |
| **P2**   | `SearchInput`                             | `className` lands on `<div>` root while `ref`, `style`, `hidden`, and `data-*` state attributes land on `<input>` (`search-input.tsx#L55-L77`); `::-webkit-search-cancel-button` lacks `:disabled`/`[readonly]` cursor guards; `form` is fixed `string`; missing `data-filled`.                                        | Code observation                                                                                                                      |
| **P2**   | `NativeSelect`                            | `[data-readonly]` hides chevron without balancing `34px` trailing padding (`native-input.styles.ts#L37-L52`); `:disabled` keeps `ink.secondary` baked-in `selectChevron` (`tokens.ts#L367-L370`); `option:checked` uses `weight.semibold` (contrast with `fb8744ee`); `form` is fixed `string`.                        | Visual check                                                                                                                          |
| **P2**   | `Field` / `Fieldset`                      | `Field` works cleanly across all 5 controls (`field.spec.ts` + new combination test); `FieldsetDescription` always adds its `id` to `aria-describedby` even when `hidden` or empty (`fieldset.tsx#L94-L108`), and `Fieldset` omits `data-disabled` on root (relies on native `:disabled`).                             | Follow-up unit check                                                                                                                  |

### 4.3 Per-control reviews (`64151be4`)

#### Textarea

- **Files**: [textarea.tsx](../../packages/meowtail/src/components/textarea.tsx), [text-control.ts](../../packages/meowtail/src/internal/text-control.ts), [native-input.styles.ts](../../packages/meowtail/src/theme/components/native-input.styles.ts), [field-surface.styles.ts](../../packages/meowtail/src/theme/shared/field-surface.styles.ts).
- **Evidence**:
  - **Event & state ownership (bug)**: `createTextControl` (`text-control.ts#L190-L210`) bypasses `bindFormReset` (`native-form.ts`), attaching its capture-phase `reset` listener in `queueMicrotask` (misses synchronous resets right after mount and breaks if inserted after microtask) and resetting inside `setTimeout(..., 0)` without a `revision` check — overwriting a newer controller/user write issued immediately after `form.reset()`.
  - **A11y / focus / disabled / invalid**: forwards `aria-invalid`, `data-invalid`, `data-disabled`, `data-readonly`, `data-required`, preserves IME composition and leading `\n` SSR content (`textarea.tsx#L71`), and sets `:disabled { opacity: 1 }` so disabled text keeps `ink.tertiary` contrast. Missing dev-time accessible-name warning (unlike `NumberInput`/`Slider`) and `data-filled` parity. `form` is fixed `string`.
  - **Token / theme alignment**: uses `fieldSurfaceStyles` (`radius.row`, `touchField` `16px` under coarse pointer, `prefers-reduced-motion`, `forced-colors` focus outline). `native-input.styles.ts#L24` sets `padding-block: 7px` around `22px`/`20px` lines, placing the first line at `8px` from outer top vs `7px` (comfortable) / `6px` (compact) on adjacent single-line fields.
- **Recommended action**: **Fix (P1)** by migrating `createTextControl` onto `bindFormReset` with a `revision` guard; **polish (P2)** density-aware first-line padding, `form` liveness, and optional `warnWithoutName`/`data-filled`.
- **Test pointers**: existing [textarea.spec.ts](../../packages/meowtail/tests/browser/components/textarea.spec.ts), [textarea.test.tsx](../../packages/meowtail/tests/unit/components/textarea.test.tsx); new [foundational-form-controls.spec.ts](../../packages/meowtail/tests/browser/components/foundational-form-controls.spec.ts) (`Fieldset`/`Field` combination; post-reset overwrite assertion).

#### SearchInput

- **Files**: [search-input.tsx](../../packages/meowtail/src/components/search-input.tsx), [text-control.ts](../../packages/meowtail/src/internal/text-control.ts), [search-input.styles.ts](../../packages/meowtail/src/theme/components/search-input.styles.ts), [field-surface.styles.ts](../../packages/meowtail/src/theme/shared/field-surface.styles.ts).
- **Evidence**:
  - **Event & state ownership (bug)**: shares the `createTextControl` reset race and missing `revision` guard (`text-control.ts#L190-L210`).
  - **Prop split / a11y**: `className` lands on the `<div>` root while `...props` (`id`, `aria-describedby`, `aria-invalid`, `ref`, `style`, `hidden`, `data-disabled`, `data-readonly`, `data-required`, `data-invalid`) land on `<input>` (`search-input.tsx#L55-L77`). Works cleanly with `FieldControl`, though passing `hidden` or `style` targets `<input>` instead of the outer box, and `root` lacks mirrored `data-*` state attributes (CSS relies on `:has(...)`). Missing dev-time accessible-name warning.
  - **Token / theme alignment (bug)**: `search-input.styles.ts#L25-L32` sets `min-height: calc(control.regular - 2px)` and hardcodes `font: type.body / type.line.body type.sans` (`14px`) on `<input>`. Under `@media (pointer: coarse)`, `root` grows to `44px` / `16px` via `fieldSurfaceStyles`, but `<input>` stays `34px` (`30px` compact) and `14px` — causing dead touch bands inside the box and failing the `16px` iOS auto-zoom guard. `::-webkit-search-cancel-button` (`#L48-L60`) lacks `:disabled`/`[readonly]` guards for cursor/hover styling.
- **Recommended action**: **Fix (P1)** `search-input.styles.ts` to use `font: inherit` and expand `control` `min-height` to `calc(control.large - 2px)` under `@media (pointer: coarse)`, and migrate `createTextControl` onto `bindFormReset`; **polish (P2)** cancel-button disabled/readonly styling, `form` liveness, and explicit root vs control prop forwarding (`hidden`/`style`/`data-*`).
- **Test pointers**: existing [search-input.spec.ts](../../packages/meowtail/tests/browser/components/search-input.spec.ts), [search-input.test.tsx](../../packages/meowtail/tests/unit/components/search-input.test.tsx); new [foundational-form-controls.spec.ts](../../packages/meowtail/tests/browser/components/foundational-form-controls.spec.ts) (`Fieldset`/`Field`, height/density, `44px` root, post-reset overwrite, and coarse-pointer control height/`16px` font assertions).

#### NumberInput

- **Files**: [number-input.tsx](../../packages/meowtail/src/components/number-input.tsx), [numeric.ts](../../packages/meowtail/src/internal/numeric.ts), [number-input.styles.ts](../../packages/meowtail/src/theme/components/number-input.styles.ts), [field-surface.styles.ts](../../packages/meowtail/src/theme/shared/field-surface.styles.ts).
- **Evidence**:
  - **State / style collision (bug)**: under `readOnly`, `NumberInputDecrement` and `NumberInputIncrement` receive native `disabled` (`number-input.tsx#L497`). In `field-surface.styles.ts`, `${number}:has(:disabled)` (`#L44`) matches those buttons and overrides `${readOnly}` (`#L89`) at line `#L104`, painting a focusable, form-submitting `readOnly` `NumberInput` with disabled contrast (`ink.tertiary`), `line.divider` border, and `cursor: not-allowed`.
  - **Component model & live constraints**: `NumberInputControl` passes a setup-time snapshot `value: scope.state.value.value === null ? "" : String(...)` (`number-input.tsx#L450`) and relies on `subscribe(() => sync())` rather than a bound `derived` Signal (unlike `SliderControl`). Does not reconcile `local.value` when live `min`/`max`/`step` shrink/shift (unlike `Slider`). Uses `bindFormReset` with `revision` guard cleanly (`#L337-L345`).
  - **Token / theme alignment (gap)**: `font: inherit` inherits `16px` `touchField` correctly under coarse pointer, and `root` reaches `44px`. However, stepper buttons stay `28px × 28px` (`uiTokens.control.small`, `number-input.styles.ts#L49-L50`) with no `@media (pointer: coarse)` rule. Fixed `width: 4.5rem` on `control` clips wide numbers and prevents full-width `Field` layouts. Focusing a stepper inside an invalid `NumberInput` stacks both the red wrapper focus ring and the button's blue `ui.focus.ring`.
  - **Clean**: `tabular-nums`, accessible-name dev warning, `registerFieldControlId`, `badInput` draft preservation, decimal `BigInt` rounding (`numeric.ts`), `prefers-reduced-motion`.
- **Recommended action**: **Fix (P1)** `field-surface.styles.ts#L44` to scope `${number}:has([data-slot="number-input-control"]:disabled)` (not any descendant `:disabled`), and add coarse-pointer sizing for steppers; **polish (P2)** bind `value` as a `derived` Signal, decide on live `min`/`max`/`step` reconciliation parity with `Slider`, review `4.5rem` width flexibility, and deduplicate invalid + stepper focus rings.
- **Test pointers**: existing [numeric-controls.spec.ts](../../packages/meowtail/tests/browser/components/numeric-controls.spec.ts), [number-input.test.tsx](../../packages/meowtail/tests/unit/components/number-input.test.tsx); new [foundational-form-controls.spec.ts](../../packages/meowtail/tests/browser/components/foundational-form-controls.spec.ts) (`Fieldset`/`Field`, height/density, post-reset revision survival, `44px`/`16px` root, `readOnly` contrast/border/cursor, and coarse-pointer stepper height assertions).

#### Slider

- **Files**: [slider.tsx](../../packages/meowtail/src/components/slider.tsx), [numeric.ts](../../packages/meowtail/src/internal/numeric.ts), [slider.styles.ts](../../packages/meowtail/src/theme/components/slider.styles.ts).
- **Evidence**:
  - **State ladder gaps**: `slider.styles.ts` defines no `@media (pointer: coarse)` rule (control stays `36px`/`32px`), no `[aria-invalid="true"]`/`[data-invalid]` track or thumb cue (invalid state relies solely on `FieldError` copy), its `@media (hover: hover)` rule (`#L83-L87`) repeats the resting `uiTokens.shadow.knob` (`#L63`), giving zero hover feedback, and it defines no `[data-readonly]`/`[aria-readonly="true"]` style rule. _(On the initial host Chromium run of `68eb465c`, the `readOnly Slider` assertion passed because the fixture used `defaultValue={40}` vs editable `30`; the updated spec matches both to `30` and asserts equal values before comparing styles.)_
  - **Behavior bug**: RTL `ArrowLeft`/`ArrowRight` with `step="any"` (`slider.tsx#L342-L350`) calculates `(unwrap(max) - unwrap(min)) / 100` without guarding non-finite `min`/`max` (unlike `normalize` at `#L140-L143` and `fill` at `#L243-L246`).
  - **Clean**: `bindFormReset` with `revision` guard, `registerFieldControlId`, live `min`/`max`/`step` reconciliation, opaque `--meowtail-focus-halo` focus ring honoring pointer modality, `tabular-nums`, `dir="rtl"` mirroring, `prefers-reduced-motion`, and `forced-colors: active` fallback to native `<input type="range">`.
- **Recommended action**: **Fix (P1)** visible hover delta on `thumb`, invalid cue on `track`/`thumb`, `@media (pointer: coarse)` `44px` control height, finite-value fallback in RTL `step="any"`, and explicit `readOnly` styling verified at matched values (`30`).
- **Test pointers**: existing [numeric-controls.spec.ts](../../packages/meowtail/tests/browser/components/numeric-controls.spec.ts), [slider.test.tsx](../../packages/meowtail/tests/unit/components/slider.test.tsx); new [foundational-form-controls.spec.ts](../../packages/meowtail/tests/browser/components/foundational-form-controls.spec.ts) (`Fieldset`/`Field`, post-reset revision survival, `readOnly` comparison at matched `30`, hover thumb delta, and coarse-pointer control height assertions).

#### Field

- **Files**: [field.tsx](../../packages/meowtail/src/components/field.tsx), [field-control-context.ts](../../packages/meowtail/src/internal/field-control-context.ts), [field.styles.ts](../../packages/meowtail/src/theme/components/field.styles.ts).
- **Evidence**:
  - **Clean wiring & ownership**: reliably links `FieldLabel` (`htmlFor`), `FieldDescription`, and `FieldError` (descriptions sorted before errors in `aria-describedby`, `field.tsx#L156-L157`), preserves authored IDs and manual `aria-describedby`, supports `registerFieldControlId` for composite controls (`NumberInput`, `Slider`), and keeps `data-invalid` on `field.root` synced with `aria-invalid` on the child control. `field.styles.ts` uses only `uiTokens` with `overflow-wrap: anywhere` and clean spacing.
  - **Minor notes (P2)**: `Field` intentionally does not own `disabled`/`readOnly` propagation (`Fieldset` owns group `disabled`, each control owns its own `disabled`/`readOnly`). When `invalid={false}` is passed explicitly alongside non-empty `FieldError` children, `FieldError` stays visible and referenced in `aria-describedby` (tested intentionally in `field.test.tsx#L174`). `FieldError` carries no default `role="alert"` (avoids noisy duplicate announcements alongside `Form` summaries).
- **Recommended action**: **Clean** (no blocking bugs found in `Field` itself; downstream visual/state bugs live in the child control styles). Keep explicit `invalid={false}` + visible `FieldError` contract documented.
- **Test pointers**: existing [field.spec.ts](../../packages/meowtail/tests/browser/components/field.spec.ts), [field.test.tsx](../../packages/meowtail/tests/unit/components/field.test.tsx); new [foundational-form-controls.spec.ts](../../packages/meowtail/tests/browser/components/foundational-form-controls.spec.ts) (live error/description/label propagation across all 5 controls).

#### Fieldset

- **Files**: [fieldset.tsx](../../packages/meowtail/src/components/fieldset.tsx), [fieldset.styles.ts](../../packages/meowtail/src/theme/components/fieldset.styles.ts).
- **Evidence**:
  - **Clean native semantics**: wraps `<fieldset>`, `<legend>`, `<p>`, and `<div>`, deduplicating explicit and registered `aria-describedby` IDs, applying native `disabled` propagation to all descendant controls (confirmed across `Textarea`, `SearchInput`, `NumberInput` + steppers, `Slider`, and `NativeSelect`), and dimming `legend` via `:disabled > legend`.
  - **Minor gaps (P2)**: `FieldsetDescription` (`fieldset.tsx#L94-L108`) unconditionally registers its `id` in `aria-describedby` even if `hidden` or empty (unlike `FieldDescription`). `Fieldset` omits `data-disabled` on root (relies on native `:disabled`). `FieldsetDescription.id` is fixed-for-mount `string` (documented in JSDoc). `FieldsetDescription` stays `ink.secondary` when disabled (legible, minor contrast choice).
- **Recommended action**: **Mostly clean**; **polish (P2)** skip `hidden`/empty `FieldsetDescription` IDs in `aria-describedby` to match `FieldDescription`, and optionally mirror `data-disabled` on root.
- **Test pointers**: existing [toggles.spec.ts](../../packages/meowtail/tests/browser/components/toggles.spec.ts), [layout.test.tsx](../../packages/meowtail/tests/unit/components/layout.test.tsx); new [foundational-form-controls.spec.ts](../../packages/meowtail/tests/browser/components/foundational-form-controls.spec.ts) (group name, description, native disabled propagation across all 5 controls, and empty `FormData` assertion).

#### NativeSelect

- **Files**: [native-select.tsx](../../packages/meowtail/src/components/native-select.tsx), [native-input.styles.ts](../../packages/meowtail/src/theme/components/native-input.styles.ts), [field-surface.styles.ts](../../packages/meowtail/src/theme/shared/field-surface.styles.ts), [theme/index.ts](../../packages/meowtail/src/theme/index.ts).
- **Evidence**:
  - **Cascade & state-ladder bugs (P1)**:
    1. `field-surface.styles.ts#L43` omits `${select}[data-readonly]` from `readOnly`, so read-only `NativeSelect` keeps editable `surface.field`, `line.control`, `shadow.field`, and hover border darkening (only losing the chevron and setting `cursor: default`).
    2. `theme/index.ts` mounts `fieldSurfaceStyles` (`#L214`) **before** `nativeInputStyles` (`#L260`), and both use zero-specificity `:where(...)`. Consequently, `native-input.styles.ts#L44` `cursor: pointer` overrides `fieldSurfaceStyles` `:disabled { cursor: not-allowed }` on single-line selects, and `native-input.styles.ts#L55` `box-shadow: none` wipes out the focus ring and invalid focus halo on `multiple`/`size > 1` selects.
  - **Token / visual polish (P2)**: `[data-readonly]` removes the chevron (`background-image: none`) while keeping `34px` trailing padding (`native-input.styles.ts#L37-L52`), leaving an empty icon gap; `:disabled` retains the baked-in `ink.secondary` `selectChevron` (`tokens.ts#L367-L370`); `multiple`/`size > 1` `option:checked` uses `weight.semibold` (`native-input.styles.ts#L65`, contrast with `fb8744ee`). `form` is fixed `string`.
  - **Clean**: `bindFormReset` (`defer: "task"`) with `revision` guard, `readOnly` suspends `required` validation while retaining submission, `MutationObserver` sync for dynamic options, RTL logical padding and chevron flip, `forced-colors: active` fallback to `appearance: auto`, and `touchField` `16px` / `44px` under coarse pointer.
- **Recommended action**: **Fix (P1)** add `${select}[data-readonly]` to `field-surface.styles.ts#L43`, guard single-line `cursor: pointer` with `:not(:disabled):not([data-readonly])`, and limit `box-shadow: none` on `multiple`/`size > 1` to resting/non-focus states (or reorder fragments so `fieldSurfaceStyles` wins state rules); **polish (P2)** trailing padding on `[data-readonly]`, muted disabled chevron, `option:checked` weight consistency, and `form` liveness.
- **Test pointers**: existing [select.spec.ts](../../packages/meowtail/tests/browser/components/select.spec.ts), [select.test.tsx](../../packages/meowtail/tests/unit/components/select.test.tsx); new [foundational-form-controls.spec.ts](../../packages/meowtail/tests/browser/components/foundational-form-controls.spec.ts) (`Fieldset`/`Field`, height/density, post-reset revision survival, `44px`/`16px`, `readOnly` surface, disabled single-line cursor, and `multiple` focus-ring assertions).

---

## 5. Action toggles & marks review (`fe7f2470`)

> **Verified after the third pass.** At 940px and 360px, all seven themes in light and dark distinguished Toggle hover from active press. Filtering and navigation remained functional. Chromium passed 115 targeted cases including image recovery, indeterminate progress and reduced motion. The package passed 1,039 unit tests. The seven existing gzip overruns remain open.

### Baseline observations

- **Rendered facts (host Chromium).** Toggle hover and momentary press (`:active`) fills were identical across all 14 baseline combinations, and the selected (pressed) state remained intact. The passive gray pill Badge competed visually with Toggle. Filter clicks worked, and the Standard report fit at 360px.
- **External comparison scope (host-confirmed).** Direct comparisons exist in `packages/core/src/components/{toggle,avatar,progress}/*.ts` for Toggle pressed, Avatar loading, and Progress indeterminate behavior, respectively. Use the pinned `vercel-labs/ui` reference for behavior. Meowtail's themes govern appearance. Badge, Link, Spinner, and StatusDot are evaluated against the local Meowtail contract. [Vercel UI SDK at `d85944b9462a77849e8809ce5025a7ef3f87b7eb`](https://github.com/vercel-labs/ui/tree/d85944b9462a77849e8809ce5025a7ef3f87b7eb)
- **Toggle and Badge (code).** Interactive Toggle defaults to a native button with `aria-pressed` and `data-pressed`. The host owns a supplied `pressed` value. Otherwise Toggle owns the value and applies changes after the cancelable callback. The theme uses `surface.fill` at rest, `state.hover` on unpressed hover, and an accent fill and edge for persistent selection, with its own pressed-hover fill. There is no dedicated momentary `:active` rule. A passive Badge is a span for a count or short fact. Its default soft neutral fill and pill shape match the resting Toggle, and removal is an optional separate button. [Toggle source](../../packages/meowtail/src/components/toggle.tsx), [Toggle styles](../../packages/meowtail/src/theme/components/toggle.styles.ts), [Badge source](../../packages/meowtail/src/components/badge.tsx), [Badge styles](../../packages/meowtail/src/theme/components/badge.styles.ts)
- **Link and Avatar (code).** Link is a native anchor with an underline and a visible focus treatment. Avatar exposes the identity name on its root, renders initials under the image, and hides the image on error. [Link source](../../packages/meowtail/src/components/link.tsx), [Link styles](../../packages/meowtail/src/theme/components/link.styles.ts), [Avatar source](../../packages/meowtail/src/components/avatar.tsx), [Avatar styles](../../packages/meowtail/src/theme/components/avatar.styles.ts)
- **Progress, Spinner, and StatusDot (code).** Progress uses a named native `<progress>`. Omitting `value` gives an indeterminate bar, and the ring fill uses a computed share. Spinner uses `role="status"`, with label text supplied as children and a decorative icon. StatusDot is decorative and paints host-supplied `WorkStatus` in dot, glyph, or step form. The host supplies adjacent status text. [Progress source](../../packages/meowtail/src/components/progress.tsx), [Progress styles](../../packages/meowtail/src/theme/components/progress.styles.ts), [Spinner source](../../packages/meowtail/src/components/spinner.tsx), [StatusDot source](../../packages/meowtail/src/components/status-dot.tsx), [Status vocabulary](../../packages/meowtail/CONTRACT.md#status-vocabularies)

### Actionable decisions and cross-control rules for dense reports

- **Separate filters from metadata.** Give enabled Toggle a distinct hover fill and a stronger momentary `:active` fill in both pressed and unpressed states. Reserve the accent fill and edge for persistent selection and keep keyboard focus visible. Use quiet, small Badges for secondary counts or categories beside filters.
- **Keep row labels primary.** Use underlined Link text for inline destinations. Use a small Avatar alongside a visible name when the image helps identify the person, and keep the footprint stable through loading and error.
- **Use one inline work indicator per row.** Pair a plain StatusDot with readable status text, keeping `returned` distinct from `success`. Use a thin, named Progress bar when a measured amount helps scan the row. For an unknown amount, use a labeled Spinner for waiting or a named indeterminate bar when the progress track matters. Place shared loading feedback at table level and reserve rings, halos, and step glyphs for summaries or execution detail.
- **What to retest.** Across all 14 baseline combinations, confirm distinct Toggle hover and momentary `:active` fills with persistent selection intact. Check that interactive Toggle reads distinctly from passive Badge, filter clicks still work, the Standard report fits at 360px, and inline status, progress, and loading remain stable as rows update.

## 6. Selection and input patterns (baseline `9d5854c0`)

The schedule form pairs a button picker with an editable team picker, a free subject and multiple labels. The pinned Vercel UI SDK keyboard implementation informed the comparison. Meowtail keeps its own form values, host filtering and theme roles.

- **Select.** A check marks the saved choice. Arrow keys move the keyboard target independently of hover. Reconcile focus when options disappear and keep the destination visible while scrolling. Allow open options to wrap so names with a common prefix stay distinguishable.
- **Combobox.** A draft that no longer identifies the selected team must exclude the old key from form data. Test the optional trigger beside a plain input and verify the native fallback with JavaScript off and the theme enabled.
- **Autocomplete.** Preserve arbitrary subject text. Compare modified navigation with a native input at the same caret position and selection direction.
- **TokenInput.** Verify committed labels separately from the draft. Guard composition and locked states, and restore editing focus on label clicks.

In Chromium at 800px and 360px across seven themes and both schemes, page overflow was absent before and after. Yet the team trigger fell below its input in all 28 baseline cases. It stayed inside after the change, and all 14 wide pairs aligned. Shift+ArrowDown reopened both closed suggestion lists in 28 cases before and none after. Verify component boundaries and submission directly. See [the comparison guidance](../../.agents/skills/visual-language/references/styles-and-controls.md) for transferable checks.

The package passed 1,076 unit tests and 53 targeted Chromium cases. Physical input methods, screen readers and other engines remain unverified. Seven gzip limits remain exceeded.

## 7. Disclosure, toolbar and overlays (baseline `e5155046`)

A local delivery report combined eight components using existing theme parts. The Vercel UI SDK toolbar model informed keyboard review. Meowtail keeps native editing keys and its own disabled-item rules.

- **Accordion and Collapsible.** Adjacent build identifiers differed only at the suffix. The narrow Standard view clipped text at 344px while the text extended to 447px, even though both page and summary reported zero overflow. Let the item shrink and wrap, then measure the actual last character against the clipping ancestor. Nested disclosure toggling and preservation already worked.
- **Toolbar and Menu.** Moving right from Done inside the schedule popover used to close it and focus View in the parent toolbar. Restrict navigation to the surface that owns focus. Menu labels follow the reading direction. Existing menu dismissal and keyboard movement passed as controls.
- **Popover and Tooltip.** Wrap long content, anchor the transform origin to placement and preserve edges in forced colors. When focus was on Schedule and the mouse revealed the Refresh hint, Escape moved focus to Refresh. Keep focus on Schedule.
- **Dialog and AlertDialog.** Allow scrolling plain content in a short window and return focus to the actual opener when two triggers share one dialog. Cancel already received initial focus. Escape closed the inner alert before the parent. Verify the next action after each exit.

Chromium covered seven themes in light and dark at 360px and 820px. Clipped identifiers fell from 14 narrow cases to zero. Both incorrect focus destinations went from 28 cases each to zero. The package passed 1,083 unit tests and 99 targeted Chromium cases. Other engines and physical assistive devices were not tested. Seven existing gzip overruns remain. See [clipping checks](../../.agents/skills/visual-language/references/scenarios-and-validation.md) and [focus return](../../.agents/skills/visual-language/references/styles-and-controls.md).
