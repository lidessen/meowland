import { composePartRef, h, keyed, type Child, type Context, type Props } from "meowjsx";
import { derived, signal, unwrap, type MaybeSignal, type ReadableSignal } from "meowjsx/signal";
import { createRovingFocus, createTypeahead, isTypeaheadKey } from "../behaviors";
import { Icon, type IconName } from "../icons/icon";
import { bindAgentActions } from "../internal/agent-actions";
import { defineController } from "../internal/controller";
import {
  createChangeDetails,
  type ChangeDetails,
  type ExpansionChangeReason,
  type SelectionChangeReason,
} from "../shared/change-details";
import { activeElementInRoot } from "../shared/dom-root";
import { elementId } from "../shared/element-id";
import { treeLevel } from "./tree.options";
export { treeLevel } from "./tree.options";

export interface TreeItem {
  /** Unique across the whole tree. */
  id: string;
  label: string;
  /** A neutral leading icon naming the item's type. Fixed for the item's mount. */
  icon?: IconName;
  description?: string;
  /** Focusable but not selectable. */
  disabled?: boolean;
  /** Present, even empty, for a branch. */
  children?: readonly TreeItem[];
}

export type TreeValue = string | readonly string[] | null;
export type TreeValueChangeReason = SelectionChangeReason;
export type TreeExpandedChangeReason = ExpansionChangeReason;

export interface TreeState {
  readonly value: ReadableSignal<TreeValue>;
  readonly expanded: ReadableSignal<readonly string[]>;
}

export interface TreeController<Value extends TreeValue = string | null> {
  getValue(): Value;
  setValue(value: Value, options?: { reason?: TreeValueChangeReason; event?: Event }): boolean;
  getExpanded(): readonly string[];
  setExpanded(
    ids: readonly string[],
    options?: { reason?: TreeExpandedChangeReason; event?: Event },
  ): boolean;
  focus(id: string): boolean;
}

type Mode = "single" | "multiple";
const modes = new WeakMap<object, Mode>();
const treeController = defineController<TreeController<TreeValue>>("Tree", {
  getValue: null,
  setValue: false,
  getExpanded: () => [],
  setExpanded: false,
  focus: false,
});

export function createTreeController(mode?: "single"): TreeController;
export function createTreeController(mode: "multiple"): TreeController<readonly string[] | null>;
export function createTreeController(mode: Mode = "single"): TreeController<TreeValue> {
  const controller = treeController.create();
  modes.set(controller, mode);
  return controller;
}

interface TreeBaseProps extends Props {
  label?: never;
  selected?: never;
  defaultSelected?: never;
  onSelectedChange?: never;
  role?: never;
  /** The host owns the hierarchy. Rows keyed by id retain their DOM when items change. */
  items: MaybeSignal<readonly TreeItem[]>;
  /** Open branch ids. Omit for local state. */
  expanded?: MaybeSignal<readonly string[]>;
  defaultExpanded?: readonly string[];
  onExpandedChange?: (
    ids: readonly string[],
    details: ChangeDetails<TreeExpandedChangeReason>,
  ) => void;
  deselectable?: MaybeSignal<boolean>;
  render?: (props: Props, state: TreeState) => Child;
}
export type TreeProps = TreeBaseProps &
  (
    | {
        mode?: "single";
        value?: MaybeSignal<string | null>;
        defaultValue?: string | null;
        onValueChange?: (
          value: string | null,
          details: ChangeDetails<TreeValueChangeReason>,
        ) => void;
        controller?: TreeController;
      }
    | {
        mode: "multiple";
        value?: MaybeSignal<readonly string[] | null>;
        defaultValue?: readonly string[] | null;
        onValueChange?: (
          value: readonly string[] | null,
          details: ChangeDetails<TreeValueChangeReason>,
        ) => void;
        controller?: TreeController<readonly string[] | null>;
      }
  );

