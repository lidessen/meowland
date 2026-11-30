import { h, type Child, type ComponentRenderContext } from "meowjsx";
import { mapSignal, signal, type MaybeSignal } from "meowjsx/signal";
import { Button, Icon, Inline, LayoutItem, SearchInput, Stack } from "meowtail";
import { RecordList, type ConsoleRecord, type ConsoleRecordGroup } from "./console-parts";

export interface TaskWorkbenchProps {
  listLabel: string;
  searchLabel: string;
  searchValue?: MaybeSignal<string>;
  onSearchInput?: (event: Event) => void;
  groups: readonly ConsoleRecordGroup[];
  selectedId?: MaybeSignal<string>;
  onSelect?: (record: ConsoleRecord) => void;
  /** Filters above the list, such as a SegmentedControl. */
  filters?: Child;
  /** The selected record's document. */
  detail?: Child;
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
  const list = (
    <Stack gap="normal">
      <SearchInput
        label={props.searchLabel}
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
  );
  return mapSignal(compact, (narrow) =>
    narrow ? (
      props.detail ? (
        <Stack gap="normal">
          <Inline>
            <Button variant="quiet" size="small" onClick={props.onBack}>
              <Icon name="arrow-left" size={14} />
              {props.backLabel ?? "Back"}
            </Button>
          </Inline>
          {props.detail}
          {props.properties}
        </Stack>
      ) : (
        list
      )
    ) : (
      <Inline gap="relaxed" align="start" wrap={false}>
        <LayoutItem basis={340} shrink={false}>
          {list}
        </LayoutItem>
        <LayoutItem grow shrink>
          {props.detail}
        </LayoutItem>
        {props.properties ? (
          <LayoutItem basis={232} shrink={false}>
            {props.properties}
          </LayoutItem>
        ) : null}
      </Inline>
    ),
  );
}
