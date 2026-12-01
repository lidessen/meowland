import {
  composePartRef,
  createContext,
  h,
  useContext,
  type Child,
  type Context,
  type Props,
} from "meowjsx";
import { deferStaticAttribute } from "meowjsx/web";
import { derived, signal, unwrap, type MaybeSignal, type ReadableSignal } from "meowjsx/signal";
import { Icon } from "../icons/icon";
import { bindAgentActions } from "../internal/agent-actions";
import { registerFieldControlId } from "../internal/field-control-context";
import { normalizeNumeric } from "../internal/numeric";
import { activeElementInRoot } from "../shared/dom-root";
import {
  createActivationOrigin,
  createChangeDetails,
  type ChangeDetails,
  type NumericChangeReason,
  type NumericCommitReason,
} from "../shared/change-details";
import { elementId } from "../shared/element-id";

export type NumberInputValueChangeReason = NumericChangeReason;
export type NumberInputValueCommitReason = NumericCommitReason;
export interface NumberInputState {
  readonly value: ReadableSignal<number | null>;
  readonly disabled: ReadableSignal<boolean>;
  readonly readOnly: ReadableSignal<boolean>;
}
export interface NumberInputController {
  getValue(): number | null;
  setValue(
    value: number | null,
    options?: { reason?: NumberInputValueChangeReason; event?: Event },
  ): boolean;
  increment(): boolean;
  decrement(): boolean;
  focus(): boolean;
}
const controllers = new WeakMap<NumberInputController, NumberInputController>();
export function createNumberInputController(): NumberInputController {
  const controller: NumberInputController = {
    getValue: () => controllers.get(controller)?.getValue() ?? null,
    setValue: (next, options) => controllers.get(controller)?.setValue(next, options) ?? false,
    increment: () => controllers.get(controller)?.increment() ?? false,
    decrement: () => controllers.get(controller)?.decrement() ?? false,
    focus: () => controllers.get(controller)?.focus() ?? false,
  };
  return controller;
}
export interface NumberInputProps extends Props {
  /** Live when passed a Signal. The caller owns the committed value. */
  value?: MaybeSignal<number | null>;
  /** Fixed for the mount. Sets the uncontrolled value and reset target. */
  defaultValue?: number | null;
  /** Live. Sets the native minimum and the step base. */
  min?: MaybeSignal<number | undefined>;
  /** Live. Sets the native maximum. */
  max?: MaybeSignal<number | undefined>;
  /** Live. Sets the native step, or allows any value when set to "any". */
  step?: MaybeSignal<number | "any">;
  /** Live. Disables edits and excludes the field from native form data. */
  disabled?: MaybeSignal<boolean>;
  /** Live. Allows focus while preventing edits. */
  readOnly?: MaybeSignal<boolean>;
  /** Live. An empty value fails native validation when required. */
  required?: MaybeSignal<boolean>;
  /** Live. Sets the native control ID used by its label. */
  id?: MaybeSignal<string | undefined>;
  /** Live. The field name used in native form data. */
  name?: MaybeSignal<string | undefined>;
  /** Live. Associates the field with a form by ID. */
  form?: MaybeSignal<string | undefined>;
  /** Fixed for the mount. Receives a cancelable value proposal. */
  onValueChange?: (
    value: number | null,
    details: ChangeDetails<NumberInputValueChangeReason>,
  ) => void;
  /** Fixed for the mount. Runs after a user edit or step settles at the committed value. */
  onValueCommit?: (
    value: number | null,
    details: ChangeDetails<NumberInputValueCommitReason>,
  ) => void;
  /** Fixed for the mount. Controls one mounted NumberInput at a time. */
  controller?: NumberInputController;
  precision?: never;
  onChange?: never;
  render?: (props: Props, state: NumberInputState) => Child;
}
export interface NumberInputPartProps extends Props {
  render?: (props: Props, state: NumberInputState) => Child;
}
interface Scope {
  parts: Context<typeof NumberInput>["parts"];
  state: NumberInputState;
  controlId: ReadableSignal<string>;
  controlIdInput: ReturnType<typeof signal<MaybeSignal<string | undefined>>>;
  min: MaybeSignal<number | undefined>;
  max: MaybeSignal<number | undefined>;
  step: MaybeSignal<number | "any">;
  required: MaybeSignal<boolean>;
  name: MaybeSignal<string | undefined>;
  form: MaybeSignal<string | undefined>;
  rootProps: Props;
  input: HTMLInputElement | null;
  editing: boolean;
  editEvent: Event | undefined;
  request(
    value: number | null,
    reason: NumberInputValueChangeReason,
    event?: Event,
    source?: "agent",
  ): boolean;
  commit(reason: NumberInputValueCommitReason, event?: Event): boolean;
  nudge(direction: 1 | -1, event?: Event, source?: "agent", arrow?: boolean): boolean;
  attach(input: HTMLInputElement): () => void;
  focus(): boolean;
}
const numberContext = createContext<Scope | null>(null);
function useNumber() {
  const scope = useContext(numberContext);
  if (!scope) throw new Error("NumberInput parts require a NumberInput");
  return scope;
}
const environment = (globalThis as { process?: { env?: { NODE_ENV?: string } } }).process?.env
  ?.NODE_ENV;
