import {
  composePartRef,
  createContext,
  h,
  useContext,
  type Child,
  type Context,
  type Props,
} from "meowjsx";
import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import { statOptions } from "./stat.options";

export { statOptions } from "./stat.options";

export interface StatPartProps extends Props {
  render?: (props: Props) => Child;
}
export interface StatProps extends StatPartProps, ThemedProps<typeof statOptions> {
  href?: never;
  label?: never;
  value?: never;
  detail?: never;
}

const statScope = createContext<Context<typeof Stat>["parts"] | null>(null);

/** A summary figure with a label, a value, and optional supporting detail. */
export function Stat(
  {
    href: _href,
    label: _label,
    value: _value,
    detail: _detail,
    children,
    ref,
    render,
    ...props
  }: StatProps,
  context: Context<typeof Stat>,
) {
  const bindings: Props = {
    ...props,
    ref: [composePartRef(context.parts.root), ref],
    children: <statScope.Provider value={context.parts}>{children}</statScope.Provider>,
  };
  return render ? render(bindings) : <div {...bindings} />;
}
Stat.meta = {
  name: "stat",
  parts: ["root", "label", "value", "detail"],
  style: defineStyleProps(statOptions, { defaults: { size: "default" } }),
} as const;

function statPart(
  name: keyof Context<typeof Stat>["parts"],
  { render, ref, ...props }: StatPartProps,
) {
  const scope = useContext(statScope);
  if (!scope) throw new Error("Stat parts require Stat");
  const bindings: Props = { ...props, ref: [composePartRef(scope[name]), ref] };
  return render ? render(bindings) : <span {...bindings} />;
}
export function StatLabel(props: StatPartProps) {
  return statPart("label", props);
}
export function StatValue(props: StatPartProps) {
  return statPart("value", props);
}
export function StatDetail(props: StatPartProps) {
  return statPart("detail", props);
}
