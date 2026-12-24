# Meowtail foundational controls review (`f4f165fb`)

- Date: 2026-12-24
- Meowland source verified: `f4f165fb` (`packages/meowtail`)
- Ongoing reference: `vercel-labs/ui` (pinned local reference `~/workspaces/vercel-ui` @ `d85944b9462a77849e8809ce5025a7ef3f87b7eb` / `d85944b9`, host-verified directly against source; earlier contract basis recorded in [CONTRACT.md](../../packages/meowtail/CONTRACT.md) and [UI foundations](../designs/2026-12-01-meowtail-ui-foundations.md) at `6965fac689a248d9385d23afae296f30ed2e44ac`)
- Scope: documentation-only review. No component source, styles, tests, themes, or upstream reference files were changed.

> **Reference boundary.** Vercel UI SDK is referenced strictly for implementation mechanics,
> geometry, keyboard and accessibility behavior, interaction contracts, state ownership, and
> structural patterns—never for visual imitation or new theme creation. Existing Meowtail themes
> remain intact.

## Evidence labels

Every review separates evidence by how it was obtained:

- **Code observation**: read directly from Meowland source, styles, catalog, or test files at `f4f165fb`, or host-verified directly against `vercel-labs/ui` (`~/workspaces/vercel-ui`) at `d85944b9462a77849e8809ce5025a7ef3f87b7eb`.
- **Rendered fact**: measured in a real browser (the `#2012` isolated Chromium baseline supplied for this review).
- **Existing test coverage**: assertions present in repository unit or Playwright specs at `f4f165fb` (not re-executed in this documentation-only pass).
- **Not verified**: behavior not yet observed in a real browser.

Priorities use three levels: **P0** (broken interaction, accessibility, or geometry contract in user-facing behavior), **P1** (concrete bug, drift, or missing browser verification on a real edge case), **P2** (consistency, cleanup, or speculative hardening).

---

## Summary of priorities

| Control          | Exported root                      | Key priority items                                                                                                                                                                                                                                                |
| ---------------- | ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tabs             | `Tabs`                             | **P0** (in flight separately): gap/intrinsic-width indicator misalignment; keyboard reveal on `End` overflow. **P1**: expand browser tests for gap/intrinsic/dynamic invalidation; **P2**: check unconditional `TabsPanel` `tabIndex={0}` and `hiddenUntilFound`. |
| SegmentedControl | `SegmentedControl`                 | **P1**: inherited `RadioGroup` comparator bug; **P2**: explicit `inset: 0` on overlaid radio `<input>`, coarse-pointer/narrow browser check, evaluate optional `followHover`/indicator only if needed.                                                            |
| Button           | `Button`                           | **P1**: stale `CONTRACT-STATUS.md` / `contract-baseline.json` `literal-copy: fallback: "Button"` entry; **P2**: evaluate `focusableWhenDisabled` / delayed `pendingAnnouncement`, verify `forced-colors` contrast, reactive `warnWithoutName`.                    |
| IconButton       | _(merged into `Button`)_           | **P1**: stale `COMPONENTS.md` line 167 prose telling readers to "use IconButton"; **P2**: verify `icon-small`/`icon-large` centering & touch coverage.                                                                                                            |
| Input            | `Input`                            | **P1**: browser verification of IME composition, controlled rejection + caret preservation across `type="email"`; **P2**: consider `data-filled` parity and `form` liveness alignment.                                                                            |
| Checkbox         | `Checkbox`                         | **P1**: reconcile `data-unchecked` absence vs `CONTRACT.md` (and `d85944b9` `checkedAttrs`) and confirm Enter/Space rules; **P2**: label-less coarse-pointer hit area, dark disabled contrast, `aria-readonly` AT check.                                          |
| Radio            | `RadioGroup` _(no `Radio` export)_ | **P1**: comparator bug in `radio-group.tsx` (`compareDocumentPosition` returns `1` for equal nodes); **P2**: add `prefers-reduced-motion` / `forced-colors` rules, check `data-unchecked` parity, align `name`/`form` liveness.                                   |
| Switch           | `Switch`                           | **P1**: coarse-pointer hit area of `input` (20px tall inside 44px `root`); verify explicit `aria-checked="true" \| "false"` parity and AT behavior; **P2**: check `data-unchecked` parity and disabled dark contrast.                                             |

---

## 1. Tabs (baseline `#2012`; implementation in flight separately)

> **Status.** The `#2012` browser study below is logged as the baseline. Tabs implementation and
> refactoring are **in flight separately** and are not part of this documentation-only change.

- **Exported names** ([tabs.tsx](../../packages/meowtail/src/components/tabs.tsx), [index.ts](../../packages/meowtail/src/components/index.ts)):
  - Components/parts: `Tabs`, `TabsList`, `TabsIndicator`, `TabsTab`, `TabsPanel`
  - Controller & token refs: `createTabsController`, `tabsCount`, `tabsIndex` ([tabs.options.ts](../../packages/meowtail/src/components/tabs.options.ts))
  - Types: `TabsActivation`, `TabsChangeReason`, `TabsController`, `TabsOrientation`, `TabsPanelProps`, `TabsPanelState`, `TabsPartProps`, `TabsProps`, `TabsState`, `TabsTabProps`, `TabsTabState`
- **Source & theme files**:
  - [tabs.tsx](../../packages/meowtail/src/components/tabs.tsx)
  - [tabs.options.ts](../../packages/meowtail/src/components/tabs.options.ts)
  - [tabs.styles.ts](../../packages/meowtail/src/theme/components/tabs.styles.ts)
  - [roving-focus.ts](../../packages/meowtail/src/behaviors/roving-focus.ts)
- **Vercel UI SDK counterpart (`d85944b9`, host-verified)**:
  - Files: `packages/core/src/components/tabs/tabs.ts`, `packages/core/src/components/tabs/tabs-parts.ts`, `packages/core/src/foundation/selection/indicator.ts`, `packages/web/src/entries/tabs.ts`
  - Exports/slots: `tabs` primitive, `createTabsController`; slots `root`, `list`, `tab`, `panel`, `indicator`, `tab-icon`; web entry defines `<ui-tabs>`.
  - Code observations: `tabsIndicator` uses `bindIndicator` (`foundation/selection/indicator.ts`), measuring `layoutBox(item, list)` via `ResizeObserver` on `[list, ...items]`, `MutationObserver` on `dir`, and `onTabsChange`, batched via `queueMicrotask`. It writes `--active-tab-{left,right,top,bottom,width,height}`, `data-visible`, and `data-activation-direction`. Because `bindIndicator` does not observe CSS `gap`/style changes on a fixed-size list when neither the list nor any item resizes, a live gap-only change leaves a stale position—matching the `#2012` rendered fact (8px stale position). Uses `createRovingFocus` + `scrollToShow`, RTL via `isRTL`, and supports `activation: "automatic" | "manual"`, `hiddenUntilFound`, and `keepMounted`.

