import {
  createMeowtailPreset,
  themeDecorations,
  type ThemeRecipe,
  type ThemeDecoration,
} from "./compose";
import { standardUiTokenValues, type UiTokenValues } from "./tokens";
import { irisUiTokenValues } from "./iris.tokens";
import { meowUiTokenValues } from "./meow.tokens";
import { pineUiTokenValues } from "./pine.tokens";
import { journalUiTokenValues } from "./journal.tokens";
import { doodleUiTokenValues } from "./doodle.tokens";
import { ottrUiTokenValues } from "./ottr.tokens";
import { defineTheme, type CSSFragment, type ScopedTokens } from "meowcss/meowjsx";
import type { ThemeDefinition } from "meowcss";
import type { ThemeFamily, ThemeFamilyName } from "./families";
import type { TokenSet } from "meowcss";
import { scrollAreaStyles } from "./components/scroll-area.styles";
import { stateBadgeStyles } from "./shared/state-badge.styles";
import { baseStyles, foundationStyles, cornerShapeStyles } from "./base.styles";
import { toggleStyles } from "./components/toggle.styles";
import { imagePreviewStyles } from "./components/image-preview.styles";
import { terminalStyles } from "./components/terminal.styles";
import { sourcesStyles } from "./components/sources.styles";
import { jsonStyles } from "./components/json.styles";
import { imageLightboxStyles } from "./components/image-lightbox.styles";
import { kbdStyles } from "./components/kbd.styles";
import { pathLabelStyles } from "./components/path-label.styles";
import { hoverCardStyles } from "./components/hover-card.styles";
import { menuStyles } from "./components/menu.styles";
import { toastStyles } from "./components/toast.styles";
import { alertDialogStyles } from "./components/alert-dialog.styles";
import { standardOptions, uiTokens, chatTokens, alertTokens } from "./tokens";
import { journalUiTokens } from "./journal.tokens";
import { ottrUiTokens } from "./ottr.tokens";
import { doodleUiTokens } from "./doodle.tokens";
import { pineUiTokens } from "./pine.tokens";
import { irisUiTokens } from "./iris.tokens";
import { meowUiTokens } from "./meow.tokens";
import { utilityStyles } from "./utilities";
import { selectStyles } from "./components/select.styles";
import { tooltipStyles } from "./components/tooltip.styles";
import { alertStyles } from "./components/alert.styles";
import { toolbarStyles } from "./components/toolbar.styles";
import { fieldsetStyles } from "./components/fieldset.styles";
import { cardStyles } from "./components/card.styles";
import { actionRailStyles } from "./components/action-rail.styles";
import { metaRowStyles } from "./components/meta-row.styles";
import { popoverStyles } from "./components/popover.styles";
import { tabsStyles } from "./components/tabs.styles";
import { radioGroupStyles } from "./components/radio-group.styles";
import { calloutStyles } from "./components/callout.styles";
import { collapsibleStyles } from "./components/collapsible.styles";
import { searchInputStyles } from "./components/search-input.styles";
import { pathPickerStyles } from "./components/path-picker.styles";
import { spinnerStyles } from "./components/spinner.styles";
import { skeletonStyles } from "./components/skeleton.styles";
import { codeBlockStyles } from "./components/code-block.styles";
import { mermaidDiagramStyles } from "./components/mermaid-diagram.styles";
import { layoutStyles } from "./components/layout.styles";
import { descriptionListStyles } from "./components/description-list.styles";
import { pageFrameStyles } from "./components/page-frame.styles";
import { appBarStyles } from "./components/app-bar.styles";
import { regionLayoutStyles } from "./components/region-layout.styles";
import { buttonStyles } from "./components/button.styles";
import { dialogStyles } from "./components/dialog.styles";
import { nativeInputStyles } from "./components/native-input.styles";
import { fieldStyles } from "./components/field.styles";
import { badgeStyles } from "./components/badge.styles";
import { separatorStyles } from "./components/separator.styles";
import { emptyStyles } from "./components/empty.styles";
import { sidebarMenuButtonStyles } from "./components/sidebar-menu-button.styles";
import { iconsStyles } from "./icons/icons.styles";
import { breadcrumbStyles } from "./components/breadcrumb.styles";
import { calendarStyles } from "./components/calendar.styles";
import { paginationStyles } from "./components/pagination.styles";
import { markdownStyles } from "./components/markdown.styles";
import { chartStyles } from "./components/chart.styles";
import { formStyles } from "./components/form.styles";
import { commandStyles } from "./components/command.styles";
import { treeStyles } from "./components/tree.styles";
import { tokenInputStyles } from "./components/token-input.styles";
import { autocompleteStyles } from "./components/autocomplete.styles";
import { comboboxStyles } from "./components/combobox.styles";
import { itemStyles } from "./components/item.styles";
import { statStyles } from "./components/stat.styles";
import { statGroupStyles } from "./components/stat-group.styles";
import { checkboxSwitchStyles } from "./components/checkbox-switch.styles";
import { segmentedControlStyles } from "./components/segmented-control.styles";
import { shimmerStyles } from "./components/shimmer.styles";
import { riskConfirmationStyles } from "./components/risk-confirmation.styles";
import { codeHighlightStyles } from "./shared/code-highlight.styles";
import { fieldSurfaceStyles } from "./shared/field-surface.styles";
import { actionRowStyles } from "./shared/action-row.styles";
import { codeHighlightTokens } from "./shared/code-highlight.tokens";
import { chartTokens } from "./shared/chart.tokens";
import { statusDotStyles } from "./components/status-dot.styles";
import { statusStyles } from "./components/status.styles";
import { processGroupStyles } from "./components/process-group.styles";
import { workCardStyles } from "./components/work-card.styles";
import { detailSectionStyles } from "./components/detail-section.styles";
import { timelineStyles } from "./components/timeline.styles";
import { entryStyles } from "./components/entry.styles";
import { resourceLinkStyles } from "./components/resource-link.styles";
import { pageHeaderStyles } from "./components/page-header.styles";
import { pageStyles } from "./components/page.styles";
import { sectionStyles } from "./components/section.styles";
import { sidebarContentStyles } from "./components/sidebar-content.styles";
import { sidebarStyles } from "./components/sidebar.styles";
import { sidebarProviderStyles } from "./components/sidebar-provider.styles";
import { commandTriggerStyles } from "./components/command-trigger.styles";
import { itemGroupStyles } from "./components/item-group.styles";
import { resourceCardStyles } from "./components/resource-card.styles";
import { drawerStyles } from "./components/drawer.styles";
import { windowTitleBarStyles } from "./components/window-title-bar.styles";
import { progressStyles } from "./components/progress.styles";
import { avatarStyles } from "./components/avatar.styles";
import { linkStyles } from "./components/link.styles";
import { textStyles } from "./components/text.styles";
import { taskListStyles } from "./components/task-list.styles";
import { proseStyles } from "./shared/prose.styles";
import { tableStyles } from "./components/table.styles";
import { sliderStyles } from "./components/slider.styles";
import { numberInputStyles } from "./components/number-input.styles";
import { accordionStyles } from "./components/accordion.styles";
import { contextMenuStyles } from "./components/context-menu.styles";

