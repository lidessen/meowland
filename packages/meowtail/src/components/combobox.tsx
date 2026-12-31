import { composePartRef, h, keyed, type Child, type Context, type Props } from "meowjsx";
import { deferStaticAttribute } from "meowjsx/web";
import {
  derived,
  isSignal,
  signal,
  unwrap,
  type MaybeSignal,
  type ReadableSignal,
} from "meowjsx/signal";
import { defineController } from "../internal/controller";
import { createStatePartScope, warnControlledConflict } from "../internal/part-scope";
import { bindAgentActions } from "../internal/agent-actions";
import { bindFormReset } from "../internal/native-form";
import { createEditableInput, type EditableInput } from "../internal/editable-input";
import { type PopupEngineOptions, type PopupAnchor } from "../internal/popup";
import { registerFieldControlId } from "../internal/field-control-context";
import {
  createPickerHighlightModality,
  createSuggestionPicker,
  suggestionEmptyBindings,
  suggestionInputAriaBindings,
  suggestionItemBindings,
  suggestionListBindings,
  suggestionTriggerBindings,
} from "../internal/picker-listbox";
import {
  createChangeDetails,
  type ChangeDetails,
  type InputChangeReason,
  type PopupChangeReason,
  type SelectionChangeReason,
} from "../shared/change-details";
import { elementId } from "../shared/element-id";
import { attachPartAttributes } from "../internal/part-attributes";

export interface ComboboxItemData {
  value: string;
  label?: string;
  description?: string;
  disabled?: boolean;
}
export type ComboboxValueChangeReason = SelectionChangeReason;
export type ComboboxInputValueChangeReason = InputChangeReason;
export type ComboboxOpenChangeReason =
  | PopupChangeReason
  | "input-edit"
  | "item-press"
  | "arrow-key";
export interface ComboboxState {
  readonly value: ReadableSignal<string | null>;
  readonly inputValue: ReadableSignal<string>;
  readonly open: ReadableSignal<boolean>;
  readonly disabled: ReadableSignal<boolean>;
  readonly readOnly: ReadableSignal<boolean>;
}
export interface ComboboxItemState extends ComboboxState {
  /** The draft still represents this item as the confirmed, eligible value. */
  readonly selected: ReadableSignal<boolean>;
  readonly highlighted: ReadableSignal<boolean>;
  readonly itemDisabled: ReadableSignal<boolean>;
}
export interface ComboboxResult {
  reason: ComboboxOpenChangeReason | "abort" | "unmount";
  source: ChangeDetails<ComboboxOpenChangeReason>["source"];
  value: string | null;
}
export interface ComboboxController {
  getValue(): string | null;
  isOpen(): boolean;
  setValue(
    value: string | null,
    options?: { reason?: ComboboxValueChangeReason; event?: Event },
  ): boolean;
  setOpen(open: boolean, options?: { reason?: ComboboxOpenChangeReason; event?: Event }): boolean;
  open(options?: { signal?: AbortSignal }): Promise<ComboboxResult>;
  close(): boolean;
  focus(): boolean;
}
const comboboxController = defineController<ComboboxController>("Combobox", {
  getValue: null,
  isOpen: false,
  setValue: false,
  setOpen: false,
  open: () => Promise.resolve({ reason: "unmount", source: "programmatic", value: null }),
  close: false,
  focus: false,
});

