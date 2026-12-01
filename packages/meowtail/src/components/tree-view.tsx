import { composePartRef, h, keyed, type Child, type Context, type Props } from "meowjsx";
import { derived, signal, unwrap, type MaybeSignal, type ReadableSignal } from "meowjsx/signal";
import { createRovingFocus, createTypeahead, isTypeaheadKey } from "../behaviors";
import { Icon, type IconName } from "../icons/icon";
import { bindAgentActions } from "../internal/agent-actions";
import {
  createChangeDetails,
  type ChangeDetails,
  type ExpansionChangeReason,
  type SelectionChangeReason,
} from "../shared/change-details";
import { activeElementInRoot } from "../shared/dom-root";
import { elementId } from "../shared/element-id";
import { treeViewLevel } from "./tree-view.options";
export { treeViewLevel } from "./tree-view.options";

export interface TreeViewItem {
  /** Unique across the whole tree. */
  id: string;
  label: string;
  /** A neutral leading icon naming the item's type. Fixed for the item's mount. */
  icon?: IconName;
  description?: string;
  /** Focusable but not selectable. */
  disabled?: boolean;
  /** Present, even empty, for a branch. */
  children?: readonly TreeViewItem[];
}

export type TreeViewValue = string | readonly string[] | null;
export type TreeViewValueChangeReason = SelectionChangeReason;
export type TreeViewExpandedChangeReason = ExpansionChangeReason;

export interface TreeViewState {
  readonly value: ReadableSignal<TreeViewValue>;
  readonly expanded: ReadableSignal<readonly string[]>;
}

export interface TreeViewController<Value extends TreeViewValue = string | null> {
  getValue(): Value;
  setValue(value: Value, options?: { reason?: TreeViewValueChangeReason; event?: Event }): boolean;
  getExpanded(): readonly string[];
  setExpanded(
    ids: readonly string[],
    options?: { reason?: TreeViewExpandedChangeReason; event?: Event },
  ): boolean;
  focus(id: string): boolean;
}

type Mode = "single" | "multiple";
const controllers = new WeakMap<
  object,
  { mode: Mode; mounted?: TreeViewController<TreeViewValue> }
>();

export function createTreeViewController(mode?: "single"): TreeViewController;
export function createTreeViewController(
  mode: "multiple",
): TreeViewController<readonly string[] | null>;
export function createTreeViewController(mode: Mode = "single"): TreeViewController<TreeViewValue> {
  const controller: TreeViewController<TreeViewValue> = {
    getValue: () => controllers.get(controller)?.mounted?.getValue() ?? null,
    setValue: (value, options) =>
      controllers.get(controller)?.mounted?.setValue(value, options) ?? false,
    getExpanded: () => controllers.get(controller)?.mounted?.getExpanded() ?? [],
    setExpanded: (ids, options) =>
      controllers.get(controller)?.mounted?.setExpanded(ids, options) ?? false,
    focus: (id) => controllers.get(controller)?.mounted?.focus(id) ?? false,
  };
  controllers.set(controller, { mode });
  return controller;
}

interface TreeViewBaseProps extends Props {
  label?: never;
  selected?: never;
  defaultSelected?: never;
  onSelectedChange?: never;
  role?: never;
  /** The host owns the hierarchy. Rows keyed by id retain their DOM when items change. */
  items: MaybeSignal<readonly TreeViewItem[]>;
  /** Open branch ids. Omit for local state. */
  expanded?: MaybeSignal<readonly string[]>;
  defaultExpanded?: readonly string[];
  onExpandedChange?: (
    ids: readonly string[],
    details: ChangeDetails<TreeViewExpandedChangeReason>,
  ) => void;
  deselectable?: MaybeSignal<boolean>;
  render?: (props: Props, state: TreeViewState) => Child;
}
export type TreeViewProps = TreeViewBaseProps &
  (
    | {
        mode?: "single";
        value?: MaybeSignal<string | null>;
        defaultValue?: string | null;
        onValueChange?: (
          value: string | null,
          details: ChangeDetails<TreeViewValueChangeReason>,
        ) => void;
        controller?: TreeViewController;
      }
    | {
        mode: "multiple";
        value?: MaybeSignal<readonly string[] | null>;
        defaultValue?: readonly string[] | null;
        onValueChange?: (
          value: readonly string[] | null,
          details: ChangeDetails<TreeViewValueChangeReason>,
        ) => void;
        controller?: TreeViewController<readonly string[] | null>;
      }
  );

