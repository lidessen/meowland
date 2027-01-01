import { h, keyed, useContext, type Child, type Props, type Context } from "meowjsx";
import { batch, derived, signal, unwrap, type MaybeSignal } from "meowjsx/signal";
import type { JsonValue } from "meowjsx/json";
import { Checkbox, CheckboxInput } from "./checkbox";
import { defineController } from "../internal/controller";
import { bindAgentActions } from "../internal/agent-actions";
import { suppressToggleAgentContext } from "../internal/toggle";
import { containedHost, HostContext, hostEdgeSignal } from "../shared/host-context";
import { ArrowDownIcon, ArrowUpIcon } from "../internal/chrome-icons";
import { selectColumnWidth, tableMinWidth } from "./table.options";
import {
  createActivationOrigin,
  createChangeDetails,
  type ChangeDetails,
  type TableSelectionChangeReason,
  type TableSortChangeReason as SharedTableSortChangeReason,
} from "../shared/change-details";
export { tableMinWidth } from "./table.options";

export type TableSortDirection = "asc" | "desc";
export type TableSelectedChangeReason = TableSelectionChangeReason;
export type TableSortChangeReason = SharedTableSortChangeReason;

export interface TableSort {
  columnId: string;
  direction: TableSortDirection;
}

export interface TableColumn {
  id: string;
  header: Child;
  /**
   * Preferred width in px. The last column fills the remaining width, so its
   * width only counts toward the table's minimum.
   */
  width?: number;
  minWidth?: number;
  sortable?: boolean;
  resizable?: boolean;
  align?: "start" | "end";
}

export interface TableRow {
  id: string;
  cells: readonly Child[];
  /** Accessible name for the row checkbox when the table is selectable. */
  label?: string;
  disabled?: boolean;
}

export interface TableController {
  getSort(): TableSort | undefined;
  /** Sorts by a sortable column. It refuses an unknown or unsortable column and an unchanged sort. */
  setSort(sort: TableSort, options?: { reason?: TableSortChangeReason; event?: Event }): boolean;
  getSelected(): readonly string[];
  /** Selects rows by id. It refuses unknown or disabled rows, a table that is not selectable and an unchanged selection. */
  setSelected(
    ids: readonly string[],
    options?: { reason?: TableSelectedChangeReason; event?: Event },
  ): boolean;
}
const tableController = defineController<TableController>("Table", {
  getSort: undefined,
  setSort: false,
  getSelected: () => [],
  setSelected: false,
});

export function createTableController(): TableController {
  return tableController.create();
}

export interface TableLabels {
  /** The header checkbox's accessible name. Defaults to "Select all rows". */
  selectAll?: string;
  /** A row checkbox's accessible name when the row has no `label`, from its 1-based position. */
  selectRow?: (position: number) => string;
  /**
   * A column resize handle's accessible name base, combined with the column's header or id.
   * Defaults to "Resize column".
   */
  resizeColumn?: string;
}

export interface TableProps extends Props {
  /** The table's accessible name. */
  "aria-label": string;
  label?: never;
  columns: readonly TableColumn[];
  rows: MaybeSignal<readonly TableRow[]>;
  sort?: MaybeSignal<TableSort | undefined>;
  defaultSort?: TableSort;
  onSortChange?: (sort: TableSort, details: ChangeDetails<TableSortChangeReason>) => void;
  selected?: MaybeSignal<readonly string[]>;
  defaultSelected?: readonly string[];
  onSelectedChange?: (
    ids: readonly string[],
    details: ChangeDetails<TableSelectedChangeReason>,
  ) => void;
  selectable?: boolean;
  /**
   * Behavior when the content no longer fits the container. `scroll-inline`
   * (default) keeps the columns and scrolls horizontally. `stack` reflows the
   * same cells into labeled rows whenever the container width drops below the
   * columns' combined minimum, on the single mounted DOM: no cell is remounted,
   * so selection, sort, focus, IME and in-cell inputs survive the transition.
   * Like `columns`, the choice is fixed for the mount; a Signal may still swap
   * the two behaviors, and `stack` inherits `columns` mount-time fixity.
   */
  narrow?: MaybeSignal<"scroll-inline" | "stack">;
  controller?: TableController;
  /** Live accessible names for the selection checkboxes and the resize handles. */
  labels?: MaybeSignal<TableLabels>;
  className?: Props["className"];
}

