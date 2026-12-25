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
import { derived, signal, unwrap, type MaybeSignal, type ReadableSignal } from "meowjsx/signal";
import { defineController } from "../internal/controller";
import { bindAgentActions } from "../internal/agent-actions";
import { bindFormReset } from "../internal/native-form";
import { createEditableInput, type EditableInput } from "../internal/editable-input";
import { type PopupEngineOptions, type PopupAnchor } from "../internal/popup";
import { normalizeSingleLineText } from "../internal/text-control";
import { registerFieldControlId } from "../internal/field-control-context";
import {
  createSuggestionPicker,
  suggestionEmptyBindings,
  suggestionInputAriaBindings,
  suggestionItemBindings,
  suggestionListBindings,
  suggestionTriggerBindings,
  warnControlledConflict,
} from "../internal/picker-listbox";
import {
  createChangeDetails,
  type ChangeDetails,
  type InputChangeReason,
  type PopupChangeReason,
  type SelectionChangeReason,
} from "../shared/change-details";
import { elementId } from "../shared/element-id";

export interface AutocompleteItemData {
  value: string;
  label?: string;
  description?: string;
  disabled?: boolean;
}
export type AutocompleteValueChangeReason = InputChangeReason | SelectionChangeReason;
export type AutocompleteOpenChangeReason =
  | PopupChangeReason
  | "input-edit"
  | "item-press"
  | "arrow-key";
export interface AutocompleteState {
  readonly value: ReadableSignal<string>;
  readonly open: ReadableSignal<boolean>;
  readonly disabled: ReadableSignal<boolean>;
  readonly readOnly: ReadableSignal<boolean>;
}
export interface AutocompleteItemState extends AutocompleteState {
  readonly highlighted: ReadableSignal<boolean>;
  readonly itemDisabled: ReadableSignal<boolean>;
}
export interface AutocompleteResult {
  reason: AutocompleteOpenChangeReason | "abort" | "unmount";
  source: ChangeDetails<AutocompleteOpenChangeReason>["source"];
  value: string;
}
export interface AutocompleteController {
  getValue(): string;
  isOpen(): boolean;
  setValue(
    value: string,
    options?: { reason?: AutocompleteValueChangeReason; event?: Event },
  ): boolean;
  setOpen(
    open: boolean,
    options?: { reason?: AutocompleteOpenChangeReason; event?: Event },
  ): boolean;
  open(options?: { signal?: AbortSignal }): Promise<AutocompleteResult>;
  close(): boolean;
  focus(): boolean;
}
const autocompleteController = defineController<AutocompleteController>("Autocomplete", {
  getValue: "",
  isOpen: false,
  setValue: false,
  setOpen: false,
  open: () => Promise.resolve({ reason: "unmount", source: "programmatic", value: "" }),
  close: false,
  focus: false,
});