export {
  defineUiTokens,
  standardCompactDensity,
  standardOptions,
  standardUiTokenValues,
  uiTokens,
  chatTokens,
  logoTokens,
  type TokenValues,
  type UiTokenValues,
} from "./tokens";
export {
  journalFonts,
  journalUiTokenValues,
  journalUiTokens,
  type ThemeFont,
} from "./journal.tokens";
export { meowUiTokenValues, meowUiTokens } from "./meow.tokens";
export { ottrUiTokenValues, ottrUiTokens } from "./ottr.tokens";
export { doodleFonts, doodleUiTokenValues, doodleUiTokens } from "./doodle.tokens";
export { pineFonts, pineUiTokenValues, pineUiTokens } from "./pine.tokens";
export { irisFonts, irisUiTokenValues, irisUiTokens } from "./iris.tokens";
export {
  createMeowtailPreset,
  composeUiTokenValues,
  themeSizes,
  themeRadii,
  themeShadows,
  themePalettes,
  themeDecorations,
  type ThemeSize,
  type ThemeRadius,
  type ThemeShadow,
  type ThemePalette,
  type ThemeDecoration,
  type ThemeRecipe,
} from "./compose";
export { ui, utilityStyles } from "./utilities";
export { cn, type CnInput } from "./cn";
export { chartTokens } from "./shared/chart.tokens";

