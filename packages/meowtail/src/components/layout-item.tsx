import { composePartRef, h, type Props, type Context, type Child } from "meowjsx";
import type { LayoutAlign } from "./layout-types";
import { layoutStyle } from "../shared/layout-style";
import { attachPartAttributes } from "../internal/part-attributes";

/** Placement belongs to the direct child, independently of its content's layout. */
export interface LayoutItemProps extends Props {
  as?: never;
  /** Supplies another host element while retaining the layout bindings. */
  render?: (props: Props) => Child;
  grow?: boolean;
  shrink?: boolean;
  basis?: string | number;
  alignSelf?: LayoutAlign | "auto";
}

/** A wrapper that sets how one child of a Stack or Inline grows, shrinks and aligns. */
export function LayoutItem(
  {
    render,
    ref,
    grow = false,
    shrink = true,
    basis = "auto",
    alignSelf = "auto",
    children,
    ...props
  }: LayoutItemProps,
  context: Context<typeof LayoutItem>,
) {
  const bindings: Props = {
    ...props,
    children,
    ref: [composePartRef(context.parts.root), ref],
    style: layoutStyle(props.style, {
      flexGrow: grow ? 1 : 0,
      flexShrink: shrink ? 1 : 0,
      flexBasis: typeof basis === "number" ? `${basis}px` : basis,
      alignSelf,
      minWidth: 0,
      minHeight: 0,
    }),
  };
  attachPartAttributes(bindings);
  return render ? render(bindings) : <div {...bindings} />;
}
LayoutItem.meta = { name: "layout-item", parts: ["root"] } as const;
