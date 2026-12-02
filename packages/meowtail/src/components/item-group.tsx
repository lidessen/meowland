import { composePartRef, createContext, type Child, type Props, type Context, h } from "meowjsx";

export interface ItemGroupProps extends Props {
  render?: (props: Props) => Child;
}

/** Items that read as one set: a single rounded outline with hairlines between the rows. */
export const itemGroupScope = createContext(false);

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
ItemGroup.meta = { name: "item-group", parts: ["root"] } as const;
