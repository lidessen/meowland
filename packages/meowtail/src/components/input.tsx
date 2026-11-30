import { composePartRef, h, type Child, type Context, type Props } from "meowjsx";
import { derived, signal, unwrap, type MaybeSignal, type ReadableSignal } from "meowjsx/signal";
import { bindAgentActions } from "../internal/agent-actions";
import { activeElementInRoot } from "../shared/dom-root";
import {
  createChangeDetails,
  type ChangeDetails,
  type InputChangeReason,
} from "../shared/change-details";

export type InputValueChangeReason = InputChangeReason;

export interface InputController {
  getValue(): string;
  setValue(value: string, options?: { reason?: InputValueChangeReason; event?: Event }): boolean;
  clear(): boolean;
  focus(): boolean;
}

const controllers = new WeakMap<InputController, InputController>();

export function createInputController(): InputController {
  const controller: InputController = {
    getValue: () => controllers.get(controller)?.getValue() ?? "",
    setValue: (value, options) => controllers.get(controller)?.setValue(value, options) ?? false,
    clear: () => controllers.get(controller)?.clear() ?? false,
    focus: () => controllers.get(controller)?.focus() ?? false,
  };
  return controller;
}

export interface InputState {
  readonly value: ReadableSignal<string>;
  readonly disabled: ReadableSignal<boolean>;
  readonly readOnly: ReadableSignal<boolean>;
}

export interface InputProps extends Props {
  type?: string;
  placeholder?: MaybeSignal<string | undefined>;
  /** A supplied value is owned by the caller. */
  value?: MaybeSignal<string | undefined>;
  /** The initial value for an uncontrolled input. */
  defaultValue?: string;
  disabled?: MaybeSignal<boolean>;
  readOnly?: MaybeSignal<boolean>;
  onValueChange?: (value: string, details: ChangeDetails<InputValueChangeReason>) => void;
  controller?: InputController;
  render?: (props: Props, state: InputState) => Child;
}

/** A native single-line input with a cancelable value change path. */
export function Input(
  {
    type = "text",
    value,
    defaultValue,
    disabled = false,
    readOnly = false,
    onValueChange,
    controller,
    render,
    ref,
    ...props
  }: InputProps,
  context: Context<typeof Input>,
) {
  const controlled = value !== undefined;
  const nodeEnv = (globalThis as { process?: { env?: { NODE_ENV?: string } } }).process?.env
    ?.NODE_ENV;
  if (controlled && defaultValue !== undefined && nodeEnv !== "production")
    console.warn("Input received both value and defaultValue; value owns the state.");
  const initial = defaultValue ?? "";
  const local = signal(initial);
  const state: InputState = {
    value: derived(() => (controlled ? (unwrap(value) ?? "") : local.value)),
    disabled: derived(() => Boolean(unwrap(disabled))),
    readOnly: derived(() => Boolean(unwrap(readOnly))),
  };
  let element: HTMLInputElement | undefined;
  let keyboard: KeyboardEvent | undefined;
  const canWrite = () =>
    type !== "file" &&
    !state.disabled.value &&
    !state.readOnly.value &&
    !element?.matches(":disabled");
  const request = (
    next: string,
    reason: InputValueChangeReason,
    event?: Event,
    source?: "agent",
  ) => {
    if (!canWrite() || next === state.value.value || (controlled && !onValueChange)) return false;
    const details = createChangeDetails(reason, event, source);
    onValueChange?.(next, details);
    if (details.canceled) return false;
    if (!controlled) local.value = next;
    return true;
  };
  const mountBinding: InputController = {
    getValue: () => state.value.value,
    setValue: (next, options) => request(next, options?.reason ?? "imperative", options?.event),
    clear: () => request("", "imperative"),
    focus() {
      if (
        !element?.isConnected ||
        state.disabled.value ||
        element.matches(":disabled") ||
        activeElementInRoot(element) === element
      )
        return false;
      element.focus();
      return activeElementInRoot(element) === element;
    },
  };
  if (controller) {
    if (controllers.has(controller))
      throw new Error("An Input controller can control one mounted Input");
    controllers.set(controller, mountBinding);
    context.onCleanup(() => controllers.delete(controller));
  }
  const bindings: Props = {
    ...props,
    type,
    value: type === "file" ? undefined : state.value,
    disabled: state.disabled,
    readOnly: state.readOnly,
    "data-disabled": state.disabled,
    "data-readonly": state.readOnly,
    onKeyDown(event: KeyboardEvent) {
      if (typeof props.onKeyDown === "function") props.onKeyDown(event);
      keyboard = event.defaultPrevented ? undefined : event;
    },
    onInput(event: Event) {
      const target = event.currentTarget as HTMLInputElement | null;
      if (typeof props.onInput === "function") props.onInput(event);
      if (type === "file") return;
      const control = target ?? element;
      if (!control) return;
      const original = keyboard && event.timeStamp - keyboard.timeStamp < 750 ? keyboard : event;
      keyboard = undefined;
      if (!event.defaultPrevented) request(control.value, "input-edit", original);
      if (control.value !== state.value.value) control.value = state.value.value;
    },
    ref: [
      composePartRef(context.parts.root),
      (control: HTMLInputElement) => {
        element = control;
        const release = bindAgentActions(control, context.parts.root, {
          ...(type === "file"
            ? {}
            : {
                setValue: (next) =>
                  typeof next === "string" && request(next, "imperative", undefined, "agent"),
                clear: () => request("", "imperative", undefined, "agent"),
              }),
          focus: mountBinding.focus,
        });
        let alive = true;
        let form: HTMLFormElement | null = null;
        let resetTimer: ReturnType<typeof setTimeout> | undefined;
        const reset = (event: Event) => {
          clearTimeout(resetTimer);
          resetTimer = setTimeout(() => {
            if (!alive || event.defaultPrevented) return;
            if (!controlled) local.value = initial;
            if (type !== "file") control.value = state.value.value;
          }, 0);
        };
        if (type !== "file") control.defaultValue = controlled ? state.value.value : initial;
        queueMicrotask(() => {
          if (!alive) return;
          form = control.form;
          form?.addEventListener("reset", reset);
        });
        return () => {
          alive = false;
          clearTimeout(resetTimer);
          form?.removeEventListener("reset", reset);
          release?.();
          if (element === control) element = undefined;
        };
      },
      ref,
    ],
  };
  return render ? render(bindings, state) : <input {...bindings} />;
}
Input.meta = { name: "input", parts: ["root"], agent: ["setValue", "clear", "focus"] } as const;
