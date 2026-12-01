import { composePartRef, h, useContext, type Child, type Context, type Props } from "meowjsx";
import { deferStaticAttribute } from "meowjsx/web";
import { derived, type MaybeSignal } from "meowjsx/signal";
import { bindAgentActions } from "../internal/agent-actions";
import {
  createToggle,
  suppressToggleAgentContext,
  toggleContext,
  toggleInputBindings,
  useToggle,
  type ToggleChecked,
  type ToggleController,
  type ToggleScope,
  type ToggleState,
} from "../internal/toggle";
import type { ChangeDetails, ToggleChangeReason } from "../shared/change-details";

export type CheckboxChecked = ToggleChecked;
export type CheckboxCheckedChangeReason = ToggleChangeReason;
export type CheckboxState = ToggleState<CheckboxChecked>;
export type CheckboxController = ToggleController<CheckboxChecked>;
const controllers = new WeakMap<CheckboxController, CheckboxController>();
export function createCheckboxController(): CheckboxController {
  const controller: CheckboxController = {
    getChecked: () => controllers.get(controller)?.getChecked() ?? false,
    setChecked: (next, options) => controllers.get(controller)?.setChecked(next, options) ?? false,
    focus: () => controllers.get(controller)?.focus() ?? false,
  };
  return controller;
}
export interface CheckboxProps extends Props {
  checked?: MaybeSignal<CheckboxChecked>;
  defaultChecked?: CheckboxChecked;
  onCheckedChange?: (
    value: CheckboxChecked,
    details: ChangeDetails<CheckboxCheckedChangeReason>,
  ) => void;
  disabled?: MaybeSignal<boolean>;
  readOnly?: MaybeSignal<boolean>;
  required?: MaybeSignal<boolean>;
  id?: MaybeSignal<string | undefined>;
  name?: MaybeSignal<string | undefined>;
  form?: MaybeSignal<string | undefined>;
  value?: MaybeSignal<string | undefined>;
  controller?: CheckboxController;
  label?: never;
  labelHidden?: never;
  indeterminate?: never;
  onChange?: never;
  render?: (props: Props, state: CheckboxState) => Child;
}
export interface CheckboxPartProps extends Props {
  render?: (props: Props, state: CheckboxState) => Child;
}

/**
 * A native checkbox whose mixed state is part of its checked value.
 * @keyboard Space | Change the checked state of the focused checkbox when it is writable.
 */
export function Checkbox(
  {
    checked,
    defaultChecked,
    onCheckedChange,
    disabled,
    readOnly,
    required,
    id,
    name,
    form,
    value,
    controller,
    render,
    children,
    ref,
    className,
    ...props
  }: CheckboxProps,
  component: Context<typeof Checkbox>,
) {
  const scope = createToggle(
    "checkbox",
    {
      checked,
      defaultChecked,
      onCheckedChange,
      disabled,
      readOnly,
      required,
      id,
      name,
      form,
      value,
    },
    component,
    props,
    true,
    false,
  );
  const suppressed = useContext(suppressToggleAgentContext);
  if (controller) {
    if (controllers.has(controller))
      throw new Error("A Checkbox controller can control one mounted Checkbox");
    controllers.set(controller, {
      getChecked: () => scope.state.checked.value,
      setChecked: (next, options) =>
        scope.request(next, options?.reason ?? "imperative", options?.event),
      focus: scope.focus,
    });
    component.onCleanup(() => controllers.delete(controller));
  }
  const bindings: Props = {
    className,
    "data-checked": derived(() => scope.state.checked.value === true),
    "data-indeterminate": derived(() => scope.state.checked.value === "indeterminate"),
    "data-disabled": scope.state.disabled,
    "data-readonly": scope.state.readOnly,
    ref: [
      composePartRef(component.parts.root),
      ref,
      (element: HTMLElement) =>
        suppressed
          ? undefined
          : bindAgentActions(element, component.parts.root, {
              setChecked: (next) =>
                (typeof next === "boolean" || next === "indeterminate") &&
                scope.request(next, "imperative", undefined, "agent"),
              focus: scope.focus,
            }),
    ],
    children: (
      <toggleContext.Provider value={scope as unknown as ToggleScope<ToggleChecked>}>
        {children}
      </toggleContext.Provider>
    ),
  };
  return render ? render(bindings, scope.state) : <span {...bindings} />;
}
Checkbox.meta = {
  name: "checkbox",
  parts: ["root", "input", "label"],
  agent: ["setChecked", "focus"],
} as const;
export function CheckboxInput({ render, ref, ...props }: CheckboxPartProps) {
  const scope = useToggle("checkbox");
  const bindings = toggleInputBindings(scope, scope.parts.input!, props, ref, false);
  return render ? render(bindings, scope.state) : <input {...bindings} />;
}
export function CheckboxLabel({ render, ref, ...props }: CheckboxPartProps) {
  const scope = useToggle("checkbox");
  const bindings: Props = {
    ...props,
    htmlFor: deferStaticAttribute(scope.inputId),
    ref: [composePartRef(scope.parts.label!), ref],
  };
  return render ? render(bindings, scope.state) : <label {...bindings} />;
}
