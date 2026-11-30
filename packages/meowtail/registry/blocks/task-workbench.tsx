import { h, type Child, type ComponentRenderContext } from "meowjsx";
import {
  derived,
  isSignal,
  mapSignal,
  signal,
  type MaybeSignal,
  type ReadableSignal,
} from "meowjsx/signal";
import { uiTokens } from "meowtail/theme";
import { Button, Icon, SearchInput, Stack } from "meowtail";
import { RecordList, type ConsoleRecord, type ConsoleRecordGroup } from "./console-parts";

export interface TaskWorkbenchProps {
  listLabel: string;
  searchLabel: string;
  searchValue?: MaybeSignal<string>;
  onSearchInput?: (event: Event) => void;
  /** As a signal the rows update in place, keyed by record id, so focus and scroll stay put. */
  groups: MaybeSignal<readonly ConsoleRecordGroup[]>;
  selectedId?: MaybeSignal<string>;
  onSelect?: (record: ConsoleRecord) => void;
  /** Filters above the list, such as a SegmentedControl. */
  filters?: Child;
  /** The selected record's document. */
  detail?: Child;
  /**
   * Whether a record is open. On a narrow screen the detail replaces the list while it is; by
   * default a record is open when `detail` is given.
   */
  open?: MaybeSignal<boolean>;
  /** Shown in the detail column on a wide screen while nothing is selected; a narrow screen shows the list. */
  empty?: Child;
  /** Facts about the selected record, shown beside the document on a wide screen. */
  properties?: Child;
  backLabel?: string;
  onBack?: () => void;
  /** Width at or below which the list and the detail take turns. */
  compactBelow?: number;
}

/** A grouped record list beside one record's document and its properties. */
export function TaskWorkbench(props: TaskWorkbenchProps, context: ComponentRenderContext) {
  const compact = signal(false);
  if (typeof window !== "undefined" && window.matchMedia) {
    const query = window.matchMedia(`(max-width: ${props.compactBelow ?? 680}px)`);
    const sync = () => {
      compact.value = query.matches;
    };
    sync();
    query.addEventListener("change", sync);
    context.onCleanup(() => query.removeEventListener("change", sync));
  }
  // Every region mounts once; the breakpoint and the open record only change styles, so the
  // search draft, scroll and focus survive a resize or a rotation.
  const open = isSignal(props.open) ? props.open : signal(props.open ?? props.detail !== undefined);
  const when = <T,>(wide: T, narrow: T) => mapSignal(compact, (value) => (value ? narrow : wide));
  const shown = (visible: ReadableSignal<boolean>) =>
    mapSignal(visible, (value) => (value ? "block" : "none"));
  const listVisible = derived(() => !compact.value || !open.value);
  const detailVisible = derived(() => !compact.value || open.value);
  return (
    <div
      style={{
        display: "flex",
        flexDirection: when("row", "column"),
        alignItems: when("flex-start", "stretch"),
        gap: String(uiTokens.space.panel),
      }}
    >
      <div style={{ display: shown(listVisible), flex: when("0 0 340px", "none"), minWidth: 0 }}>
        <Stack gap="normal">
          <SearchInput
            label={props.searchLabel}
            placeholder={`${props.searchLabel}…`}
            value={props.searchValue}
            onInput={props.onSearchInput}
          />
          {props.filters}
          <RecordList
            label={props.listLabel}
            groups={props.groups}
            selectedId={props.selectedId}
            onSelect={props.onSelect}
          />
        </Stack>
      </div>
      <div style={{ display: shown(detailVisible), flex: when("1 1 0", "none"), minWidth: 0 }}>
        <Stack gap="normal">
          <div style={{ display: when("none", "block") }}>
            <Button variant="quiet" size="small" onClick={props.onBack}>
              <Icon name="arrow-left" size={14} />
              {props.backLabel ?? "Back"}
            </Button>
          </div>
          {props.detail ?? props.empty}
        </Stack>
      </div>
      {props.properties ? (
        <div
          style={{ display: shown(detailVisible), flex: when("0 0 232px", "none"), minWidth: 0 }}
        >
          {props.properties}
        </div>
      ) : null}
    </div>
  );
}
