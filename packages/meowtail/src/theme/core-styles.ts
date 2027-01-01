import type { CSSFragment } from "meowcss/meowjsx";
import { cornerShapeStyles, foundationStyles } from "./base.styles";
import { scrollAreaStyles } from "./components/scroll-area.styles";
import { fieldSurfaceStyles } from "./shared/field-surface.styles";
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
import { resourceCardStyles } from "./components/resource-card.styles";
import { windowTitleBarStyles } from "./components/window-title-bar.styles";
import { deltaBarStyles } from "./components/delta-bar.styles";
import { progressStyles } from "./components/progress.styles";
import { avatarStyles } from "./components/avatar.styles";
import { linkStyles } from "./components/link.styles";
import { textStyles } from "./components/text.styles";
import { taskListStyles } from "./components/task-list.styles";
import { tableStyles } from "./components/table.styles";
import { numberInputStyles } from "./components/number-input.styles";
import { contextMenuStyles } from "./components/context-menu.styles";
import { toggleStyles } from "./components/toggle.styles";
import { segmentedControlStyles } from "./components/segmented-control.styles";
import { shimmerStyles } from "./components/shimmer.styles";
import { riskConfirmationStyles } from "./components/risk-confirmation.styles";
import { codeHighlightStyles } from "./shared/code-highlight.styles";
import { sourcesStyles } from "./components/sources.styles";
import { jsonStyles } from "./components/json.styles";
import { popoverStyles } from "./components/popover.styles";
import { kbdStyles } from "./components/kbd.styles";
import { pathLabelStyles } from "./components/path-label.styles";
import { hoverCardStyles } from "./components/hover-card.styles";
import { menuStyles } from "./components/menu.styles";
import { terminalStyles } from "./components/terminal.styles";
import { buttonStyles } from "./components/button.styles";
import { toastStyles } from "./components/toast.styles";
import { actionRailStyles } from "./components/action-rail.styles";
import { metaRowStyles } from "./components/meta-row.styles";
import { dialogStyles } from "./components/dialog.styles";
import { drawerStyles } from "./components/drawer.styles";
import { imageLightboxStyles } from "./components/image-lightbox.styles";
import { alertDialogStyles } from "./components/alert-dialog.styles";
import { nativeInputStyles } from "./components/native-input.styles";
import { fieldStyles } from "./components/field.styles";
import { badgeStyles } from "./components/badge.styles";
import { separatorStyles } from "./components/separator.styles";
import { emptyStyles } from "./components/empty.styles";
import { sidebarMenuButtonStyles } from "./components/sidebar-menu-button.styles";
import { checkboxSwitchStyles } from "./components/checkbox-switch.styles";
import { sliderStyles } from "./components/slider.styles";
import { codeBlockStyles } from "./components/code-block.styles";
import { mermaidDiagramStyles } from "./components/mermaid-diagram.styles";
import { itemStyles } from "./components/item.styles";
import { itemGroupStyles } from "./components/item-group.styles";
import { statStyles } from "./components/stat.styles";
import { statGroupStyles } from "./components/stat-group.styles";
import { toolbarStyles } from "./components/toolbar.styles";
import { tabsStyles } from "./components/tabs.styles";
import { breadcrumbStyles } from "./components/breadcrumb.styles";
import { paginationStyles } from "./components/pagination.styles";
import { calendarStyles } from "./components/calendar.styles";
import { markdownStyles } from "./components/markdown.styles";
import { chartStyles } from "./components/chart.styles";
import { formStyles } from "./components/form.styles";
import { commandStyles } from "./components/command.styles";
import { commandTriggerStyles } from "./components/command-trigger.styles";
import { treeStyles } from "./components/tree.styles";
import { tokenInputStyles } from "./components/token-input.styles";
import { autocompleteStyles } from "./components/autocomplete.styles";
import { comboboxStyles } from "./components/combobox.styles";
import { alertStyles } from "./components/alert.styles";
import { skeletonStyles } from "./components/skeleton.styles";
import { spinnerStyles } from "./components/spinner.styles";
import { layoutStyles } from "./components/layout.styles";
import { descriptionListStyles } from "./components/description-list.styles";
import { pageFrameStyles } from "./components/page-frame.styles";
import { appBarStyles } from "./components/app-bar.styles";
import { regionLayoutStyles } from "./components/region-layout.styles";
import { cardStyles } from "./components/card.styles";
import { fieldsetStyles } from "./components/fieldset.styles";
import { radioGroupStyles } from "./components/radio-group.styles";
import { tooltipStyles } from "./components/tooltip.styles";
import { selectStyles } from "./components/select.styles";
import { proseStyles } from "./shared/prose.styles";
import { calloutStyles } from "./components/callout.styles";
import { imagePreviewStyles } from "./components/image-preview.styles";
import { studioMediaStyles } from "./components/studio-media.styles";
import { iconsStyles } from "./icons/icons.styles";
import { searchInputStyles } from "./components/search-input.styles";
import { pathPickerStyles } from "./components/path-picker.styles";
import { collapsibleStyles } from "./components/collapsible.styles";
import { accordionStyles } from "./components/accordion.styles";

/**
 * Rich content component style fragments served incrementally by `meowtail/content.css`
 * and excluded from `meowtail/styles.css`. Included inside `coreComponentStyles` so
 * `defineMeowtailTheme()` keeps its exact canonical cascade order.
 */
export const contentComponentStyles: ReadonlySet<CSSFragment> = new Set([
  codeHighlightStyles,
  sourcesStyles,
  jsonStyles,
  terminalStyles,
  codeBlockStyles,
  mermaidDiagramStyles,
  markdownStyles,
  chartStyles,
]);

/** Every core component's rules, in cascade order. Families and host styles follow them. */
export const coreComponentStyles = [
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
  deltaBarStyles,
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
  studioMediaStyles,
  iconsStyles,
  searchInputStyles,
  pathPickerStyles,
  collapsibleStyles,
  accordionStyles,
] as const;
