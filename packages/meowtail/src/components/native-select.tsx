import {
  composePartRef,
  createContext,
  h,
  useContext,
  type Child,
  type Context,
  type Props,
} from "meowjsx";
import { derived, signal, unwrap, type MaybeSignal, type ReadableSignal } from "meowjsx/signal";
import { deferStaticAttribute } from "meowjsx/web";
import { bindAgentActions } from "../internal/agent-actions";
import {
  createChangeDetails,
  type ChangeDetails,
  type InputChangeReason,
} from "../shared/change-details";
import { activeElementInRoot } from "../shared/dom-root";

export type NativeSelectValue = string | null | readonly string[];
export type NativeSelectValueChangeReason = InputChangeReason;

export interface NativeSelectController {
  /** Reads the selected value. Multiple selections are in option order. */
  getValue(): NativeSelectValue;
  /** Requests a selection through the same cancelable path as a native edit. */
  setValue(
    value: NativeSelectValue,
    options?: { reason?: NativeSelectValueChangeReason; event?: Event },
  ): boolean;
  clear(): boolean;
  focus(): boolean;
}

const controllers = new WeakMap<NativeSelectController, NativeSelectController>();

export function createNativeSelectController(): NativeSelectController {
  const controller: NativeSelectController = {
    getValue: () => controllers.get(controller)?.getValue() ?? null,
    setValue: (value, options) => controllers.get(controller)?.setValue(value, options) ?? false,
    clear: () => controllers.get(controller)?.clear() ?? false,
    focus: () => controllers.get(controller)?.focus() ?? false,
  };
  return controller;
}

export interface NativeSelectState {
  /** The selected value on the native control. */
  readonly value: ReadableSignal<NativeSelectValue>;
  readonly disabled: ReadableSignal<boolean>;
}

interface NativeSelectBaseProps extends Props {
  /** Live. The name used by native form submission. */
  name?: MaybeSignal<string | undefined>;
  /** Fixed for the mount. Associates the select with a form by its ID. */
  form?: string;
  /** Live. Disables interaction and excludes the field from native submission. */
  disabled?: MaybeSignal<boolean>;
  /** Live. Requires a selection under native form validation. */
  required?: MaybeSignal<boolean>;
  /** Fixed for the mount. Sets how many rows the native control displays. */
  size?: number;
  /** Fixed for the mount. Binds imperative selection and focus. */
  controller?: NativeSelectController;
  /** Fixed for the mount. Forward the bindings to a native select. */
  render?: (props: Props, state: NativeSelectState) => Child;
  onChange?: never;
}

export type NativeSelectProps = NativeSelectBaseProps &
  (
    | {
        /** Fixed for the mount. Set to true to allow multiple selections. */
        multiple?: false;
        /** Live when passed a Signal. One value or null for single selection, an array for multiple. */
        value?: MaybeSignal<string | null>;
        /** Fixed for the mount. The initial and reset selection. */
        defaultValue?: string | null;
        /** Fixed for the mount. Receives a cancelable selection proposal. */
        onValueChange?: (
          value: string | null,
          details: ChangeDetails<NativeSelectValueChangeReason>,
        ) => void;
      }
    | {
        /** Fixed for the mount. Set to true to allow multiple selections. */
        multiple: true;
        /** Live when passed a Signal. Values follow native option order. */
        value?: MaybeSignal<readonly string[]>;
        /** Fixed for the mount. The initial and reset selection. */
        defaultValue?: readonly string[];
        /** Fixed for the mount. Receives a cancelable selection proposal. */
        onValueChange?: (
          value: readonly string[],
          details: ChangeDetails<NativeSelectValueChangeReason>,
        ) => void;
      }
  );

export interface NativeSelectOptionProps extends Props {
  /** Fixed for the mount. Use a unique form value within this select. */
  value: string;
  /** Live. Disables this option. */
  disabled?: MaybeSignal<boolean>;
  /** Fixed for the mount. Forward the bindings to a native option. */
  render?: (props: Props) => Child;
  selected?: never;
}

interface OptionScope {
  part: Context<typeof NativeSelect>["parts"]["option"];
  initiallySelected(value: string): boolean;
}

const optionScope = createContext<OptionScope | null>(null);