export function createAutocompleteController(): AutocompleteController {
  return autocompleteController.create();
}
export interface AutocompleteLabels {
  /** The trigger's accessible name. Defaults to "Show suggestions". */
  trigger?: string;
  /** The list's accessible name. Defaults to "Suggestions". */
  list?: string;
  /** The text of an `AutocompleteEmpty` with no children. Defaults to "No matching suggestions". */
  empty?: string;
  /** The text of an `AutocompleteStatus` with no children. Defaults to "Loading suggestions". */
  loading?: string;
}
export interface AutocompleteProps extends Props {
  /** Live built-in copy for the trigger, list, empty and loading parts. */
  labels?: MaybeSignal<AutocompleteLabels>;
  id?: MaybeSignal<string | undefined>;
  items: MaybeSignal<readonly AutocompleteItemData[]>;
  suggestions?: never;
  onAccept?: never;
  loadingMessage?: never;
  listLabel?: never;
  emptyMessage?: never;
  value?: MaybeSignal<string>;
  defaultValue?: string;
  onValueChange?: (value: string, details: ChangeDetails<AutocompleteValueChangeReason>) => void;
  open?: MaybeSignal<boolean>;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: ChangeDetails<AutocompleteOpenChangeReason>) => void;
  dismissible?: MaybeSignal<boolean>;
  onDismissAttempt?: (attempt: { reason: AutocompleteOpenChangeReason; event: Event }) => void;
  disabled?: MaybeSignal<boolean>;
  readOnly?: MaybeSignal<boolean>;
  required?: MaybeSignal<boolean>;
  loading?: MaybeSignal<boolean>;
  /** Live. The field name used in native form data. */
  name?: MaybeSignal<string | undefined>;
  /** Fixed for the mount. Associates the field with a form by its ID. */
  form?: string;
  controller?: AutocompleteController;
  render?: (props: Props, state: AutocompleteState) => Child;
}
export interface AutocompletePartProps extends Props {
  render?: (props: Props, state: AutocompleteState) => Child;
}
export interface AutocompleteItemProps extends Props {
  /** Identity used to associate this part with its record; fixed for the mount. */
  value: string;
  shortcut?: string;
  render?: (props: Props, state: AutocompleteItemState) => Child;
}
export interface AutocompleteItemPartProps extends Props {
  render?: (props: Props, state: AutocompleteItemState) => Child;
}
interface Scope {
  parts: Context<typeof Autocomplete>["parts"];
  labels: MaybeSignal<AutocompleteLabels> | undefined;
  state: AutocompleteState;
  base: string;
  inputId: ReadableSignal<string>;
  inputIdInput: ReturnType<typeof signal<MaybeSignal<string | undefined>>>;
  listId: ReturnType<typeof signal<string>>;
  rootProps: Props;
  name?: AutocompleteProps["name"];
  form?: string;
  required: MaybeSignal<boolean>;
  loading: MaybeSignal<boolean>;
  hasEmpty: ReturnType<typeof signal<boolean>>;
  records: ReadableSignal<readonly AutocompleteItemData[]>;
  active: ReturnType<typeof signal<string | null>>;
  input: HTMLInputElement | null;
  editing?: EditableInput;
  requestValue(
    value: string,
    reason: AutocompleteValueChangeReason,
    event?: Event,
    source?: "agent",
  ): boolean;
  bindReset(input: HTMLInputElement, editing: EditableInput): () => void;
  recordDraft(): number;
  requestOpen(
    open: boolean,
    reason: AutocompleteOpenChangeReason,
    event?: Event,
    source?: "agent",
  ): boolean;
  accept(value: string, event?: Event): void;
  keydown(event: KeyboardEvent): void;
  activeId(): string | undefined;
  idForKey(value: string): string;
  register(value: string, element: HTMLElement): () => void;
  attach(element: HTMLElement, settings: Partial<PopupEngineOptions>): () => void;
}
interface ItemScope {
  scope: Scope;
  item: ReadableSignal<AutocompleteItemData | undefined>;
  state: AutocompleteItemState;
}
const context = createContext<Scope | null>(null);
const itemContext = createContext<ItemScope | null>(null);
function useAutocomplete() {
  const scope = useContext(context);
  if (!scope) throw new Error("Autocomplete parts require an Autocomplete");
  return scope;
}
function useItem() {
  const scope = useContext(itemContext);
  if (!scope) throw new Error("Autocomplete item parts require an AutocompleteItem");
  return scope;
}
/**
 * A free-text input with host-provided suggestions.
 * @keyboard ArrowDown, ArrowUp | Open suggestions or move the highlight from the writable input.
 * @keyboard Home, End | Move to the first or last available suggestion when a highlight is active.
 * @keyboard Enter | Accept the highlighted suggestion when it is available in the open list.
 * @keyboard Escape | Request close of the suggestions.
 * @keyboard Tab | Request close of the suggestions and follow native focus order.
 */
