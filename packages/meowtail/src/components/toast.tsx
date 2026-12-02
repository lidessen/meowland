import {
  composePartRef,
  createContext,
  h,
  useContext,
  type Child,
  type Context,
  type Props,
} from "meowjsx";
import { derived, signal, unwrap, type MaybeSignal, type Signal } from "meowjsx/signal";
import { Button, type ButtonProps, type ButtonState } from "./button";

export type ToastPriority = "normal" | "high";
export interface ToastState {
  readonly priority: Signal<ToastPriority>;
}
export type ToastTitleState = ToastState;
export type ToastDescriptionState = ToastState;
export type ToastCloseState = ToastState;
export type ToastActionState = ButtonState;
export interface ToastLabels {
  /** Text of a `ToastClose` with no children. Defaults to "Close". */
  close?: string;
}
export interface ToastProps extends Props {
  /** Live built-in copy for the toast's parts. */
  labels?: MaybeSignal<ToastLabels>;
  priority?: MaybeSignal<ToastPriority>;
  render?: (props: Props, state: ToastState) => Child;
  message?: never;
  icon?: never;
  actions?: never;
  role?: never;
}
interface ToastScope {
  parts: Context<typeof Toast>["parts"];
  state: ToastState;
  labels: MaybeSignal<ToastLabels> | undefined;
}
const toastContext = createContext<ToastScope | undefined>(undefined);
function useToast() {
  const scope = useContext(toastContext);
  if (!scope) throw new Error("Toast parts must be inside Toast");
  return scope;
}

/**
 * A notification surface; the host owns its lifetime and announcement.
 * @keyboard Enter, Space | Activate the focused action or close button when available.
 */
export function Toast(
  { priority = "normal", labels, render, children, ref, ...props }: ToastProps,
  context: Context<typeof Toast>,
) {
  const state: ToastState = { priority: derived(() => unwrap(priority)) };
  const scope: ToastScope = { parts: context.parts, state, labels };
  const bindings: Props = {
    ...props,
    "data-priority": state.priority,
    ref: [composePartRef(context.parts.root), ref],
    children: <toastContext.Provider value={scope}>{children}</toastContext.Provider>,
  };
  return render ? render(bindings, state) : <div {...bindings} />;
}
Toast.meta = { name: "toast", parts: ["root", "title", "description", "action", "close"] } as const;
export interface ToastPartProps extends Props {
  render?: (props: Props, state: ToastState) => Child;
}
function textPart(name: "title" | "description", props: ToastPartProps) {
  const scope = useToast();
  const { children, render, ref, ...rest } = props;
  const bindings: Props = { ...rest, ref: [composePartRef(scope.parts[name]), ref] };
  return render ? render(bindings, scope.state) : <div {...bindings}>{children}</div>;
}
export function ToastTitle(props: ToastPartProps) {
  return textPart("title", props);
}
export function ToastDescription(props: ToastPartProps) {
  return textPart("description", props);
}
export function ToastClose({ render, children, ref, ...props }: ToastPartProps) {
  const scope = useToast();
  const bindings: Props = {
    ...props,
    type: "button",
    ref: [composePartRef(scope.parts.close), ref],
  };
  return render ? (
    render(bindings, scope.state)
  ) : (
    <button {...bindings}>
      {children ?? derived(() => unwrap(scope.labels)?.close ?? "Close")}
    </button>
  );
}
export function ToastAction({ render, children, ref, ...props }: ButtonProps) {
  const scope = useToast();
  return (
    <Button
      {...props}
      variant={props.variant ?? "quiet"}
      ref={[composePartRef(scope.parts.action), ref]}
      render={render}
    >
      {children}
    </Button>
  );
}

export interface ToastRegionProps extends Props {
  /** Live accessible name of the region. Defaults to "Notifications"; `aria-label` wins. */
  labels?: MaybeSignal<{ region?: string }>;
  side?: "top" | "bottom";
  align?: "start" | "center" | "end";
  "aria-label"?: string;
  render?: (props: Props, state: ToastRegionState) => Child;
}
export interface ToastRegionState {
  readonly side: Signal<"top" | "bottom">;
  readonly align: Signal<"start" | "center" | "end">;
}
/** The positioned region for one host's visible notifications. */
export function ToastRegion(
  { side = "bottom", align = "end", labels, render, children, ref, ...props }: ToastRegionProps,
  context: Context<typeof ToastRegion>,
) {
  const state: ToastRegionState = { side: signal(side), align: signal(align) };
  const bindings: Props = {
    "aria-label": derived(() => unwrap(labels)?.region ?? "Notifications"),
    ...props,
    "data-side": state.side,
    "data-align": state.align,
    ref: [composePartRef(context.parts.root), ref],
    children,
  };
  return render ? render(bindings, state) : <section {...bindings} />;
}
ToastRegion.meta = { name: "toast-region", parts: ["root"] } as const;