const defaultMinWidth = 120;
const resizeStep = 8;
const maxQuantityLength = 20;
const maxUnitLength = 8;
const shortQuantityPattern =
  /^[+\-\u2212]?(?:\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:[.,]\d+)?)[ \t\u00a0\u202f]+([%\u2030]|[A-Za-z\u00b0\u00b5\u03bc\u03a9][A-Za-z0-9\u00b0\u00b5\u03bc\u03a9\u00b2\u00b3]*(?:\/[A-Za-z0-9\u00b0\u00b5\u03bc\u03a9\u00b2\u00b3]+)?)$/;

function isShortQuantityCell(cell: unknown): boolean {
  const value = unwrap(cell);
  if (typeof value !== "string") return false;
  const trimmed = value.replace(/^[ \t]+|[ \t]+$/g, "");
  if (trimmed.length === 0 || trimmed.length > maxQuantityLength) return false;
  const match = shortQuantityPattern.exec(trimmed);
  return match !== null && match[1]!.length <= maxUnitLength;
}

function sortFor(column: TableColumn, current: TableSort | undefined): TableSort | undefined {
  if (!column.sortable) return current;
  if (current?.columnId !== column.id) return { columnId: column.id, direction: "asc" };
  return { columnId: column.id, direction: current.direction === "asc" ? "desc" : "asc" };
}

function ariaSort(column: TableColumn, current: TableSort | undefined): string | undefined {
  if (!column.sortable) return undefined;
  if (current?.columnId !== column.id) return "none";
  return current.direction === "asc" ? "ascending" : "descending";
}

/**
 * Data table. Sorting and selection are reported; row order and records stay with the caller.
 * @keyboard Enter, Space | Request sorting from a focused sortable column header.
 * @keyboard ArrowRight, ArrowLeft | Resize a focused column boundary in the reading direction.
 * @keyboard Space | Toggle selection with a focused row or header checkbox in multiple selection mode.
 */
