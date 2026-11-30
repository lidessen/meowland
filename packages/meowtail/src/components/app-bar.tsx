import {
  composePartRef,
  createContext,
  h,
  useContext,
  type Child,
  type Props,
  type Context,
} from "meowjsx";
import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import { appBarOptions } from "./app-bar.options";
export { appBarOptions } from "./app-bar.options";

export interface AppBarPartProps extends Props {
  render?: (props: Props) => Child;
}
export interface AppBarProps extends AppBarPartProps, ThemedProps<typeof appBarOptions> {
  title?: never;
  status?: never;
  actions?: never;
}
const appBarScope = createContext<Context<typeof AppBar>["parts"] | null>(null);

/** Compact application chrome for a screen's identity and actions. */
export function AppBar(
  {
    title: _title,
    status: _status,
    actions: _actions,
    render,
    children,
    ref,
    ...props
  }: AppBarProps,
  context: Context<typeof AppBar>,
) {
  const bindings: Props = {
    ...props,
    ref: [composePartRef(context.parts.root), ref],
    children: <appBarScope.Provider value={context.parts}>{children}</appBarScope.Provider>,
  };
  return render ? render(bindings) : <header {...bindings} />;
}
AppBar.meta = {
  name: "app-bar",
  parts: ["root", "identity", "title", "status", "actions"],
  style: defineStyleProps(appBarOptions, { defaults: { surface: "canvas" } }),
} as const;

function appBarPart(
  name: keyof Context<typeof AppBar>["parts"],
  { render, ref, ...props }: AppBarPartProps,
  Tag: "div" | "h1" = "div",
) {
  const scope = useContext(appBarScope);
  if (!scope) throw new Error("AppBar parts require AppBar");
  const bindings: Props = { ...props, ref: [composePartRef(scope[name]), ref] };
  return render ? render(bindings) : <Tag {...bindings} />;
}
export function AppBarIdentity(props: AppBarPartProps) {
  return appBarPart("identity", props);
}
export function AppBarTitle(props: AppBarPartProps) {
  return appBarPart("title", props, "h1");
}
export function AppBarStatus(props: AppBarPartProps) {
  return appBarPart("status", props);
}
export function AppBarActions(props: AppBarPartProps) {
  return appBarPart("actions", props);
}