export function createComboboxController(): ComboboxController {
  return comboboxController.create();
}
export interface ComboboxLabels {
  /** The trigger's accessible name. Defaults to "Show suggestions". */
  trigger?: string;
  /** The list's accessible name. Defaults to "Suggestions". */
  list?: string;
  /** The text of an `ComboboxEmpty` with no children. Defaults to "No matching suggestions". */
  empty?: string;
  /** The text of an `ComboboxStatus` with no children. Defaults to "Loading suggestions". */
  loading?: string;
}
export interface ComboboxProps extends Props {
  /** Live built-in copy for the trigger, list, empty and loading parts. */
  labels?: MaybeSignal<ComboboxLabels>;
  id?: MaybeSignal<string | undefined>;
  items: MaybeSignal<readonly ComboboxItemData[]>;
  value?: MaybeSignal<string | null>;
  defaultValue?: string | null;
  onValueChange?: (value: string | null, details: ChangeDetails<ComboboxValueChangeReason>) => void;
  onInputValueChange?: (
    value: string,
    details: ChangeDetails<ComboboxInputValueChangeReason>,
  ) => void;
  open?: MaybeSignal<boolean>;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: ChangeDetails<ComboboxOpenChangeReason>) => void;
  dismissible?: MaybeSignal<boolean>;
  onDismissAttempt?: (attempt: { reason: ComboboxOpenChangeReason; event: Event }) => void;
  disabled?: MaybeSignal<boolean>;
  readOnly?: MaybeSignal<boolean>;
  required?: MaybeSignal<boolean>;
  loading?: MaybeSignal<boolean>;
  name?: string;
  form?: string;
  controller?: ComboboxController;
  render?: (props: Props, state: ComboboxState) => Child;
}
export interface ComboboxPartProps extends Props {
  render?: (props: Props, state: ComboboxState) => Child;
}
export interface ComboboxItemProps extends Props {
  /** Identity used to associate this part with its record; fixed for the mount. */
  value: string;
  shortcut?: string;
  render?: (props: Props, state: ComboboxItemState) => Child;
}
export interface ComboboxItemPartProps extends Props {
  render?: (props: Props, state: ComboboxItemState) => Child;
}
interface Scope {
  parts: Context<typeof Combobox>["parts"];
  labels: MaybeSignal<ComboboxLabels> | undefined;
  state: ComboboxState;
  base: string;
  inputId: ReadableSignal<string>;
  inputIdInput: ReturnType<typeof signal<MaybeSignal<string | undefined>>>;
  inputProps: ReturnType<typeof signal<Props>>;
  listId: ReturnType<typeof signal<string>>;
  rootProps: Props;
  name?: string;
  form?: string;
  required: MaybeSignal<boolean>;
  loading: MaybeSignal<boolean>;
  hasEmpty: ReturnType<typeof signal<boolean>>;
  records: ReadableSignal<readonly ComboboxItemData[]>;
  active: ReturnType<typeof signal<string | null>>;
  highlightModality: ReturnType<typeof createPickerHighlightModality>;
  input: HTMLInputElement | null;
  editing?: EditableInput;
  recordDraft(): number;
  native: HTMLSelectElement | null;
  enhanced: ReturnType<typeof signal<boolean>>;
  compositionDirty: ReturnType<typeof signal<boolean>>;
  syncNative(): void;
  invalid: ReadableSignal<boolean>;
  submitted: ReadableSignal<string | null>;
  requestInputValue(value: string, event: Event): boolean;
  requestValue(
    value: string | null,
    reason: ComboboxValueChangeReason,
    event?: Event,
    source?: "agent",
  ): boolean;
  requestOpen(
    open: boolean,
    reason: ComboboxOpenChangeReason,
    event?: Event,
    source?: "agent",
  ): boolean;
  accept(value: string, event?: Event): void;
  keydown(event: KeyboardEvent): void;
  activeId(): string | undefined;
  idForKey(value: string): string;
  register(value: string, element: HTMLElement): () => void;
  triggerRef(element: HTMLElement): () => void;
  attach(element: HTMLElement, settings: Partial<PopupEngineOptions>): () => void;
}
interface ItemScope {
  scope: Scope;
  parts: Scope["parts"];
  item: ReadableSignal<ComboboxItemData | undefined>;
  state: ComboboxItemState;
}
const context = createStatePartScope<Scope>("Combobox");
const itemContext = createStatePartScope<ItemScope>("ComboboxItem");
function useCombobox(): Scope {
  return context.use();
}
function useItem(): ItemScope {
  return itemContext.use();
}
/**
 * An editable, single-choice picker with a native form fallback.
 * @keyboardFrom Autocomplete
 */
