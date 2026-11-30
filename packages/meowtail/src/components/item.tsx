import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import {
  composePartRef,
  createContext,
  h,
  useContext,
  type Child,
  type Props,
  type Context,
} from "meowjsx";
import { derived, unwrap, type MaybeSignal, type ReadableSignal } from "meowjsx/signal";
import { itemOptions } from "./item.options";

export { itemOptions } from "./item.options";

export interface ItemState {
  readonly selected: ReadableSignal<boolean>;
  readonly current: ReadableSignal<boolean>;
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
}

const itemScope = createContext<{ parts: Context<typeof Item>["parts"]; state: ItemState } | null>(
  null,
);

/** A selectable or navigable row. Native action elements come from the host via render. */
export function Item(
  {
    as: _as,
    href: _href,
    title: _title,
    description: _description,
    leading: _leading,
    trailing: _trailing,
    meta: _meta,
    selected = false,
    current = false,
    render,
    children,
    ref,
    ...props
  }: ItemProps,
  context: Context<typeof Item>,
) {
  const state: ItemState = {
    selected: derived(() => unwrap(selected)),
    current: derived(() => unwrap(current)),
  };
  const bindings: Props = {
    ...props,
    "aria-current":
      props["aria-current"] ?? derived(() => (state.current.value ? "page" : undefined)),
    "data-current": derived(() => (state.current.value ? "" : undefined)),
    "data-selected": derived(() => (state.selected.value ? "" : undefined)),
    ref: [composePartRef(context.parts.root), ref],
    children: (
      <itemScope.Provider value={{ parts: context.parts, state }}>{children}</itemScope.Provider>
    ),
  };
  return render ? render(bindings, state) : <div {...bindings} />;
}
Item.meta = {
  name: "item",
  parts: ["root", "leading", "content", "meta", "title", "description", "trailing"],
  style: defineStyleProps(itemOptions, { defaults: { size: "medium", variant: "plain" } }),
} as const;

function itemPart(
  name: keyof Context<typeof Item>["parts"],
  { render, ref, ...props }: ItemPartProps,
) {
  const scope = useContext(itemScope);
  if (!scope) throw new Error("Item parts require Item");
  const bindings: Props = { ...props, ref: [composePartRef(scope.parts[name]), ref] };
  return render ? render(bindings, scope.state) : <span {...bindings} />;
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