export function Table(
  {
    "aria-label": ariaLabel,
    columns,
    rows,
    sort,
    defaultSort,
    onSortChange,
    selected,
    defaultSelected = [],
    onSelectedChange,
    selectable = false,
    narrow,
    controller,
    labels,
    className,
    ...props
  }: TableProps,
  context: Context<typeof Table>,
) {
  const hostEdge = hostEdgeSignal(useContext(HostContext));
  const localSort = signal<TableSort | undefined>(defaultSort);
  const localSelected = signal<readonly string[]>(defaultSelected);
  const rowsView = derived(() => unwrap(rows));
  const sortState = derived(() => (sort === undefined ? localSort.value : unwrap(sort)));
  const selectedState = derived(() =>
    selected === undefined ? localSelected.value : unwrap(selected),
  );
  const widths = signal<Record<string, number>>(
    Object.fromEntries(
      columns.flatMap((column) => (column.width !== undefined ? [[column.id, column.width]] : [])),
    ),
  );
  // Last rendered width per column for ARIA feedback and keyboard continuity; never layout state.
  const measuredWidths = signal<Record<string, number>>({});
  const requestSortValue = (
    next: TableSort,
    reason: TableSortChangeReason,
    event?: Event,
    source?: "agent",
  ) => {
    const current = sortState.value;
    if (
      (current?.columnId === next.columnId && current.direction === next.direction) ||
      (sort !== undefined && !onSortChange)
    )
      return false;
    const details = createChangeDetails(reason, event, source);
    onSortChange?.(next, details);
    if (details.canceled) return false;
    if (sort === undefined) localSort.value = next;
    return true;
  };
  const requestSort = (column: TableColumn, event?: Event) => {
    const next = sortFor(column, sortState.value);
    if (next) requestSortValue(next, "sort-press", event);
  };
  const requestSelected = (
    ids: readonly string[],
    reason: TableSelectedChangeReason,
    event?: Event,
    source?: "agent",
  ) => {
    if (selected !== undefined && !onSelectedChange) return false;
    const details = createChangeDetails(reason, event, source);
    onSelectedChange?.(ids, details);
    if (details.canceled) return false;
    if (selected === undefined) localSelected.value = ids;
    return true;
  };
  const toggleRow = (id: string, checked: boolean, event?: Event) => {
    const next = new Set(selectedState.value);
    if (checked) next.add(id);
    else next.delete(id);
    return requestSelected([...next], "row-press", event);
  };
  const selectedSet = derived(() => new Set(selectedState.value));
  const rowIndexById = derived(() => new Map(rowsView.value.map((row, index) => [row.id, index])));
  const enabledIds = () => rowsView.value.filter((row) => !row.disabled).map((row) => row.id);
  const setSortValue = (
    next: TableSort,
    reason: TableSortChangeReason,
    event?: Event,
    source?: "agent",
  ) => {
    const column = columns.find((item) => item.id === next.columnId);
    if (!column?.sortable || (next.direction !== "asc" && next.direction !== "desc")) return false;
    return requestSortValue(
      { columnId: column.id, direction: next.direction },
      reason,
      event,
      source,
    );
  };
  const setSelectedIds = (
    ids: readonly string[],
    reason: TableSelectedChangeReason,
    event?: Event,
    source?: "agent",
  ) => {
    if (!selectable) return false;
    const current = selectedSet.value;
    const known = new Map(rowsView.value.map((row) => [row.id, row]));
    const next = [...new Set(ids)];
    if (next.some((id) => !known.has(id) || (known.get(id)!.disabled && !current.has(id))))
      return false;
    if (next.length === current.size && next.every((id) => current.has(id))) return false;
    return requestSelected(next, reason, event, source);
  };
  context.onCleanup(
    tableController.bind(controller, {
      getSort: () => sortState.value,
      setSort: (next, options) =>
        setSortValue(next, options?.reason ?? "imperative", options?.event),
      getSelected: () => selectedState.value,
      setSelected: (ids, options) =>
        setSelectedIds(ids, options?.reason ?? "imperative", options?.event),
    }),
  );
  const agentSort = (value?: JsonValue) => {
    if (!value || typeof value !== "object" || Array.isArray(value)) return false;
    const { columnId, direction } = value as { columnId?: JsonValue; direction?: JsonValue };
    return (
      typeof columnId === "string" &&
      (direction === "asc" || direction === "desc") &&
      setSortValue({ columnId, direction }, "imperative", undefined, "agent")
    );
  };
  const agentSelected = (value?: JsonValue) =>
    Array.isArray(value) &&
    value.every((id) => typeof id === "string") &&
    setSelectedIds(value as string[], "imperative", undefined, "agent");
  let resize:
    | { id: string; startX: number; startWidth: number; minWidth: number; rtl: boolean }
    | undefined;
  const onResizeMove = (event: PointerEvent) => {
    if (!resize) return;
    const delta = (event.clientX - resize.startX) * (resize.rtl ? -1 : 1);
    const next = Math.max(resize.minWidth, resize.startWidth + delta);
    batch(() => {
      widths.value = { ...widths.value, [resize!.id]: next };
      measuredWidths.value = { ...measuredWidths.value, [resize!.id]: next };
    });
  };
  const onResizeUp = (event: PointerEvent) => {
    if (!resize) return;
    (event.currentTarget as HTMLElement).releasePointerCapture(event.pointerId);
    resize = undefined;
  };
  const lastColumn = columns.at(-1);
  const columnWidth = (column: TableColumn) =>
    widths.value[column.id] ?? column.width ?? column.minWidth ?? defaultMinWidth;
  const columnMinWidth = (column: TableColumn) =>
    column.minWidth ?? Math.min(defaultMinWidth, column.width ?? defaultMinWidth);
  const measuredWidth = (column: TableColumn) =>
    measuredWidths.value[column.id] ?? columnWidth(column);
  const recordMeasuredWidth = (id: string, width: number) => {
    measuredWidths.value = { ...measuredWidths.value, [id]: width };
  };
  const resizeLabel = (column: TableColumn) => {
    const base = unwrap(labels)?.resizeColumn ?? "Resize column";
    const columnName =
      typeof column.header === "string" && column.header.trim() ? column.header.trim() : column.id;
    return `${base} ${columnName}`.trim();
  };
  const resizeFromKeyboard = (column: TableColumn, event: KeyboardEvent) => {
    if (narrowActive.value) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const handle = event.currentTarget as HTMLElement;
    event.preventDefault();
    const rtl = handle.ownerDocument.defaultView?.getComputedStyle(handle).direction === "rtl";
    const step = (event.key === "ArrowRight" ? 1 : -1) * (rtl ? -1 : 1) * resizeStep;
    const current = handle.parentElement?.offsetWidth || columnWidth(column);
    recordMeasuredWidth(column.id, current);
    const minWidth = columnMinWidth(column);
    let floor = minWidth;
    if (column === lastColumn) {
      // The last column fills the remaining width, so shrinking it only takes effect while the
      // table overflows its viewport. Clamp to the width it fills to avoid invisible state changes.
      const table = handle.closest("table");
      const viewport = table?.parentElement;
      const tableWidth = table?.offsetWidth ?? 0;
      const available = viewport?.clientWidth ?? 0;
      if (tableWidth > 0 && available > 0)
        floor = Math.max(minWidth, current - Math.max(0, tableWidth - available));
    }
    const next = Math.max(floor, current + step);
    if (next === current) return;
    widths.value = { ...widths.value, [column.id]: next };
    recordMeasuredWidth(column.id, next);
  };
  const minTableWidth = derived(
    () =>
      `${columns.reduce((sum, column) => sum + columnWidth(column), selectable ? selectColumnWidth : 0)}px`,
  );
  const stackThreshold = () =>
    columns.reduce((sum, column) => sum + columnWidth(column), selectable ? selectColumnWidth : 0);
  /*
   * narrow="stack" flips below a content-derived threshold: the same sum the
   * table paints as its minimum width, so stacking starts exactly when the
   * columns would no longer fit. A zero contentRect means the element is not
   * laid out yet and is ignored.
   */
  const stackNarrow = derived(() => (unwrap(narrow) ?? "scroll-inline") === "stack");
  const belowThreshold = signal(false);
  let narrowElement: HTMLElement | undefined;
  let narrowObserver: ResizeObserver | undefined;
  const syncNarrowObserver = () => {
    if (!stackNarrow.value) {
      narrowObserver?.disconnect();
      narrowObserver = undefined;
      belowThreshold.value = false;
      return;
    }
    if (narrowObserver || !narrowElement) return;
    const view = narrowElement.ownerDocument.defaultView;
    if (!view?.ResizeObserver) return;
    const observer = new view.ResizeObserver((entries) => {
      const width = entries.at(-1)?.contentRect.width ?? narrowElement?.clientWidth ?? 0;
      if (!(width > 0)) return;
      // Apply outside the observer's delivery: the reflow must not feed back into it.
      view.requestAnimationFrame(() => {
        if (narrowObserver !== observer) return;
        belowThreshold.value = width < stackThreshold();
      });
    });
    observer.observe(narrowElement);
    narrowObserver = observer;
  };
  // Re-runs when `narrow` is a live Signal; the ref below starts the first run after mount.
  context.effect(() => {
    syncNarrowObserver();
  });
  const narrowActive = derived(() =>
    stackNarrow.value && belowThreshold.value ? "true" : undefined,
  );
  const headerCell = (column: TableColumn) => {
    const origin = createActivationOrigin();
    const heading = column.sortable ? (
      <button
        type={"button"}
        onKeyDown={(event: KeyboardEvent) => origin.remember(event)}
        onClick={(event: MouseEvent) => requestSort(column, origin.take(event))}
        ref={[context.parts.sort]}
      >
        {column.header}
        {
          <span
            hidden={derived(
              () => sortState.value?.columnId !== column.id || sortState.value.direction !== "asc",
            )}
          >
            <ArrowUpIcon size={12} />
          </span>
        }
        {
          <span
            hidden={derived(
              () => sortState.value?.columnId !== column.id || sortState.value.direction !== "desc",
            )}
          >
            <ArrowDownIcon size={12} />
          </span>
        }
      </button>
    ) : (
      column.header
    );
    return (
      <th
        scope={"col"}
        aria-sort={derived(() => ariaSort(column, sortState.value))}
        data-align={column.align}
        /* The last column takes the space the fixed widths leave; content-aware
           auto layout still lets any column grow enough to keep values whole. */
        style={derived(() => {
          const width =
            column !== lastColumn && widths.value[column.id] !== undefined
              ? `${widths.value[column.id]}px`
              : undefined;
          return { width, minInlineSize: `${columnWidth(column)}px` };
        })}
        ref={[context.parts.heading]}
      >
        {heading}
        {column.resizable === false ? null : (
          <span
            role={"separator"}
            aria-orientation={"vertical"}
            hidden={derived(() => Boolean(narrowActive.value))}
            tabIndex={derived(() => (narrowActive.value ? -1 : 0))}
            aria-label={derived(() => resizeLabel(column))}
            aria-valuemin={columnMinWidth(column)}
            aria-valuenow={derived(() => Math.round(measuredWidth(column)))}
            aria-valuetext={derived(() => `${Math.round(measuredWidth(column))}px`)}
            onFocus={(event: FocusEvent) => {
              const rendered = (event.currentTarget as HTMLElement).parentElement?.offsetWidth ?? 0;
              if (rendered > 0) recordMeasuredWidth(column.id, rendered);
            }}
            onKeyDown={(event: KeyboardEvent) => resizeFromKeyboard(column, event)}
            onPointerDown={(event: PointerEvent) => {
              if (event.button !== 0) return;
              event.preventDefault();
              const handle = event.currentTarget as HTMLElement;
              handle.setPointerCapture(event.pointerId);
              // A flexible column may have grown well beyond its minimum before the drag.
              const startWidth = handle.parentElement?.offsetWidth || columnWidth(column);
              recordMeasuredWidth(column.id, startWidth);
              resize = {
                id: column.id,
                startX: event.clientX,
                startWidth,
                minWidth: columnMinWidth(column),
                rtl: handle.ownerDocument.defaultView?.getComputedStyle(handle).direction === "rtl",
              };
            }}
            onPointerMove={onResizeMove}
            onPointerUp={onResizeUp}
            onPointerCancel={onResizeUp}
            ref={[context.parts.resize]}
          ></span>
        )}
      </th>
    );
  };
  return (
    <div
      {...props}
      className={className}
      data-host-edge={hostEdge}
      data-narrow={narrowActive}
      ref={[
        context.parts.root,
        (root: HTMLElement) =>
          bindAgentActions(root, context.parts.root, {
            setSort: agentSort,
            setSelected: agentSelected,
          }),
        props.ref,
      ]}
    >
      {
        <div
          ref={[
            context.parts.scroller,
            (element: HTMLElement) => {
              narrowElement = element;
              syncNarrowObserver();
              return () => {
                narrowElement = undefined;
                narrowObserver?.disconnect();
                narrowObserver = undefined;
                belowThreshold.value = false;
              };
            },
          ]}
        >
          {
            <table
              aria-label={ariaLabel}
              style={derived(() => ({ [tableMinWidth.name]: minTableWidth.value }))}
              ref={[context.parts.table]}
            >
              {
                <thead ref={[context.parts.header]}>
                  {
                    <tr ref={[context.parts.row]}>
                      {selectable ? (
                        <th scope={"col"} ref={[context.parts.heading]}>
                          {
                            <div ref={[context.parts.select]}>
                              {
                                <suppressToggleAgentContext.Provider value={true}>
                                  <Checkbox
                                    aria-label={derived(
                                      () => unwrap(labels)?.selectAll ?? "Select all rows",
                                    )}
                                    checked={derived(() => {
                                      const enabled = enabledIds();
                                      const chosen = selectedSet.value;
                                      let count = 0;
                                      for (const id of enabled) if (chosen.has(id)) count++;
                                      return count === 0
                                        ? false
                                        : count === enabled.length
                                          ? true
                                          : "indeterminate";
                                    })}
                                    onCheckedChange={(checked, details) => {
                                      if (
                                        !requestSelected(
                                          checked === true ? enabledIds() : [],
                                          "select-all-press",
                                          details.event,
                                        )
                                      )
                                        details.cancel();
                                    }}
                                  >
                                    <CheckboxInput />
                                  </Checkbox>
                                </suppressToggleAgentContext.Provider>
                              }
                            </div>
                          }
                        </th>
                      ) : null}
                      {columns.map(headerCell)}
                    </tr>
                  }
                </thead>
              }
              {
                <tbody ref={[context.parts.body]}>
                  {keyed(
                    rowsView,
                    (row) => row.id,
                    (row) => (
                      <tr
                        data-row-id={derived(() => row.value.id)}
                        data-selected={derived(() =>
                          selectedSet.value.has(row.value.id) ? "true" : undefined,
                        )}
                        ref={[context.parts.row]}
                      >
                        {selectable ? (
                          <td data-table-select={""} ref={[context.parts.cell]}>
                            {
                              <div ref={[context.parts.select]}>
                                {
                                  <suppressToggleAgentContext.Provider value={true}>
                                    <Checkbox
                                      aria-label={derived(() => {
                                        const current = row.value;
                                        if (current.label) return current.label;
                                        const index = rowIndexById.value.get(current.id) ?? -1;
                                        return (
                                          unwrap(labels)?.selectRow?.(index + 1) ??
                                          `Select row ${index + 1}`
                                        );
                                      })}
                                      disabled={derived(() => Boolean(row.value.disabled))}
                                      checked={derived(() => selectedSet.value.has(row.value.id))}
                                      onCheckedChange={(checked, details) => {
                                        if (
                                          !toggleRow(row.value.id, checked === true, details.event)
                                        )
                                          details.cancel();
                                      }}
                                    >
                                      <CheckboxInput />
                                    </Checkbox>
                                  </suppressToggleAgentContext.Provider>
                                }
                              </div>
                            }
                          </td>
                        ) : null}
                        {columns.map((column, index) => (
                          <td
                            data-align={column.align}
                            data-quantity={
                              column.align === "end"
                                ? derived(() =>
                                    isShortQuantityCell(row.value.cells[index])
                                      ? "true"
                                      : undefined,
                                  )
                                : undefined
                            }
                            /* The stacked reflow prints this beside the value; non-text headers stay out. */
                            data-label={
                              typeof column.header === "string" ? column.header : undefined
                            }
                            ref={[context.parts.cell]}
                          >
                            {containedHost(derived(() => row.value.cells[index]))}
                          </td>
                        ))}
                      </tr>
                    ),
                  )}
                </tbody>
              }
            </table>
          }
        </div>
      }
    </div>
  );
}
Table.meta = {
  name: "table",
  parts: [
    "root",
    "scroller",
    "table",
    "header",
    "heading",
    "sort",
    "resize",
    "body",
    "row",
    "cell",
    "select",
  ],
  agent: ["setSort", "setSelected"],
} as const;
