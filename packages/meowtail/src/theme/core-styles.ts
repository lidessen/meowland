import { cornerShapeStyles, foundationStyles } from "./base.styles";
// Import order is grouped by style similarity so adjacent CSS templates share gzip's
// 32KB sliding window; cascade order is owned by `coreComponentStyles` below.
import { toggleStyles } from "./components/toggle.styles";
import { pageStyles } from "./components/page.styles";
import { textStyles } from "./components/text.styles";
import { sectionStyles } from "./components/section.styles";
import { detailSectionStyles } from "./components/detail-section.styles";
import { resourceCardStyles } from "./components/resource-card.styles";
import { codeHighlightStyles } from "./shared/code-highlight.styles";
import { nativeInputStyles } from "./components/native-input.styles";
import { layoutStyles } from "./components/layout.styles";
import { statusStyles } from "./components/status.styles";
import { buttonStyles } from "./components/button.styles";
import { pageHeaderStyles } from "./components/page-header.styles";
import { treeStyles } from "./components/tree.styles";
import { regionLayoutStyles } from "./components/region-layout.styles";
import { sidebarProviderStyles } from "./components/sidebar-provider.styles";
import { alertDialogStyles } from "./components/alert-dialog.styles";
import { workCardStyles } from "./components/work-card.styles";
import { contextMenuStyles } from "./components/context-menu.styles";
import { dialogStyles } from "./components/dialog.styles";
import { commandStyles } from "./components/command.styles";
import { collapsibleStyles } from "./components/collapsible.styles";
import { jsonStyles } from "./components/json.styles";
import { fieldSurfaceStyles } from "./shared/field-surface.styles";
import { resourceLinkStyles } from "./components/resource-link.styles";
import { avatarStyles } from "./components/avatar.styles";
import { statGroupStyles } from "./components/stat-group.styles";
import { appBarStyles } from "./components/app-bar.styles";
import { drawerStyles } from "./components/drawer.styles";
import { comboboxStyles } from "./components/combobox.styles";
import { autocompleteStyles } from "./components/autocomplete.styles";
import { kbdStyles } from "./components/kbd.styles";
import { hoverCardStyles } from "./components/hover-card.styles";
import { studioMediaStyles } from "./components/studio-media.styles";
import { emptyStyles } from "./components/empty.styles";
import { sidebarStyles } from "./components/sidebar.styles";
import { selectStyles } from "./components/select.styles";
import { toastStyles } from "./components/toast.styles";
import { fieldStyles } from "./components/field.styles";
import { imageLightboxStyles } from "./components/image-lightbox.styles";
import { calendarStyles } from "./components/calendar.styles";
import { codeBlockStyles } from "./components/code-block.styles";
import { pathPickerStyles } from "./components/path-picker.styles";
import { linkStyles } from "./components/link.styles";
import { accordionStyles } from "./components/accordion.styles";
import { formStyles } from "./components/form.styles";
import { breadcrumbStyles } from "./components/breadcrumb.styles";
import { timelineStyles } from "./components/timeline.styles";
import { cardStyles } from "./components/card.styles";
import { descriptionListStyles } from "./components/description-list.styles";
import { statStyles } from "./components/stat.styles";
import { paginationStyles } from "./components/pagination.styles";
import { sliderStyles } from "./components/slider.styles";
import { markdownStyles } from "./components/markdown.styles";
import { popoverStyles } from "./components/popover.styles";
import { terminalStyles } from "./components/terminal.styles";
import { tokenInputStyles } from "./components/token-input.styles";
import { tableStyles } from "./components/table.styles";
import { processGroupStyles } from "./components/process-group.styles";
import { tabsStyles } from "./components/tabs.styles";
import { numberInputStyles } from "./components/number-input.styles";
import { spinnerStyles } from "./components/spinner.styles";
import { itemStyles } from "./components/item.styles";
import { itemGroupStyles } from "./components/item-group.styles";
import { checkboxSwitchStyles } from "./components/checkbox-switch.styles";
import { radioGroupStyles } from "./components/radio-group.styles";
import { commandTriggerStyles } from "./components/command-trigger.styles";
import { searchInputStyles } from "./components/search-input.styles";
import { segmentedControlStyles } from "./components/segmented-control.styles";
import { fieldsetStyles } from "./components/fieldset.styles";
import { badgeStyles } from "./components/badge.styles";
import { taskListStyles } from "./components/task-list.styles";
import { separatorStyles } from "./components/separator.styles";
import { statusDotStyles } from "./components/status-dot.styles";
import { sidebarContentStyles } from "./components/sidebar-content.styles";
import { windowTitleBarStyles } from "./components/window-title-bar.styles";
import { entryStyles } from "./components/entry.styles";
import { sidebarMenuButtonStyles } from "./components/sidebar-menu-button.styles";
import { metaRowStyles } from "./components/meta-row.styles";
import { progressStyles } from "./components/progress.styles";
import { chartStyles } from "./components/chart.styles";
import { menuStyles } from "./components/menu.styles";
import { pathLabelStyles } from "./components/path-label.styles";
import { alertStyles } from "./components/alert.styles";
import { toolbarStyles } from "./components/toolbar.styles";
import { sourcesStyles } from "./components/sources.styles";
import { shimmerStyles } from "./components/shimmer.styles";
import { calloutStyles } from "./components/callout.styles";
import { skeletonStyles } from "./components/skeleton.styles";
import { pageFrameStyles } from "./components/page-frame.styles";
import { iconsStyles } from "./icons/icons.styles";
import { riskConfirmationStyles } from "./components/risk-confirmation.styles";
import { mermaidDiagramStyles } from "./components/mermaid-diagram.styles";
import { deltaBarStyles } from "./components/delta-bar.styles";
import { actionRailStyles } from "./components/action-rail.styles";
import { tooltipStyles } from "./components/tooltip.styles";
import { scrollAreaStyles } from "./components/scroll-area.styles";
import { proseStyles } from "./shared/prose.styles";
import { imagePreviewStyles } from "./components/image-preview.styles";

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
