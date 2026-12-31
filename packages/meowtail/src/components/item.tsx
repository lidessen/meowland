import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import { composePartRef, h, useContext, type Child, type Props, type Context } from "meowjsx";
import { derived, unwrap, type MaybeSignal, type ReadableSignal } from "meowjsx/signal";
import { createStatePartScope } from "../internal/part-scope";
import { itemGroupScope } from "./item-group";
import { itemOptions } from "./item.options";
import { attachPartAttributes } from "../internal/part-attributes";

export { itemOptions } from "./item.options";

export interface ItemState {
  readonly selected: ReadableSignal<boolean>;
  readonly current: ReadableSignal<boolean>;
  /** Whether an `ItemPanel` is open. Always false for an item that sets no `expanded`. */
  readonly expanded: ReadableSignal<boolean>;
}

export interface ItemPartProps extends Props {
  render?: (props: Props, state: ItemState) => Child;
}

export interface ItemProps extends ItemPartProps, ThemedProps<typeof itemOptions> {
  as?: never;
  href?: never;
  title?: never;
  description?: never;
  leading?: never;
  trailing?: never;
  meta?: never;
  selected?: MaybeSignal<boolean>;
  current?: MaybeSignal<boolean>;
  /** Opens the `ItemPanel` below the row. The root carries `data-open` or `data-closed`. */
  expanded?: MaybeSignal<boolean>;
}

const itemScope = createStatePartScope<{
  parts: Context<typeof Item>["parts"];
  state: ItemState;
}>("Item");

/**
 * A selectable, navigable or expandable row. Native action elements come from the host via
 * render. Inside an `ItemGroup` a row is a list item unless `role` says otherwise. An `ItemLine` holds the
 * row's content, status and actions, and an `ItemPanel` below it shows detail while `expanded`.
 */
export function Item(
  {
    selected = false,
    current = false,
    expanded,
    size: _size,
    density: _density,
    variant: _variant,
    tone: _tone,
    render,
    children,
    ref,
    ...props
  }: ItemProps,
  context: Context<typeof Item>,
) {
  const grouped = useContext(itemGroupScope);
  const state: ItemState = {
    selected: derived(() => unwrap(selected)),
    current: derived(() => unwrap(current)),
    expanded: derived(() => Boolean(unwrap(expanded))),
  };
  const bindings: Props = {
    ...(grouped ? { role: "listitem" } : {}),
    ...props,
    ...(expanded === undefined
      ? {}
      : {
          "data-open": derived(() => (state.expanded.value ? "" : undefined)),
          "data-closed": derived(() => (state.expanded.value ? undefined : "")),
        }),
    "aria-current":
      props["aria-current"] ?? derived(() => (state.current.value ? "page" : undefined)),
    "data-current": derived(() => (state.current.value ? "" : undefined)),
    "data-selected": derived(() => (state.selected.value ? "" : undefined)),
    ref: [composePartRef(context.parts.root), ref],
    children: (
      <itemScope.Provider value={{ parts: context.parts, state }}>{children}</itemScope.Provider>
    ),
  };
  attachPartAttributes(bindings);
  return render ? render(bindings, state) : <div {...bindings} />;
}
Item.meta = {
  name: "item",
  parts: [
    "root",
    "leading",
    "line",
    "content",
    "heading",
    "title",
    "tags",
    "description",
    "meta",
    "status",
    "actions",
    "trailing",
    "panel",
  ],
  style: defineStyleProps(itemOptions, {
    defaults: { size: "default", density: "default", variant: "plain", tone: "neutral" },
  }),
} as const;

function itemPart(name: keyof Context<typeof Item>["parts"], props: ItemPartProps) {
  const scope = itemScope.use();
  return itemScope.part(name, name === "line" || name === "panel" ? "div" : "span", {
    ...props,
    ...(name === "panel" ? { hidden: derived(() => !scope.state.expanded.value) } : {}),
  });
}
export function ItemLeading(props: ItemPartProps) {
  return itemPart("leading", props);
}
export function ItemContent(props: ItemPartProps) {
  return itemPart("content", props);
}
export function ItemMeta(props: ItemPartProps) {
  return itemPart("meta", props);
}
export function ItemTitle(props: ItemPartProps) {
  return itemPart("title", props);
}
export function ItemDescription(props: ItemPartProps) {
  return itemPart("description", props);
}
export function ItemTrailing(props: ItemPartProps) {
  return itemPart("trailing", props);
}
export function ItemLine(props: ItemPartProps) {
  return itemPart("line", props);
}
export function ItemHeading(props: ItemPartProps) {
  return itemPart("heading", props);
}
export function ItemTags(props: ItemPartProps) {
  return itemPart("tags", props);
}
export function ItemStatus(props: ItemPartProps) {
  return itemPart("status", props);
}
export function ItemActions(props: ItemPartProps) {
  return itemPart("actions", props);
}
export function ItemPanel(props: ItemPartProps) {
  return itemPart("panel", props);
}
