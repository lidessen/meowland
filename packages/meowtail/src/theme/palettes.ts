import { selectChevrons, type PalettePatch } from "./palette";

const irisSecondaryInk = ["#55555e", "#a4a4ad"] as const;

/**
 * Iris is a dense workbench for supervising agents: cool neutral surfaces, one iris accent for
 * selection, progress and what needs you, status in green, amber and red, hairlines instead of
 * shadows, and pill controls. Geist sets titles, Inter sets text and Geist Mono sets ids and logs.
 * The dark values are tuned on their own, not inverted. The theme opens at compact density; a host
 * can select `comfortable` for the standard scale.
 */
export const irisPaletteOverrides = {
  surface: {
    canvas: ["#f4f4f6", "#0b0b0d"],
    // The inset content panel is raised, so the transcript reads on the same rung as the panel.
    reading: ["#ffffff", "#141417"],
    raised: ["#ffffff", "#141417"],
    overlay: ["#ffffff", "#1b1b1f"],
    fill: ["#f4f4f6", "#1b1b1f"],
    field: ["#ffffff", "#101013"],
    tint: ["rgb(23 23 26 / 5%)", "rgb(237 237 240 / 8%)"],
    knockout: ["#ffffff", "#141417"],
    scrim: ["rgb(23 23 26 / 28%)", "rgb(0 0 0 / 56%)"],
    glass: ["rgb(255 255 255 / 72%)", "rgb(20 20 23 / 72%)"],
  },
  inverse: {
    surface: ["#17171a", "#34343b"],
    action: "#b9baff",
  },
  line: {
    edge: ["#e6e6ea", "#26262c"],
    divider: ["#f0f0f2", "#1f1f24"],
    control: ["#dcdce2", "#34343b"],
    controlHover: ["#a8a8b3", "#5c5c66"],
  },
  ink: {
    primary: ["#17171a", "#ededf0"],
    secondary: irisSecondaryInk,
    tertiary: ["#6b6b76", "#8a8a95"],
    chip: ["#55555e", "#c9c9d1"],
    reading: ["#17171a", "#ededf0"],
  },
  state: {
    hover: ["rgb(23 23 26 / 4.5%)", "rgb(237 237 240 / 7%)"],
    active: ["rgb(23 23 26 / 8%)", "rgb(237 237 240 / 12%)"],
    focus: ["#5b5bd6", "#8e8ff7"],
    focusRing: ["rgb(91 91 214 / 24%)", "rgb(142 143 247 / 30%)"],
  },
  action: {
    primary: ["#17171a", "#ededf0"],
    primaryHover: ["#34343b", "#ffffff"],
    onPrimary: ["#ffffff", "#111114"],
    soft: ["#ececef", "#222227"],
    danger: ["#bd3129", "#f0716a"],
    onDanger: ["#ffffff", "#111114"],
  },
  accent: {
    base: ["#5b5bd6", "#8e8ff7"],
    soft: ["#ededfc", "rgb(142 143 247 / 16%)"],
    selected: ["#e6e6fa", "rgb(142 143 247 / 22%)"],
    ink: ["#3e3eb8", "#b9baff"],
    line: ["rgb(91 91 214 / 30%)", "rgb(142 143 247 / 34%)"],
    halo: ["rgb(91 91 214 / 26%)", "rgb(142 143 247 / 30%)"],
  },
  status: {
    /* Light inks keep 4.5:1 on white, the canvas and their own 10% tint, so a caption-size chip
       stays legible; the amber leans orange so it never reads as brown. */
    info: ["#2a62c9", "#7aa7f5"],
    success: ["#147245", "#3dd68c"],
    warning: ["#a34e00", "#f0a43c"],
    danger: ["#bd3129", "#f0716a"],
    unknown: ["#a3a3ad", "#6c6c76"],
    infoSoft: ["rgb(42 98 201 / 10%)", "rgb(122 167 245 / 14%)"],
    successSoft: ["rgb(20 114 69 / 10%)", "rgb(61 214 140 / 14%)"],
    warningSoft: ["rgb(163 78 0 / 10%)", "rgb(240 164 60 / 14%)"],
    dangerSoft: ["rgb(189 49 41 / 10%)", "rgb(240 113 106 / 14%)"],
  },
  glyph: {
    selectChevron: /* @__PURE__ */ selectChevrons(irisSecondaryInk),
  },
} as const satisfies PalettePatch;