### Rendered facts (`#2012` isolated Chromium baseline)

Tested real UI SDK Web @ `d85944b9` and Meowtail Standard @ `f4f165fb` in isolated Chromium:

- Selection should be treated as a relationship to the rendered tab: CSS selected edge for simple states, optional measured indicator for animated ones.
- On three equal tabs with a 12px gap, the third tab's indicator started 8px off.
- Under intrinsic widths, the active button measured 183.48px vs indicator line 119.81px (left error +38.50px, right error -25.17px).
- Vercel UI SDK aligned at rest, but changing gap alone on a live fixed-size list produced an 8px stale position.
- CSS alone did not fully reveal the last tab on `End` key navigation.
- Implementation guidance from baseline: preserve public slots and manual selection; test dynamic geometry, keyboard reveal, RTL, and reduced motion before promoting a general rule.

### Code observations (`f4f165fb`)

- **Indicator geometry**: `tabsStyles` ([tabs.styles.ts](../../packages/meowtail/src/theme/components/tabs.styles.ts#L13-L39)) uses `grid-template-columns: repeat(${tabsCount}, minmax(0, 1fr))` with `width: fit-content; max-width: 100%` and positions `TabsIndicator` via `width: calc(100% / ${tabsCount})` and `transform: translateX(calc(${tabsIndex} * 100%))` (mirrored for `:dir(rtl)`). Because both width and offset assume equal columns with zero gap, any gap or intrinsic column width produces the `#2012` error.
- **No scroll overflow / reveal**: `tabsStyles` defines no horizontal scroll container (`overflow-x`) on `TabsList`, and `tabs.tsx` calls `roving.focus` without `scrollIntoView` or overflow reveal logic.
- **Manual vs automatic activation**: `Tabs` supports `activation?: MaybeSignal<"automatic" | "manual">` (default `"automatic"`). `createRovingFocus` handles `ArrowRight`/`ArrowLeft` (RTL-aware via `getComputedStyle(el).direction`), `ArrowDown`/`ArrowUp`, `Home`, and `End`.
- **DOM order & SSR**: `refreshOrder()` sorts with proper `FOLLOWING`/`PRECEDING`/`0` comparison (`MutationObserver` + `queueMicrotask`). `tabsCount` and `tabsIndex` are written via `deferStaticAttribute` on `TabsList`.
- **ARIA & slots**: `Tabs` renders `data-slot="tabs"`, `role="tablist"`, `role="tab"` (`aria-controls`, `aria-selected`, `aria-disabled`, `data-selected`, `data-disabled`, roving `tabIndex`), `aria-hidden="true"` indicator, and `role="tabpanel"` (`aria-labelledby`, `hidden`). `TabsPanel` sets `tabIndex: props.tabIndex ?? 0` unconditionally, even when it holds focusable descendants.
- **Stationary labels**: Commit `fb8744ee` removed `font-weight: semibold` on selected tabs so label width does not shift on selection.
- **Motion & coarse pointer**: `tabs.styles.ts` respects `prefers-reduced-motion: reduce`, `forced-colors: active`, and sets `min-height: 44px` on `tabsPartRefs.tab` under `@media (pointer: coarse)`.
- **Existing test coverage** (not re-run here): [tabs.test.tsx](../../packages/meowtail/tests/unit/components/tabs.test.tsx) (7 tests), [tabs.spec.ts](../../packages/meowtail/tests/browser/components/tabs.spec.ts), [tabs-layout.spec.ts](../../packages/meowtail/tests/browser/components/tabs-layout.spec.ts). Note: `tabs-layout.spec.ts` asserts alignment only on the equal-width, zero-gap `tabs` story.

### Preserve

- Public slots (`tabs`, `tabs-list`, `tabs-indicator`, `tabs-tab`, `tabs-panel`), `createTabsController`, and `agent: ["setValue"]`.
- Manual and automatic activation modes (`activation`), mounted panel state retention (`hidden`), ShadowRoot-safe focus, RTL arrow mirroring, and `deferStaticAttribute` SSR output.
- Non-shifting font weight on selection (`fb8744ee`) and `prefers-reduced-motion` / `forced-colors` rules.

### Fix or verify

| Priority | Action                                                                                                                                                                                                        | Basis                                                               |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| **P0**   | Replace equal-division `tabsCount`/`tabsIndex` indicator math with rendered-tab relationship (CSS edge or measured indicator invalidated on resize, font, gap, and list mutations). _(In flight separately.)_ | `#2012` rendered facts; `tabs.styles.ts`                            |
| **P0**   | Ensure `End`/keyboard navigation fully reveals the focused tab when the list overflows horizontally. _(In flight separately.)_                                                                                | `#2012` rendered facts; `tabs.styles.ts`                            |
| **P1**   | Expand browser tests beyond zero-gap equal columns to cover gap changes, intrinsic widths, dynamic tab insertion/removal, keyboard reveal (`scrollToShow`-equivalent behavior), RTL, and reduced motion.      | `#2012` baseline; `tabs-layout.spec.ts`; `d85944b9` `bindIndicator` |
| **P2**   | Verify whether unconditional `TabsPanel` `tabIndex={0}` matches intended focus order when panels contain focusable controls, and whether `hiddenUntilFound` is needed beyond `hidden`.                        | Code observation (`tabs.tsx`; `d85944b9` `tabs-parts.ts`)           |

---

## 2. Foundational controls

### 2.1 SegmentedControl

- **Exported names** ([segmented-control.tsx](../../packages/meowtail/src/components/segmented-control.tsx), [index.ts](../../packages/meowtail/src/components/index.ts)):
  - Components/parts: `SegmentedControl`, `SegmentedControlLabel`, `SegmentedControlList`, `SegmentedControlItem`, `SegmentedControlItemLabel`, `SegmentedControlItemCount`
  - Controller: `createSegmentedControlController`
  - Types: `SegmentedControlController`, `SegmentedControlProps`, `SegmentedControlLabelProps`, `SegmentedControlItemProps`, `SegmentedControlItemLabelProps`, `SegmentedControlPartProps`
  - Note: `SegmentedControl.meta.parts` also declares `"itemContent"` and `"itemDescription"` (painted/used through `RadioGroup` delegation), with no separate exported `SegmentedControlItemContent` or `SegmentedControlItemDescription` components.
- **Source & theme files**:
  - [segmented-control.tsx](../../packages/meowtail/src/components/segmented-control.tsx) (delegates to [radio-group.tsx](../../packages/meowtail/src/components/radio-group.tsx))
  - [segmented-control.styles.ts](../../packages/meowtail/src/theme/components/segmented-control.styles.ts)
- **Vercel UI SDK counterpart (`d85944b9`, host-verified)**:
  - Files: `packages/core/src/components/segmented-control/segmented-control.ts`, `packages/core/src/foundation/selection/indicator.ts`, `packages/web/src/entries/segmented-control.ts`
  - Exports/slots: `@experimental` `segmentedControl` primitive, `createSegmentedControlController`; slots `root`, `item`, `input`, `indicator`; web entry defines `<ui-segmented-control>`.
  - Code observations: composes `radioGroupApi` + `radioSlots` (`role="radiogroup"` / `role="radio"`, both arrow axes move, disabled items skipped, hidden native `<input type="radio">` for form submit/reset/validation) plus `bindIndicator` writing `--segmented-control-indicator-{left,right,top,bottom,width,height}`, `data-visible`, `data-activation-direction`, and optional `followHover`. Meowtail similarly delegates to `RadioGroup`, but paints the selected thumb directly on `item[data-checked]` rather than driving a measured indicator.

#### Code observations

- Reuses `RadioGroup` via `radioGroupPresentation.Provider`, inheriting native `<fieldset>` + `<input type="radio">`, `role="radiogroup"`, roving focus, cancelable `onValueChange`, `readOnly` support, form reset, and `agent: ["setValue"]`.
- `SegmentedControlLabel` is visually hidden (`clip-path: inset(50%)`), while `SegmentedControlItemCount` prepends `" "` inside the radio label so the count stays part of the accessible name.
- `SegmentedControlList` is a flex track (`gap: 2px; padding: uiTokens.control.trackInset`) with concentric radii (`calc(controlSmall + trackInset)` outside, `radius.controlSmall` inside). Unlike `Tabs`, there is **no sliding indicator**: each selected `itemContent` paints `control.thumb` and `shadow.thumb` directly when `item[data-checked]`, so it avoids the `#2012` indicator drift by construction.
- Total track height at default density is `30px` (`calc(control.regular - 2 * trackInset)`) + `2 * 3px` = `36px`, matching the `control.regular` ladder.
- The overlaid `<input type="radio">` uses `position: absolute; opacity: 0; width: 100%; height: 100%` without explicit `inset: 0` (relies on static position at top-start of `item`).
- Inherits `RadioGroup`'s `compareDocumentPosition` comparator and fixed-for-mount `name`/`form` typing (see [2.6 Radio](#26-radio-radiogroup)).
- No `@media (pointer: coarse)` height rule exists in `segmented-control.styles.ts`.

#### Rendered facts

- **Not freshly measured** in `#2012` or in this documentation-only pass.
- **Existing test coverage**: [segmented-control-v2.test.tsx](../../packages/meowtail/tests/unit/components/segmented-control-v2.test.tsx) (2 tests), [toolbar-segmented.spec.ts](../../packages/meowtail/tests/browser/components/toolbar-segmented.spec.ts) (3 tests covering embedded toolbar key separation, RTL arrow navigation, external `form` reassignment reset, and Shift+Tab entry into an unselected group).

#### Preserve

- Full delegation to native `RadioGroup` semantics, form submission/reset, and `readOnly` handling.
- Direct thumb painting on `item[data-checked]` (stationary, no stale transform geometry) and concentric track/thumb radii.
- Non-shifting selected font weight (`fb8744ee`) and count inclusion in accessible name.

#### Fix or verify

| Priority | Action                                                                                                                                                                                     | Basis                                                                   |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------- |
| **P1**   | Fix the inherited `compareDocumentPosition` comparator in `radio-group.tsx` (tracked under Radio).                                                                                         | Code observation (`radio-group.tsx#L154`)                               |
| **P2**   | Add explicit `inset: 0` on `${part.item} > input` so static-position drift cannot occur if `item` gains padding or leading content.                                                        | Code observation (`segmented-control.styles.ts`)                        |
| **P2**   | Verify coarse-pointer hit area and long-label / overflow behavior at 375px–390px in a real browser; note `d85944b9`'s `bindIndicator`/`followHover` if an animated thumb is ever proposed. | Not verified in browser; `d85944b9` `segmented-control.ts` (code basis) |

---

### 2.2 Button

- **Exported names** ([button.tsx](../../packages/meowtail/src/components/button.tsx), [index.ts](../../packages/meowtail/src/components/index.ts)):
  - Component: `Button`
  - Options & controller: `buttonOptions`, `createButtonController`
  - Types: `ButtonProps`, `ButtonState`, `ButtonController`, `ButtonActionReason`
- **Source & theme files**:
  - [button.tsx](../../packages/meowtail/src/components/button.tsx)
  - [button.options.ts](../../packages/meowtail/src/components/button.options.ts)
  - [button.styles.ts](../../packages/meowtail/src/theme/components/button.styles.ts)
- **Vercel UI SDK counterpart (`d85944b9`, host-verified)**:
  - Files: `packages/core/src/components/button/button.ts`, `packages/web/src/entries/button.ts`
  - Exports/slots: `@stable` `button` primitive; slot `root`; web entry defines `<ui-button>`.
  - Code observations: supports `disabled`, `focusableWhenDisabled` (uses `aria-disabled` instead of native `disabled` so focus and tooltips remain intact), `type`, async pending state (`aria-disabled="true"`, `aria-busy="true"`, `data-pending`, `pendingAnnouncement` defaulting to `"Loading"` after 1s), error state, and `watchFormDisabled` for ancestor `<fieldset disabled>`. Both systems keep focus while pending; Meowtail uses native `disabled` when disabled on `<button>` (and `aria-disabled` + `tabIndex: -1` under `render`) and announces failures immediately with `actionError`.

#### Code observations

- Renders native `<button type="button">` by default with `variant` (`solid`, `soft`, `outline`, `quiet`), `tone` (`neutral`, `accent`, `danger`), and `size` (`small`, `default`, `large`, `icon`, `icon-small`, `icon-large`).
- Supports `render(props, state)` polymorphism. When `render` is provided, `Button` adds `aria-disabled` and `tabIndex: -1` while disabled; the caller's `render` callback owns stripping `href` or adding `role="link"`/`role="button"` as needed.
- Async `onAction` sets `data-pending` and `aria-busy="true"` without setting native `disabled` (preserving focus), ignores repeat clicks/keys during pending/invoking, and announces rejections assertively via `createAnnouncements` with `unwrap(labels)?.actionError ?? "Action failed."` ([button.tsx](../../packages/meowtail/src/components/button.tsx#L62)).
- `createButtonController()` exposes `press()`, `focus()`, `isPending()`; root declares `agent: ["press", "focus"]`.
- `button.styles.ts` uses zero-specificity `:where(...)` base rules, `uiTokens.button.*` press offset/strokes/shadows, and `prefers-reduced-motion: reduce`. It has no dedicated `@media (forced-colors: active)` block and relies on system defaults plus the outline focus ring.
- **Stale audit baseline**: [CONTRACT-STATUS.md](../../packages/meowtail/CONTRACT-STATUS.md#L63) and [contract-baseline.json](../../packages/meowtail/tests/unit/contract-baseline.json#L2151-L2155) still list `literal-copy: fallback: "Button"` for `button`, even though `button.tsx` currently contains no `?? "Button"` fallback (line 62 uses `"Action failed."`).
- `button.styles.ts` has no built-in `@media (pointer: coarse)` 44px rule; per [packages/meowtail/AGENTS.md](../../packages/meowtail/AGENTS.md), page compositions own touch target sizing (`page-actions-touch.spec.ts` enforces 44px on key compositions).

#### Rendered facts

- **Not freshly measured** in `#2012` or in this documentation-only pass.
- **Existing test coverage**: [button.test.tsx](../../packages/meowtail/tests/unit/components/button.test.tsx) (2 tests), [foundation.spec.ts](../../packages/meowtail/tests/browser/components/foundation.spec.ts) (pending focus retention, failure alert, recovery, disabled, RTL order), [controls-optics.spec.ts](../../packages/meowtail/tests/browser/geometry/controls-optics.spec.ts) (single-line centering within <1px and shared row height at 1280px and 375px), [page-actions-touch.spec.ts](../../packages/meowtail/tests/browser/components/page-actions-touch.spec.ts) (44px touch area on output/code/page-header/toolbar actions).

#### Preserve

- Independent `variant` × `tone` × `size` option axes and zero-specificity base rules.
- Pending state keeping focus without native `disabled`, swallowing repeat activation, and announcing failures via the shared announcer.
- `render(props, state)` polymorphism, controller cancellation, and `agent: ["press", "focus"]`.

#### Fix or verify

| Priority | Action                                                                                                                                                                                                               | Basis                                                          |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| **P1**   | Reconcile stale `literal-copy: fallback: "Button"` in `CONTRACT-STATUS.md` / `contract-baseline.json` (and verify whether `?? "Action failed."` satisfies the `labels` rule).                                        | Code observation (`button.tsx#L62`, `CONTRACT-STATUS.md#L63`)  |
| **P2**   | Evaluate whether `focusableWhenDisabled` and delayed `pendingAnnouncement` (as in `d85944b9` `button.ts`) are needed for tooltip/focusable-disabled actions, and check `watchFormDisabled` parity on `render` links. | Code observation (`button.tsx`; `d85944b9` `button.ts`)        |
| **P2**   | Verify `forced-colors: active` contrast for `solid` and `soft` variants in a real browser (no explicit forced-colors block in `button.styles.ts`).                                                                   | Code observation (`button.styles.ts`); not verified in browser |
| **P2**   | Consider whether `warnWithoutName` should observe reactive `size` signals or live `aria-label` updates (currently setup-time only).                                                                                  | Code observation (`button.tsx#L87`, `accessible-name.ts`)      |

---

### 2.3 IconButton

- **Exported names**: **None.** `IconButton` is not exported from Meowtail. It was merged into `Button` using `size="icon" | "icon-small" | "icon-large"` ([COMPONENTS.md](../../packages/meowtail/COMPONENTS.md#L81), [button.options.ts](../../packages/meowtail/src/components/button.options.ts), [button.tsx](../../packages/meowtail/src/components/button.tsx#L67)).
- **Vercel UI SDK counterpart (`d85944b9`, host-verified)**: **No standalone counterpart.** Verified no `*icon*button*` component or entry exists in `vercel-labs/ui @ d85944b9`. Icon-only buttons use the `button` primitive with an accessible name—aligning with Meowtail's decision to merge icon buttons into `Button` (`size="icon" | "icon-small" | "icon-large"`).

#### Code observations

- Square dimensions for `icon` (`control.regular`), `icon-small` (`control.small`), and `icon-large` (`control.large`) live in [button.styles.ts](../../packages/meowtail/src/theme/components/button.styles.ts#L36-L46) and [lines 173-191](../../packages/meowtail/src/theme/components/button.styles.ts#L173-L191), with `padding: 0` and `flex-shrink: 0`.
- `quiet` + `neutral` + any `icon*` size uses `ink.secondary` at rest and promotes to `ink.primary` on hover.
- `button.tsx` line 87 runs `if (String(unwrap(size) ?? "").startsWith("icon")) warnWithoutName("Button", props);` once during setup.
- **Stale catalog prose**: [COMPONENTS.md](../../packages/meowtail/COMPONENTS.md#L167) still reads `"use IconButton for compact icon actions"` despite the merge recorded on line 81 of the same file.

#### Rendered facts

- **Not freshly measured** in `#2012` or in this documentation-only pass.
- **Existing test coverage**: [controls-optics.spec.ts](../../packages/meowtail/tests/browser/geometry/controls-optics.spec.ts#L40) checks `[data-batch1="icon-button"]` icon centering (<1px) and zero resting transform; [page-actions-touch.spec.ts](../../packages/meowtail/tests/browser/components/page-actions-touch.spec.ts) checks 44px touch targets on key composed action clusters.

#### Preserve

- Single `Button` export covering both labeled and icon-only buttons (`size="icon" | "icon-small" | "icon-large"`), avoiding duplicate action contracts.
- Dev-time accessible-name warning when an icon-sized button lacks `aria-label` / `aria-labelledby`.

#### Fix or verify

| Priority | Action                                                                                                                                              | Basis                                                          |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| **P1**   | Update stale prose in `packages/meowtail/COMPONENTS.md` line 167 to reference `Button` with `size="icon"` (no `IconButton` export exists).          | Code observation (`COMPONENTS.md#L167` vs `#L81`)              |
| **P2**   | Verify `icon-small` (28px) and `icon-large` (44px) centering and touch-target coverage in `controls-optics.spec.ts` / `page-actions-touch.spec.ts`. | Code observation (`button.styles.ts`); not verified in browser |

---

### 2.4 Input

- **Exported names** ([input.tsx](../../packages/meowtail/src/components/input.tsx), [index.ts](../../packages/meowtail/src/components/index.ts)):
  - Component: `Input`
  - Controller: `createInputController`
  - Types: `InputProps`, `InputType`, `InputController`, `InputState`, `InputValueChangeReason`
  - Note: `inputTypes` (`["text", "search", "tel", "url", "email", "password"] as const`) is exported from `src/components/input.tsx`, not re-exported from `src/components/index.ts`.
- **Source & theme files**:
  - [input.tsx](../../packages/meowtail/src/components/input.tsx)
  - [text-control.ts](../../packages/meowtail/src/internal/text-control.ts)
  - [field-surface.styles.ts](../../packages/meowtail/src/theme/shared/field-surface.styles.ts)
  - [native-input.styles.ts](../../packages/meowtail/src/theme/components/native-input.styles.ts)
- **Vercel UI SDK counterpart (`d85944b9`, host-verified)**:
  - Files: `packages/core/src/components/input/input.ts`, `packages/core/src/foundation/forms/text-field.ts`, `packages/web/src/entries/input.ts`
  - Exports/slots: `@stable` `input` primitive, `createInputController`; slot `root` (`live: ["value"]`, `formField: true`); web entry defines `<ui-input>`.
  - Code observations: emits `data-filled`, `data-disabled`, `data-readonly`, `data-required`; guards IME composition via `isComposing`; controller exposes `getValue`, `setValue`, `clear`, `focus`. Controller API matches Meowtail's `createInputController`. Notable difference: Meowtail does not emit `data-filled`.

#### Code observations

- Renders native `<input>` with fixed-for-mount `type` (`text`, `search`, `tel`, `url`, `email`, `password`) and `multiple` (restricted to `type="email"`). Throws on invalid `type` or invalid `multiple`.
- Normalizes line breaks out of single-line text and trims ASCII whitespace on `email` (including comma-separated entries when `multiple`) and `url`.
- `createTextControl` handles IME composition (`compositionstart`, `compositionend`, duplicate `insertCompositionText`/`insertFromComposition` guard), preserves selection on rejected controlled edits (`setSelectionRange` guarded by `selection?.start != null && selection.end != null`), and attaches capture-phase `reset` listener on `control.getRootNode()` (ShadowRoot-safe).
- Emits `data-disabled`, `data-readonly`, `data-required`, `data-invalid` (via `deferStaticAttribute`), and `aria-invalid`. Note: `name` is `MaybeSignal<string | undefined>`, while `form` is fixed `string` (unlike `Checkbox`/`Switch` where both are `MaybeSignal`).
- Shared [field-surface.styles.ts](../../packages/meowtail/src/theme/shared/field-surface.styles.ts) owns box, `control.regular` height, hover, `readOnly` fill surface, focus ring, `invalid` border/ring, `disabled` colors, `forced-colors` outline, `prefers-reduced-motion`, and `@media (pointer: coarse)` (`16px` `type.touchField` to avoid iOS zoom + `control.large` 44px height). Commit `fb8744ee` removed `background-color` transition so field contrast switches immediately.
- [native-input.styles.ts](../../packages/meowtail/src/theme/components/native-input.styles.ts) sets `width: 100%; padding: 0 uiTokens.control.fieldInset;`, `::placeholder` in `ink.secondary`, and `:disabled { opacity: 1 }`.
- Note: `onBeforeInput` reads `selectionStart`/`selectionEnd` (which return `null` on `type="email"` per HTML spec, preventing `setSelectionRange` throws on compliant browsers).

#### Rendered facts

- **Not freshly measured** in `#2012` or in this documentation-only pass.
- **Existing test coverage**: [input.test.tsx](../../packages/meowtail/tests/unit/components/input.test.tsx) (2 tests), [input-reset.spec.ts](../../packages/meowtail/tests/browser/components/input-reset.spec.ts) (2 tests covering reset ownership, canceled reset, and normalized `email` `multiple` writes), [controls-optics.spec.ts](../../packages/meowtail/tests/browser/geometry/controls-optics.spec.ts) (symmetric block padding/border and shared row height), [placeholder-contrast.spec.ts](../../packages/meowtail/tests/browser/theme/placeholder-contrast.spec.ts).

#### Preserve

- Native `<input>` semantics, shared `fieldSurfaceStyles` contract, immediate contrast switch (`fb8744ee`), and `@media (pointer: coarse)` 16px/44px rules.
- IME composition guards, ShadowRoot-safe capture-phase form reset, `email` / `url` normalization, and cancelable `onValueChange` + `createInputController` + `agent: ["setValue", "clear", "focus"]`.

#### Fix or verify

| Priority | Action                                                                                                                                     | Basis                                                       |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------- |
| **P1**   | Verify IME composition, controlled rejection caret preservation, and `type="email"` behavior in real browsers (Chromium + WebKit).         | Not verified in browser                                     |
| **P2**   | Decide whether to add `data-filled` presence parity (as in `d85944b9` `input.ts`) if styling needs non-empty field state.                  | Code observation (`text-control.ts`; `d85944b9` `input.ts`) |
| **P2**   | Align `form` liveness typing across `Input` (fixed `string`), `RadioGroup` (fixed `name`/`form`), and `Checkbox`/`Switch` (`MaybeSignal`). | Code observation                                            |
| **P2**   | Check whether `inputTypes` should stay internal to `src/components/input.tsx` or be documented as unexported from the barrel.              | Code observation (`index.ts`)                               |

---

### 2.5 Checkbox

- **Exported names** ([checkbox.tsx](../../packages/meowtail/src/components/checkbox.tsx), [index.ts](../../packages/meowtail/src/components/index.ts)):
  - Components/parts: `Checkbox`, `CheckboxInput`, `CheckboxLabel`
  - Controller: `createCheckboxController`
  - Types: `CheckboxProps`, `CheckboxPartProps`, `CheckboxState`, `CheckboxChecked`, `CheckboxController`, `CheckboxCheckedChangeReason`
- **Source & theme files**:
  - [checkbox.tsx](../../packages/meowtail/src/components/checkbox.tsx)
  - [toggle.ts](../../packages/meowtail/src/internal/toggle.ts)
  - [checkbox-switch.styles.ts](../../packages/meowtail/src/theme/components/checkbox-switch.styles.ts)
- **Vercel UI SDK counterpart (`d85944b9`, host-verified)**:
  - Files: `packages/core/src/components/checkbox/checkbox.ts`, `packages/core/src/components/checkbox/checkbox-group.ts`, `packages/core/src/foundation/forms/toggle-control.ts`, `packages/core/src/foundation/kernel/attrs.ts`, `packages/web/src/entries/checkbox.ts`
  - Exports/slots: `@stable` `checkbox` primitive, `createCheckboxController`; slots `root` (`role="checkbox"`), `indicator` (`keepMounted` + exit animation), `input` (hidden native `<input type="checkbox">` or `ElementInternals` via `bindInternals`); web entry defines `<ui-checkbox>`.
  - Code observations: uses `checkedAttrs` (`foundation/kernel/attrs.ts`) to emit mutually exclusive `data-checked`, `data-unchecked`, or `data-indeterminate`; sets `aria-checked="true" | "false" | "mixed"`, `aria-readonly`, `aria-required`, `aria-disabled`; `Enter` submits form implicitly (never toggles); `Space` toggles on `keyup` for non-native-button elements; supports parent/group tri-state via `checkbox-group.ts`. Contrast with Meowtail: Meowtail renders a visible native `<input type="checkbox">`, omits `data-unchecked`, relies on native `checked` for non-mixed `aria-checked`, and has no `CheckboxGroup` primitive yet.

#### Code observations

- Renders a `<span>` root (`data-slot="checkbox"`) wrapping a native `<input type="checkbox">` (`CheckboxInput`) and `<label htmlFor=...>` (`CheckboxLabel`). Unknown root props (`aria-label`, `aria-labelledby`, `aria-describedby`, `aria-invalid`, event handlers) are forwarded onto the native `<input>` via `toggleInputBindings`, while `className` and `ref` stay on the `<span>` root.
- `checked` is `boolean | "indeterminate"`; native `input.indeterminate` and `aria-checked="mixed"` are synchronized via `state.checked.subscribe(sync)` and rolled back on rejected/canceled `onChange`.
- `readOnly` is simulated on native `<input type="checkbox">` using `aria-readonly="true"`, `data-readonly`, and `event.preventDefault()` on click.
- Emits `data-checked`, `data-indeterminate`, `data-disabled`, `data-readonly`, `data-required`, `data-invalid`. Does **not** emit `data-unchecked` (compare with [CONTRACT.md](../../packages/meowtail/CONTRACT.md), which mentions `data-checked / data-unchecked / data-indeterminate` pairs where both sides are styled).
- Retired props (`label`, `labelHidden`, `indeterminate`, `onChange`) are typed `never`.
- Dev-time warning fires if both `checked` and `defaultChecked` are supplied, or if the connected `<input>` has no label/`aria-label`/`aria-labelledby`.
- Styled as a 16×16 native checkbox with `accent-color: uiTokens.action.primary`, `min-height: 44px` on `root` under `@media (pointer: coarse)`, `prefers-reduced-motion: reduce`, and `opacity: 0.5` when disabled.

#### Rendered facts

- **Not freshly measured** in `#2012` or in this documentation-only pass.
- **Existing test coverage**: [checkbox-switch.test.tsx](../../packages/meowtail/tests/unit/components/checkbox-switch.test.tsx) (9 tests including mixed form omission, shadow form reset, deferred reset precedence, and agent cancellation), [toggles.spec.ts](../../packages/meowtail/tests/browser/components/toggles.spec.ts) (3 tests covering labels, keyboard Space, controlled rejection, reassigned form owner reset, mixed `valueMissing`, `readOnly`, and disabled fieldset).

#### Preserve

- Native `<input type="checkbox">` form submission, required validation, mixed state omission from `FormData`, and ShadowRoot-safe deferred reset handling.
- Forwarding `aria-*` props to the native input while keeping `className`/`ref` on the root wrapper, plus `agent: ["setChecked", "focus"]`.
- Explicit `never` markers on retired v1 props.

#### Fix or verify

| Priority | Action                                                                                                                                                                                                                              | Basis                                                                                            |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| **P1**   | Reconcile `data-unchecked` absence against `CONTRACT.md` and `d85944b9`'s mutually exclusive `checkedAttrs` (`data-checked` / `data-unchecked` / `data-indeterminate`); verify `Enter` submits without toggling on native checkbox. | Code observation (`CONTRACT.md`, `checkbox.tsx`, `d85944b9` `attrs.ts`); not verified in browser |
| **P2**   | Verify coarse-pointer hit area when `Checkbox` is rendered **without** a `CheckboxLabel` (root grows to 44px, native input remains 16×16).                                                                                          | Code observation (`checkbox-switch.styles.ts`); not verified in browser                          |
| **P2**   | Check disabled `opacity: 0.5` contrast in dark mode and screen-reader announcements for `aria-readonly` on native checkboxes.                                                                                                       | Code observation; not verified in browser                                                        |

---

### 2.6 Radio (`RadioGroup`)

- **Exported names** ([radio-group.tsx](../../packages/meowtail/src/components/radio-group.tsx), [index.ts](../../packages/meowtail/src/components/index.ts)):
  - **No standalone `Radio` or `RadioItem` export exists.** The exported family is `RadioGroup`.
  - Components/parts: `RadioGroup`, `RadioGroupLabel`, `RadioGroupItem`, `RadioGroupItemLabel`, `RadioGroupItemDescription`
  - Controller: `createRadioGroupController`
  - Types: `RadioGroupProps`, `RadioGroupItemProps`, `RadioGroupPartProps`, `RadioGroupItemPartProps`, `RadioGroupState`, `RadioGroupItemState`, `RadioGroupController`, `RadioGroupValueChangeReason`
- **Source & theme files**:
  - [radio-group.tsx](../../packages/meowtail/src/components/radio-group.tsx)
  - [radio-group.styles.ts](../../packages/meowtail/src/theme/components/radio-group.styles.ts)
- **Vercel UI SDK counterpart (`d85944b9`, host-verified)**:
  - Files: `packages/core/src/components/radio/radio.ts`, `packages/core/src/components/radio/radio-api.ts`, `packages/core/src/components/radio/radio-parts.ts`, `packages/web/src/entries/radio.ts`
  - Exports/slots: `@stable` `radioGroup` primitive, `createRadioGroupController`; slots `group` (`role="radiogroup"`), `root`/`item` (`role="radio"`), `indicator` (`keepMounted`), `input` (hidden native `<input type="radio">` per item); web entry defines radio elements.
  - Code observations: uses `createRovingFocus` with `radioStep` (both arrow axes, RTL-aware, skips disabled items), `bindInternals` + `bindHiddenInput` for form validation/reset/restore, `nameFromLegend` / `nameFromLabels`, toolbar roving scope integration, and prevents `<label>` double-click and disabled-label focus. Meowtail similarly pairs `createRovingFocus` with native `<input type="radio">`, though it keeps the native radio visible rather than hiding it behind a custom `role="radio"` item.

#### Code observations

- Renders `<fieldset role="radiogroup">` with `<legend>` (`RadioGroupLabel`), `<label>` wrappers (`RadioGroupItem`) containing native `<input type="radio" data-agent-hidden="">`, and `<span ref={itemContent}>` wrapping `RadioGroupItemLabel` and `RadioGroupItemDescription` (auto-wired via `aria-labelledby` / `aria-describedby` with author `id` taking precedence).
- **Comparator bug**: [radio-group.tsx](../../packages/meowtail/src/components/radio-group.tsx#L154) sorts items using:
  `sort((a, b) => (a.el.compareDocumentPosition(b.el) & 4 ? -1 : 1))`
  When `a === b`, `compareDocumentPosition` returns `0`, so the comparator returns `1` instead of `0` (violating strict weak ordering). Compare with `tabs.tsx`, which checks both `DOCUMENT_POSITION_FOLLOWING` and `DOCUMENT_POSITION_PRECEDING` and returns `0` for equality.
- `readOnly` keeps native focus and form submission, blocks Arrow/Space/click edits, and derives `required = !state.readOnly.value && !!unwrap(required)` to suspend required validation while read-only.
- Uses `createRovingFocus` for Arrow keys (RTL-aware) and tracks `Space` keyboard origin through `setTimeout(..., 0)` so `change` events report `source: "keyboard"`.
- Emits `data-checked` on `RadioGroupItem` (no `data-unchecked`), plus `data-disabled`, `data-readonly`, `data-required`, `data-invalid`.
- `RadioGroupProps.name` and `form` are typed as fixed `string` (unlike `MaybeSignal` on `Checkbox`/`Switch`).
- `radio-group.styles.ts` uses native `<input type="radio">` (`16×16`, `accent-color: uiTokens.ink.primary`), highlights checked rows with `accent.line` + `accent.selected`, and has no `@media (forced-colors: active)` or `@media (prefers-reduced-motion: reduce)` block (transition on `item` background/border remains active under reduced motion).

#### Rendered facts

- **Not freshly measured** in `#2012` or in this documentation-only pass.
- **Existing test coverage**: [radio-group.test.tsx](../../packages/meowtail/tests/unit/components/radio-group.test.tsx) (12 tests including SSR, shadow form reset, deferred reset precedence, and Space keyboard origin), [radio-group.spec.ts](../../packages/meowtail/tests/browser/components/radio-group.spec.ts) (4 tests covering static HTML read-only submission, keyboard origin/cancellation, read-only validation suspension, and uncontrolled form reset).

#### Preserve

- Native `<fieldset>`/`<legend>`/`<input type="radio">` semantics, automatic label/description wiring, and static HTML submission including read-only groups.
- `readOnly` suspending required validation while preserving focus and submission.
- Shared `radioGroupPresentation` hook letting `SegmentedControl` reuse the exact same owner.

#### Fix or verify

| Priority | Action                                                                                                                                              | Basis                                                                 |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| **P1**   | Fix `compareDocumentPosition` comparator in `radio-group.tsx` line 154 to return `0` for equal/disconnected nodes (matching `tabs.tsx`).            | Code observation (`radio-group.tsx#L154`)                             |
| **P2**   | Verify `<label>` double-click / disabled-label focus edge cases and toolbar roving integration against `d85944b9` `radio-api.ts` in a real browser. | Code observation (`d85944b9` `radio-api.ts`); not verified in browser |
| **P2**   | Add `@media (prefers-reduced-motion: reduce)` and `@media (forced-colors: active)` rules in `radio-group.styles.ts`.                                | Code observation (`radio-group.styles.ts`)                            |
| **P2**   | Check whether `data-unchecked` should be omitted or added to match `CONTRACT.md`, and align `name`/`form` liveness across form controls.            | Code observation                                                      |

---

### 2.7 Switch

- **Exported names** ([switch.tsx](../../packages/meowtail/src/components/switch.tsx), [index.ts](../../packages/meowtail/src/components/index.ts)):
  - Components/parts: `Switch`, `SwitchInput`, `SwitchTrack`, `SwitchThumb`, `SwitchLabel`
  - Controller: `createSwitchController`
  - Types: `SwitchProps`, `SwitchPartProps`, `SwitchState`, `SwitchController`, `SwitchCheckedChangeReason`
- **Source & theme files**:
  - [switch.tsx](../../packages/meowtail/src/components/switch.tsx)
  - [toggle.ts](../../packages/meowtail/src/internal/toggle.ts)
  - [checkbox-switch.styles.ts](../../packages/meowtail/src/theme/components/checkbox-switch.styles.ts)
- **Vercel UI SDK counterpart (`d85944b9`, host-verified)**:
  - Files: `packages/core/src/components/switch/switch.ts`, `packages/core/src/foundation/forms/toggle-control.ts`, `packages/web/src/entries/switch.ts`
  - Exports/slots: `@stable` `switchPrimitive`, `createSwitchController`; slots `root` (`role="switch"`), `thumb`, `input`; web entry defines `<ui-switch>`.
  - Code observations: shares `toggleSlots("switch", ...)` and `toggleDataAttrs` with `Checkbox`; explicitly sets `aria-checked="true" | "false"` (boolean only, no indeterminate), `aria-readonly`, `aria-required`, `aria-disabled`, `data-checked` / `data-unchecked`, and `bindInternals` / hidden `<input type="checkbox">` for form submission/reset/restore. Contrast with Meowtail: Meowtail omits explicit `aria-checked="true" | "false"` (relying on native checkbox checked state) and omits `data-unchecked`.

#### Code observations

- Renders `<span data-slot="switch">` wrapping `<input type="checkbox" role="switch">` (`SwitchInput`), `aria-hidden="true"` `SwitchTrack` (with `data-checked`) and `SwitchThumb`, and `<label htmlFor=...>` (`SwitchLabel`). Same `createToggle` owner as `Checkbox`, with `mixed = false` and boolean-only `checked`.
- Relies on native `<input type="checkbox">` checked state for `role="switch"` (does not write explicit `aria-checked="true"|"false"`; `toggle.ts` only sets `aria-checked="mixed"` when `scope.mixed` is true).
- **Coarse-pointer hit target mismatch**: In [checkbox-switch.styles.ts](../../packages/meowtail/src/theme/components/checkbox-switch.styles.ts#L33-L39) and [lines 106-110](../../packages/meowtail/src/theme/components/checkbox-switch.styles.ts#L106-L110), `@media (pointer: coarse)` grows `switchPartRefs.root` (`<span>`, not `<label>`) to `min-height: 44px`, while `switchPartRefs.input` remains `width: 36px; height: 20px; position: absolute; inset-inline-start: 0;` with no block expansion. Without tapping the `<label>`, the top/bottom 12px of a 44px tall switch row sits outside the `<input>` hit box.
- Thumb translation uses `translateX(16px)` and `translateX(-16px)` under `:dir(rtl)` with `corner-shape: round`, `forced-colors: active` rules, and `prefers-reduced-motion: reduce`.
- Emits `data-checked`, `data-disabled`, `data-readonly`, `data-required`, `data-invalid` (no `data-unchecked`).
- Retired props (`label`, `labelHidden`, `indeterminate`, `onChange`) are typed `never`.

#### Rendered facts

- **Not freshly measured** in `#2012` or in this documentation-only pass.
- **Existing test coverage**: [checkbox-switch.test.tsx](../../packages/meowtail/tests/unit/components/checkbox-switch.test.tsx), [toggles.spec.ts](../../packages/meowtail/tests/browser/components/toggles.spec.ts) (Space toggle, controlled rejection, reset, disabled, reassigned form owner). Coarse-pointer hit testing for label-less `Switch` is not covered in `toggles.spec.ts`.

#### Preserve

- Native `<input type="checkbox" role="switch">` form participation, reset handling, `readOnly` support, and shared `createToggle` ownership.
- RTL thumb mirroring (`:dir(rtl)`), `forced-colors: active`, `prefers-reduced-motion: reduce`, and `agent: ["setChecked", "focus"]`.

#### Fix or verify

| Priority | Action                                                                                                                                                                                  | Basis                                                                                           |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| **P1**   | Verify coarse-pointer hit area on label-less and labeled `Switch` in a real touch viewport; ensure the `input` hit box covers the intended 44px height if the row claims a 44px target. | Code observation (`checkbox-switch.styles.ts#L33-L39`, `#L106-L110`); not verified in browser   |
| **P1**   | Verify `role="switch"` announcement without explicit `aria-checked` across assistive technologies (or emit explicit `aria-checked="true" \| "false"` to match `d85944b9` `switch.ts`).  | Code observation (`toggle.ts#L228-L231`, `d85944b9` `switch.ts`); not verified in browser       |
| **P2**   | Reconcile `data-unchecked` absence against `CONTRACT.md` / `d85944b9` `toggleDataAttrs`, and check disabled `opacity: 0.5` dark-mode contrast.                                          | Code observation (`checkbox-switch.styles.ts`, `d85944b9` `switch.ts`); not verified in browser |

---

## 3. Next-pass catalog queue

Remaining foundational and core interactive controls from [packages/meowtail/src/components/index.ts](../../packages/meowtail/src/components/index.ts) and [COMPONENTS.md](../../packages/meowtail/COMPONENTS.md), ordered from L0 form/action elements to L1 interaction patterns:

1. **Form text & numeric elements (L0)**: `Textarea` (`createTextareaController`), `SearchInput` (`createSearchInputController`), `NumberInput` (`NumberInputControl`, `NumberInputDecrement`, `NumberInputIncrement`, `NumberInputValue`, `createNumberInputController`), `Slider` (`SliderControl`, `SliderTrack`, `SliderThumb`, `SliderValue`, `createSliderController`).
2. **Form wiring & native pickers (L0)**: `Field` (`FieldLabel`, `FieldDescription`, `FieldControl`, `FieldError`), `Fieldset` (`FieldsetLegend`, `FieldsetDescription`, `FieldsetContent`), `NativeSelect` (`NativeSelectOption`, `createNativeSelectController`).
3. **Action toggles & marks (L0)**: `Toggle` (`createToggleController`), `Badge`, `Link`, `Progress`, `Spinner`, `Avatar`, `StatusDot`.
4. **Selection & input patterns (L1)**: `Select` (`SelectTrigger`, `SelectValue`, `SelectIcon`, `SelectIndicator`, `SelectContent`, `SelectList`, `SelectItem`, `SelectItemLabel`, `SelectItemDescription`, `SelectGroup`, `SelectGroupLabel`, `SelectSearch`, `SelectEmpty`, `createSelectController`), `Combobox` (`ComboboxInput`, `ComboboxTrigger`, `ComboboxContent`, `ComboboxList`, `ComboboxItem`, `ComboboxItemLabel`, `ComboboxItemDescription`, `ComboboxEmpty`, `ComboboxStatus`, `createComboboxController`), `Autocomplete` (`AutocompleteInput`, `AutocompleteTrigger`, `AutocompleteContent`, `AutocompleteList`, `AutocompleteItem`, `AutocompleteItemLabel`, `AutocompleteItemDescription`, `AutocompleteEmpty`, `AutocompleteStatus`, `createAutocompleteController`), `TokenInput` (`createTokenInputController`).
5. **Disclosure, toolbar & overlays (L0/L1)**: `Collapsible` (`CollapsibleSummary`), `Accordion` (`AccordionItem`, `AccordionTrigger`, `AccordionIndicator`, `AccordionContent`, `createAccordionController`), `Toolbar` (`ToolbarGroup`, `ToolbarItem`, `ToolbarSeparator`), `Tooltip` (`TooltipTrigger`, `TooltipContent`, `createTooltipController`), `Popover` (`PopoverTrigger`, `PopoverContent`, `PopoverTitle`, `PopoverDescription`, `PopoverClose`, `createPopoverController`), `Dialog` (`DialogTrigger`, `DialogContent`, `DialogTitle`, `DialogDescription`, `DialogClose`, `DialogHeader`, `DialogPanel`, `DialogFooter`, `createDialogController`), `AlertDialog` (`AlertDialogTrigger`, `AlertDialogContent`, `AlertDialogTitle`, `AlertDialogDescription`, `AlertDialogCancel`, `AlertDialogAction`, `createAlertDialogController`), `Menu` (`MenuTrigger`, `MenuContent`, `MenuItem`, `MenuGroup`, `MenuGroupLabel`, `MenuSeparator`, `MenuSub`, `MenuSubTrigger`, `MenuSubContent`, `MenuLabel`, `MenuIcon`, `MenuShortcut`, `createMenuController`).
