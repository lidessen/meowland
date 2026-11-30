import { h, type Child, type Context, type Props } from "meowjsx";
import { derived, unwrap, type MaybeSignal } from "meowjsx/signal";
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
  /** Legacy static initial text; use defaultValue for new code. */
  children?: string;
  value?: MaybeSignal<string | undefined>;
  defaultValue?: string;
  disabled?: MaybeSignal<boolean>;
  readOnly?: MaybeSignal<boolean>;
  readonly?: MaybeSignal<boolean>;
  placeholder?: MaybeSignal<string | undefined>;
  onValueChange?: (value: string, details: ChangeDetails<TextareaValueChangeReason>) => void;
  controller?: TextareaController;
  render?: (props: Props, state: TextareaState) => Child;
}

/** A native multiline text input with a cancelable value change path. */
export function Textarea(
  { children, defaultValue, value, render, readOnly, readonly, ...props }: TextareaProps,
  context: Context<typeof Textarea>,
) {
  const normalize = (text: string) => text.replace(/\r\n?/g, "\n");
  const initial = normalize(defaultValue ?? (typeof children === "string" ? children : ""));
  const liveValue = value === undefined ? undefined : derived(() => normalize(unwrap(value) ?? ""));
  const { bindings, state } = createTextControl(
    {
      ...props,
      value: liveValue,
      readOnly: readOnly ?? readonly,
      defaultValue: value === undefined ? initial : defaultValue,
    },
    context,
    "Textarea",
    normalize,
  );
  const { type: _type, ...textareaBindings } = bindings;
  // HTML uses textarea content, not its value attribute, as the static initial value.
  const staticValue = value === undefined ? initial : normalize(unwrap(value) ?? "");
  // An HTML parser drops one leading line feed immediately after <textarea>.
  textareaBindings.children = staticValue.startsWith("\n") ? `\n${staticValue}` : staticValue;
  return render ? render(textareaBindings, state) : <textarea {...textareaBindings} />;
}
Textarea.meta = {
  name: "textarea",
  parts: ["root"],
  agent: ["setValue", "clear", "focus"],
} as const;
