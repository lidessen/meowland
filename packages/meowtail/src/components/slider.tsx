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
import {
  derived,
  isSignal,
  signal,
  unwrap,
  type MaybeSignal,
  type ReadableSignal,
} from "meowjsx/signal";
import { bindAgentActions } from "../internal/agent-actions";
import { fieldInvalidAttributes, registerFieldControlId } from "../internal/field-control-context";
import { bindFormReset } from "../internal/native-form";
import { normalizeNumeric } from "../internal/numeric";
import { activeElementInRoot } from "../shared/dom-root";
import {
  createChangeDetails,
  type ChangeDetails,
  type NumericChangeReason,
  type NumericCommitReason,
} from "../shared/change-details";
import { elementId } from "../shared/element-id";

export type SliderValueChangeReason = NumericChangeReason;
export type SliderValueCommitReason = NumericCommitReason;
export interface SliderState {
  readonly value: ReadableSignal<number>;
  readonly disabled: ReadableSignal<boolean>;
  readonly readOnly: ReadableSignal<boolean>;
}
export interface SliderController {
  getValue(): number;
  setValue(value: number, options?: { reason?: SliderValueChangeReason; event?: Event }): boolean;
  focus(): boolean;
}
const controllers = new WeakMap<SliderController, SliderController>();
export function createSliderController(): SliderController {
  const controller: SliderController = {
    getValue: () => controllers.get(controller)?.getValue() ?? 0,
    setValue: (next, options) => controllers.get(controller)?.setValue(next, options) ?? false,
    focus: () => controllers.get(controller)?.focus() ?? false,
  };
  return controller;
}
export interface SliderProps extends Props {
  value?: MaybeSignal<number>;
  defaultValue?: number;
  min?: MaybeSignal<number>;
  max?: MaybeSignal<number>;
  step?: MaybeSignal<number | "any">;
  disabled?: MaybeSignal<boolean>;
  readOnly?: MaybeSignal<boolean>;
  required?: MaybeSignal<boolean>;
  id?: MaybeSignal<string | undefined>;
  name?: MaybeSignal<string | undefined>;
  form?: MaybeSignal<string | undefined>;
  onValueChange?: (value: number, details: ChangeDetails<SliderValueChangeReason>) => void;
  onValueCommit?: (value: number, details: ChangeDetails<SliderValueCommitReason>) => void;
  controller?: SliderController;
  label?: never;
  onInput?: never;
  render?: (props: Props, state: SliderState) => Child;
}
export interface SliderPartProps extends Props {
  render?: (props: Props, state: SliderState) => Child;
}
interface Scope {
  parts: Context<typeof Slider>["parts"];
  state: SliderState;
  controlId: ReadableSignal<string>;
  controlIdInput: ReturnType<typeof signal<MaybeSignal<string | undefined>>>;
  min: MaybeSignal<number>;
  max: MaybeSignal<number>;
  step: MaybeSignal<number | "any">;
  required: MaybeSignal<boolean>;
  name: MaybeSignal<string | undefined>;
  form: MaybeSignal<string | undefined>;
  rootProps: Props;
  input: HTMLInputElement | null;
  request(value: number, reason: SliderValueChangeReason, event?: Event, source?: "agent"): boolean;
  commit(value: number, event?: Event): void;
  attach(element: HTMLInputElement): () => void;
  focus(): boolean;
}
const sliderContext = createContext<Scope | null>(null);
function useSlider() {
  const scope = useContext(sliderContext);
  if (!scope) throw new Error("Slider parts require a Slider");
  return scope;
}
const environment = (globalThis as { process?: { env?: { NODE_ENV?: string } } }).process?.env
  ?.NODE_ENV;
/**
 * A native range whose effective value follows its live constraints.
 * @keyboard ArrowUp, ArrowDown | Increase or decrease the writable range through its native control.
 * @keyboard ArrowRight, ArrowLeft | Step through the writable range. In RTL, Left increases the value and Right decreases it.
 * @keyboard Home, End, PageUp, PageDown | Adjust the writable range with the browser's native range keys.
 */
