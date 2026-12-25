import {
  patchUiTokenValues,
  selectChevron,
  standardUiTokenValues,
  type UiTokenPatch,
  type UiTokenValues,
} from "./tokens";

/* @__NO_SIDE_EFFECTS__ */
export function palette(values: UiTokenValues) {
  const { surface, line, ink, state, action, accent, status, terminal, inverse, marker, glyph } =
    values;
  const { width: _width, raisedWidth: _raisedWidth, ...colors } = line;
  return {
    surface,
    line: colors,
    ink,
    state,
    action,
    accent,
    status,
    terminal,
    inverse,
    marker,
    glyph: { selectChevron: glyph.selectChevron },
  };
}
export type PalettePatch = UiTokenPatch<ReturnType<typeof palette>>;

/* @__NO_SIDE_EFFECTS__ */
export function definePalette(overrides: PalettePatch) {
  return palette(patchUiTokenValues(standardUiTokenValues, overrides));
}

/* @__NO_SIDE_EFFECTS__ */
export function selectChevrons([light, dark]: readonly [string, string]) {
  return [selectChevron(light), selectChevron(dark)] as const;
}