function sameIds(a: readonly string[], b: readonly string[]) {
  if (a.length !== b.length) return false;
  const previous = new Set(a);
  return b.every((id) => previous.has(id));
}

function selectionIds(value: TreeValue): readonly string[] {
  if (value === null) return [];
  return typeof value === "string" ? [value] : value;
}

/** Ids of the items a reader can reach: every root, and the children of each open branch. */
function visibleIds(items: readonly TreeItem[], open: ReadonlySet<string>): string[] {
  return items.flatMap((item) => [
    item.id,
    ...(item.children && open.has(item.id) ? visibleIds(item.children, open) : []),
  ]);
}

/** The ancestors of an item, nearest first; undefined when the item is not in the tree. */
function ancestorsOf(items: readonly TreeItem[], id: string): string[] | undefined {
  for (const item of items) {
    if (item.id === id) return [];
    const below = item.children ? ancestorsOf(item.children, id) : undefined;
    if (below) return [...below, item.id];
  }
  return undefined;
}

function find(items: readonly TreeItem[], id: string): TreeItem | undefined {
  for (const item of items) {
    if (item.id === id) return item;
    const below = item.children ? find(item.children, id) : undefined;
    if (below) return below;
  }
  return undefined;
}

/**
 * A hierarchy to explore and select from, with the tree keyboard model.
 * @keyboard ArrowDown, ArrowUp | Focus the next or previous visible row.
 * @keyboard ArrowRight | Open the focused branch or focus its first child when already open.
 * @keyboard ArrowLeft | Collapse the focused branch or move to its parent.
 * @keyboard Home, End | Focus the first or last visible row.
 * @keyboard Enter, Space | Request selection of the focused row.
 * @keyboard * | Expand branches at the focused row's level.
 * @keyboard Typing | Move to a visible row whose label matches the typed prefix.
 */
