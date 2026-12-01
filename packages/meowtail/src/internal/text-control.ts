import { composePartRef, type PartDescriptor, type Props } from "meowjsx";
import { derived, signal, unwrap } from "meowjsx/signal";
import { deferStaticAttribute } from "meowjsx/web";
import { bindAgentActions } from "./agent-actions";
import { activeElementInRoot } from "../shared/dom-root";
import { createChangeDetails } from "../shared/change-details";
import type {
  InputController,
  InputProps,
  InputState,
  InputValueChangeReason,
} from "../components/input";

/** Native single-line input values discard carriage returns and line feeds. */
export function normalizeSingleLineText(value: string): string {
  return value.replace(/[\r\n]/g, "");
}

const controllers = new WeakMap<InputController, InputController>();

export function createTextController(): InputController {
  const controller: InputController = {
    getValue: () => controllers.get(controller)?.getValue() ?? "",
    setValue: (value, options) => controllers.get(controller)?.setValue(value, options) ?? false,
    clear: () => controllers.get(controller)?.clear() ?? false,
    focus: () => controllers.get(controller)?.focus() ?? false,
  };
  return controller;
}

export function createTextControl(
  {
    value,
    defaultValue,
    disabled = false,
    readOnly = false,
    onValueChange,
    controller,
    ref,
    render: _render,
    ...props
  }: InputProps,
  context: { parts: { root: PartDescriptor }; onCleanup(callback: () => void): void },
  componentName: string,
  normalize: (value: string) => string = (value) => value,
  part = context.parts.root,
) {
  const controlled = value !== undefined;
  const nodeEnv = (globalThis as { process?: { env?: { NODE_ENV?: string } } }).process?.env
    ?.NODE_ENV;
  if (controlled && defaultValue !== undefined && nodeEnv !== "production")
    console.warn(`${componentName} received both value and defaultValue; value owns the state.`);
  const initial = normalize(defaultValue ?? "");
  const local = signal(initial);
  const state: InputState = {
    value: derived(() => (controlled ? normalize(unwrap(value) ?? "") : local.value)),
    disabled: derived(() => Boolean(unwrap(disabled))),
    readOnly: derived(() => Boolean(unwrap(readOnly))),
  };
  const invalidAttribute = deferStaticAttribute(
    derived(() => {
      const value = unwrap(props["aria-invalid"]);
      return typeof value === "boolean" ? String(value) : value;
    }),
  );
  let element: HTMLInputElement | HTMLTextAreaElement | undefined;
  let keyboard: KeyboardEvent | undefined;
  const composition = signal<string | null>(null);
  let finishedComposition: string | undefined;
  let selection:
    | {
        start: number | null;
        end: number | null;
        direction: "forward" | "backward" | "none" | null;
      }
    | undefined;
  const readSelection = (control: HTMLInputElement | HTMLTextAreaElement) => ({
    start: control.selectionStart,
    end: control.selectionEnd,
    direction: control.selectionDirection,
  });
  const canWrite = () =>
    !state.disabled.value && !state.readOnly.value && !element?.matches(":disabled");
  const request = (
    next: string,
    reason: InputValueChangeReason,
    event?: Event,
    source?: "agent",
  ) => {
    next = normalize(next);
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
      throw new Error(`A controller can control one mounted ${componentName}`);
    controllers.set(controller, mountBinding);
    context.onCleanup(() => controllers.delete(controller));
  }
  const commit = (
    control: HTMLInputElement | HTMLTextAreaElement,
    event: Event,
    duplicate = false,
  ) => {
    const original = keyboard && event.timeStamp - keyboard.timeStamp < 750 ? keyboard : event;
    keyboard = undefined;
    if (!duplicate && !event.defaultPrevented) request(control.value, "input-edit", original);
    if (control.value !== state.value.value) {
      control.value = state.value.value;
      if (selection?.start != null && selection.end != null)
        control.setSelectionRange(selection.start, selection.end, selection.direction ?? undefined);
    }
    selection = undefined;
  };
  const bindings: Props = {
    ...props,
    value: derived(() => composition.value ?? state.value.value),
    disabled: state.disabled,
    readOnly: state.readOnly,
    "aria-invalid": invalidAttribute,
    "data-disabled": state.disabled,
    "data-readonly": state.readOnly,
    "data-required": derived(() => unwrap(props.required) === true),
    "data-invalid": deferStaticAttribute(derived(() => invalidAttribute.value === "true")),
    onKeyDown(event: KeyboardEvent) {
      if (typeof props.onKeyDown === "function") props.onKeyDown(event);
      keyboard = event.defaultPrevented ? undefined : event;
    },
    onBeforeInput(event: InputEvent) {
      if (typeof props.onBeforeInput === "function") props.onBeforeInput(event);
      const control = event.currentTarget as HTMLInputElement | HTMLTextAreaElement;
      if (composition.value === null) selection = readSelection(control);
    },
    onInput(event: Event) {
      const target = event.currentTarget as HTMLInputElement | HTMLTextAreaElement | null;
      if (typeof props.onInput === "function") props.onInput(event);
      const control = target ?? element;
      if (!control) return;
      const input = event as InputEvent;
      if (composition.value !== null) {
        composition.value = control.value;
        return;
      }
      if (input.isComposing) return;
      const duplicate =
        finishedComposition === normalize(control.value) &&
        (input.inputType === "insertCompositionText" ||
          input.inputType === "insertFromComposition");
      finishedComposition = undefined;
      commit(control, event, duplicate);
    },
    onCompositionStart(event: CompositionEvent) {
      const control = event.currentTarget as HTMLInputElement | HTMLTextAreaElement;
      selection = readSelection(control);
      finishedComposition = undefined;
      composition.value = control.value;
      if (typeof props.onCompositionStart === "function") props.onCompositionStart(event);
    },
    onCompositionEnd(event: CompositionEvent) {
      if (typeof props.onCompositionEnd === "function") props.onCompositionEnd(event);
      const control = event.currentTarget as HTMLInputElement | HTMLTextAreaElement;
      finishedComposition = normalize(control.value);
      commit(control, event);
      composition.value = null;
    },
    ref: [
      composePartRef(part),
      (control: HTMLInputElement | HTMLTextAreaElement) => {
        element = control;
        const release = bindAgentActions(control, part, {
          setValue: (next) =>
            typeof next === "string" && request(next, "imperative", undefined, "agent"),
          clear: () => request("", "imperative", undefined, "agent"),
          focus: mountBinding.focus,
        });
        let alive = true;
        let resetRoot: Node | undefined;
        let resetTimer: ReturnType<typeof setTimeout> | undefined;
        const reset = (event: Event) => {
          if (event.target !== control.form) return;
          clearTimeout(resetTimer);
          resetTimer = setTimeout(() => {
            if (!alive || event.defaultPrevented) return;
            if (!controlled) local.value = initial;
            composition.value = null;
            finishedComposition = undefined;
            selection = undefined;
            keyboard = undefined;
            control.value = state.value.value;
          }, 0);
        };
        control.defaultValue = controlled ? state.value.value : initial;
        queueMicrotask(() => {
          if (!alive) return;
          resetRoot = control.getRootNode();
          resetRoot.addEventListener("reset", reset, true);
        });
        return () => {
          alive = false;
          clearTimeout(resetTimer);
          resetRoot?.removeEventListener("reset", reset, true);
          release?.();
          if (element === control) element = undefined;
        };
      },
      ref,
    ],
  };
  return { bindings, state };
}
