import {
  composePartRef,
  createContext,
  useContext,
  type Child,
  type Props,
  type Context,
  h,
} from "meowjsx";
import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import { HostContext, hostEdgeSignal } from "../shared/host-context";
import { itemGroupOptions } from "./item-group.options";
import { attachPartAttributes } from "../internal/part-attributes";
export { itemGroupOptions } from "./item-group.options";

export interface ItemGroupProps extends Props, ThemedProps<typeof itemGroupOptions> {
  render?: (props: Props) => Child;
}

export const itemGroupScope = createContext(false);

/** Groups records in one frame with dividers, inset highlights or a contiguous selection. */
export function ItemGroup(
  { render, ref, children, variant: _variant, ...props }: ItemGroupProps,
  context: Context<typeof ItemGroup>,
) {
  const hostEdge = hostEdgeSignal(useContext(HostContext));
  const bindings: Props = {
    role: "list",
    ...props,
    "data-host-edge": hostEdge,
    ref: [composePartRef(context.parts.root), ref],
    children: <itemGroupScope.Provider value={true}>{children}</itemGroupScope.Provider>,
  };
  attachPartAttributes(bindings);
  return render ? render(bindings) : <div {...bindings} />;
}
ItemGroup.meta = {
  name: "item-group",
  parts: ["root"],
  style: defineStyleProps(itemGroupOptions, { defaults: { variant: "continuous" } }),
} as const;