export { chatStyles } from "./chat/family";
export type { ThemeFamily, ThemeFamilyName } from "./families";

/** The ui token values and the default selection a theme starts from. */
export interface MeowtailPreset {
  readonly ui: TokenSet;
  readonly values?: UiTokenValues;
  readonly decoration?: ThemeDecoration;
  readonly defaults: {
    readonly scheme: "light" | "dark" | "auto";
    readonly density: "comfortable" | "compact";
  };
}

const comfortable = { scheme: "auto", density: "comfortable" } as const;

/** The standard values: neutral surfaces, one blue accent, comfortable density. */
export const standardPreset: MeowtailPreset = { ui: uiTokens, defaults: comfortable };
/** Journal, for blogs and long-form reading. */
export const journalPreset: MeowtailPreset = { ui: journalUiTokens, defaults: comfortable };
/** Meow, after the Meowland mark: black with one red accent. Only the colors differ. */
export const meowPreset: MeowtailPreset = { ui: meowUiTokens, defaults: comfortable };
/** Ottr, a compact workbench look with warm surfaces and mint interaction states. */
export const ottrPreset: MeowtailPreset = { ui: ottrUiTokens, defaults: comfortable };
/** Doodle, an editorial paper-and-ink treatment of the same structure. */
export const doodlePreset: MeowtailPreset = { ui: doodleUiTokens, defaults: comfortable };
/** Pine, a pine-green interface with a fixed-dark developer terminal. */
export const pinePreset: MeowtailPreset = { ui: pineUiTokens, defaults: comfortable };
/**
 * Iris, a dense workbench for supervising agents: cool neutral surfaces, one iris accent, pill
 * controls and Geist, Inter and Geist Mono type. It opens at compact density.
 */
export const irisPreset: MeowtailPreset = {
  ui: irisUiTokens,
  defaults: { scheme: "auto", density: "compact" },
};

/** Every core component's rules, in cascade order. Families and host styles follow them. */
const coreComponentStyles = [
  // Shared foundations first: each family below overrides them.
  foundationStyles,
  // A global default: every family that rounds a circle overrides it.
  cornerShapeStyles,
  scrollAreaStyles,
  fieldSurfaceStyles,
  statusDotStyles,
  statusStyles,
  processGroupStyles,
  workCardStyles,
  detailSectionStyles,
  timelineStyles,
  entryStyles,
  resourceLinkStyles,
  pageHeaderStyles,
  pageStyles,
  sectionStyles,
  sidebarContentStyles,
  sidebarStyles,
  sidebarProviderStyles,
  resourceCardStyles,
  windowTitleBarStyles,
  progressStyles,
  avatarStyles,
  linkStyles,
  textStyles,
  taskListStyles,
  tableStyles,
  numberInputStyles,
  contextMenuStyles,
  toggleStyles,
  segmentedControlStyles,
  shimmerStyles,
  riskConfirmationStyles,
  codeHighlightStyles,
  sourcesStyles,
  jsonStyles,
  popoverStyles,
  kbdStyles,
  pathLabelStyles,
  hoverCardStyles,
  menuStyles,
  terminalStyles,
  buttonStyles,
  toastStyles,
  actionRailStyles,
  metaRowStyles,
  dialogStyles,
  drawerStyles,
  imageLightboxStyles,
  alertDialogStyles,
  nativeInputStyles,
  fieldStyles,
  badgeStyles,
  separatorStyles,
  emptyStyles,
  sidebarMenuButtonStyles,
  checkboxSwitchStyles,
  sliderStyles,
  codeBlockStyles,
  mermaidDiagramStyles,
  itemStyles,
  // Part selectors have zero specificity. The group owns the shared edges of its rows.
  itemGroupStyles,
  statStyles,
  statGroupStyles,
  toolbarStyles,
  tabsStyles,
  breadcrumbStyles,
  paginationStyles,
  calendarStyles,
  markdownStyles,
  chartStyles,
  formStyles,
  commandStyles,
  commandTriggerStyles,
  treeStyles,
  tokenInputStyles,
  autocompleteStyles,
  comboboxStyles,
  alertStyles,
  skeletonStyles,
  spinnerStyles,
  layoutStyles,
  descriptionListStyles,
  pageFrameStyles,
  appBarStyles,
  regionLayoutStyles,
  cardStyles,
  fieldsetStyles,
  radioGroupStyles,
  tooltipStyles,
  selectStyles,
  proseStyles,
  calloutStyles,
  imagePreviewStyles,
  iconsStyles,
  searchInputStyles,
  pathPickerStyles,
  collapsibleStyles,
  accordionStyles,
] as const;

