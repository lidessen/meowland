import { h, type Child, type Context, type Props } from "meowjsx";
import type { MaybeSignal } from "meowjsx/signal";
import { SearchIcon } from "../internal/chrome-icons";
import {
  createTextControl,
  createTextController,
  normalizeSingleLineText,
} from "../internal/text-control";
import type { ChangeDetails } from "../shared/change-details";
import type { InputController, InputState, InputValueChangeReason } from "./input";

export type SearchInputValueChangeReason = InputValueChangeReason;
export type SearchInputController = InputController;
export type SearchInputState = InputState;

export function createSearchInputController(): SearchInputController {
  return createTextController();
}

export interface SearchInputProps extends Props {
  label?: never;
  type?: never;
  inputClassName?: never;
  children?: never;
  /** Live when passed a Signal. The caller owns the search query. */
  value?: MaybeSignal<string | undefined>;
  /** Fixed for the mount. Sets the initial and reset query for an uncontrolled search. */
  defaultValue?: string;
  /** Fixed for the mount. Receives the normalized query and cancelable change details. */
  onValueChange?: (value: string, details: ChangeDetails<SearchInputValueChangeReason>) => void;
  /** Live. The field name used in native form data. */
  name?: MaybeSignal<string | undefined>;
  /** Fixed for the mount. Associates the field with a form by its ID. */
  form?: string;
  /** Live. An empty query fails native validation when required. */
  required?: MaybeSignal<boolean>;
  /** Live. Disables editing and focus. */
  disabled?: MaybeSignal<boolean>;
  /** Live. Allows keyboard focus and selection while preventing edits. */
  readOnly?: MaybeSignal<boolean>;
  /** Live. Hint displayed while the query is empty. */
  placeholder?: MaybeSignal<string | undefined>;
  /** Fixed for the mount. Binds imperative query and focus operations. */
  controller?: SearchInputController;
  /** Fixed for the mount. Forward the bindings to the native search input. */
  render?: (props: Props, state: SearchInputState) => Child;
}

/**
 * A native search input with a search icon. The host owns filtering.
 * @keyboardFrom Input
 */
export function SearchInput(
  {
    className,
    inputClassName: _inputClassName,
    children: _children,
    render,
    ...props
  }: SearchInputProps,
  context: Context<typeof SearchInput>,
) {
  const { bindings, state } = createTextControl(
    { ...props, type: "search" },
    context,
    "SearchInput",
    normalizeSingleLineText,
    context.parts.control,
  );
  return (
    <div className={className} ref={context.parts.root}>
      <span aria-hidden="true" ref={context.parts.icon}>
        <SearchIcon />
      </span>
      {render ? render(bindings, state) : <input {...bindings} />}
    </div>
  );
}
SearchInput.meta = {
  name: "search-input",
  parts: ["root", "icon", "control"],
  agent: ["setValue", "clear", "focus"],
} as const;