export function Tree(input: TreeProps, context: Context<typeof Tree>) {
  const {
    items,
    expanded,
    defaultExpanded = [],
    onExpandedChange,
    mode = "single",
    value,
    defaultValue = null,
    onValueChange,
    deselectable = false,
    controller,
    render,
    children: _children,
    ref,
    ...props
  } = input;
  const multiple = mode === "multiple";
  const base = elementId("tree");
  const localExpanded = signal<readonly string[]>(defaultExpanded);
  const localValue = signal<TreeValue>(defaultValue);
  const recordMap = derived(() => {
    const records = new Map<string, TreeItem>();
    const visit = (rows: readonly TreeItem[]) => {
      for (const row of rows) {
        if (records.has(row.id)) throw new Error(`Duplicate Tree item id: ${row.id}`);
        records.set(row.id, row);
        if (row.children) visit(row.children);
      }
    };
    visit(unwrap(items));
    return records;
  });
  const selectable = (id: string) => {
    const item = recordMap.value.get(id);
    return item !== undefined && !item.disabled;
  };
  const isBranch = (id: string) => recordMap.value.get(id)?.children !== undefined;
  const expandedIds = derived(() => [
    ...new Set(unwrap(expanded ?? localExpanded).filter(isBranch)),
  ]);
  const openSet = derived(() => new Set(expandedIds.value));
  const selection: MaybeSignal<TreeValue> = value === undefined ? localValue : value;
  const selectedIds = derived(() => [
    ...new Set(selectionIds(unwrap(selection)).filter(selectable)),
  ]);
  const selectedSet = derived(() => new Set(selectedIds.value));
  const current = derived<TreeValue>(() =>
    multiple
      ? selectedIds.value.length
        ? selectedIds.value
        : null
      : (selectedIds.value[0] ?? null),
  );
  const state: TreeState = { value: current, expanded: expandedIds };
  const visible = derived(() => visibleIds(unwrap(items), openSet.value));
  const stop = signal<string | undefined>(undefined);
  // The single tab stop: where the reader last stood, else the selection, else the first item.
  const tabStop = derived(() => {
    const ids = visible.value;
    const wanted = [stop.value, ...selectedIds.value].find(
      (id) => id !== undefined && ids.includes(id),
    );
    return wanted ?? ids[0];
  });
  const elements = new Map<string, HTMLElement>();
  const roving = createRovingFocus({
    orientation: "vertical",
    loop: false,
    items: () =>
      visible.value.flatMap((id) => {
        const el = elements.get(id);
        return el ? [{ key: id, el, focusable: true }] : [];
      }),
  });
  const search = createTypeahead();
  context.onCleanup(() => roving.dispose());
  let root: HTMLElement | undefined;
  // The item that holds focus and its ancestors, kept to repair focus if it disappears.
  let holder: { id: string; ancestors: readonly string[] } | undefined;
  let alive = true;
  context.onCleanup(() => {
    alive = false;
  });

  const domId = (id: string) => `${base}-${id}`;
  const focusItem = (id: string | undefined) => {
    if (id === undefined) return;
    stop.value = id;
    const element = elements.get(id);
    element?.focus();
    element?.scrollIntoView?.({ block: "nearest" });
  };
  const requestExpanded = (
    ids: readonly string[],
    reason: TreeExpandedChangeReason,
    event?: Event,
    source?: "agent",
  ) => {
    if (ids.some((id) => !isBranch(id))) return false;
    const next = [...new Set(ids)];
    if (sameIds(expandedIds.value, next) || (expanded !== undefined && !onExpandedChange))
      return false;
    const details = createChangeDetails(reason, event, source);
    onExpandedChange?.(next, details);
    if (details.canceled) return false;
    if (expanded === undefined) localExpanded.value = next;
    return true;
  };
  const setOpen = (id: string, open: boolean, reason: TreeExpandedChangeReason, event: Event) => {
    const ids = expandedIds.value;
    return requestExpanded(
      open ? [...ids, id] : ids.filter((value) => value !== id),
      reason,
      event,
    );
  };
  const requestValue = (
    next: TreeValue,
    reason: TreeValueChangeReason,
    event?: Event,
    source?: "agent",
  ) => {
    if (next !== null && (typeof next === "string") === multiple) return false;
    const ids = [...new Set(selectionIds(next))];
    if (ids.some((id) => !selectable(id)) || sameIds(selectedIds.value, ids)) return false;
    if (value !== undefined && !onValueChange) return false;
    const pending = multiple ? (ids.length ? ids : null) : (ids[0] ?? null);
    const details = createChangeDetails(reason, event, source);
    if (input.mode === "multiple") input.onValueChange?.(ids.length ? ids : null, details);
    else input.onValueChange?.(typeof pending === "string" ? pending : null, details);
    if (details.canceled) return false;
    if (value === undefined) localValue.value = pending;
    return true;
  };
  const select = (id: string, event: Event) => {
    if (!selectable(id)) return;
    const selected = selectedSet.value.has(id);
    const current = selectedIds.value;
    const next = multiple
      ? selected
        ? current.filter((entry) => entry !== id)
        : [...current, id]
      : selected && unwrap(deselectable)
        ? null
        : id;
    requestValue(next, "item-press", event);
  };
  const focus = (id: string) => {
    const element = elements.get(id);
    if (!element || !visible.value.includes(id) || !element.isConnected) return false;
    if (activeElementInRoot(element) === element) return false;
    focusItem(id);
    return activeElementInRoot(element) === element;
  };
  if (controller) {
    if (modes.get(controller) !== mode)
      throw new Error("A Tree controller must match the selection mode");
    context.onCleanup(
      treeController.bind(controller, {
        getValue: () => current.value,
        setValue: (next, options) =>
          requestValue(next, options?.reason ?? "imperative", options?.event),
        getExpanded: () => expandedIds.value,
        setExpanded: (ids, options) =>
          requestExpanded(ids, options?.reason ?? "imperative", options?.event),
        focus,
      }),
    );
  }
  // Focus that was inside the tree and lost its item moves to the nearest visible ancestor.
  const repair = () => {
    if (!holder || !root) return;
    const ids = visible.value;
    if (ids.includes(holder.id)) return;
    const active = activeElementInRoot(root);
    if (active && active !== root.ownerDocument.body && !root.contains(active)) return;
    focusItem(holder.ancestors.find((id) => ids.includes(id)) ?? ids[0]);
  };
  context.effect(() => {
    void visible.value;
    queueMicrotask(() => {
      if (alive) repair();
    });
  });

  const keydown = (event: KeyboardEvent) => {
    if (typeof props.onKeyDown === "function") props.onKeyDown(event);
    if (event.defaultPrevented) return;
    const element = (event.target as HTMLElement).closest<HTMLElement>('[role="treeitem"]');
    const id = element?.dataset.treeId;
    if (!element || id === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
    const ids = visible.value;
    const index = ids.indexOf(id);
    const item = find(unwrap(items), id);
    const branch = item?.children !== undefined;
    const open = openSet.value.has(id);
    const handled = () => event.preventDefault();
    if (roving.keydown(event)) {
      elements.get(roving.stop.value ?? "")?.scrollIntoView?.({ block: "nearest" });
      return;
    }
    if (isTypeaheadKey(event) && (event.key !== " " || search.active()) && event.key !== "*") {
      const match = search(
        event.key,
        ids.map((candidate) => find(unwrap(items), candidate)?.label ?? ""),
        index,
      );
      if (match >= 0) {
        handled();
        focusItem(ids[match]);
      }
      return;
    }
    switch (event.key) {
      case "ArrowRight":
        handled();
        if (branch && !open) setOpen(id, true, "arrow-key", event);
        else if (branch && item!.children!.length > 0) focusItem(item!.children![0]!.id);
        break;
      case "ArrowLeft":
        handled();
        if (branch && open) setOpen(id, false, "arrow-key", event);
        else focusItem(ancestorsOf(unwrap(items), id)?.[0]);
        break;
      case "Enter":
      case " ":
        handled();
        select(id, event);
        break;
      case "*": {
        handled();
        const parent = ancestorsOf(unwrap(items), id)?.[0];
        const siblings =
          parent === undefined ? unwrap(items) : (find(unwrap(items), parent)?.children ?? []);
        const add = siblings
          .filter((sibling) => sibling.children !== undefined)
          .map((sibling) => sibling.id);
        requestExpanded([...expandedIds.value, ...add], "asterisk-key", event);
        break;
      }
    }
  };

  const renderLevel = (level: number, siblings: MaybeSignal<readonly TreeItem[]>): Child =>
    keyed(
      siblings,
      (item) => item.id,
      (item: ReadableSignal<TreeItem>) => {
        const id = item.value.id;
        const branch = derived(() => item.value.children !== undefined);
        const open = derived(() => branch.value && openSet.value.has(id));
        const disabled = derived(() => Boolean(item.value.disabled));
        const children = derived(() => item.value.children ?? []);
        const position = derived(() => unwrap(siblings).findIndex((entry) => entry.id === id) + 1);
        const icon = item.value.icon;
        return (
          <li
            id={domId(id)}
            role="treeitem"
            data-tree-id={id}
            aria-level={String(level)}
            aria-setsize={derived(() => String(unwrap(siblings).length))}
            aria-posinset={derived(() => String(position.value))}
            aria-expanded={derived(() => (branch.value ? String(open.value) : undefined))}
            data-open={derived(() => (open.value ? "" : undefined))}
            data-selected={derived(() => (selectedSet.value.has(id) ? "" : undefined))}
            data-disabled={derived(() => (disabled.value ? "" : undefined))}
            aria-selected={derived(() =>
              disabled.value ? undefined : String(selectedSet.value.has(id)),
            )}
            aria-disabled={derived(() => (disabled.value ? "true" : undefined))}
            tabIndex={derived(() => (tabStop.value === id ? 0 : -1))}
            onFocus={(event: FocusEvent) => {
              if (event.target !== event.currentTarget) return;
              stop.value = id;
              holder = { id, ancestors: ancestorsOf(unwrap(items), id) ?? [] };
            }}
            ref={[
              context.parts.item,
              (element: HTMLElement) => {
                elements.set(id, element);
                return () => {
                  if (elements.get(id) === element) elements.delete(id);
                  queueMicrotask(() => {
                    if (alive) repair();
                  });
                };
              },
            ]}
          >
            <div
              style={{ [treeLevel.name]: level }}
              onClick={(event: MouseEvent) => {
                // A click inside a nested row belongs to that row.
                if ((event.target as HTMLElement).closest('[role="treeitem"]') !== elements.get(id))
                  return;
                focusItem(id);
                select(id, event);
              }}
              ref={context.parts.row}
            >
              {/* Pointer only: a treeitem holds no focusable control. */}
              <span
                aria-hidden="true"
                data-open={derived(() => (open.value ? "" : undefined))}
                hidden={derived(() => !branch.value)}
                onClick={(event: MouseEvent) => {
                  event.stopPropagation();
                  focusItem(id);
                  setOpen(id, !open.value, "toggle-press", event);
                }}
                ref={context.parts.toggle}
              >
                <Icon name="chevron-right" />
              </span>
              {icon ? (
                <span aria-hidden="true" ref={context.parts.icon}>
                  <Icon name={icon} />
                </span>
              ) : null}
              <span ref={context.parts.label}>{derived(() => item.value.label)}</span>
              <span hidden={derived(() => !item.value.description)} ref={context.parts.description}>
                {derived(() => item.value.description ?? "")}
              </span>
            </div>
            <ul
              role={derived(() => (branch.value ? "group" : undefined))}
              hidden={derived(() => !open.value)}
              ref={context.parts.group}
            >
              {renderLevel(level + 1, children)}
            </ul>
          </li>
        );
      },
    );

  const development =
    (globalThis as { process?: { env?: { NODE_ENV?: string } } }).process?.env?.NODE_ENV !==
    "production";
  if (development && !unwrap(props["aria-label"]) && !unwrap(props["aria-labelledby"]))
    console.warn("Tree requires aria-label or aria-labelledby.");
  const rootProps: Props = {
    ...props,
    role: "tree",
    "aria-multiselectable": multiple ? "true" : undefined,
    onKeyDown: keydown,
    onFocusOut(event: FocusEvent) {
      if (typeof props.onFocusOut === "function") props.onFocusOut(event);
      if (event.defaultPrevented) return;
      const left = event.target as HTMLElement;
      queueMicrotask(() => {
        // Focus the reader moved elsewhere on purpose is not repaired later.
        const active = root && activeElementInRoot(root);
        if (left.isConnected && left.getClientRects().length > 0 && !root?.contains(active ?? null))
          holder = undefined;
      });
    },
    ref: [
      composePartRef(context.parts.root),
      (element: HTMLElement) => {
        root = element;
        return bindAgentActions(element, context.parts.root, {
          setValue: (next) =>
            (next === null ||
              typeof next === "string" ||
              (Array.isArray(next) && next.every((id) => typeof id === "string"))) &&
            requestValue(next, "imperative", undefined, "agent"),
          setExpanded: (next) =>
            Array.isArray(next) &&
            next.every((id) => typeof id === "string") &&
            requestExpanded(next, "imperative", undefined, "agent"),
          focus: (id) => typeof id === "string" && focus(id),
        });
      },
      ref,
    ],
    children: renderLevel(1, items),
  };
  return render ? render(rootProps, state) : <ul {...rootProps} />;
}

Tree.meta = {
  name: "tree",
  agent: ["setValue", "setExpanded", "focus"],
  parts: ["root", "item", "row", "toggle", "icon", "label", "description", "group"],
} as const;