function sameIds(a: readonly string[], b: readonly string[]) {
  if (a.length !== b.length) return false;
  const previous = new Set(a);
  return b.every((id) => previous.has(id));
}

function selectionIds(value: TreeViewValue): readonly string[] {
  if (value === null) return [];
  return typeof value === "string" ? [value] : value;
}

/** Ids of the items a reader can reach: every root, and the children of each open branch. */
function visibleIds(items: readonly TreeViewItem[], open: ReadonlySet<string>): string[] {
  return items.flatMap((item) => [
    item.id,
    ...(item.children && open.has(item.id) ? visibleIds(item.children, open) : []),
  ]);
}

/** The ancestors of an item, nearest first; undefined when the item is not in the tree. */
function ancestorsOf(items: readonly TreeViewItem[], id: string): string[] | undefined {
  for (const item of items) {
    if (item.id === id) return [];
    const below = item.children ? ancestorsOf(item.children, id) : undefined;
    if (below) return [...below, item.id];
  }
  return undefined;
}

function find(items: readonly TreeViewItem[], id: string): TreeViewItem | undefined {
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
export function TreeView(input: TreeViewProps, context: Context<typeof TreeView>) {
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
  const localValue = signal<TreeViewValue>(defaultValue);
  const recordMap = derived(() => {
    const records = new Map<string, TreeViewItem>();
    const visit = (rows: readonly TreeViewItem[]) => {
      for (const row of rows) {
        if (records.has(row.id)) throw new Error(`Duplicate TreeView item id: ${row.id}`);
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
  const selection: MaybeSignal<TreeViewValue> = value === undefined ? localValue : value;
  const selectedIds = derived(() => [
    ...new Set(selectionIds(unwrap(selection)).filter(selectable)),
  ]);
  const selectedSet = derived(() => new Set(selectedIds.value));
  const current = derived<TreeViewValue>(() =>
    multiple
      ? selectedIds.value.length
        ? selectedIds.value
        : null
      : (selectedIds.value[0] ?? null),
  );
  const state: TreeViewState = { value: current, expanded: expandedIds };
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
    reason: TreeViewExpandedChangeReason,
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
  const setOpen = (
    id: string,
    open: boolean,
    reason: TreeViewExpandedChangeReason,
    event: Event,
  ) => {
    const ids = expandedIds.value;
    return requestExpanded(
      open ? [...ids, id] : ids.filter((value) => value !== id),
      reason,
      event,
    );
  };
  const requestValue = (
    next: TreeViewValue,
    reason: TreeViewValueChangeReason,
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
    const registration = controllers.get(controller);
    if (registration?.mode !== mode)
      throw new Error("A TreeView controller must match the selection mode");
    if (registration.mounted) throw new Error("A TreeView controller can control one mounted tree");
    registration.mounted = {
      getValue: () => current.value,
      setValue: (next, options) =>
        requestValue(next, options?.reason ?? "imperative", options?.event),
      getExpanded: () => expandedIds.value,
      setExpanded: (ids, options) =>
        requestExpanded(ids, options?.reason ?? "imperative", options?.event),
      focus,
    };
    context.onCleanup(() => {
      delete registration.mounted;
    });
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

  const renderLevel = (level: number, siblings: MaybeSignal<readonly TreeViewItem[]>): Child =>
    keyed(
      siblings,
      (item) => item.id,
      (item: ReadableSignal<TreeViewItem>) => {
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
              style={{ [treeViewLevel.name]: level }}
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
    console.warn("TreeView requires aria-label or aria-labelledby.");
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

TreeView.meta = {
  name: "tree-view",
  agent: ["setValue", "setExpanded", "focus"],
  parts: ["root", "item", "row", "toggle", "icon", "label", "description", "group"],
} as const;
