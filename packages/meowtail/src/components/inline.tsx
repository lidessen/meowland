import { defineStyleProps } from "meowcss/meowjsx";
import { composePartRef, h, type Context, type Props } from "meowjsx";
import { layoutOptions, justifyStyle, type LayoutProps } from "./layout-types";
import { gapStyle, layoutStyle } from "../shared/layout-style";
import { containedHost } from "../shared/host-context";
import { attachPartAttributes } from "../internal/part-attributes";

export interface InlineProps extends LayoutProps {
  wrap?: boolean;
}
/** Lays out children in a row that wraps, with a gap from the spacing scale. */
export function Inline(
  {
    align = "center",
    justify = "start",
    wrap = true,
    gap = "section",
    rowGap = "auto",
    columnGap = "auto",
    render,
    children,
    ref,
    ...props
  }: InlineProps,
  context: Context<typeof Inline>,
) {
  const bindings: Props = {
    ...props,
    children: containedHost(children),
    ref: [composePartRef(context.parts.root), ref],
    style: layoutStyle(
      props.style,
      {
        display: "flex",
        flexDirection: "row",
        flexWrap: wrap ? "wrap" : "nowrap",
        alignItems: align,
        justifyContent: justifyStyle(justify),
        minWidth: 0,
        minHeight: 0,
      },
      gapStyle(gap, rowGap, columnGap),
    ),
  };
  attachPartAttributes(bindings);
  return render ? render(bindings) : <div {...bindings} />;
}
Inline.meta = {
  name: "inline",
  parts: ["root"],
  style: defineStyleProps(layoutOptions, {
    defaults: { gap: "section", rowGap: "auto", columnGap: "auto" },
  }),
} as const;
