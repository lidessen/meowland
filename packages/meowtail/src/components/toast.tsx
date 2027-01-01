import { composePartRef, h, type Child, type Context, type Props } from "meowjsx";
import { derived, signal, unwrap, type MaybeSignal, type Signal } from "meowjsx/signal";
import { createStatePartScope } from "../internal/part-scope";
import { fallbackStyle } from "../shared/layout-style";
import { Button, type ButtonProps, type ButtonState } from "./button";
import { attachPartAttributes } from "../internal/part-attributes";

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
const toastScope = createStatePartScope<ToastScope>("Toast");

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
    children: <toastScope.Provider value={scope}>{children}</toastScope.Provider>,
  };
  attachPartAttributes(bindings);
  return render ? render(bindings, state) : <div {...bindings} />;
}
Toast.meta = { name: "toast", parts: ["root", "title", "description", "action", "close"] } as const;
export interface ToastPartProps extends Props {
  render?: (props: Props, state: ToastState) => Child;
}
export function ToastTitle(props: ToastPartProps) {
  return toastScope.part("title", "div", props);
}
export function ToastDescription(props: ToastPartProps) {
  return toastScope.part("description", "div", props);
}
export function ToastClose({ render, children, ref, ...props }: ToastPartProps) {
  const scope = toastScope.use();
  return toastScope.part("close", "button", {
    ...props,
    type: "button",
    render,
    ref,
    children: children ?? derived(() => unwrap(scope.labels)?.close ?? "Close"),
  });
}
export function ToastAction({ render, children, ref, ...props }: ButtonProps) {
  const scope = toastScope.use();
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
  // Positioned structurally so notifications stay anchored with or without a stylesheet.
  const placement: Record<string, string | number> = {
    position: "fixed",
    zIndex: 1000,
    display: "flex",
    flexDirection: "column",
    gap: "var(--ui-space-group, 8px)",
    maxWidth: "calc(100vw - 32px)",
    pointerEvents: "none",
    ...(side === "top"
      ? { top: "var(--ui-space-panel, 24px)" }
      : { bottom: "var(--ui-space-panel, 24px)" }),
    ...(align === "start"
      ? { insetInlineStart: "var(--ui-space-panel, 24px)", alignItems: "flex-start" }
      : align === "center"
        ? { insetInlineStart: "50%", transform: "translateX(-50%)", alignItems: "center" }
        : { insetInlineEnd: "var(--ui-space-panel, 24px)", alignItems: "flex-end" }),
  };
  const bindings: Props = {
    "aria-label": derived(() => unwrap(labels)?.region ?? "Notifications"),
    ...props,
    style: fallbackStyle(props.style, placement),
    "data-side": state.side,
    "data-align": state.align,
    ref: [composePartRef(context.parts.root), ref],
    children,
  };
  attachPartAttributes(bindings);
  return render ? render(bindings, state) : <section {...bindings} />;
}
ToastRegion.meta = { name: "toast-region", parts: ["root"] } as const;