/** A native number control that commits a valid value on blur, Enter or a step. */
export function NumberInput(
  {
    value,
    defaultValue,
    onValueChange,
    onValueCommit,
    min,
    max,
    step = 1,
    disabled = false,
    readOnly = false,
    required = false,
    id,
    name,
    form,
    controller,
    render,
    children,
    ref,
    className,
    ...props
  }: NumberInputProps,
  component: Context<typeof NumberInput>,
) {
  if (value !== undefined && defaultValue !== undefined && environment !== "production")
    console.warn("NumberInput received both value and defaultValue; value owns the state.");
  const initial = defaultValue ?? null;
  const initialValue = value === undefined ? initial : unwrap(value);
  const local = signal<number | null>(initial);
  const state: NumberInputState = {
    value: derived(() => {
      const current = unwrap(value === undefined ? local : value);
      return current === null || !Number.isFinite(current) ? null : current;
    }),
    disabled: derived(() => !!unwrap(disabled)),
    readOnly: derived(() => !!unwrap(readOnly)),
  };
  const base = typeof id === "string" ? id : elementId("number-input");
  const controlIdInput = signal<MaybeSignal<string | undefined>>(id ?? base);
  const controlId = derived(() => unwrap(controlIdInput.value) ?? base);
  let input: HTMLInputElement | null = null;
  let editing = false;
  let editEvent: Event | undefined;
  let alive = true;
  let revision = 0;
  const display = (n: number | null) => (n === null || !Number.isFinite(n) ? "" : String(n));
  const sync = () => {
    if (
      input &&
      !editing &&
      (input.validity.badInput || input.value !== display(state.value.value))
    )
      input.value = display(state.value.value);
  };
  const settleDraft = () => {
    editing = false;
    editEvent = undefined;
    sync();
  };
  const unavailable = () =>
    state.disabled.value || state.readOnly.value || !!input?.matches(":disabled");
  const normalize = (next: number) =>
    normalizeNumeric(next, unwrap(min), unwrap(max), unwrap(step), next, initialValue ?? 0);
  const request = (
    next: number | null,
    reason: NumberInputValueChangeReason,
    event?: Event,
    source?: "agent",
  ) => {
    if (
      unavailable() ||
      (next !== null && !Number.isFinite(next)) ||
      (value !== undefined && !onValueChange)
    )
      return false;
    const normalized = next === null ? null : normalize(next);
    if (Object.is(normalized, state.value.value)) return false;
    const details = createChangeDetails(reason, event, source);
    onValueChange?.(normalized, details);
    if (details.canceled) return false;
    revision++;
    if (value === undefined) local.value = normalized;
    return true;
  };
  const setValue = (
    next: number | null,
    reason: NumberInputValueChangeReason,
    event?: Event,
    source?: "agent",
  ) => {
    if (!request(next, reason, event, source)) return false;
    settleDraft();
    return true;
  };
  const commit = (reason: NumberInputValueCommitReason, event?: Event) => {
    if (!input) return false;
    if (unavailable()) {
      if (reason === "focus-out") settleDraft();
      return false;
    }
    if (input.validity.badInput) {
      if (reason === "focus-out") {
        editing = false;
        editEvent = undefined;
      }
      return false;
    }
    const next = input.value === "" ? null : input.valueAsNumber;
    if (next !== null && !Number.isFinite(next)) return false;
    const normalized = next === null ? null : normalize(next);
    const origin = editEvent ?? event;
    const unchanged = Object.is(normalized, state.value.value);
    const changed = request(normalized, "input-edit", origin);
    settleDraft();
    if ((changed || unchanged) && Object.is(state.value.value, normalized))
      onValueCommit?.(normalized, createChangeDetails(reason, origin));
    return changed;
  };
  const nudge = (direction: 1 | -1, event?: Event, source?: "agent", arrow = false) => {
    if (unavailable() || !input) return false;
    let next: number;
    try {
      if (unwrap(step) === "any") {
        const baseNumber = input.valueAsNumber;
        next = (Number.isFinite(baseNumber) ? baseNumber : (unwrap(min) ?? 0)) + direction;
      } else {
        // A number field exposes an unfinished draft as an empty value. Keep it in the editor.
        const probe = input.ownerDocument.createElement("input");
        probe.type = "number";
        for (const attribute of ["min", "max", "step", "value"]) {
          const authored = input.getAttribute(attribute);
          if (authored !== null) probe.setAttribute(attribute, authored);
        }
        probe.value = input.value;
        probe.stepUp(direction);
        next = probe.valueAsNumber;
      }
    } catch {
      return false;
    }
    if (!Number.isFinite(next)) return false;
    const normalized = normalize(next);
    const reason = arrow
      ? "arrow-key"
      : event
        ? direction > 0
          ? "increment-press"
          : "decrement-press"
        : "imperative";
    const changed = setValue(normalized, reason, event, source);
    if (changed && Object.is(state.value.value, normalized))
      onValueCommit?.(
        normalized,
        createChangeDetails(
          !event
            ? "imperative"
            : arrow
              ? "control-commit"
              : direction > 0
                ? "increment-press"
                : "decrement-press",
          event,
          source,
        ),
      );
    return changed;
  };
  const off = state.value.subscribe(() => sync());
  const stopEditing = () => {
    if (editing && (state.disabled.value || state.readOnly.value)) settleDraft();
  };
  const offDisabled = state.disabled.subscribe(stopEditing);
  const offReadOnly = state.readOnly.subscribe(stopEditing);
  const scope: Scope = {
    parts: component.parts,
    state,
    controlId,
    controlIdInput,
    min,
    max,
    step,
    required,
    name,
    form,
    rootProps: props,
    get input() {
      return input;
    },
    set input(element) {
      input = element;
    },
    get editing() {
      return editing;
    },
    set editing(next) {
      if (next) revision++;
      editing = next;
    },
    get editEvent() {
      return editEvent;
    },
    set editEvent(event) {
      editEvent = event;
    },
    request,
    commit,
    nudge,
    attach(element) {
      input = element;
      // The value attribute is the native step base when min is absent.
      element.defaultValue = display(initialValue);
      if (environment !== "production")
        queueMicrotask(() =>
          queueMicrotask(() => {
            if (
              alive &&
              input === element &&
              element.isConnected &&
              !element.labels?.length &&
              !element.getAttribute("aria-label") &&
              !element.getAttribute("aria-labelledby")
            )
              console.warn(
                "NumberInput has no accessible name; add a FieldLabel or an aria label.",
              );
          }),
        );
      let attached = true;
      let resetRoot: Node | undefined;
      const reset = (event: Event) => {
        if (event.target !== element.form) return;
        const before = revision;
        queueMicrotask(() => {
          if (!alive || !attached || event.defaultPrevented || revision !== before) return;
          if (value === undefined) local.value = initial;
          settleDraft();
        });
      };
      queueMicrotask(() => {
        if (!attached) return;
        resetRoot = element.getRootNode();
        resetRoot.addEventListener("reset", reset, true);
      });
      return () => {
        attached = false;
        resetRoot?.removeEventListener("reset", reset, true);
        if (input === element) input = null;
      };
    },
    focus() {
      if (
        !input?.isConnected ||
        state.disabled.value ||
        input.matches(":disabled") ||
        activeElementInRoot(input) === input
      )
        return false;
      input.focus();
      return activeElementInRoot(input) === input;
    },
  };
  if (controller) {
    if (controllers.has(controller))
      throw new Error("A NumberInput controller can control one mounted NumberInput");
    controllers.set(controller, {
      getValue: () => state.value.value,
      setValue: (next, options) => setValue(next, options?.reason ?? "imperative", options?.event),
      increment: () => nudge(1),
      decrement: () => nudge(-1),
      focus: scope.focus,
    });
    component.onCleanup(() => controllers.delete(controller));
  }
  component.onCleanup(() => {
    alive = false;
    off();
    offDisabled();
    offReadOnly();
  });
  const bindings: Props = {
    className,
    "data-disabled": state.disabled,
    "data-readonly": state.readOnly,
    ref: [
      composePartRef(component.parts.root),
      ref,
      (element: HTMLElement) =>
        bindAgentActions(element, component.parts.root, {
          setValue: (next) =>
            (next === null || typeof next === "number") &&
            setValue(next, "imperative", undefined, "agent"),
          increment: () => nudge(1, undefined, "agent"),
          decrement: () => nudge(-1, undefined, "agent"),
          focus: scope.focus,
        }),
    ],
    children: <numberContext.Provider value={scope}>{children}</numberContext.Provider>,
  };
  return render ? render(bindings, state) : <div {...bindings} />;
}
NumberInput.meta = {
  name: "number-input",
  parts: ["root", "decrement", "control", "increment", "value"],
  agent: ["setValue", "increment", "decrement", "focus"],
} as const;
export function NumberInputControl({ render, ref, ...props }: NumberInputPartProps) {
  const scope = useNumber();
  if (props.id !== undefined)
    scope.controlIdInput.value = props.id as MaybeSignal<string | undefined>;
  const release = registerFieldControlId(scope.controlId);
  let keyboard: KeyboardEvent | undefined;
  const invalid = deferStaticAttribute(
    derived(() => {
      const value = unwrap(props["aria-invalid"] ?? scope.rootProps["aria-invalid"]);
      return typeof value === "boolean" ? String(value) : value;
    }),
  );
  const bindings: Props = {
    ...scope.rootProps,
    ...props,
    id: deferStaticAttribute(scope.controlId),
    type: "number",
    name: scope.name,
    form: scope.form,
    min: scope.min,
    max: scope.max,
    step: scope.step,
    disabled: scope.state.disabled,
    readOnly: scope.state.readOnly,
    required: scope.required,
    value: scope.state.value.value === null ? "" : String(scope.state.value.value),
    "data-disabled": scope.state.disabled,
    "data-readonly": scope.state.readOnly,
    "data-required": derived(() => !!unwrap(scope.required)),
    "aria-invalid": invalid,
    "data-invalid": deferStaticAttribute(derived(() => invalid.value === "true")),
    onInput(event: Event) {
      if (!scope.state.disabled.value && !scope.state.readOnly.value) {
        scope.editing = true;
        scope.editEvent = keyboard && event.timeStamp - keyboard.timeStamp < 750 ? keyboard : event;
      }
      keyboard = undefined;
      const handler = props.onInput ?? scope.rootProps.onInput;
      if (typeof handler === "function") handler(event);
    },
    onBlur(event: FocusEvent) {
      const handler = props.onBlur ?? scope.rootProps.onBlur;
      if (typeof handler === "function") handler(event);
      if (scope.editing && !event.defaultPrevented) scope.commit("focus-out", event);
    },
    onKeyDown(event: KeyboardEvent) {
      const handler = props.onKeyDown ?? scope.rootProps.onKeyDown;
      if (typeof handler === "function") handler(event);
      if (
        event.defaultPrevented ||
        event.isComposing ||
        scope.state.disabled.value ||
        scope.state.readOnly.value
      )
        return;
      keyboard =
        event.key.length === 1 || event.key === "Backspace" || event.key === "Delete"
          ? event
          : undefined;
      if (event.key === "ArrowUp" || event.key === "ArrowDown") {
        event.preventDefault();
        scope.nudge(event.key === "ArrowUp" ? 1 : -1, event, undefined, true);
      } else if (event.key === "Enter" && scope.editing) {
        scope.commit("enter-key", event);
      }
    },
    ref: [
      composePartRef(scope.parts.control),
      () => release,
      ref,
      (element: HTMLInputElement) => scope.attach(element),
    ],
  };
  return render ? render(bindings, scope.state) : <input {...bindings} />;
}
function stepPart(direction: 1 | -1, { render, ref, children, ...props }: NumberInputPartProps) {
  const scope = useNumber();
  const origin = createActivationOrigin();
  const part = direction > 0 ? scope.parts.increment : scope.parts.decrement;
  const bindings: Props = {
    ...props,
    type: "button",
    disabled: derived(() => scope.state.disabled.value || scope.state.readOnly.value),
    "aria-label": props["aria-label"] ?? (direction > 0 ? "Increase" : "Decrease"),
    onKeyDown(event: KeyboardEvent) {
      if (typeof props.onKeyDown === "function") props.onKeyDown(event);
      if (!event.defaultPrevented) origin.remember(event);
    },
    onClick(event: MouseEvent) {
      if (typeof props.onClick === "function") props.onClick(event);
      if (!event.defaultPrevented) scope.nudge(direction, origin.take(event));
    },
    ref: [composePartRef(part), ref],
    children: children ?? <Icon name={direction > 0 ? "plus" : "minus"} size={16} />,
  };
  return render ? render(bindings, scope.state) : <button {...bindings} />;
}
export function NumberInputIncrement(props: NumberInputPartProps) {
  return stepPart(1, props);
}
export function NumberInputDecrement(props: NumberInputPartProps) {
  return stepPart(-1, props);
}
export function NumberInputValue({ render, ref, children, ...props }: NumberInputPartProps) {
  const scope = useNumber();
  const bindings: Props = {
    ...props,
    ref: [composePartRef(scope.parts.value), ref],
    children:
      children ??
      derived(() => (scope.state.value.value === null ? "" : String(scope.state.value.value))),
  };
  return render ? render(bindings, scope.state) : <output {...bindings} />;
}