const meowSecondaryInk = ["#5a5a5a", "#a8a8a8"] as const;

/**
 * Meow: the standard theme recolored after the Meowland mark. Black carries the page (ink, filled
 * actions, the inverse surfaces and, in the dark scheme, the ground), the mark's red is the one
 * accent (focus, selection, the current place and links), and the light ground is the mark's
 * paper. Type, spacing, radii, control heights, depth and motion keep the standard values, so every
 * component keeps its geometry and behavior.
 */
export const meowPaletteOverrides = {
  surface: {
    canvas: ["#faf8f3", "#0a0a0a"],
    reading: ["#fffdf8", "#0a0a0a"],
    raised: ["#fffdf8", "#141414"],
    overlay: ["#ffffff", "#1c1c1c"],
    fill: ["#f0ece4", "#1f1f1f"],
    field: ["#fffdf8", "#101010"],
    tint: ["rgb(10 10 10 / 5%)", "rgb(255 255 255 / 8%)"],
    knockout: ["#fffdf8", "#141414"],
    scrim: ["rgb(10 10 10 / 32%)", "rgb(0 0 0 / 64%)"],
    glass: ["rgb(255 253 248 / 72%)", "rgb(20 20 20 / 72%)"],
  },
  inverse: {
    surface: ["#0a0a0a", "#262626"],
    action: "#ff6b6e",
  },
  line: {
    edge: ["rgb(10 10 10 / 9%)", "rgb(255 255 255 / 9%)"],
    divider: ["rgb(10 10 10 / 6%)", "rgb(255 255 255 / 6%)"],
    control: ["rgb(10 10 10 / 13%)", "rgb(255 255 255 / 14%)"],
    controlHover: ["rgb(10 10 10 / 26%)", "rgb(255 255 255 / 28%)"],
  },
  ink: {
    primary: ["#0a0a0a", "#f5f5f5"],
    secondary: meowSecondaryInk,
    tertiary: ["#666666", "#8f8f8f"],
    chip: ["#5a5a5a", "#d4d4d4"],
    reading: ["#1a1a1a", "#e5e5e5"],
  },
  state: {
    hover: ["rgb(10 10 10 / 4.5%)", "rgb(255 255 255 / 7%)"],
    active: ["rgb(10 10 10 / 8%)", "rgb(255 255 255 / 12%)"],
    focus: ["#d0141b", "#ff4d4f"],
    focusRing: ["rgb(231 28 34 / 22%)", "rgb(255 77 79 / 30%)"],
  },
  action: {
    primary: ["#0a0a0a", "#f5f5f5"],
    primaryHover: ["#2a2a2a", "#d9d9d9"],
    soft: ["#efebe3", "#262626"],
    danger: ["#b3141a", "#ff5a5f"],
  },
  accent: {
    base: ["#e71c22", "#ff3b40"],
    soft: ["#fdecec", "rgb(255 59 64 / 12%)"],
    selected: ["#fbe3e3", "rgb(255 59 64 / 16%)"],
    ink: ["#c4141b", "#ff6b6e"],
    line: ["rgb(231 28 34 / 30%)", "rgb(255 59 64 / 35%)"],
    halo: ["rgb(231 28 34 / 24%)", "rgb(255 59 64 / 30%)"],
  },
  status: {
    danger: ["#c81e1e", "#ff5a5f"],
    dangerSoft: ["rgb(200 30 30 / 6%)", "rgb(255 90 95 / 12%)"],
  },
  glyph: {
    selectChevron: /* @__PURE__ */ selectChevrons(meowSecondaryInk),
  },
} as const satisfies PalettePatch;

