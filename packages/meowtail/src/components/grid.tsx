import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import { composePartRef, h, type Props, type Context, type Child } from "meowjsx";
import type { LayoutAlign } from "./layout-types";
import { gapStyle, layoutStyle } from "../shared/layout-style";
import { gridMinColumn, gridOptions } from "./grid.options";
import { containedHost } from "../shared/host-context";
import { attachPartAttributes } from "../internal/part-attributes";
export { gridMinColumn, gridOptions } from "./grid.options";

export interface GridProps extends Props, ThemedProps<typeof gridOptions> {
  as?: never;
  /** Supplies another host element while retaining the layout bindings. */
  render?: (props: Props) => Child;
  align?: LayoutAlign;
  className?: Props["className"];
  columns?: "auto" | 1 | 2 | 3 | 4;
}
/** Lays out children in responsive columns. */
export function Grid(
  {
    align = "stretch",
    columns = "auto",
    gap = "section",
    rowGap = "auto",
    columnGap = "auto",
    minColumnWidth: _minColumnWidth,
    render,
    children,
    ref,
    ...props
  }: GridProps,
  context: Context<typeof Grid>,
) {
  const bindings: Props = {
    ...props,
    children: containedHost(children),
    ref: [composePartRef(context.parts.root), ref],
    style: layoutStyle(
      props.style,
      {
        display: "grid",
        gridTemplateColumns:
          columns === "auto"
            ? `repeat(auto-fit, minmax(min(100%, var(${gridMinColumn.name}, 100%)), 1fr))`
            : `repeat(${columns}, minmax(0, 1fr))`,
        alignItems: align,
        minWidth: 0,
        minHeight: 0,
      },
      gapStyle(gap, rowGap, columnGap),
    ),
  };
  attachPartAttributes(bindings);
  return render ? render(bindings) : <div {...bindings} />;
}
Grid.meta = {
  name: "grid",
  parts: ["root"],
  style: defineStyleProps(gridOptions, {
    defaults: { gap: "section", rowGap: "auto", columnGap: "auto", minColumnWidth: "normal" },
  }),
} as const;