function valueList(value: NativeSelectValue): readonly string[] {
  return typeof value === "string" ? [value] : (value ?? []);
}

/**
 * A native form select. Compose NativeSelectOption inside it, optionally grouped by optgroup.
 * @keyboard ArrowDown, ArrowUp | Navigate options using the native select behavior of the browser and operating system.
 */
export function NativeSelect(
  {
    multiple,
    size,
    value,
    defaultValue,
    onValueChange,
    onChange: _onChange,
    disabled,
    required,
    controller,
    render,
    children,
    ref,
    ...props
  }: NativeSelectProps,
  context: Context<typeof NativeSelect>,
) {
  const controlled = value !== undefined;
  const nodeEnv = (globalThis as { process?: { env?: { NODE_ENV?: string } } }).process?.env
    ?.NODE_ENV;
  if (controlled && defaultValue !== undefined && nodeEnv !== "production")
    console.warn("NativeSelect received both value and defaultValue; value owns the state.");
  const initial = controlled ? unwrap(value) : defaultValue;
  const wantedInitially = new Set(initial === undefined ? [] : valueList(initial));
  let initialOptionFound = false;
  const local = signal(defaultValue);
  let last: NativeSelectValue = initial ?? (multiple ? [] : null);
  const current = signal(last);
  const state: NativeSelectState = {
    value: current,
    disabled: derived(() => Boolean(unwrap(disabled))),
  };
  const scope: OptionScope = {
    part: context.parts.option,
    initiallySelected(option) {
      const selected = wantedInitially.has(option);
      if (selected) initialOptionFound = true;
      return selected;
    },
  };
  let element: HTMLSelectElement | undefined;
  let placeholder: HTMLOptionElement | undefined;
  let keyboard: KeyboardEvent | undefined;

  const desired = () => (controlled ? unwrap(value) : local.value);
  const read = (control: HTMLSelectElement): NativeSelectValue => {
    if (multiple) return Array.from(control.selectedOptions, (option) => option.value);
    const option = control.options[control.selectedIndex];
    return option && option !== placeholder ? option.value : null;
  };
  const same = (left: NativeSelectValue, right: NativeSelectValue) =>
    multiple
      ? Array.isArray(left) &&
        Array.isArray(right) &&
        left.length === right.length &&
        left.every((item, index) => item === right[index])
      : left === right;

  const sync = (control: HTMLSelectElement, next = desired()) => {
    if (next !== undefined) {
      const options = Array.from(control.options);
      if (multiple) {
        const selection = new Set(valueList(next));
        for (const option of options) option.selected = selection.delete(option.value);
      } else {
        const index = options.findIndex(
          (option) => option !== placeholder && option.value === next,
        );
        control.selectedIndex = index < 0 && placeholder ? placeholder.index : index;
      }
    }
    const selected = read(control);
    if (!same(last, selected)) {
      last = selected;
      current.value = selected;
    }
  };

  const request = (
    next: unknown,
    reason: NativeSelectValueChangeReason,
    event?: Event,
    source?: "agent",
  ) => {
    const control = element;
    if (
      !control ||
      state.disabled.value ||
      control.matches(":disabled") ||
      (controlled && !onValueChange)
    )
      return false;
    const options = Array.from(control.options).filter((option) => option !== placeholder);
    let selected: NativeSelectValue;
    if (multiple) {
      if (!Array.isArray(next) || next.some((item) => typeof item !== "string")) return false;
      const requested = new Set(next);
      const previous = new Set(valueList(last));
      selected = options
        .filter(
          (option) =>
            (previous.has(option.value) || !option.matches(":disabled")) &&
            requested.delete(option.value),
        )
        .map((option) => option.value);
      if (requested.size) return false;
    } else {
      if (
        next !== null &&
        (typeof next !== "string" ||
          !options.some((option) => option.value === next && !option.matches(":disabled")))
      )
        return false;
      selected = next;
    }
    if (same(last, selected)) return false;
    const details = createChangeDetails(reason, event, source);
    // The request has already checked the value against the fixed selection mode.
    (onValueChange as ((value: NativeSelectValue, change: typeof details) => void) | undefined)?.(
      selected,
      details,
    );
    if (details.canceled) return false;
    if (!controlled) local.value = selected;
    if (element === control) sync(control);
    return true;
  };
  const mounted: NativeSelectController = {
    getValue: () => (element ? read(element) : last),
    setValue: (next, options) => request(next, options?.reason ?? "imperative", options?.event),
    clear: () => request(multiple ? [] : null, "imperative"),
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
      throw new Error("A controller can control one mounted NativeSelect");
    controllers.set(controller, mounted);
    context.onCleanup(() => controllers.delete(controller));
  }
  context.effect(() => {
    const next = desired();
    if (element) sync(element, next);
  });
  const ariaInvalid = deferStaticAttribute(
    derived(() => {
      const invalid = unwrap(props["aria-invalid"]);
      return typeof invalid === "boolean" ? String(invalid) : invalid;
    }),
  );
  const bindings: Props = {
    ...props,
    multiple,
    size,
    disabled: state.disabled,
    required,
    "aria-invalid": ariaInvalid,
    "data-disabled": state.disabled,
    "data-required": derived(() => unwrap(required) === true),
    "data-invalid": deferStaticAttribute(derived(() => ariaInvalid.value === "true")),
    onKeyDown(event: KeyboardEvent) {
      if (typeof props.onKeyDown === "function") props.onKeyDown(event);
      keyboard = event.defaultPrevented ? undefined : event;
    },
    onChange(event: Event) {
      const control = element;
      if (!control) return;
      const old = last;
      const original = keyboard && event.timeStamp - keyboard.timeStamp < 750 ? keyboard : event;
      keyboard = undefined;
      if (!event.defaultPrevented && request(read(control), "input-edit", original)) return;
      if (element === control) {
        const next = desired();
        sync(control, next === undefined ? old : next);
      }
    },
    ref: [
      composePartRef(context.parts.root),
      (control: HTMLSelectElement) => {
        element = control;
        const release = bindAgentActions(control, context.parts.root, {
          setValue: (next) => request(next, "imperative", undefined, "agent"),
          clear: () => request(multiple ? [] : null, "imperative", undefined, "agent"),
          focus: mounted.focus,
        });
        const Observer = control.ownerDocument.defaultView?.MutationObserver;
        const observer = Observer && new Observer(() => sync(control));
        observer?.observe(control, { childList: true, subtree: true });
        let form: HTMLFormElement | null = null;
        let resetTimer: ReturnType<typeof setTimeout> | undefined;
        const reset = (event: Event) => {
          clearTimeout(resetTimer);
          resetTimer = setTimeout(() => {
            if (element !== control || event.defaultPrevented) return;
            if (!controlled) local.value = defaultValue;
            sync(control);
          }, 0);
        };
        queueMicrotask(() => {
          if (element !== control) return;
          form = control.form;
          form?.addEventListener("reset", reset);
          sync(control);
        });
        return () => {
          observer?.disconnect();
          clearTimeout(resetTimer);
          form?.removeEventListener("reset", reset);
          release?.();
          if (element === control) element = undefined;
        };
      },
      ref,
    ],
    children: (
      <optionScope.Provider value={scope}>
        {!multiple && (size ?? 1) <= 1 && initial !== undefined ? (
          <option
            value=""
            hidden
            disabled
            selected={deferStaticAttribute(derived(() => !initialOptionFound))}
            ref={(option: HTMLOptionElement) => {
              placeholder = option;
            }}
          />
        ) : null}
        {children}
      </optionScope.Provider>
    ),
  };
  return render ? render(bindings, state) : <select {...bindings} />;
}
NativeSelect.meta = {
  name: "native-select",
  parts: ["root", "option"],
  agent: ["setValue", "clear", "focus"],
} as const;

/** A native option that participates in its select's initial and reset selection. */
export function NativeSelectOption({
  value,
  render,
  ref,
  selected: _selected,
  ...props
}: NativeSelectOptionProps) {
  const scope = useContext(optionScope);
  if (!scope) throw new Error("NativeSelectOption requires a NativeSelect");
  const bindings: Props = {
    ...props,
    value,
    selected: scope.initiallySelected(value),
    ref: [composePartRef(scope.part), ref],
  };
  return render ? render(bindings) : <option {...bindings} />;
}
