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
import { alertOptions } from "./alert.options";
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
const alertContext = createContext<Context<typeof Alert>["parts"] | null>(null);
function useParts() {
  const parts = useContext(alertContext);
  if (!parts) throw new Error("Alert parts require an Alert");
  return parts;
}
/** One live message. Its priority controls the native announcement role. */
export function Alert(
  {
    children,
    priority = "polite",
    render,
    ref,
    role: _role,
    "aria-live": _live,
    "aria-atomic": _atomic,
    ...props
  }: AlertProps,
  context: Context<typeof Alert>,
) {
  const bindings: Props = {
    ...props,
    role: priority === "assertive" ? "alert" : "status",
    "aria-atomic": "true",
    ref: [composePartRef(context.parts.root), ref],
    children: <alertContext.Provider value={context.parts}>{children}</alertContext.Provider>,
  };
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
export function AlertTitle({ render, ref, ...props }: AlertPartProps) {
  const parts = useParts();
  const bindings: Props = { ...props, ref: [composePartRef(parts.title), ref] };
  return render ? render(bindings) : <strong {...bindings} />;
}
export function AlertDescription({ render, ref, ...props }: AlertPartProps) {
  const parts = useParts();
  const bindings: Props = { ...props, ref: [composePartRef(parts.description), ref] };
  return render ? render(bindings) : <div {...bindings} />;
}
export function AlertIcon({ render, ref, ...props }: AlertPartProps) {
  const parts = useParts();
  const bindings: Props = {
    ...props,
    "aria-hidden": "true",
    ref: [composePartRef(parts.icon), ref],
  };
  return render ? render(bindings) : <span {...bindings} />;
}
export function AlertActions({ render, ref, ...props }: AlertPartProps) {
  const parts = useParts();
  const bindings: Props = { ...props, ref: [composePartRef(parts.actions), ref] };
  return render ? render(bindings) : <div {...bindings} />;
}
