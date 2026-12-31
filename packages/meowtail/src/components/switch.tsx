import { composePartRef, h, useContext, type Child, type Context, type Props } from "meowjsx";
import { deferStaticAttribute } from "meowjsx/web";
import { derived, type MaybeSignal } from "meowjsx/signal";
import { defineController } from "../internal/controller";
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
import { attachPartAttributes } from "../internal/part-attributes";

export type SwitchCheckedChangeReason = ToggleChangeReason;
export type SwitchState = ToggleState<boolean>;
export type SwitchController = ToggleController<boolean>;
const switchController = defineController<SwitchController>("Switch", {
  getChecked: false,
  setChecked: false,
  focus: false,
});

export function createSwitchController(): SwitchController {
  return switchController.create();
}
export interface SwitchProps extends Props {
  checked?: MaybeSignal<boolean>;
  defaultChecked?: boolean;
  onCheckedChange?: (value: boolean, details: ChangeDetails<SwitchCheckedChangeReason>) => void;
  disabled?: MaybeSignal<boolean>;
  readOnly?: MaybeSignal<boolean>;
  required?: MaybeSignal<boolean>;
  id?: MaybeSignal<string | undefined>;
  name?: MaybeSignal<string | undefined>;
  form?: MaybeSignal<string | undefined>;
  value?: MaybeSignal<string | undefined>;
  controller?: SwitchController;
  label?: never;
  labelHidden?: never;
  indeterminate?: never;
  onChange?: never;
  render?: (props: Props, state: SwitchState) => Child;
}
export interface SwitchPartProps extends Props {
  render?: (props: Props, state: SwitchState) => Child;
}
/**
 * A binary native checkbox with switch semantics.
 * @keyboard Space | Change the focused switch between on and off when it is writable.
 */
export function Switch(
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
  }: SwitchProps,
  component: Context<typeof Switch>,
) {
  const scope = createToggle(
    "switch",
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
    false,
    false,
  );
  const suppressed = useContext(suppressToggleAgentContext);
  component.onCleanup(
    switchController.bind(controller, {
      getChecked: () => scope.state.checked.value,
      setChecked: (next, options) =>
        scope.request(next, options?.reason ?? "imperative", options?.event),
      focus: scope.focus,
    }),
  );
  const bindings: Props = {
    className,
    "data-checked": scope.state.checked,
    "data-disabled": scope.state.disabled,
    "data-readonly": scope.state.readOnly,
    onClick(event: MouseEvent) {
      if (event.target !== event.currentTarget || event.defaultPrevented) return;
      scope.activateFromRoot(event);
    },
    ref: [
      composePartRef(component.parts.root),
      ref,
      (element: HTMLElement) =>
        suppressed
          ? undefined
          : bindAgentActions(element, component.parts.root, {
              setChecked: (next) =>
                typeof next === "boolean" && scope.request(next, "imperative", undefined, "agent"),
              focus: scope.focus,
            }),
    ],
    children: (
      <toggleContext.Provider value={scope as unknown as ToggleScope<ToggleChecked>}>
        {children}
      </toggleContext.Provider>
    ),
  };
  attachPartAttributes(bindings);
  return render ? render(bindings, scope.state) : <span {...bindings} />;
}
Switch.meta = {
  name: "switch",
  parts: ["root", "input", "track", "thumb", "label"],
  agent: ["setChecked", "focus"],
} as const;
export function SwitchInput({ render, ref, ...props }: SwitchPartProps) {
  const scope = useToggle("switch");
  const bindings = toggleInputBindings(scope, scope.parts.input!, props, ref, true);
  attachPartAttributes(bindings);
  return render ? render(bindings, scope.state as SwitchState) : <input {...bindings} />;
}
export function SwitchLabel({ render, ref, ...props }: SwitchPartProps) {
  const scope = useToggle("switch");
  const bindings: Props = {
    ...props,
    htmlFor: deferStaticAttribute(scope.inputId),
    ref: [composePartRef(scope.parts.label!), ref],
  };
  attachPartAttributes(bindings);
  return render ? render(bindings, scope.state as SwitchState) : <label {...bindings} />;
}
export function SwitchTrack({ render, ref, ...props }: SwitchPartProps) {
  const scope = useToggle("switch");
  const bindings: Props = {
    ...props,
    "aria-hidden": "true",
    "data-checked": derived(() => scope.state.checked.value === true),
    ref: [composePartRef(scope.parts.track!), ref],
  };
  attachPartAttributes(bindings);
  return render ? render(bindings, scope.state as SwitchState) : <span {...bindings} />;
}
export function SwitchThumb({ render, ref, ...props }: SwitchPartProps) {
  const scope = useToggle("switch");
  const bindings: Props = {
    ...props,
    "aria-hidden": "true",
    ref: [composePartRef(scope.parts.thumb!), ref],
  };
  attachPartAttributes(bindings);
  return render ? render(bindings, scope.state as SwitchState) : <span {...bindings} />;
}