const pineMuted = ["#4c5a51", "#adb8c2"] as const;
const pineAccent = ["#206347", "#b7e9c5"] as const;

/**
 * Pine borrows Keyref's off-white and blue-black planes, evergreen/light mint actions, and
 * lavender-blue secondary cues. Thin dividers and soft elevation keep attention on the work.
 */
export const pinePaletteOverrides = {
  surface: {
    canvas: ["#f7f8f5", "#11151a"],
    reading: ["#f7f8f5", "#11151a"],
    raised: ["#ffffff", "#1a2027"],
    overlay: ["#ffffff", "#202832"],
    fill: ["#edf0eb", "#202832"],
    field: ["#ffffff", "#151b21"],
    tint: ["rgb(23 31 27 / 5%)", "rgb(241 243 238 / 7%)"],
    knockout: ["#ffffff", "#1a2027"],
    scrim: ["rgb(17 23 28 / 24%)", "rgb(6 9 13 / 55%)"],
    glass: ["rgb(255 255 255 / 72%)", "rgb(26 32 39 / 72%)"],
  },
  inverse: {
    surface: ["#11171c", "#252f39"],
    ink: "#edf3ef",
    action: "#a6e4bd",
  },
  line: {
    edge: ["#d8ddd6", "#343e4a"],
    divider: ["#e1e5df", "#303b42"],
    control: ["#c9d1ca", "#404d5a"],
    controlHover: ["#83988a", "#8293a3"],
  },
  ink: {
    primary: ["#171f1b", "#f1f3ee"],
    secondary: pineMuted,
    tertiary: ["#626f66", "#9ba9b4"],
    chip: ["#435349", "#c8d2da"],
    reading: ["#303d34", "#dce4e1"],
  },
  state: {
    hover: ["rgb(32 99 71 / 6%)", "rgb(183 233 197 / 8%)"],
    active: ["rgb(32 99 71 / 12%)", "rgb(183 233 197 / 14%)"],
    focus: pineAccent,
    focusRing: ["rgb(32 99 71 / 22%)", "rgb(183 233 197 / 28%)"],
  },
  action: {
    primary: ["#205e44", "#b7e9c5"],
    primaryHover: ["#184d37", "#d2f4dc"],
    onPrimary: ["#f2fff6", "#14291d"],
    soft: ["#edf0eb", "#253d31"],
    danger: ["#9e342b", "#f6a69d"],
    onDanger: ["#ffffff", "#28120f"],
  },
  accent: {
    base: pineAccent,
    soft: ["#e1efe6", "#253d31"],
    selected: ["#dbece1", "#294236"],
    ink: ["#205e44", "#b7e9c5"],
    line: ["rgb(32 99 71 / 30%)", "rgb(183 233 197 / 34%)"],
    halo: ["rgb(32 99 71 / 22%)", "rgb(183 233 197 / 28%)"],
  },
  status: {
    info: ["#43559c", "#becbff"],
    success: ["#206347", "#a6e4bd"],
    warning: ["#815409", "#e6c479"],
    danger: ["#9e342b", "#f6a69d"],
    unknown: ["#8b978e", "#7f8c98"],
    infoSoft: ["rgb(67 85 156 / 7%)", "rgb(190 203 255 / 12%)"],
    successSoft: ["rgb(32 99 71 / 7%)", "rgb(166 228 189 / 12%)"],
    warningSoft: ["rgb(129 84 9 / 7%)", "rgb(230 196 121 / 12%)"],
    dangerSoft: ["rgb(158 52 43 / 7%)", "rgb(246 166 157 / 12%)"],
  },
  terminal: {
    surface: "#11171c",
    ink: "#edf3ef",
    command: "#a6e4bd",
    muted: "#afb9c4",
    prompt: "#a6e4bd",
    divider: "#303b42",
    focus: "#b7e9c5",
    danger: "#f6a69d",
    success: "#a6e4bd",
    warning: "#e6c479",
    info: "#afc6eb",
    reference: "#becbff",
  },
  glyph: {
    selectChevron: /* @__PURE__ */ selectChevrons(pineMuted),
  },
} as const satisfies PalettePatch;

