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
import { Button, SearchInput, Stack, type SearchInputProps } from "meowtail";
import { Icon } from "meowtail/icons";
import { RecordList, type ConsoleRecord, type ConsoleRecordGroup } from "./console-parts";

export interface TaskWorkbenchProps {
  listLabel: string;
  searchLabel: string;
  searchValue?: MaybeSignal<string>;
  onSearchValueChange?: SearchInputProps["onValueChange"];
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
  const localOpen = signal(props.detail !== undefined);
  const open =
    props.open === undefined ? localOpen : isSignal(props.open) ? props.open : signal(props.open);
  const focusedList = signal(false);
  let root: HTMLElement | undefined;
  let list: HTMLElement | undefined;
  let back: HTMLButtonElement | undefined;
  let previousListFocus: HTMLElement | undefined;
  let focusFrame: number | undefined;

  const activeElement = () => {
    const tree = root?.getRootNode();
    return tree && "activeElement" in tree ? (tree as Document | ShadowRoot).activeElement : null;
  };
  const focusNextFrame = (target: () => HTMLElement | undefined) => {
    const view = root?.ownerDocument.defaultView;
    if (!view) return;
    if (focusFrame !== undefined) view.cancelAnimationFrame(focusFrame);
    focusFrame = view.requestAnimationFrame(() => {
      focusFrame = undefined;
      const element = target();
      if (element?.isConnected && element.getClientRects().length)
        element.focus({ preventScroll: true });
    });
  };
  context.onCleanup(() => {
    const view = root?.ownerDocument.defaultView;
    if (focusFrame !== undefined) view?.cancelAnimationFrame(focusFrame);
  });
  context.onCleanup(
    open.subscribe((value) => {
      if (value) focusedList.value = false;
    }),
  );

  const observeWidth = (element: HTMLElement) => {
    root = element;
    const view = element.ownerDocument.defaultView;
    if (!view?.ResizeObserver) return;
    let mounted = true;
    let frame: number | undefined;
    let next = compact.value;
    const applyWidth = () => {
      if (compact.value === next) return;
      const active = activeElement();
      focusedList.value = next && !!active && !!list?.contains(active);
      compact.value = next;
    };
    const compactBelow = props.compactBelow ?? 680;
    queueMicrotask(() => {
      if (!mounted || !element.isConnected) return;
      next = element.clientWidth <= compactBelow;
      applyWidth();
    });
    const observer = new view.ResizeObserver((entries) => {
      next = entries[0]!.contentRect.width <= compactBelow;
      if (frame !== undefined) return;
      if (compact.value === next) return;
      // Changing the active pane can resize this same element. Write outside this delivery.
      frame = view.requestAnimationFrame(() => {
        frame = undefined;
        applyWidth();
      });
    });
    observer.observe(element);
    return () => {
      mounted = false;
      observer.disconnect();
      if (frame !== undefined) view.cancelAnimationFrame(frame);
      if (root === element) root = undefined;
    };
  };
  const select = (record: ConsoleRecord, event: MouseEvent) => {
    const trigger = event.currentTarget;
    const view = list?.ownerDocument.defaultView;
    previousListFocus =
      view && trigger instanceof view.HTMLElement && list?.contains(trigger) ? trigger : undefined;
    props.onSelect?.(record);
    if (props.open === undefined) localOpen.value = true;
    if (compact.value && open.value) {
      focusedList.value = false;
      focusNextFrame(() => back);
    }
  };
  const returnToList = () => {
    props.onBack?.();
    if (props.open === undefined) localOpen.value = false;
    focusedList.value = false;
    if (compact.value)
      focusNextFrame(() =>
        previousListFocus?.isConnected
          ? previousListFocus
          : (list?.querySelector<HTMLInputElement>("input") ?? undefined),
      );
  };
  const when = <T,>(wide: T, narrow: T) => mapSignal(compact, (value) => (value ? narrow : wide));
  const shown = (visible: ReadableSignal<boolean>) =>
    mapSignal(visible, (value) => (value ? "block" : "none"));
  const listVisible = derived(() => !compact.value || !open.value || focusedList.value);
  const detailVisible = derived(() => !compact.value || (open.value && !focusedList.value));
  return (
    <div
      ref={observeWidth}
      style={{
        display: "flex",
        flexDirection: when("row", "column"),
        alignItems: when("flex-start", "stretch"),
        gap: String(uiTokens.space.panel),
        minWidth: 0,
      }}
    >
      <div
        ref={(element: HTMLElement) => {
          list = element;
        }}
        style={{ display: shown(listVisible), flex: when("0 1 340px", "none"), minWidth: 0 }}
      >
        <Stack gap="section">
          <SearchInput
            aria-label={props.searchLabel}
            placeholder={`${props.searchLabel}…`}
            value={props.searchValue}
            onValueChange={props.onSearchValueChange}
          />
          {props.filters}
          <RecordList
            label={props.listLabel}
            groups={props.groups}
            selectedId={props.selectedId}
            onSelect={props.onSelect ? select : undefined}
          />
        </Stack>
      </div>
      <div style={{ display: shown(detailVisible), flex: when("1 1 360px", "none"), minWidth: 0 }}>
        <Stack gap="section">
          <div style={{ display: when("none", "block") }}>
            <Button
              variant="quiet"
              size="small"
              ref={(element: HTMLButtonElement) => {
                back = element;
              }}
              onClick={returnToList}
            >
              <Icon name="arrow-left" size={14} />
              {props.backLabel ?? "Back"}
            </Button>
          </div>
          {props.detail ?? props.empty}
        </Stack>
      </div>
      {props.properties ? (
        <div
          style={{ display: shown(detailVisible), flex: when("0 1 232px", "none"), minWidth: 0 }}
        >
          {props.properties}
        </div>
      ) : null}
    </div>
  );
}
