import { composePartRef, h, type Child, type Context, type Props } from "meowjsx";
import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import { createPartScope } from "../internal/part-scope";
import { alertOptions } from "./alert.options";
import { attachPartAttributes } from "../internal/part-attributes";
export { alertOptions } from "./alert.options";

export interface AlertProps extends Props, ThemedProps<typeof alertOptions> {
  title?: never;
  actions?: never;
  role?: never;
  "aria-live"?: never;
  "aria-atomic"?: never;
  /** Fixed for the mount; urgency is independent of the visual tone. */
  priority?: "polite" | "assertive";
  render?: (props: Props) => Child;
}
export interface AlertPartProps extends Props {
  render?: (props: Props) => Child;
}
const alertScope = createPartScope<Context<typeof Alert>["parts"]>("Alert");
/** One live message. Its priority controls the native announcement role. */
export function Alert(
  {
    children,
    priority = "polite",
    tone: _tone,
    layout: _layout,
    marker: _marker,
    render,
    ref,
    ...props
  }: AlertProps,
  context: Context<typeof Alert>,
) {
  const bindings: Props = {
    ...props,
    role: priority === "assertive" ? "alert" : "status",
    "aria-atomic": "true",
    ref: [composePartRef(context.parts.root), ref],
    children: <alertScope.Provider value={context.parts}>{children}</alertScope.Provider>,
  };
  attachPartAttributes(bindings);
  return render ? render(bindings) : <div {...bindings} />;
}
Alert.meta = {
  name: "alert",
  parts: ["root", "title", "description", "icon", "actions"],
  style: defineStyleProps(alertOptions, {
    defaults: { tone: "info", layout: "block", marker: "dot" },
    parts: ["root", "title"],
  }),
} as const;
export function AlertTitle(props: AlertPartProps) {
  return alertScope.part("title", "strong", props);
}
export function AlertDescription(props: AlertPartProps) {
  return alertScope.part("description", "div", props);
}
export function AlertIcon(props: AlertPartProps) {
  return alertScope.part("icon", "span", { ...props, "aria-hidden": "true" });
}
export function AlertActions(props: AlertPartProps) {
  return alertScope.part("actions", "div", props);
}
