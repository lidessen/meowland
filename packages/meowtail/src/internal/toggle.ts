import {
  composePartRef,
  createContext,
  useContext,
  type PartDescriptor,
  type Props,
} from "meowjsx";
import { deferStaticAttribute } from "meowjsx/web";
import { derived, signal, unwrap, type MaybeSignal, type ReadableSignal } from "meowjsx/signal";
import {
  createActivationOrigin,
  createChangeDetails,
  type ChangeDetails,
  type ToggleChangeReason,
} from "../shared/change-details";
import { activeElementInRoot } from "../shared/dom-root";
import { elementId } from "../shared/element-id";
import { fieldInvalidAttributes, registerFieldControlId } from "./field-control-context";
import { bindFormReset } from "./native-form";

export type ToggleChecked = boolean | "indeterminate";
export interface ToggleState<T extends ToggleChecked> {
  readonly checked: ReadableSignal<T>;
  readonly disabled: ReadableSignal<boolean>;
  readonly readOnly: ReadableSignal<boolean>;
}
export interface ToggleController<T extends ToggleChecked> {
  getChecked(): T;
  setChecked(value: T, options?: { reason?: ToggleChangeReason; event?: Event }): boolean;
  focus(): boolean;
}
interface ToggleOptions<T extends ToggleChecked> {
  checked?: MaybeSignal<T>;
  defaultChecked?: T;
  onCheckedChange?: (value: T, details: ChangeDetails<ToggleChangeReason>) => void;
  disabled?: MaybeSignal<boolean>;
  readOnly?: MaybeSignal<boolean>;
  required?: MaybeSignal<boolean>;
  id?: MaybeSignal<string | undefined>;
  name?: MaybeSignal<string | undefined>;
  form?: MaybeSignal<string | undefined>;
  value?: MaybeSignal<string | undefined>;
}
export interface ToggleScope<T extends ToggleChecked> {
  kind: "checkbox" | "switch";
  parts: Record<string, PartDescriptor>;
  state: ToggleState<T>;
  inputId: ReadableSignal<string>;
  inputIdInput: ReturnType<typeof signal<MaybeSignal<string | undefined>>>;
  input: HTMLInputElement | null;
  required: MaybeSignal<boolean>;
  rootProps: Props;
  name?: MaybeSignal<string | undefined>;
  form?: MaybeSignal<string | undefined>;
  value?: MaybeSignal<string | undefined>;
  mixed: boolean;
  request(next: T, reason: ToggleChangeReason, event?: Event, source?: "agent"): boolean;
  activateFromRoot(event: Event): boolean;
  takeRootActivation(): Event | undefined;
  attach(element: HTMLInputElement): () => void;
  focus(): boolean;
}
export const toggleContext = createContext<ToggleScope<ToggleChecked> | null>(null);
export const suppressToggleAgentContext = createContext(false);
export function useToggle(kind: "checkbox" | "switch") {
  const scope = useContext(toggleContext);
  if (!scope || scope.kind !== kind) throw new Error(`${kind} parts require their matching root`);
  return scope;
}