export function Combobox(
  {
    id: providedId,
    items,
    value,
    defaultValue: authoredDefaultValue,
    onValueChange,
    onInputValueChange,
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
  }: ComboboxProps,
  component: Context<typeof Combobox>,
) {
  warnControlledConflict("Combobox", "value", "defaultValue", value, authoredDefaultValue);
  warnControlledConflict("Combobox", "open", "defaultOpen", open, authoredDefaultOpen);
  const defaultValue = authoredDefaultValue ?? null;
  const defaultOpen = authoredDefaultOpen ?? false;
  const base = typeof providedId === "string" ? providedId : elementId("combobox");
  const inputIdInput = signal<MaybeSignal<string | undefined>>(providedId ?? base);
  const localValue = signal<string | null>(defaultValue);
  let revision = 0;
  let lastWrite = 0;
  const initialValue = value === undefined ? defaultValue : unwrap(value);
  const initialItem = unwrap(items).find((item) => item.value === initialValue && !item.disabled);
  const draft = signal(initialItem ? (initialItem.label ?? initialItem.value) : "");
  let draftDirty = false;
  const enhanced = signal(false);
  const compositionDirty = signal(false);
  const invalidated = signal(false);
  const disabledState = derived(() => !!unwrap(disabled));
  const readOnlyState = derived(() => !!unwrap(readOnly));
  let alive = true;
  const canWrite = () =>
    !disabledState.value &&
    !readOnlyState.value &&
    !scope.input?.matches(":disabled") &&
    !scope.native?.matches(":disabled");
  const picker = createSuggestionPicker<ComboboxItemData, string | null>({
    name: "Combobox",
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
    getText: () => draft.value,
    getValue: () => state.value.value,
    canWrite,
    onAccept: (key, event) => scope.accept(key, event),
    onItemsChange: () => {
      if (
        !draftDirty &&
        !compositionDirty.value &&
        !scope.editing?.composing &&
        draft.value === "" &&
        eligible.value
      ) {
        draft.value = labelOf(eligible.value);
        syncNative();
      }
    },
  });
  const highlightModality = createPickerHighlightModality(picker.open);
  component.onCleanup(highlightModality.dispose);
  const { records, elementFor, requestOpen } = picker;
  const labelOf = (item: ComboboxItemData) => item.label ?? item.value;
  const findEligible = (key: string | null) =>
    records.value.find((item) => item.value === key && !item.disabled);
  const resetDraft = (item: ComboboxItemData | undefined) => {
    draft.value = item ? labelOf(item) : "";
    draftDirty = false;
  };
  const state: ComboboxState = {
    value: derived(() => unwrap(value === undefined ? localValue : value)),
    inputValue: draft,
    open: picker.open,
    disabled: disabledState,
    readOnly: readOnlyState,
  };
  const eligible = derived(() => findEligible(state.value.value));
  const submitted = derived(() => {
    const item = eligible.value;
    return item && (!enhanced.value || (!compositionDirty.value && draft.value === labelOf(item)))
      ? item.value
      : null;
  });
  const invalid = derived(
    () =>
      ((draft.value.length > 0 || compositionDirty.value) && submitted.value === null) ||
      (invalidated.value && submitted.value === null),
  );
  const selectedIndex = () => {
    const chosen = submitted.value;
    return chosen === null ? 0 : records.value.findIndex((item) => item.value === chosen) + 1;
  };
  const submittedIndex = derived(selectedIndex);
  const syncNative = () => {
    if (!scope.native) return;
    scope.native.selectedIndex = selectedIndex();
    scope.native.required =
      !state.readOnly.value &&
      (!!unwrap(required) ||
        (enhanced.value &&
          (draft.value.length > 0 || compositionDirty.value) &&
          submitted.value === null));
  };
  const requestValue = (
    next: string | null,
    reason: ComboboxValueChangeReason,
    event?: Event,
    source?: "agent",
  ) => {
    if (!canWrite() || next === state.value.value || (value !== undefined && !onValueChange))
      return false;
    if (next !== null && !findEligible(next)) return false;
    const details = createChangeDetails(reason, event, source);
    onValueChange?.(next, details);
    if (details.canceled) return false;
    if (value === undefined || state.value.value === next) lastWrite = ++revision;
    if (value === undefined) localValue.value = next;
    if (state.value.value === next) resetDraft(findEligible(next));
    invalidated.value = false;
    syncNative();
    return true;
  };
  const requestInputValue = (next: string, event: Event) => {
    if (!canWrite() || next === draft.value) return false;
    const details = createChangeDetails("input-edit", event);
    onInputValueChange?.(next, details);
    if (details.canceled) return false;
    lastWrite = ++revision;
    draftDirty = true;
    draft.value = next;
    invalidated.value = false;
    syncNative();
    return true;
  };
  const scope: Scope = {
    ...picker,
    highlightModality,
    keydown(event) {
      picker.keydown(event);
      if (event.defaultPrevented && picker.open.value) highlightModality.keyboard.value = true;
    },
    parts: component.parts,
    labels,
    state,
    base,
    inputId: derived(() => unwrap(inputIdInput.value) ?? base),
    inputIdInput,
    inputProps: signal<Props>({}),
    listId: signal(`${base}-list`),
    rootProps: props,
    name,
    form,
    required,
    loading,
    input: null,
    recordDraft: () => ++revision,
    native: null,
    enhanced,
    compositionDirty,
    syncNative,
    invalid,
    submitted,
    requestValue,
    requestInputValue,
    accept(key, event) {
      const item = findEligible(key);
      if (!item || !elementFor(key)) return;
      const same = item.value === state.value.value;
      const accepted = same || requestValue(item.value, "item-press", event);
      if (!accepted) return;
      if (same) {
        resetDraft(item);
        invalidated.value = false;
      }
      scope.editing?.clearComposition();
      compositionDirty.value = false;
      if (scope.input) scope.input.value = draft.value;
      syncNative();
      requestOpen(false, "item-press", event);
    },
  };
  const reconcileNativeItems = isSignal(items)
    ? items.subscribe(() => {
        queueMicrotask(() => {
          if (alive) syncNative();
        });
      })
    : () => {};
  const offValue = isSignal(value)
    ? value.subscribe((next) => resetDraft(findEligible(next)))
    : () => {};
  const offSubmitted = submittedIndex.subscribe(() => {
    queueMicrotask(() => {
      if (alive && scope.native) scope.native.selectedIndex = selectedIndex();
    });
  });
  const { focus } = picker;
  const unbindController = comboboxController.bind(controller, {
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
    alive = false;
    reconcileNativeItems();
    offValue();
    offSubmitted();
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
            (typeof next === "string" || next === null) &&
            requestValue(next, "imperative", undefined, "agent"),
          setOpen: (next) =>
            typeof next === "boolean" && requestOpen(next, "imperative", undefined, "agent"),
          focus,
        }),
    ],
    children: (
      <context.Provider value={scope}>
        <select
          id={deferStaticAttribute(
            derived(() => (enhanced.value ? `${base}-native` : scope.inputId.value)),
          )}
          name={derived(() => (!enhanced.value && state.readOnly.value ? undefined : name))}
          form={form}
          required={derived(
            () =>
              !state.readOnly.value &&
              (!!unwrap(required) ||
                (enhanced.value &&
                  (draft.value.length > 0 || compositionDirty.value) &&
                  submitted.value === null)),
          )}
          disabled={derived(
            () => state.disabled.value || (!enhanced.value && state.readOnly.value),
          )}
          hidden={enhanced}
          aria-hidden={derived(() => (enhanced.value ? "true" : undefined))}
          aria-describedby={deferStaticAttribute(
            derived(() =>
              unwrap(scope.inputProps.value["aria-describedby"] ?? props["aria-describedby"]),
            ),
          )}
          aria-invalid={deferStaticAttribute(
            derived(() => unwrap(scope.inputProps.value["aria-invalid"] ?? props["aria-invalid"])),
          )}
          onInvalid={(event: Event) => {
            if (enhanced.value) {
              event.preventDefault();
              invalidated.value = true;
              scope.input?.focus();
            }
          }}
          onChange={(event: Event) => {
            const native = event.currentTarget as HTMLSelectElement;
            const item = records.value[native.selectedIndex - 1];
            if (item) requestValue(item.value, "item-press", event);
            native.selectedIndex = selectedIndex();
          }}
          ref={[
            composePartRef(component.parts.native),
            (element: HTMLSelectElement) => {
              scope.native = element;
              const releaseReset = bindFormReset(
                element,
                () => revision,
                (_, capturedRevision) => {
                  if (scope.native !== element) return;
                  if (lastWrite <= capturedRevision) {
                    if (value === undefined) localValue.value = defaultValue;
                    invalidated.value = false;
                    resetDraft(eligible.value);
                  }
                  if (scope.input) scope.editing?.reset(scope.input, capturedRevision);
                  syncNative();
                  requestOpen(false, "imperative");
                },
                { defer: "task", track: (previous) => scope.editing?.trackReset(previous) },
              );
              queueMicrotask(() => {
                if (scope.native === element) element.selectedIndex = selectedIndex();
              });
              return () => {
                releaseReset();
                if (scope.native === element) scope.native = null;
              };
            },
          ]}
        >
          <option value="" disabled selected={derived(() => submitted.value === null)}>
            Select an option
          </option>
          {keyed(
            records,
            (item) => item.value,
            (item) => (
              <option
                value={derived(() => item.value.value)}
                disabled={derived(() => !!item.value.disabled)}
                selected={derived(
                  () => submitted.value !== null && item.value.value === submitted.value,
                )}
              >
                {derived(() => item.value.label ?? item.value.value)}
              </option>
            ),
          )}
        </select>
        <input
          type="hidden"
          name={derived(() =>
            !enhanced.value && state.readOnly.value && submitted.value !== null ? name : undefined,
          )}
          value={derived(() => submitted.value ?? "")}
          disabled={state.disabled}
          form={form}
        />
        {children}
      </context.Provider>
    ),
  };
  attachPartAttributes(bindings);
  return render ? render(bindings, state) : <div {...bindings} />;
}
Combobox.meta = {
  name: "combobox",
  parts: [
    "root",
    "native",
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
export function ComboboxInput({ render, ref, ...props }: ComboboxPartProps) {
  const scope = useCombobox();
  scope.inputProps.value = props;
  if (props.id !== undefined)
    scope.inputIdInput.value = props.id as MaybeSignal<string | undefined>;
  const releaseFieldId = registerFieldControlId(scope.inputId);
  const editing = createEditableInput({
    value: scope.state.inputValue,
    props,
    recordDraft: scope.recordDraft,
    propose: scope.requestInputValue,
    onEdit(event) {
      scope.active.value = null;
      scope.requestOpen(true, "input-edit", event);
    },
    onNavigate: scope.keydown,
    onCompositionChange(draft) {
      scope.compositionDirty.value = draft !== null && draft !== scope.state.inputValue.value;
      scope.syncNative();
    },
  });
  const bindings: Props = {
    ...scope.rootProps,
    ...props,
    ...suggestionInputAriaBindings(props, scope.rootProps, scope),
    id: deferStaticAttribute(
      derived(() => (scope.enhanced.value ? scope.inputId.value : undefined)),
    ),
    hidden: derived(() => !scope.enhanced.value),
    name: undefined,
    form: scope.form,
    required: undefined,
    "data-invalid": derived(() => {
      const invalid = unwrap(props["aria-invalid"] ?? scope.rootProps["aria-invalid"]);
      return invalid === undefined ? scope.invalid.value : invalid === true || invalid === "true";
    }),
    "aria-required": derived(() => (unwrap(scope.required) ? "true" : undefined)),
    "aria-invalid": derived(
      () =>
        unwrap(props["aria-invalid"] ?? scope.rootProps["aria-invalid"]) ??
        (scope.invalid.value ? "true" : undefined),
    ),
    value: editing.displayedValue,
    ...editing.bindings,
    ref: [
      composePartRef(scope.parts.input),
      () => releaseFieldId,
      ref,
      (element: HTMLInputElement) => {
        scope.input = element;
        scope.editing = editing;
        element.defaultValue = scope.state.inputValue.value;
        scope.enhanced.value = true;
        return () => {
          editing.dispose();
          if (scope.input === element) {
            scope.input = null;
            scope.editing = undefined;
            scope.compositionDirty.value = false;
            scope.enhanced.value = false;
          }
        };
      },
    ],
  };
  attachPartAttributes(bindings);
  return render ? render(bindings, scope.state) : <input {...bindings} />;
}
export interface ComboboxTriggerProps extends ComboboxPartProps {
  shortcut?: string;
}
export function ComboboxTrigger({
  render,
  ref,
  children,
  shortcut,
  ...props
}: ComboboxTriggerProps) {
  const scope = useCombobox();
  const bindings = suggestionTriggerBindings(props, scope, ref, children, shortcut, true);
  attachPartAttributes(bindings);
  return render ? render(bindings, scope.state) : <button {...bindings} />;
}
export interface ComboboxContentProps extends ComboboxPartProps {
  side?: "top" | "bottom" | "left" | "right";
  align?: "start" | "center" | "end";
  sideOffset?: number;
  alignOffset?: number;
  collisionPadding?: number;
  anchor?: PopupAnchor;
}
export function ComboboxContent({
  side = "bottom",
  align = "start",
  sideOffset,
  alignOffset,
  collisionPadding,
  anchor,
  render,
  ref,
  ...props
}: ComboboxContentProps) {
  const scope = useCombobox();
  const bindings: Props = {
    ...props,
    popover: "manual",
    "data-open": scope.state.open,
    ...scope.highlightModality.contentBindings(props),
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
  attachPartAttributes(bindings);
  return render ? render(bindings, scope.state) : <div {...bindings} />;
}
export function ComboboxList({ render, ref, children, ...props }: ComboboxPartProps) {
  const scope = useCombobox();
  const bindings = suggestionListBindings(props, scope, ref, children, (value) => (
    <ComboboxItem value={value}>
      <ComboboxItemLabel />
      <ComboboxItemDescription />
    </ComboboxItem>
  ));
  attachPartAttributes(bindings);
  return render ? render(bindings, scope.state) : <div {...bindings} />;
}
export function ComboboxItem({
  value,
  render,
  ref,
  children,
  shortcut,
  ...props
}: ComboboxItemProps) {
  const scope = useCombobox();
  const item = derived(() => scope.records.value.find((item) => item.value === value));
  const state: ComboboxItemState = {
    ...scope.state,
    // The confirmed marker follows the draft-valid submitted model, so a diverging draft
    // withdraws it instead of marking a stale item. Keyboard and pointer highlighting is
    // the separate `highlighted` channel.
    selected: derived(() => scope.submitted.value === value),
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
    <itemContext.Provider value={{ scope, parts: scope.parts, item, state }}>
      {children ?? [<ComboboxItemLabel />, <ComboboxItemDescription />]}
    </itemContext.Provider>,
  );
  return render ? render(bindings, state) : <div {...bindings} />;
}
export function ComboboxItemLabel(props: ComboboxItemPartProps) {
  const item = useItem();
  return itemContext.part("itemLabel", "span", {
    ...props,
    children:
      props.children ?? derived(() => item.item.value?.label ?? item.item.value?.value ?? ""),
  });
}
export function ComboboxItemDescription(props: ComboboxItemPartProps) {
  const item = useItem();
  return itemContext.part("itemDescription", "span", {
    ...props,
    hidden: derived(() => props.children === undefined && !item.item.value?.description),
    children: props.children ?? derived(() => item.item.value?.description ?? ""),
  });
}
export function ComboboxEmpty({ render, ref, children, ...props }: ComboboxPartProps) {
  const scope = useCombobox();
  const bindings = suggestionEmptyBindings(props, scope, scope.state.inputValue, ref, children);
  attachPartAttributes(bindings);
  return render ? render(bindings, scope.state) : <p {...bindings} />;
}
export function ComboboxStatus(props: ComboboxPartProps) {
  const scope = useCombobox();
  return context.part("status", "p", {
    ...props,
    role: "status",
    hidden: derived(() => !unwrap(scope.loading)),
    children:
      props.children ?? derived(() => unwrap(scope.labels)?.loading ?? "Loading suggestions"),
  });
}