export function Autocomplete(
  {
    id: providedId,
    items,
    value,
    defaultValue: authoredDefaultValue,
    onValueChange,
    open,
    defaultOpen: authoredDefaultOpen,
    onOpenChange,
    dismissible = true,
    onDismissAttempt,
    disabled = false,
    readOnly = false,
    required = false,
    loading = false,
    name,
    form,
    controller,
    labels,
    render,
    children,
    ref,
    ...props
  }: AutocompleteProps,
  component: Context<typeof Autocomplete>,
) {
  warnControlledConflict("Autocomplete", "value", "defaultValue", value, authoredDefaultValue);
  warnControlledConflict("Autocomplete", "open", "defaultOpen", open, authoredDefaultOpen);
  const defaultValue = normalizeSingleLineText(authoredDefaultValue ?? "");
  const defaultOpen = authoredDefaultOpen ?? false;
  const base = typeof providedId === "string" ? providedId : elementId("autocomplete");
  const inputIdInput = signal<MaybeSignal<string | undefined>>(providedId ?? base);
  const localValue = signal(defaultValue);
  let revision = 0;
  let lastWrite = 0;
  const disabledState = derived(() => !!unwrap(disabled));
  const readOnlyState = derived(() => !!unwrap(readOnly));
  const text = derived(() =>
    value === undefined ? localValue.value : normalizeSingleLineText(unwrap(value)),
  );
  const canWrite = () =>
    !disabledState.value && !readOnlyState.value && !scope.input?.matches(":disabled");
  const picker = createSuggestionPicker<AutocompleteItemData, string>({
    name: "Autocomplete",
    id: base,
    items,
    open,
    defaultOpen,
    onOpenChange,
    dismissible,
    onDismissAttempt,
    loading,
    disabled: disabledState,
    readOnly: readOnlyState,
    getInput: () => scope.input,
    getText: () => text.value,
    getValue: () => state.value.value,
    canWrite,
    onAccept: (key, event) => scope.accept(key, event),
  });
  const { records, elementFor, requestOpen } = picker;
  const state: AutocompleteState = {
    value: text,
    open: picker.open,
    disabled: disabledState,
    readOnly: readOnlyState,
  };
  const requestValue = (
    next: string,
    reason: AutocompleteValueChangeReason,
    event?: Event,
    source?: "agent",
  ) => {
    next = normalizeSingleLineText(next);
    if (!canWrite() || next === state.value.value || (value !== undefined && !onValueChange))
      return false;
    const details = createChangeDetails(reason, event, source);
    onValueChange?.(next, details);
    if (details.canceled) return false;
    if (value === undefined) {
      lastWrite = ++revision;
      localValue.value = next;
    }
    return true;
  };
  const scope: Scope = {
    ...picker,
    parts: component.parts,
    labels,
    state,
    base,
    inputId: derived(() => unwrap(inputIdInput.value) ?? base),
    inputIdInput,
    listId: signal(`${base}-list`),
    rootProps: props,
    name,
    form,
    required,
    loading,
    input: null,
    requestValue,
    recordDraft: () => ++revision,
    bindReset(input, editing) {
      return bindFormReset(
        input,
        () => revision,
        (_, capturedRevision) => {
          if (scope.input !== input) return;
          if (value === undefined && lastWrite <= capturedRevision) localValue.value = defaultValue;
          editing.reset(input, capturedRevision);
          requestOpen(false, "imperative");
        },
        { defer: "task", track: editing.trackReset },
      );
    },
    accept(key, event) {
      const item = records.value.find((item) => item.value === key && !item.disabled);
      if (!item || !elementFor(key)) return;
      const next = normalizeSingleLineText(item.value);
      const accepted = next === state.value.value || requestValue(next, "item-press", event);
      if (!accepted) return;
      scope.editing?.clearComposition();
      if (scope.input) scope.input.value = state.value.value;
      requestOpen(false, "item-press", event);
    },
  };
  const { focus } = picker;
  const unbindController = autocompleteController.bind(controller, {
    getValue: () => state.value.value,
    isOpen: () => state.open.value,
    setValue: (next, options) =>
      requestValue(next, options?.reason ?? "imperative", options?.event),
    setOpen: (next, options) => requestOpen(next, options?.reason ?? "imperative", options?.event),
    close: () => requestOpen(false, "imperative"),
    focus,
    open: (options) => picker.openSession(options?.signal),
  });
  component.onCleanup(() => {
    picker.dispose();
    unbindController();
  });
  const bindings: Props = {
    "data-disabled": state.disabled,
    "data-readonly": state.readOnly,
    "data-open": state.open,
    ref: [
      composePartRef(component.parts.root),
      ref,
      (element: HTMLElement) =>
        bindAgentActions(element, component.parts.root, {
          setValue: (next) =>
            typeof next === "string" && requestValue(next, "imperative", undefined, "agent"),
          setOpen: (next) =>
            typeof next === "boolean" && requestOpen(next, "imperative", undefined, "agent"),
          focus,
        }),
    ],
    children: <context.Provider value={scope}>{children}</context.Provider>,
  };
  return render ? render(bindings, state) : <div {...bindings} />;
}
Autocomplete.meta = {
  name: "autocomplete",
  parts: [
    "root",
    "input",
    "trigger",
    "content",
    "list",
    "item",
    "itemLabel",
    "itemDescription",
    "empty",
    "status",
  ],
  agent: ["setValue", "setOpen", "focus"],
} as const;
export function AutocompleteInput({ render, ref, ...props }: AutocompletePartProps) {
  const scope = useAutocomplete();
  if (props.id !== undefined)
    scope.inputIdInput.value = props.id as MaybeSignal<string | undefined>;
  const releaseFieldId = registerFieldControlId(scope.inputId);
  const editing = createEditableInput({
    value: scope.state.value,
    props,
    recordDraft: scope.recordDraft,
    propose: (next, event) => scope.requestValue(next, "input-edit", event),
    onEdit(event) {
      scope.active.value = null;
      scope.requestOpen(true, "input-edit", event);
    },
    onNavigate: scope.keydown,
  });
  const invalid = deferStaticAttribute(
    derived(() => {
      const value = unwrap(props["aria-invalid"] ?? scope.rootProps["aria-invalid"]);
      return typeof value === "boolean" ? String(value) : value;
    }),
  );
  const bindings: Props = {
    ...scope.rootProps,
    ...props,
    ...suggestionInputAriaBindings(props, scope.rootProps, scope),
    id: deferStaticAttribute(scope.inputId),
    name: scope.name,
    form: scope.form,
    required: scope.required,
    "data-invalid": deferStaticAttribute(derived(() => invalid.value === "true")),
    "aria-invalid": invalid,
    value: editing.displayedValue,
    ...editing.bindings,
    ref: [
      composePartRef(scope.parts.input),
      () => releaseFieldId,
      ref,
      (element: HTMLInputElement) => {
        scope.input = element;
        scope.editing = editing;
        element.defaultValue = scope.state.value.value;
        const releaseReset = scope.bindReset(element, editing);
        return () => {
          releaseReset();
          editing.dispose();
          if (scope.input === element) {
            scope.input = null;
            scope.editing = undefined;
          }
        };
      },
    ],
  };
  return render ? render(bindings, scope.state) : <input {...bindings} />;
}
export function AutocompleteTrigger({ render, ref, children, ...props }: AutocompletePartProps) {
  const scope = useAutocomplete();
  const bindings = suggestionTriggerBindings(props, scope, ref, children);
  return render ? render(bindings, scope.state) : <button {...bindings} />;
}
export interface AutocompleteContentProps extends AutocompletePartProps {
  side?: "top" | "bottom" | "left" | "right";
  align?: "start" | "center" | "end";
  sideOffset?: number;
  alignOffset?: number;
  collisionPadding?: number;
  anchor?: PopupAnchor;
}
export function AutocompleteContent({
  side = "bottom",
  align = "start",
  sideOffset,
  alignOffset,
  collisionPadding,
  anchor,
  render,
  ref,
  ...props
}: AutocompleteContentProps) {
  const scope = useAutocomplete();
  const bindings: Props = {
    ...props,
    popover: "manual",
    "data-open": scope.state.open,
    ref: [
      composePartRef(scope.parts.content),
      ref,
      (element: HTMLElement) =>
        scope.attach(element, {
          side,
          align,
          sideOffset,
          alignOffset,
          collisionPadding,
          positionAnchor: anchor,
        }),
    ],
  };
  return render ? render(bindings, scope.state) : <div {...bindings} />;
}
export function AutocompleteList({ render, ref, children, ...props }: AutocompletePartProps) {
  const scope = useAutocomplete();
  const bindings = suggestionListBindings(props, scope, ref, children, (value) => (
    <AutocompleteItem value={value}>
      <AutocompleteItemLabel />
      <AutocompleteItemDescription />
    </AutocompleteItem>
  ));
  return render ? render(bindings, scope.state) : <div {...bindings} />;
}
export function AutocompleteItem({
  value,
  shortcut,
  render,
  ref,
  children,
  ...props
}: AutocompleteItemProps) {
  const scope = useAutocomplete();
  const item = derived(() => scope.records.value.find((item) => item.value === value));
  const state: AutocompleteItemState = {
    ...scope.state,
    highlighted: derived(() => scope.active.value === value),
    itemDisabled: derived(() => scope.state.disabled.value || !item.value || !!item.value.disabled),
  };
  const bindings = suggestionItemBindings(
    props,
    scope,
    value,
    item,
    state,
    ref,
    shortcut,
    <itemContext.Provider value={{ scope, item, state }}>
      {children ?? [<AutocompleteItemLabel />, <AutocompleteItemDescription />]}
    </itemContext.Provider>,
  );
  return render ? render(bindings, state) : <div {...bindings} />;
}
export function AutocompleteItemLabel({
  render,
  ref,
  children,
  ...props
}: AutocompleteItemPartProps) {
  const item = useItem();
  const bindings: Props = {
    ...props,
    ref: [composePartRef(item.scope.parts.itemLabel), ref],
    children: children ?? derived(() => item.item.value?.label ?? item.item.value?.value ?? ""),
  };
  return render ? render(bindings, item.state) : <span {...bindings} />;
}
export function AutocompleteItemDescription({
  render,
  ref,
  children,
  ...props
}: AutocompleteItemPartProps) {
  const item = useItem();
  const bindings: Props = {
    ...props,
    hidden: derived(() => children === undefined && !item.item.value?.description),
    ref: [composePartRef(item.scope.parts.itemDescription), ref],
    children: children ?? derived(() => item.item.value?.description ?? ""),
  };
  return render ? render(bindings, item.state) : <span {...bindings} />;
}
export function AutocompleteEmpty({ render, ref, children, ...props }: AutocompletePartProps) {
  const scope = useAutocomplete();
  const bindings = suggestionEmptyBindings(props, scope, scope.state.value, ref, children);
  return render ? render(bindings, scope.state) : <p {...bindings} />;
}
export function AutocompleteStatus({ render, ref, children, ...props }: AutocompletePartProps) {
  const scope = useAutocomplete();
  const bindings: Props = {
    ...props,
    role: "status",
    hidden: derived(() => !unwrap(scope.loading)),
    ref: [composePartRef(scope.parts.status), ref],
    children: children ?? derived(() => unwrap(scope.labels)?.loading ?? "Loading suggestions"),
  };
  return render ? render(bindings, scope.state) : <p {...bindings} />;
}
