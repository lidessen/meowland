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

type ColorPair = readonly [string, string];

/** Shares the raised color and derives the select glyph from the palette ink. */
export function definePaletteOverrides<
  const P extends Omit<PalettePatch, "glyph"> & {
    surface: Omit<NonNullable<PalettePatch["surface"]>, "knockout"> & { raised: ColorPair };
    ink: NonNullable<PalettePatch["ink"]> & { secondary: ColorPair };
  },
>(overrides: P) {
  const surface: P["surface"] = overrides.surface;
  const raised: P["surface"]["raised"] = surface.raised;
  const [light, dark] = overrides.ink.secondary;
  return {
    ...overrides,
    surface: { ...surface, knockout: raised },
    glyph: { selectChevron: [selectChevron(light), selectChevron(dark)] as const },
  };
}