const journalSecondaryInk = ["#5c544a", "#b3ab9f"] as const;

/**
 * Journal: the same roles as the standard theme, valued for blogs and long-form reading, after an
 * editorial research site. Warm paper and ink, Newsreader titles and reading copy over Inter
 * controls, an oxblood accent, quiet hairlines, small radii and soft warm depth. Titles are set at
 * a book weight, reading copy sits in a softer ink under full-ink headings, and quotations are
 * italic. Fonts are named first and fall back to system faces; `journalFonts` lists the files a
 * host loads. Control heights, icon sizes and code sizes keep the standard values, so every
 * component keeps its geometry and behavior.
 */
export const journalPaletteOverrides = {
  surface: {
    canvas: ["#fbf9f4", "#121110"],
    reading: ["#fbf9f4", "#121110"],
    raised: ["#fffefb", "#181715"],
    overlay: ["#fffefb", "#24221f"],
    fill: ["#f0ebe1", "#262421"],
    field: ["#fffefb", "#181715"],
    tint: ["rgb(40 30 20 / 5%)", "rgb(255 245 230 / 7%)"],
    knockout: ["#fffefb", "#181715"],
    scrim: ["rgb(26 23 20 / 30%)", "rgb(0 0 0 / 60%)"],
    glass: ["rgb(255 254 251 / 72%)", "rgb(24 23 21 / 72%)"],
  },
  inverse: {
    surface: ["#1c1a17", "#302d29"],
    ink: "#ebe6dc",
    action: "#ec9284",
  },
  line: {
    edge: ["#e4ddd1", "#2c2925"],
    divider: ["#ebe5da", "#24221f"],
    control: ["#d3cabb", "#3a3631"],
    controlHover: ["#958b7e", "#706960"],
  },
  ink: {
    primary: ["#1a1714", "#ece7df"],
    secondary: journalSecondaryInk,
    tertiary: ["#665e54", "#958c80"],
    chip: ["#5c544a", "#c9c2b7"],
    reading: ["#3d3832", "#c9c2b7"],
  },
  state: {
    hover: ["rgb(40 30 20 / 4.5%)", "rgb(255 245 230 / 6%)"],
    active: ["rgb(40 30 20 / 8%)", "rgb(255 245 230 / 11%)"],
    focus: ["#8a1c1c", "#e07a6a"],
    focusRing: ["rgb(138 28 28 / 22%)", "rgb(224 122 106 / 30%)"],
  },
  action: {
    primary: ["#1a1714", "#ece7df"],
    primaryHover: ["#3d3832", "#c9c2b7"],
    onPrimary: ["#fffefb", "#121110"],
    soft: ["#f0ebe1", "#262421"],
    danger: ["#b42318", "#f2836f"],
    onDanger: ["#ffffff", "#121110"],
  },
  accent: {
    base: ["#8a1c1c", "#e07a6a"],
    soft: ["#f6e9e4", "#2a1a17"],
    selected: ["#f3e3dd", "#311d19"],
    ink: ["#8a1c1c", "#ec9284"],
    line: ["#e3c3ba", "#5a3029"],
    halo: ["rgb(138 28 28 / 22%)", "rgb(224 122 106 / 30%)"],
  },
  status: {
    info: ["#2f5d8a", "#7fa8d4"],
    success: ["#2d6a45", "#7cc79a"],
    warning: ["#8a5a0e", "#e2b25c"],
    danger: ["#b42318", "#f2836f"],
    unknown: ["#a39a8c", "#6f675d"],
    infoSoft: ["rgb(47 93 138 / 7%)", "rgb(127 168 212 / 12%)"],
    successSoft: ["rgb(45 106 69 / 7%)", "rgb(124 199 154 / 12%)"],
    warningSoft: ["rgb(138 90 14 / 7%)", "rgb(226 178 92 / 12%)"],
    dangerSoft: ["rgb(180 35 24 / 7%)", "rgb(242 131 111 / 12%)"],
  },
  glyph: {
    selectChevron: /* @__PURE__ */ selectChevrons(journalSecondaryInk),
  },
} as const satisfies PalettePatch;