export function createToggle<T extends ToggleChecked>(
  name: "checkbox" | "switch",
  options: ToggleOptions<T>,
  component: { parts: Record<string, PartDescriptor>; onCleanup(callback: () => void): void },
  rootProps: Props,
  mixed: boolean,
  fallback: T,
): ToggleScope<T> {
  const {
    checked,
    defaultChecked,
    onCheckedChange,
    disabled = false,
    readOnly = false,
    required = false,
    id,
    name: formName,
    form,
    value,
  } = options;
  const environment = (globalThis as { process?: { env?: { NODE_ENV?: string } } }).process?.env
    ?.NODE_ENV;
  if (checked !== undefined && defaultChecked !== undefined && environment !== "production")
    console.warn(`${name} received both checked and defaultChecked; checked owns the state.`);
  const initial = defaultChecked ?? fallback;
  const nativeDefault = checked === undefined ? initial : unwrap(checked);
  const local = signal<T>(initial);
  const state: ToggleState<T> = {
    checked: derived(() => unwrap(checked === undefined ? local : checked)),
    disabled: derived(() => !!unwrap(disabled)),
    readOnly: derived(() => !!unwrap(readOnly)),
  };
  const generated = typeof id === "string" ? id : elementId(name);
  const inputIdInput = signal<MaybeSignal<string | undefined>>(id ?? generated);
  const inputId = derived(() => unwrap(inputIdInput.value) ?? generated);
  let input: HTMLInputElement | null = null;
  let alive = true;
  let revision = 0;
  let rootActivationEvent: Event | undefined;
  const sync = () => {
    if (input) {
      input.checked = state.checked.value === true;
      input.indeterminate = mixed && state.checked.value === "indeterminate";
    }
  };
  const unavailable = () =>
    state.disabled.value || state.readOnly.value || !!input?.matches(":disabled");
  const request = (next: T, reason: ToggleChangeReason, event?: Event, source?: "agent") => {
    if (typeof next !== "boolean" && (!mixed || next !== "indeterminate")) return false;
    if (
      unavailable() ||
      next === state.checked.value ||
      (checked !== undefined && !onCheckedChange)
    )
      return false;
    const details = createChangeDetails(reason, event, source);
    onCheckedChange?.(next, details);
    if (details.canceled) return false;
    if (checked === undefined) {
      revision++;
      local.value = next;
    }
    return true;
  };
  const off = state.checked.subscribe(sync);
  component.onCleanup(() => {
    alive = false;
    off();
  });
  const scope: ToggleScope<T> = {
    kind: name,
    parts: component.parts,
    state,
    inputId,
    inputIdInput,
    get input() {
      return input;
    },
    set input(value) {
      input = value;
    },
    required,
    rootProps,
    name: formName,
    form,
    value,
    mixed,
    request,
    activateFromRoot(event) {
      if (!input || unavailable()) return false;
      const enclosingLabel = (event.currentTarget as Element | null)?.closest?.(
        "label",
      ) as HTMLLabelElement | null;
      if (
        enclosingLabel &&
        (enclosingLabel.control === input ||
          (enclosingLabel.control === undefined &&
            (!enclosingLabel.htmlFor || enclosingLabel.htmlFor === input.id)))
      ) {
        return false;
      }
      rootActivationEvent = event;
      try {
        input.click();
      } finally {
        rootActivationEvent = undefined;
      }
      return true;
    },
    takeRootActivation() {
      const event = rootActivationEvent;
      rootActivationEvent = undefined;
      return event;
    },
    attach(element) {
      input = element;
      element.defaultChecked = nativeDefault === true;
      sync();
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
              console.warn(`${name} has no accessible name; add a Label part or an aria label.`);
          }),
        );
      const releaseReset = bindFormReset(
        element,
        () => revision,
        (superseded) => {
          if (!alive) return;
          if (checked === undefined && !superseded) local.value = initial;
          sync();
        },
        { defer: "task" },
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
  return scope;
}

export function toggleInputBindings(
  scope: ToggleScope<ToggleChecked>,
  part: PartDescriptor,
  props: Props,
  ref: Props["ref"],
  switchRole: boolean,
) {
  if (props.id !== undefined)
    scope.inputIdInput.value = props.id as MaybeSignal<string | undefined>;
  const releaseFieldId = registerFieldControlId(scope.inputId);
  const origin = createActivationOrigin();
  let activation: Event | undefined;
  const invalid = fieldInvalidAttributes(props["aria-invalid"] ?? scope.rootProps["aria-invalid"]);
  const bindings: Props = {
    ...scope.rootProps,
    ...props,
    id: deferStaticAttribute(scope.inputId),
    type: "checkbox",
    role: switchRole ? "switch" : undefined,
    name: scope.name,
    form: scope.form,
    value: scope.value,
    checked: scope.state.checked.value === true,
    disabled: scope.state.disabled,
    required: scope.required,
    readOnly: scope.state.readOnly,
    "aria-readonly": derived(() => (scope.state.readOnly.value ? "true" : undefined)),
    "aria-checked": derived(() => {
      if (switchRole) return scope.state.checked.value === true ? "true" : "false";
      return scope.mixed && scope.state.checked.value === "indeterminate" ? "mixed" : undefined;
    }),
    "data-checked": derived(() => scope.state.checked.value === true),
    "data-indeterminate": derived(() => scope.state.checked.value === "indeterminate"),
    "data-disabled": scope.state.disabled,
    "data-readonly": scope.state.readOnly,
    "data-required": derived(() => !!unwrap(scope.required)),
    "aria-invalid": invalid.aria,
    "data-invalid": invalid.data,
    onKeyDown(event: KeyboardEvent) {
      const handler = props.onKeyDown ?? scope.rootProps.onKeyDown;
      if (typeof handler === "function") handler(event);
      if (!event.defaultPrevented) origin.remember(event);
    },
    onClick(event: MouseEvent) {
      const handler = props.onClick ?? scope.rootProps.onClick;
      if (typeof handler === "function") handler(event);
      if (
        scope.state.readOnly.value ||
        scope.state.disabled.value ||
        scope.input?.matches(":disabled")
      )
        event.preventDefault();
      const raw = scope.takeRootActivation() ?? event;
      activation = event.defaultPrevented ? undefined : origin.take(raw as MouseEvent);
    },
    onChange(event: Event) {
      if (typeof props.onChange === "function") props.onChange(event);
      const control = event.currentTarget as HTMLInputElement;
      if (!event.defaultPrevented)
        scope.request(control.checked, "input-press", activation ?? event);
      activation = undefined;
      control.checked = scope.state.checked.value === true;
      control.indeterminate = scope.mixed && scope.state.checked.value === "indeterminate";
    },
    ref: [
      composePartRef(part),
      () => releaseFieldId,
      ref,
      (element: HTMLInputElement) => scope.attach(element),
    ],
  };
  return bindings;
}
