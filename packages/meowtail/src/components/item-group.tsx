import { composePartRef, createContext, type Child, type Props, type Context, h } from "meowjsx";
import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import { itemGroupOptions } from "./item-group.options";
export { itemGroupOptions } from "./item-group.options";

export interface ItemGroupProps extends Props, ThemedProps<typeof itemGroupOptions> {
  render?: (props: Props) => Child;
}

export const itemGroupScope = createContext(false);

/** Groups records in one frame with continuous rows or inset highlights. */
export function ItemGroup(
  { render, ref, children, ...props }: ItemGroupProps,
  context: Context<typeof ItemGroup>,
) {
  const bindings: Props = {
    role: "list",
    ...props,
    ref: [composePartRef(context.parts.root), ref],
    children: <itemGroupScope.Provider value={true}>{children}</itemGroupScope.Provider>,
  };
  return render ? render(bindings) : <div {...bindings} />;
}
ItemGroup.meta = {
  name: "item-group",
  parts: ["root"],
  style: defineStyleProps(itemGroupOptions, { defaults: { variant: "continuous" } }),
} as const;
