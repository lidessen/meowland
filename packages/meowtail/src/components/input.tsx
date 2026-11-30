import { h, type Child, type Context, type Props } from "meowjsx";
import { type MaybeSignal, type ReadableSignal } from "meowjsx/signal";
import { createTextControl, createTextController } from "../internal/text-control";
import { type ChangeDetails, type InputChangeReason } from "../shared/change-details";

export type InputValueChangeReason = InputChangeReason;

export interface InputController {
  getValue(): string;
  setValue(value: string, options?: { reason?: InputValueChangeReason; event?: Event }): boolean;
  clear(): boolean;
  focus(): boolean;
}

export function createInputController(): InputController {
  return createTextController();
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
export function Input({ render, ...props }: InputProps, context: Context<typeof Input>) {
  const { bindings, state } = createTextControl(props, context, "Input");
  return render ? render(bindings, state) : <input {...bindings} />;
}
Input.meta = { name: "input", parts: ["root"], agent: ["setValue", "clear", "focus"] } as const;
