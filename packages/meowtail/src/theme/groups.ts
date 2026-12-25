import type { MeowtailStyleGroup } from "./assemble";
import { alertStyles } from "./components/alert.styles";
import { buttonStyles } from "./components/button.styles";
import { cardStyles } from "./components/card.styles";
import { chartStyles } from "./components/chart.styles";
import { checkboxSwitchStyles } from "./components/checkbox-switch.styles";
import { fieldStyles } from "./components/field.styles";
import { fieldsetStyles } from "./components/fieldset.styles";
import { formStyles } from "./components/form.styles";
import { layoutStyles } from "./components/layout.styles";
import { nativeInputStyles } from "./components/native-input.styles";
import { pageFrameStyles } from "./components/page-frame.styles";
import { pageHeaderStyles } from "./components/page-header.styles";
import { radioGroupStyles } from "./components/radio-group.styles";
import { selectStyles } from "./components/select.styles";
import { statStyles } from "./components/stat.styles";
import { statusDotStyles } from "./components/status-dot.styles";
import { statusStyles } from "./components/status.styles";
import { tableStyles } from "./components/table.styles";
import { actionRowStyles } from "./shared/action-row.styles";
import { chartTokens } from "./shared/chart.tokens";
import { fieldSurfaceStyles } from "./shared/field-surface.styles";
import { stateBadgeStyles } from "./shared/state-badge.styles";
import { alertTokens } from "./shared/alert.tokens";

/*
 * Canonical indices match `coreComponentStyles`, the post-family shared slot and the extra token
 * list in `defineMeowtailTheme` (`src/theme/index.ts`). A unit test verifies relative cascade
 * order directly against `defineMeowtailTheme().cssText`.
 */

/** Minimal opt-in style group for `Button`. */
export const buttonStyleGroup: MeowtailStyleGroup = /* @__PURE__ */ Object.freeze({
  components: /* @__PURE__ */ Object.freeze([{ order: 42, style: buttonStyles }]),
});

/** Opt-in style group for layout primitives (`Stack`, `Inline`, `Grid`, `Container`). */
export const layoutStyleGroup: MeowtailStyleGroup = /* @__PURE__ */ Object.freeze({
  components: /* @__PURE__ */ Object.freeze([{ order: 81, style: layoutStyles }]),
});

/**
 * Opt-in style group for `Card` and its parts, including shared `actionRowStyles` for
 * `CardFooter` fit behavior.
 */
export const cardStyleGroup: MeowtailStyleGroup = /* @__PURE__ */ Object.freeze({
  components: /* @__PURE__ */ Object.freeze([{ order: 86, style: cardStyles }]),
  shared: /* @__PURE__ */ Object.freeze([{ order: 1, style: actionRowStyles }]),
});

/**
 * Opt-in style group for page shells (`PageFrame`, `PageHeader`) and the layout primitives
 * (`Stack`, `Inline`, `Grid`, `Container`) they arrange.
 */
export const pageShellStyleGroup: MeowtailStyleGroup = /* @__PURE__ */ Object.freeze({
  components: /* @__PURE__ */ Object.freeze([
    { order: 12, style: pageHeaderStyles },
    { order: 81, style: layoutStyles },
    { order: 83, style: pageFrameStyles },
  ]),
});

/**
 * Opt-in style group for `Status` and `StatusDot`, including shared `stateBadgeStyles`.
 */
export const statusStyleGroup: MeowtailStyleGroup = /* @__PURE__ */ Object.freeze({
  components: /* @__PURE__ */ Object.freeze([
    { order: 4, style: statusDotStyles },
    { order: 5, style: statusStyles },
  ]),
  shared: /* @__PURE__ */ Object.freeze([{ order: 0, style: stateBadgeStyles }]),
});

/** Opt-in style group for `Table`, including `Checkbox` for selectable rows. */
export const tableStyleGroup: MeowtailStyleGroup = /* @__PURE__ */ Object.freeze({
  components: /* @__PURE__ */ Object.freeze([
    { order: 26, style: tableStyles },
    { order: 56, style: checkboxSwitchStyles },
  ]),
});

/**
 * Opt-in style group for data display and reporting (`Stat`, `Chart` with `chartTokens`, and
 * `Table` with `Checkbox` for `Chart`'s data view and selectable rows).
 */
export const dataDisplayStyleGroup: MeowtailStyleGroup = /* @__PURE__ */ Object.freeze({
  components: /* @__PURE__ */ Object.freeze([
    { order: 26, style: tableStyles },
    { order: 56, style: checkboxSwitchStyles },
    { order: 62, style: statStyles },
    { order: 70, style: chartStyles },
  ]),
  tokens: /* @__PURE__ */ Object.freeze([{ order: 3, token: chartTokens }]),
});

/**
 * Opt-in style group for `Form` and core form controls (`Field`, `Fieldset`, `Input`, `Textarea`,
 * `NativeSelect`, `Select`, `Checkbox`, `Switch`, `RadioGroup`), including `Form`'s rendered
 * `Button`, `ActionRow` and `Alert` (with `alertTokens`) and shared `fieldSurfaceStyles`.
 */
export const formStyleGroup: MeowtailStyleGroup = /* @__PURE__ */ Object.freeze({
  components: /* @__PURE__ */ Object.freeze([
    { order: 3, style: fieldSurfaceStyles },
    { order: 42, style: buttonStyles },
    { order: 50, style: nativeInputStyles },
    { order: 51, style: fieldStyles },
    { order: 56, style: checkboxSwitchStyles },
    { order: 71, style: formStyles },
    { order: 78, style: alertStyles },
    { order: 87, style: fieldsetStyles },
    { order: 88, style: radioGroupStyles },
    { order: 90, style: selectStyles },
  ]),
  shared: /* @__PURE__ */ Object.freeze([{ order: 1, style: actionRowStyles }]),
  tokens: /* @__PURE__ */ Object.freeze([{ order: 1, token: alertTokens }]),
});