/** A Meowtail theme: the assembled CSS and the families it carries. */
export interface MeowtailTheme extends ThemeDefinition {
  readonly families: readonly ThemeFamilyName[];
}

/**
 * Assembles a Meowtail theme: a preset's values, the core component rules, the families an app
 * renders and the host's own tokens and fragments. The order is fixed by assembly: core
 * components, family components, shared rules, family composites, base rules, host styles and
 * the utility catalog last, so an explicit `className` still overrides everything. One assembly
 * keeps one token identity; do not build a second theme from copied token objects.
 *
 * ```ts
 * const theme = defineMeowtailTheme({ preset: irisPreset, families: [chatStyles] });
 * ```
 */
/* @__NO_SIDE_EFFECTS__ */
export function defineMeowtailTheme(
  config: {
    preset?: MeowtailPreset;
    palette?: ThemeRecipe["palette"];
    size?: ThemeRecipe["size"];
    radius?: ThemeRecipe["radius"];
    shadow?: ThemeRecipe["shadow"];
    decoration?: ThemeRecipe["decoration"];
    density?: ThemeRecipe["density"];
    families?: readonly ThemeFamily[];
    tokens?: readonly (TokenSet | ScopedTokens)[];
    styles?: readonly CSSFragment[];
  } = {},
): MeowtailTheme {
  const original = config.preset ?? standardPreset;
  const hasAxes = [
    config.palette,
    config.size,
    config.radius,
    config.shadow,
    config.decoration,
    config.density,
  ].some((value) => value !== undefined);
  const knownValues = new Map<TokenSet, UiTokenValues>([
    [uiTokens, standardUiTokenValues],
    [irisUiTokens, irisUiTokenValues],
    [meowUiTokens, meowUiTokenValues],
    [pineUiTokens, pineUiTokenValues],
    [journalUiTokens, journalUiTokenValues],
    [doodleUiTokens, doodleUiTokenValues],
    [ottrUiTokens, ottrUiTokenValues],
  ]);
  const base = original.values ?? knownValues.get(original.ui);
  if (hasAxes && !base) throw new Error("Composing a custom preset requires its values");
  const preset = hasAxes
    ? createMeowtailPreset({
        base,
        palette: config.palette,
        size: config.size,
        radius: config.radius,
        shadow: config.shadow,
        decoration: config.decoration,
        density: config.density ?? original.defaults.density,
      })
    : original;
  const decoration = preset.decoration ? themeDecorations[preset.decoration] : undefined;
  const families = config.families ?? [];
  const theme = defineTheme({
    options: standardOptions,
    defaults: preset.defaults,
    tokens: [
      preset.ui,
      chatTokens,
      alertTokens,
      codeHighlightTokens,
      chartTokens,
      ...(config.tokens ?? []),
    ],
    styles: [
      ...coreComponentStyles,
      ...families.flatMap((family) => family.components),
      // One state badge and one fit rule for action rows, after every family that places them.
      stateBadgeStyles,
      actionRowStyles,
      ...families.flatMap((family) => family.shared),
      ...families.flatMap((family) => family.composites),
      baseStyles,
      ...(decoration?.styles ? [decoration.styles] : []),
      ...(config.styles ?? []),
      utilityStyles,
    ],
  });
  return Object.freeze({ ...theme, families: families.map((family) => family.name) });
}

/** The floor every Meowland region starts from; an extended theme places it first. */
export { foundationStyles as standardFoundationStyles } from "./base.styles";
export { standardAuditRules } from "./audit";