const doodleSecondaryInk = ["#57534c", "#c6bbab"] as const;

/**
 * Doodle is an editorial paper-and-ink theme. A crisp, slightly offset ink edge marks important
 * surfaces and actions; quiet dividers, clean type, and a sparse marker palette keep dense
 * content readable. Illustrations and brand marks belong to the application, not the theme.
 */
export const doodlePaletteOverrides = {
  marker: {
    blue: ["#a8d8ef", "#2d536d"],
    ochre: ["#f6db87", "#66512a"],
    coral: ["#ff9787", "#723b31"],
  },
  surface: {
    canvas: ["#f9f8f4", "#191817"],
    reading: ["#f9f8f4", "#191817"],
    raised: ["#ffffff", "#24221f"],
    overlay: ["#fffdf6", "#2b2824"],
    fill: ["#f3f1ea", "#302d29"],
    field: ["#fffefa", "#201e1b"],
    tint: ["rgb(23 23 21 / 5%)", "rgb(251 243 229 / 8%)"],
    knockout: ["#ffffff", "#24221f"],
    scrim: ["rgb(23 23 21 / 26%)", "rgb(0 0 0 / 58%)"],
    glass: ["rgb(255 255 255 / 72%)", "rgb(36 34 31 / 72%)"],
  },
  inverse: { surface: ["#171715", "#393126"], ink: "#fbf3e5", action: "#acc7ec" },
  line: {
    edge: ["#171715", "#746a5d"],
    divider: ["#ddd8ce", "#443e37"],
    control: ["#57534c", "#877b6c"],
    controlHover: ["#171715", "#b6a790"],
  },
  ink: {
    primary: ["#171715", "#fbf3e5"],
    secondary: doodleSecondaryInk,
    tertiary: ["#685f52", "#b5a997"],
    chip: ["#50483c", "#e3d7c5"],
    reading: ["#292620", "#ebdfcc"],
  },
  state: {
    hover: ["rgb(0 109 204 / 7%)", "rgb(129 194 255 / 9%)"],
    active: ["rgb(0 109 204 / 13%)", "rgb(129 194 255 / 16%)"],
    focus: ["#006dcc", "#94b9e7"],
    focusRing: ["rgb(0 109 204 / 23%)", "rgb(129 194 255 / 30%)"],
  },
  action: {
    primary: ["#0065be", "#345e96"],
    primaryHover: ["#0055a2", "#3f6ea9"],
    onPrimary: ["#ffffff", "#f7fbff"],
    soft: ["#f7e9bc", "#3e3220"],
    danger: ["#b93125", "#8b4139"],
    onDanger: ["#ffffff", "#fff2ee"],
  },
  accent: {
    base: ["#0065be", "#94b9e7"],
    soft: ["#eaf4fc", "#23364a"],
    selected: ["#dceefb", "#2a4056"],
    ink: ["#00599f", "#acc7ec"],
    line: ["#a6c9e6", "#54718e"],
    halo: ["rgb(0 109 204 / 25%)", "rgb(129 194 255 / 30%)"],
  },
  status: {
    info: ["#0065be", "#94b9e7"],
    success: ["#235b43", "#a0e0bf"],
    warning: ["#8a460f", "#ffd29a"],
    danger: ["#b93125", "#f0a392"],
    unknown: ["#827a6c", "#a79b89"],
    infoSoft: ["rgb(0 101 190 / 7%)", "rgb(148 185 231 / 12%)"],
    successSoft: ["rgb(35 91 67 / 7%)", "rgb(160 224 191 / 12%)"],
    warningSoft: ["rgb(138 70 15 / 7%)", "rgb(255 210 154 / 12%)"],
    dangerSoft: ["rgb(185 49 37 / 7%)", "rgb(240 163 146 / 12%)"],
  },
  glyph: {
    selectChevron: /* @__PURE__ */ selectChevrons(doodleSecondaryInk),
  },
} as const satisfies PalettePatch;

