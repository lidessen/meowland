import { defineStyleProps } from "meowcss/meowjsx";
import { composePartRef, h, type Context, type Props } from "meowjsx";
import { layoutOptions, justifyStyle, type LayoutProps } from "./layout-types";
import { layoutStyle } from "../shared/layout-style";

export interface StackProps extends LayoutProps {}
/** Lays out children in a column, with a gap from the spacing scale. */
export function Stack(
  { as: _as, align = "stretch", justify = "start", render, children, ref, ...props }: StackProps,
  context: Context<typeof Stack>,
) {
  const bindings: Props = {
    ...props,
    children,
    ref: [composePartRef(context.parts.root), ref],
    style: layoutStyle(props.style, {
      display: "flex",
      flexDirection: "column",
      alignItems: align,
      justifyContent: justifyStyle(justify),
      minWidth: 0,
      minHeight: 0,
    }),
  };
  return render ? render(bindings) : <div {...bindings} />;
}
Stack.meta = {
  name: "stack",
  parts: ["root"],
  style: defineStyleProps(layoutOptions, {
    defaults: { gap: "section", rowGap: "auto", columnGap: "auto" },
  }),
} as const;
