import { composePartRef, h, type Child, type Props, type Context } from "meowjsx";
import { derived, signal, unwrap, type MaybeSignal, type ReadableSignal } from "meowjsx/signal";
import { bindAgentActions } from "../internal/agent-actions";
import {
  createActivationOrigin,
  createChangeDetails,
  type ActionChangeReason,
  type ChangeDetails,
} from "../shared/change-details";
import { activeElementInRoot } from "../shared/dom-root";

export type PillPressedChangeReason = ActionChangeReason;

export interface PillController {
  isPressed(): boolean;
  setPressed(
    value: boolean,
    options?: { reason?: PillPressedChangeReason; event?: Event },
  ): boolean;
  toggle(): boolean;
  focus(): boolean;
}

const controllers = new WeakMap<PillController, PillController>();

export function createPillController(): PillController {
  const controller: PillController = {
    isPressed: () => controllers.get(controller)?.isPressed() ?? false,
    setPressed: (value, options) =>
      controllers.get(controller)?.setPressed(value, options) ?? false,
    toggle: () => controllers.get(controller)?.toggle() ?? false,
    focus: () => controllers.get(controller)?.focus() ?? false,
  };
  return controller;
}

export interface PillState {
  readonly pressed: ReadableSignal<boolean>;
  readonly disabled: ReadableSignal<boolean>;
}

export interface PillProps extends Props {
  pressed?: MaybeSignal<boolean>;
  defaultPressed?: boolean;
  onPressedChange?: (pressed: boolean, details: ChangeDetails<PillPressedChangeReason>) => void;
  disabled?: MaybeSignal<boolean>;
  controller?: PillController;
  render?: (props: Props, state: PillState) => Child;
}

/**
 * A compact label or a toggle control with a pressed state.
 * @keyboard Enter, Space | Request a change to the pressed state when the pill is interactive.
 */
export function Pill(
  {
    pressed,
    defaultPressed,
    onPressedChange,
    disabled = false,
    controller,
    render,
    ref,
    ...props
  }: PillProps,
  context: Context<typeof Pill>,
) {
  const controlled = pressed !== undefined;
  const nodeEnv = (globalThis as { process?: { env?: { NODE_ENV?: string } } }).process?.env
    ?.NODE_ENV;
  if (controlled && defaultPressed !== undefined && nodeEnv !== "production")
    console.warn("Pill received both pressed and defaultPressed; pressed owns the state.");
  const interactive = Boolean(
    controlled || defaultPressed !== undefined || onPressedChange || controller || props.onClick,
  );
  const local = signal(defaultPressed ?? false);
  const state = {
    pressed: derived(() => Boolean(controlled ? unwrap(pressed) : local.value)),
    disabled: derived(() => Boolean(unwrap(disabled))),
  };
  let element: HTMLElement | undefined;
  const origin = createActivationOrigin();
  const unavailable = () => state.disabled.value || Boolean(element?.matches(":disabled"));
  const request = (
    next: boolean,
    reason: PillPressedChangeReason,
    event?: Event,
    source?: "agent",
  ) => {
    if (unavailable() || (controlled && !onPressedChange) || next === state.pressed.value)
      return false;
    const details = createChangeDetails(reason, event, source);
    onPressedChange?.(next, details);
    if (details.canceled) return false;
    if (!controlled) local.value = next;
    return true;
  };
  const focus = () => {
    if (!element?.isConnected || unavailable() || activeElementInRoot(element) === element)
      return false;
    element.focus();
    return activeElementInRoot(element) === element;
  };
  if (controller) {
    if (controllers.has(controller))
      throw new Error("A Pill controller can control one mounted Pill");
    controllers.set(controller, {
      isPressed: () => state.pressed.value,
      setPressed: (value, options) =>
        request(value, options?.reason ?? "imperative", options?.event),
      toggle: () => request(!state.pressed.value, "imperative"),
      focus,
    });
    context.onCleanup(() => controllers.delete(controller));
  }
  const bindings: Props = {
    ...props,
    "data-pressed": state.pressed,
    "data-disabled": state.disabled,
    ref: [
      composePartRef(context.parts.root),
      (root: HTMLElement) => {
        element = root;
        const revoke = interactive
          ? bindAgentActions(root, context.parts.root, {
              setPressed: (next) =>
                typeof next === "boolean" && request(next, "imperative", undefined, "agent"),
              toggle: () => request(!state.pressed.value, "imperative", undefined, "agent"),
              focus,
            })
          : undefined;
        return () => {
          revoke?.();
          if (element === root) element = undefined;
        };
      },
      ref,
    ],
  };
  if (interactive) {
    bindings["aria-pressed"] = derived(() => String(state.pressed.value));
    bindings.onKeyDown = (event: KeyboardEvent) => {
      origin.remember(event);
      if (typeof props.onKeyDown === "function") props.onKeyDown(event);
    };
    bindings.onClick = (event: MouseEvent) => {
      if (unavailable()) {
        event.preventDefault();
        return;
      }
      if (typeof props.onClick === "function") props.onClick(event);
      const original = origin.take(event);
      if (!event.defaultPrevented) request(!state.pressed.value, "action-press", original);
    };
  }
  if (render)
    return render(
      {
        ...bindings,
        "aria-disabled": derived(() =>
          state.disabled.value ? "true" : unwrap(props["aria-disabled"]),
        ),
      },
      state,
    );
  return interactive ? (
    <button type="button" {...bindings} disabled={state.disabled} />
  ) : (
    <span {...bindings} />
  );
}
Pill.meta = { name: "pill", parts: ["root"], agent: ["setPressed", "toggle", "focus"] } as const;