const ottrSecondaryInk = ["#6b675f", "#b4aea2"] as const;

/**
 * Ottr translates the Tasks prototype into shared roles: warm paper and charcoal, mint for
 * primary actions and selection, compact system type, soft corners, and hairline-separated planes.
 * Text uses stronger variants of the prototype colors where small labels need more contrast.
 */
export const ottrPaletteOverrides = {
  surface: {
    canvas: ["#faf9f5", "#1f1e1d"],
    reading: ["#faf9f5", "#1f1e1d"],
    raised: ["#ffffff", "#262523"],
    overlay: ["#ffffff", "#2d2b29"],
    fill: ["#f0eee6", "#34322f"],
    field: ["#ffffff", "#191918"],
    tint: ["rgb(20 20 19 / 4.5%)", "rgb(255 245 230 / 4.5%)"],
    knockout: ["#ffffff", "#262523"],
    scrim: ["rgb(20 20 19 / 24%)", "rgb(0 0 0 / 56%)"],
    glass: ["rgb(255 255 255 / 72%)", "rgb(38 37 35 / 72%)"],
  },
  inverse: {
    surface: ["#141413", "#34322f"],
    ink: "#faf9f5",
    action: "#8ad3bd",
  },
  line: {
    edge: ["#e3dfd3", "#3b3834"],
    divider: ["#ece9df", "#34322f"],
    control: ["#d4cfbf", "#514d47"],
    controlHover: ["#928b7b", "#8e887d"],
  },
  ink: {
    primary: ["#141413", "#e8e6dc"],
    secondary: ottrSecondaryInk,
    tertiary: ["#6b675f", "#a39e93"],
    chip: ["#5f5b52", "#c0baaf"],
    reading: ["#34322c", "#d1cdc1"],
  },
  state: {
    hover: ["rgb(20 20 19 / 4.5%)", "rgb(255 245 230 / 4.5%)"],
    active: ["rgb(20 20 19 / 8%)", "rgb(255 245 230 / 9%)"],
    focus: ["#2c7765", "#5bb99f"],
    focusRing: ["rgb(63 143 122 / 25%)", "rgb(91 185 159 / 30%)"],
  },
  action: {
    primary: ["#2c7765", "#3f9c82"],
    primaryHover: ["#246654", "#5bb99f"],
    onPrimary: ["#ffffff", "#101b16"],
    soft: ["#f0eee6", "#34322f"],
    danger: ["#ad3b2b", "#e8705f"],
    onDanger: ["#fff8ee", "#211613"],
  },
  accent: {
    base: ["#2b705e", "#5bb99f"],
    soft: ["rgb(63 143 122 / 6%)", "rgb(91 185 159 / 7%)"],
    selected: ["rgb(63 143 122 / 13%)", "rgb(91 185 159 / 16%)"],
    ink: ["#246654", "#87d1bb"],
    line: ["rgb(63 143 122 / 25%)", "rgb(91 185 159 / 28%)"],
    halo: ["rgb(63 143 122 / 25%)", "rgb(91 185 159 / 28%)"],
  },
  status: {
    info: ["#336592", "#81afd9"],
    success: ["#426b29", "#9abc7b"],
    warning: ["#84560f", "#e3b25f"],
    danger: ["#a8392a", "#f08d7e"],
    unknown: ["#938d82", "#928c81"],
    infoSoft: ["rgb(51 101 146 / 7%)", "rgb(129 175 217 / 12%)"],
    successSoft: ["rgb(66 107 41 / 7%)", "rgb(154 188 123 / 12%)"],
    warningSoft: ["rgb(132 86 15 / 7%)", "rgb(227 178 95 / 12%)"],
    dangerSoft: ["rgb(168 57 42 / 7%)", "rgb(240 141 126 / 12%)"],
  },
  glyph: {
    selectChevron: /* @__PURE__ */ selectChevrons(ottrSecondaryInk),
  },
} as const satisfies PalettePatch;
