import { composePartRef, h, type Child, type Props, type Context } from "meowjsx";
import { derived, signal, unwrap, type MaybeSignal, type ReadableSignal } from "meowjsx/signal";
import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import { warnWithoutName } from "../internal/accessible-name";
import { defineController } from "../internal/controller";
import { bindAgentActions } from "../internal/agent-actions";
import { createAnnouncements } from "../internal/announcer";
import {
  createActivationOrigin,
  createChangeDetails,
  type ActionChangeReason,
  type ChangeDetails,
} from "../shared/change-details";
import { activeElementInRoot } from "../shared/dom-root";
import { buttonOptions } from "./button.options";
import { attachPartAttributes } from "../internal/part-attributes";

export { buttonOptions } from "./button.options";
export type ButtonActionReason = ActionChangeReason;

export interface ButtonState {
  /** Disabled by the component prop. The root carries `data-disabled` while true. */
  readonly disabled: ReadableSignal<boolean>;
  /** An action is waiting for its result. The root carries `data-pending` and `aria-busy="true"`. */
  readonly pending: ReadableSignal<boolean>;
  /** The last action failed. The root carries `data-error` until a new action starts. */
  readonly error: ReadableSignal<boolean>;
}

export interface ButtonController {
  /** Activates the mounted button unless it is disabled, pending or canceled by the host. */
  press(): boolean;
  /** Moves focus to the mounted button and reports whether focus changed. */
  focus(): boolean;
  /** Reports whether the current action is awaiting its result. */
  isPending(): boolean;
}

const buttonController = defineController<ButtonController>("Button", {
  press: false,
  focus: false,
  isPending: false,
});

export function createButtonController(): ButtonController {
  return buttonController.create();
}

export interface ButtonProps extends Props, ThemedProps<typeof buttonOptions> {
  /** A live disabled state. Native buttons also respect an enclosing disabled fieldset. */
  disabled?: MaybeSignal<boolean>;
  /** Fixed for the mount. Receives the button's imperative actions. */
  controller?: ButtonController;
  /** Live copy for an action failure announcement. */
  labels?: MaybeSignal<{ actionError?: string }>;
  /** Fixed for the mount. A returned promise keeps the action pending until it settles. */
  onAction?: (details: ChangeDetails<ButtonActionReason>) => void | Promise<void>;
  /** Fixed for the mount. Receives bindings and live state. Forward the bindings to the actionable element. */
  render?: (props: Props, state: ButtonState) => Child;
}

function errorMessage(labels: ButtonProps["labels"]): string {
  return unwrap(labels)?.actionError ?? "Action failed.";
}

/**
 * A native button by default, with independent visual treatment and color. The `icon` sizes make
 * a square icon-only button; it needs `aria-label` or `aria-labelledby`.
 * @keyboard Enter, Space | Activate the default button when it is available.
 */
export function Button(
  {
    children,
    className,
    disabled = false,
    controller,
    labels,
    onAction,
    render,
    ref,
    variant: _variant,
    tone: _tone,
    size,
    ...props
  }: ButtonProps,
  context: Context<typeof Button>,
) {
  if (String(unwrap(size) ?? "").startsWith("icon")) warnWithoutName("Button", props);
  const pending = signal(false);
  const error = signal(false);
  const state = { disabled: derived(() => Boolean(unwrap(disabled))), pending, error };
  const announcements = onAction ? createAnnouncements(context.runtime) : undefined;
  let element: HTMLElement | undefined;
  let alive = true;
  let invoking = false;
  let programmatic: { accepted: boolean; source?: "agent" } | undefined;
  const origin = createActivationOrigin();
  const unavailable = () => state.disabled.value || Boolean(element?.matches(":disabled"));
  const reject = () => {
    if (!alive) return;
    error.value = true;
    announcements?.announce(errorMessage(labels), "assertive");
  };
  const onClick = (event: MouseEvent) => {
    if (unavailable() || pending.value || invoking) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    const request = programmatic;
    const original = origin.take(event);
    invoking = true;
    try {
      if (typeof props.onClick === "function") props.onClick(event);
      if (event.defaultPrevented) return;
      if (onAction) {
        error.value = false;
        const details = createChangeDetails(
          request ? "imperative" : "action-press",
          request ? undefined : original,
          request?.source,
        );
        let result: void | Promise<void>;
        try {
          result = onAction(details);
        } catch {
          reject();
          event.preventDefault();
          return;
        }
        if (result) {
          pending.value = true;
          void result.then(undefined, reject).finally(() => {
            if (alive) pending.value = false;
          });
        }
        if (details.canceled) {
          event.preventDefault();
          return;
        }
      }
      if (request) request.accepted = true;
    } finally {
      invoking = false;
    }
  };
  const press = (source?: "agent") => {
    if (!element?.isConnected || unavailable() || pending.value || invoking || programmatic)
      return false;
    const request = { accepted: false, source };
    programmatic = request;
    try {
      element.click();
      return request.accepted;
    } finally {
      programmatic = undefined;
    }
  };
  const focus = () => {
    if (!element?.isConnected || unavailable() || activeElementInRoot(element) === element)
      return false;
    element.focus();
    return activeElementInRoot(element) === element;
  };
  const unbindController = buttonController.bind(controller, {
    press,
    focus,
    isPending: () => pending.value,
  });
  context.onCleanup(() => {
    alive = false;
    unbindController();
  });
  const bindings: Props = {
    ...props,
    className,
    children,
    onClick,
    onKeyDown(event: KeyboardEvent) {
      origin.remember(event);
      if (typeof props.onKeyDown === "function") props.onKeyDown(event);
    },
    "aria-busy": derived(() => (pending.value ? "true" : unwrap(props["aria-busy"]))),
    "data-pending": pending,
    "data-error": error,
    "data-disabled": state.disabled,
    ref: [
      composePartRef(context.parts.root),
      announcements?.attach,
      (root: HTMLElement) => {
        element = root;
        const revoke = bindAgentActions(root, context.parts.root, {
          press: () => press("agent"),
          focus,
        });
        return () => {
          revoke?.();
          if (element === root) element = undefined;
        };
      },
      ref,
    ],
  };
  attachPartAttributes(bindings);
  if (render) {
    return render(
      {
        ...bindings,
        "aria-disabled": derived(() =>
          state.disabled.value ? "true" : unwrap(props["aria-disabled"]),
        ),
        tabIndex: derived(() => (state.disabled.value ? -1 : unwrap(props.tabIndex))),
      },
      state,
    );
  }
  return <button type="button" {...bindings} disabled={state.disabled} />;
}
Button.meta = {
  name: "button",
  parts: ["root"],
  agent: ["press", "focus"],
  style: defineStyleProps(buttonOptions, {
    defaults: { variant: "solid", tone: "neutral", size: "default" },
  }),
} as const;
