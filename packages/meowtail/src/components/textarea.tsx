import { h, type Child, type Context, type Props } from "meowjsx";
import type { MaybeSignal } from "meowjsx/signal";
import { createTextControl, createTextController } from "../internal/text-control";
import type { ChangeDetails } from "../shared/change-details";
import type { InputController, InputState, InputValueChangeReason } from "./input";

export type TextareaValueChangeReason = InputValueChangeReason;
export type TextareaController = InputController;
export type TextareaState = InputState;

export function createTextareaController(): TextareaController {
  return createTextController();
}

export interface TextareaProps extends Props {
  children?: never;
  readonly?: never;
  /** Live. The field name used in native form data. */
  name?: MaybeSignal<string | undefined>;
  /** Fixed for the mount. Associates the field with a form by its ID. */
  form?: string;
  /** Live. The number of visible text lines. */
  rows?: MaybeSignal<number | undefined>;
  /** Live. Empty content fails native validation when required. */
  required?: MaybeSignal<boolean>;
  /** Live when passed a Signal. The caller owns the supplied value. */
  value?: MaybeSignal<string | undefined>;
  /** Fixed for the mount. Sets the initial text and reset value. */
  defaultValue?: string;
  /** Live. Disables editing and focus. */
  disabled?: MaybeSignal<boolean>;
  /** Live. Prevents editing while allowing keyboard focus and selection. */
  readOnly?: MaybeSignal<boolean>;
  /** Live hint for an empty field. Provide an accessible name separately. */
  placeholder?: MaybeSignal<string | undefined>;
  /** Fixed for the mount. Receives the normalized proposal and cancelable change details. */
  onValueChange?: (value: string, details: ChangeDetails<TextareaValueChangeReason>) => void;
  /** Fixed for the mount. Binds imperative value and focus operations. */
  controller?: TextareaController;
  /** Fixed for the mount. Forward the bindings to a native textarea. */
  render?: (props: Props, state: TextareaState) => Child;
}

/**
 * A native multiline text input with a cancelable value change path.
 * @keyboardFrom Input
 * @keyboard Enter | Insert a line break in the writable text area.
 * @keyboard ArrowDown, ArrowUp | Move the caret between lines.
 */
export function Textarea(
  {
    children: _children,
    readonly: _readonly,
    value,
    defaultValue,
    render,
    ...props
  }: TextareaProps,
  context: Context<typeof Textarea>,
) {
  const normalize = (text: string) => text.replace(/\r\n?/g, "\n");
  const { bindings, state } = createTextControl(
    { ...props, value, defaultValue },
    context,
    "Textarea",
    normalize,
  );
  const { type: _type, ...textareaBindings } = bindings;
  // HTML uses textarea content, not its value attribute, as the static initial value.
  const staticValue = state.value.value;
  // An HTML parser drops one leading line feed immediately after <textarea>.
  textareaBindings.children = staticValue.startsWith("\n") ? `\n${staticValue}` : staticValue;
  return render ? render(textareaBindings, state) : <textarea {...textareaBindings} />;
}
Textarea.meta = {
  name: "textarea",
  parts: ["root"],
  agent: ["setValue", "clear", "focus"],
} as const;
