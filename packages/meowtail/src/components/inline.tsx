import { defineStyleProps } from "meowcss/meowjsx";
import { composePartRef, h, type Context, type Props } from "meowjsx";
import { layoutOptions, justifyStyle, type LayoutProps } from "./layout-types";
import { layoutStyle } from "../shared/layout-style";

export interface InlineProps extends LayoutProps {
  wrap?: boolean;
}
/** Lays out children in a row that wraps, with a gap from the spacing scale. */
export function Inline(
  {
    as: _as,
    align = "center",
    justify = "start",
    wrap = true,
    render,
    children,
    ref,
    ...props
  }: InlineProps,
  context: Context<typeof Inline>,
) {
  const bindings: Props = {
    ...props,
    children,
    ref: [composePartRef(context.parts.root), ref],
    style: layoutStyle(props.style, {
      display: "flex",
      flexDirection: "row",
      flexWrap: wrap ? "wrap" : "nowrap",
      alignItems: align,
      justifyContent: justifyStyle(justify),
      minWidth: 0,
      minHeight: 0,
    }),
  };
  return render ? render(bindings) : <div {...bindings} />;
}
Inline.meta = {
  name: "inline",
  parts: ["root"],
  style: defineStyleProps(layoutOptions, {
    defaults: { gap: "section", rowGap: "auto", columnGap: "auto" },
  }),
} as const;