export function Slider(
  {
    value,
    defaultValue,
    min = 0,
    max = 100,
    step = 1,
    disabled = false,
    readOnly = false,
    required = false,
    id,
    name,
    form,
    onValueChange,
    onValueCommit,
    controller,
    render,
    children,
    ref,
    className,
    ...props
  }: SliderProps,
  component: Context<typeof Slider>,
) {
  if (value !== undefined && defaultValue !== undefined && environment !== "production")
    console.warn("Slider received both value and defaultValue; value owns the state.");
  const normalize = (next: number) => {
    const rawMin = unwrap(min),
      rawMax = unwrap(max);
    const low = Number.isFinite(rawMin) ? rawMin : 0;
    const high = Number.isFinite(rawMax) ? rawMax : 100;
    return normalizeNumeric(next, low, high, unwrap(step), low);
  };
  const initial = normalize(defaultValue ?? unwrap(min));
  const local = signal(initial);
  const state: SliderState = {
    value: derived(() => normalize(value === undefined ? local.value : unwrap(value))),
    disabled: derived(() => !!unwrap(disabled)),
    readOnly: derived(() => !!unwrap(readOnly)),
  };
  const base = typeof id === "string" ? id : elementId("slider");
  const controlIdInput = signal<MaybeSignal<string | undefined>>(id ?? base);
  const controlId = derived(() => unwrap(controlIdInput.value) ?? base);
  let input: HTMLInputElement | null = null;
  let alive = true;
  let revision = 0;
  const unavailable = () =>
    state.disabled.value || state.readOnly.value || !!input?.matches(":disabled");
  const request = (
    next: number,
    reason: SliderValueChangeReason,
    event?: Event,
    source?: "agent",
  ) => {
    if (unavailable() || !Number.isFinite(next) || (value !== undefined && !onValueChange))
      return false;
    const normalized = normalize(next);
    if (Object.is(normalized, state.value.value)) return false;
    const details = createChangeDetails(reason, event, source);
    onValueChange?.(normalized, details);
    if (details.canceled) return false;
    revision++;
    if (value === undefined) local.value = normalized;
    return true;
  };
  const commit = (next: number, event?: Event) => {
    if (!unavailable() && Object.is(state.value.value, next))
      onValueCommit?.(next, createChangeDetails("control-commit", event));
  };
  const reconcile = () => {
    if (value === undefined) local.value = normalize(local.value);
  };
  const subscriptions = [min, max, step].map((item) =>
    isSignal(item) ? item.subscribe(reconcile) : () => {},
  );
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
    request,
    commit,
    attach(element) {
      input = element;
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
              console.warn("Slider has no accessible name; add a FieldLabel or an aria label.");
          }),
        );
      element.defaultValue = String(initial);
      const releaseReset = bindFormReset(
        element,
        () => revision,
        (superseded) => {
          if (!alive || superseded) return;
          if (value === undefined) local.value = normalize(initial);
          element.value = String(state.value.value);
        },
      );
      return () => {
        releaseReset();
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
      throw new Error("A Slider controller can control one mounted Slider");
    controllers.set(controller, {
      getValue: () => state.value.value,
      setValue: (next, options) => request(next, options?.reason ?? "imperative", options?.event),
      focus: scope.focus,
    });
    component.onCleanup(() => controllers.delete(controller));
  }
  component.onCleanup(() => {
    alive = false;
    subscriptions.forEach((off) => off());
  });
  const fill = derived(() => {
    const rawLow = unwrap(min),
      rawHigh = unwrap(max);
    const low = Number.isFinite(rawLow) ? rawLow : 0;
    const high = Number.isFinite(rawHigh) ? rawHigh : 100;
    return `${high <= low ? 0 : Math.min(100, Math.max(0, ((state.value.value - low) / (high - low)) * 100))}%`;
  });
  const bindings: Props = {
    className,
    dir: props.dir,
    style: { "--slider-fill": fill },
    "data-disabled": state.disabled,
    "data-readonly": state.readOnly,
    ref: [
      composePartRef(component.parts.root),
      ref,
      (element: HTMLElement) =>
        bindAgentActions(element, component.parts.root, {
          setValue: (next) =>
            typeof next === "number" && request(next, "imperative", undefined, "agent"),
          focus: scope.focus,
        }),
    ],
    children: <sliderContext.Provider value={scope}>{children}</sliderContext.Provider>,
  };
  return render ? render(bindings, state) : <div {...bindings} />;
}
Slider.meta = {
  name: "slider",
  parts: ["root", "control", "track", "thumb", "value"],
  agent: ["setValue", "focus"],
} as const;
export function SliderControl({ render, ref, ...props }: SliderPartProps) {
  const scope = useSlider();
  if (props.id !== undefined)
    scope.controlIdInput.value = props.id as MaybeSignal<string | undefined>;
  const release = registerFieldControlId(scope.controlId);
  let origin: Event | undefined;
  let accepted: number | undefined;
  const invalid = fieldInvalidAttributes(props["aria-invalid"] ?? scope.rootProps["aria-invalid"]);
  const bindings: Props = {
    ...scope.rootProps,
    ...props,
    id: deferStaticAttribute(scope.controlId),
    type: "range",
    name: scope.name,
    form: scope.form,
    min: scope.min,
    max: scope.max,
    step: scope.step,
    disabled: scope.state.disabled,
    required: scope.required,
    value: derived(() => String(scope.state.value.value)),
    "aria-readonly": derived(() => (scope.state.readOnly.value ? "true" : undefined)),
    "data-disabled": scope.state.disabled,
    "data-readonly": scope.state.readOnly,
    "data-required": derived(() => !!unwrap(scope.required)),
    "aria-invalid": invalid.aria,
    "data-invalid": invalid.data,
    onPointerDown(event: PointerEvent) {
      const handler = props.onPointerDown ?? scope.rootProps.onPointerDown;
      if (typeof handler === "function") handler(event);
      if (scope.state.readOnly.value) {
        (event.currentTarget as HTMLInputElement).focus();
        event.preventDefault();
        return;
      }
      if (!event.defaultPrevented) origin = event;
    },
    onPointerUp(event: PointerEvent) {
      const handler = props.onPointerUp ?? scope.rootProps.onPointerUp;
      if (typeof handler === "function") handler(event);
      if (!event.defaultPrevented && accepted !== undefined)
        scope.commit(accepted, origin ?? event);
      accepted = undefined;
      origin = undefined;
    },
    onPointerCancel(event: PointerEvent) {
      const handler = props.onPointerCancel ?? scope.rootProps.onPointerCancel;
      if (typeof handler === "function") handler(event);
      accepted = undefined;
      origin = undefined;
    },
    onKeyDown(event: KeyboardEvent) {
      const handler = props.onKeyDown ?? scope.rootProps.onKeyDown;
      if (typeof handler === "function") handler(event);
      if (event.defaultPrevented) return;
      if (
        scope.state.readOnly.value &&
        [
          "ArrowLeft",
          "ArrowRight",
          "ArrowUp",
          "ArrowDown",
          "Home",
          "End",
          "PageUp",
          "PageDown",
        ].includes(event.key)
      ) {
        event.preventDefault();
        return;
      }
      const input = event.currentTarget as HTMLInputElement;
      if (
        (event.key === "ArrowLeft" || event.key === "ArrowRight") &&
        input.ownerDocument.defaultView?.getComputedStyle(input).direction === "rtl"
      ) {
        event.preventDefault();
        const configuredStep = unwrap(scope.step);
        const step =
          configuredStep === "any"
            ? (unwrap(scope.max) - unwrap(scope.min)) / 100
            : Number.isFinite(configuredStep) && configuredStep > 0
              ? configuredStep
              : 1;
        const before = scope.state.value.value;
        const next = before + (event.key === "ArrowLeft" ? step : -step);
        if (scope.request(next, "arrow-key", event) && !Object.is(scope.state.value.value, before))
          scope.commit(scope.state.value.value, event);
        input.value = String(scope.state.value.value);
        accepted = undefined;
        origin = undefined;
        return;
      }
      origin = event;
    },
    onInput(event: Event) {
      const handler = props.onInput ?? scope.rootProps.onInput;
      if (typeof handler === "function") handler(event);
      const input = event.currentTarget as HTMLInputElement;
      const next = input.valueAsNumber;
      if (event.defaultPrevented) accepted = undefined;
      else if (next !== scope.state.value.value) {
        if (scope.request(next, "input-edit", origin ?? event)) accepted = next;
        else accepted = undefined;
      } else if (accepted !== next) accepted = undefined;
      if (input.value !== String(scope.state.value.value))
        input.value = String(scope.state.value.value);
    },
    onChange(event: Event) {
      const handler = props.onChange ?? scope.rootProps.onChange;
      if (typeof handler === "function") handler(event);
      if (!event.defaultPrevented && accepted !== undefined)
        scope.commit(accepted, origin ?? event);
      accepted = undefined;
      origin = undefined;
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
export function SliderTrack({ render, ref, ...props }: SliderPartProps) {
  const scope = useSlider();
  const bindings: Props = {
    ...props,
    "aria-hidden": "true",
    ref: [composePartRef(scope.parts.track), ref],
  };
  return render ? render(bindings, scope.state) : <span {...bindings} />;
}
export function SliderThumb({ render, ref, ...props }: SliderPartProps) {
  const scope = useSlider();
  const bindings: Props = {
    ...props,
    "aria-hidden": "true",
    ref: [composePartRef(scope.parts.thumb), ref],
  };
  return render ? render(bindings, scope.state) : <span {...bindings} />;
}
export function SliderValue({ render, ref, children, ...props }: SliderPartProps) {
  const scope = useSlider();
  const bindings: Props = {
    ...props,
    htmlFor: deferStaticAttribute(scope.controlId),
    "aria-hidden": props["aria-hidden"] ?? "true",
    ref: [composePartRef(scope.parts.value), ref],
    children: children ?? derived(() => String(scope.state.value.value)),
  };
  return render ? render(bindings, scope.state) : <output {...bindings} />;
}
