import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import { composePartRef, h, type Props, type Context, type Child } from "meowjsx";
import { layoutStyle } from "../shared/layout-style";
import { containerOptions } from "./container.options";
import { attachPartAttributes } from "../internal/part-attributes";
export { containerOptions } from "./container.options";

export interface ContainerProps extends Props, ThemedProps<typeof containerOptions> {
  as?: never;
  /** Supplies another host element while retaining the layout bindings. */
  render?: (props: Props) => Child;
  className?: Props["className"];
}
/** Centers content at one of the page widths. */
export function Container(
  { render, children, width: _width, ref, ...props }: ContainerProps,
  context: Context<typeof Container>,
) {
  const bindings: Props = {
    ...props,
    children,
    ref: [composePartRef(context.parts.root), ref],
    style: layoutStyle(props.style, { width: "100%", minWidth: 0, marginInline: "auto" }),
  };
  attachPartAttributes(bindings);
  return render ? render(bindings) : <div {...bindings} />;
}
Container.meta = {
  name: "container",
  parts: ["root"],
  style: defineStyleProps(containerOptions, { defaults: { width: "content" } }),
} as const;
