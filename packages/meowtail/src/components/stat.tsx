import { composePartRef, h, type Child, type Context, type Props } from "meowjsx";
import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import { createPartScope } from "../internal/part-scope";
import { statOptions } from "./stat.options";
import { attachPartAttributes } from "../internal/part-attributes";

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

const statScope = createPartScope<Context<typeof Stat>["parts"]>("Stat");

/** A summary figure with a label, a value, and optional supporting detail. */
export function Stat(
  { children, density: _density, ref, render, ...props }: StatProps,
  context: Context<typeof Stat>,
) {
  const bindings: Props = {
    ...props,
    ref: [composePartRef(context.parts.root), ref],
    children: <statScope.Provider value={context.parts}>{children}</statScope.Provider>,
  };
  attachPartAttributes(bindings);
  return render ? render(bindings) : <div {...bindings} />;
}
Stat.meta = {
  name: "stat",
  parts: ["root", "label", "value", "detail"],
  style: defineStyleProps(statOptions, { defaults: { density: "default" } }),
} as const;

export function StatLabel(props: StatPartProps) {
  return statScope.part("label", "span", props);
}
export function StatValue(props: StatPartProps) {
  return statScope.part("value", "span", props);
}
export function StatDetail(props: StatPartProps) {
  return statScope.part("detail", "span", props);
}
