import type { MeowtailStyleGroup } from "./assemble";
import { alertStyles } from "./components/alert.styles";
import { buttonStyles } from "./components/button.styles";
import { checkboxSwitchStyles } from "./components/checkbox-switch.styles";
import { fieldStyles } from "./components/field.styles";
import { fieldsetStyles } from "./components/fieldset.styles";
import { formStyles } from "./components/form.styles";
import { nativeInputStyles } from "./components/native-input.styles";
import { radioGroupStyles } from "./components/radio-group.styles";
import { selectStyles } from "./components/select.styles";
import { tableStyles } from "./components/table.styles";
import { actionRowStyles } from "./shared/action-row.styles";
import { fieldSurfaceStyles } from "./shared/field-surface.styles";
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

/** Opt-in style group for `Table`, including `Checkbox` for selectable rows. */
export const tableStyleGroup: MeowtailStyleGroup = /* @__PURE__ */ Object.freeze({
  components: /* @__PURE__ */ Object.freeze([
    { order: 26, style: tableStyles },
    { order: 56, style: checkboxSwitchStyles },
  ]),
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
