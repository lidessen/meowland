import { h, type Child, type Context, type Props } from "meowjsx";
import type { MaybeSignal, ReadableSignal } from "meowjsx/signal";
import {
  createTextControl,
  createTextController,
  normalizeSingleLineText,
} from "../internal/text-control";
import { type ChangeDetails, type InputChangeReason } from "../shared/change-details";

export type InputValueChangeReason = InputChangeReason;
export const inputTypes = ["text", "search", "tel", "url", "email", "password"] as const;
export type InputType = (typeof inputTypes)[number];

export interface InputController {
  /** Reads the same value as the native control, or an empty string while detached. */
  getValue(): string;
  /** Requests a normalized value through the same cancelable path as a native edit. */
  setValue(value: string, options?: { reason?: InputValueChangeReason; event?: Event }): boolean;
  clear(): boolean;
  focus(): boolean;
}

export function createInputController(): InputController {
  return createTextController();
}

export interface InputState {
  /** The normalized value bound to the native input. */
  readonly value: ReadableSignal<string>;
  /** The bound control carries `data-disabled` when this prop is true. */
  readonly disabled: ReadableSignal<boolean>;
  /** The bound control carries `data-readonly` while true. */
  readonly readOnly: ReadableSignal<boolean>;
}

export interface InputProps extends Props {
  /** Fixed for the mount. Choose a single-line text type. */
  type?: InputType;
  /** Fixed for the mount. Set for an email input that accepts a comma-separated list. */
  multiple?: boolean;
  /** Live. The field name used in native form data. */
  name?: MaybeSignal<string | undefined>;
  /** Fixed for the mount. Associates the field with a form by its ID. */
  form?: string;
  /** Live. Empty content fails native validation when required. */
  required?: MaybeSignal<boolean>;
  /** Live hint for an empty field. Provide an accessible name separately. */
  placeholder?: MaybeSignal<string | undefined>;
  /** Live when passed a Signal. The caller owns the supplied value. */
  value?: MaybeSignal<string | undefined>;
  /** Fixed for the mount. Sets the initial and reset value of an uncontrolled input. */
  defaultValue?: string;
  /** Live. Disables editing and focus. */
  disabled?: MaybeSignal<boolean>;
  /** Live. Prevents editing while allowing keyboard focus and selection. */
  readOnly?: MaybeSignal<boolean>;
  /** Fixed for the mount. Receives the normalized proposal and cancelable change details. */
  onValueChange?: (value: string, details: ChangeDetails<InputValueChangeReason>) => void;
  /** Fixed for the mount. Binds imperative value and focus operations. */
  controller?: InputController;
  /** Fixed for the mount. Forward the bindings to an input of the supplied type. */
  render?: (props: Props, state: InputState) => Child;
}

const trimAscii = (value: string) => value.replace(/^[ \t\f]+|[ \t\f]+$/g, "");

function normalizeInput(value: string, type: InputType, multiple: boolean): string {
  const text = normalizeSingleLineText(value);
  if (type === "email" && multiple) return text.split(",").map(trimAscii).join(",");
  return type === "email" || type === "url" ? trimAscii(text) : text;
}

/**
 * A native single-line input with a cancelable value change path.
 * @keyboard Typing, Backspace, Delete | Edit the native field when it is writable.
 * @keyboard ArrowLeft, ArrowRight, Home, End | Move the caret using the browser's text editing behavior.
 */
export function Input(
  { type = "text", multiple = false, render, ...props }: InputProps,
  context: Context<typeof Input>,
) {
  if (!inputTypes.includes(type)) throw new Error(`Unsupported Input type: ${type}`);
  if (typeof multiple !== "boolean" || (multiple && type !== "email"))
    throw new Error("Input multiple requires an email field and a fixed boolean");
  const { bindings, state } = createTextControl(
    { ...props, type, multiple },
    context,
    "Input",
    (value) => normalizeInput(value, type, multiple),
  );
  return render ? render(bindings, state) : <input {...bindings} />;
}
Input.meta = { name: "input", parts: ["root"], agent: ["setValue", "clear", "focus"] } as const;
