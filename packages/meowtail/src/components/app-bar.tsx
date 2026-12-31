import { composePartRef, h, type Child, type Props, type Context } from "meowjsx";
import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import { createPartScope } from "../internal/part-scope";
import { appBarOptions } from "./app-bar.options";
import { attachPartAttributes } from "../internal/part-attributes";
export { appBarOptions } from "./app-bar.options";

export interface AppBarPartProps extends Props {
  render?: (props: Props) => Child;
}
export interface AppBarProps extends AppBarPartProps, ThemedProps<typeof appBarOptions> {
  title?: never;
  status?: never;
  actions?: never;
}
const appBarScope = createPartScope<Context<typeof AppBar>["parts"]>("AppBar");

/** Compact application chrome for a screen's identity and actions. */
export function AppBar(
  { surface: _surface, render, children, ref, ...props }: AppBarProps,
  context: Context<typeof AppBar>,
) {
  const bindings: Props = {
    ...props,
    ref: [composePartRef(context.parts.root), ref],
    children: <appBarScope.Provider value={context.parts}>{children}</appBarScope.Provider>,
  };
  attachPartAttributes(bindings);
  return render ? render(bindings) : <header {...bindings} />;
}
AppBar.meta = {
  name: "app-bar",
  parts: ["root", "identity", "title", "status", "actions"],
  style: defineStyleProps(appBarOptions, { defaults: { surface: "canvas" } }),
} as const;

export function AppBarIdentity(props: AppBarPartProps) {
  return appBarScope.part("identity", "div", props);
}
export function AppBarTitle(props: AppBarPartProps) {
  return appBarScope.part("title", "h1", props);
}
export function AppBarStatus(props: AppBarPartProps) {
  return appBarScope.part("status", "div", props);
}
export function AppBarActions(props: AppBarPartProps) {
  return appBarScope.part("actions", "div", props);
}
