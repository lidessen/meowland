import {
  composePartRef,
  createContext,
  h,
  keyed,
  useContext,
  type Child,
  type Context,
  type Props,
} from "meowjsx";
import { deferStaticAttribute } from "meowjsx/web";
import {
  derived,
  isSignal,
  signal,
  unwrap,
  type MaybeSignal,
  type ReadableSignal,
} from "meowjsx/signal";
import { createListbox, uniqueListboxItems } from "../behaviors";
import { defineController } from "../internal/controller";
import { bindAgentActions } from "../internal/agent-actions";
import { bindFormReset } from "../internal/native-form";
import { createEditableInput, type EditableInput } from "../internal/editable-input";
import {
  createPopup,
  registerPopupShortcut,
  type PopupEngineOptions,
  type PopupAnchor,
} from "../internal/popup";
import { shortcutOrigin } from "../internal/shortcuts";
import { createPopupSession } from "../internal/popup-session";
import { activeElementInRoot } from "../shared/dom-root";
import { registerFieldControlId } from "../internal/field-control-context";
import {
  createChangeDetails,
  type ChangeDetails,
  type InputChangeReason,
  type PopupChangeReason,
  type SelectionChangeReason,
} from "../shared/change-details";
import { elementId } from "../shared/element-id";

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
  attach(element: HTMLElement, settings: Partial<PopupEngineOptions>): () => void;
}
interface ItemScope {
  scope: Scope;
  item: ReadableSignal<ComboboxItemData | undefined>;
  state: ComboboxItemState;
}
const context = createContext<Scope | null>(null);
const itemContext = createContext<ItemScope | null>(null);
function useCombobox() {
  const scope = useContext(context);
  if (!scope) throw new Error("Combobox parts require an Combobox");
  return scope;
}
function useItem() {
  const scope = useContext(itemContext);
  if (!scope) throw new Error("Combobox item parts require an ComboboxItem");
  return scope;
}
const development =
  (globalThis as { process?: { env?: { NODE_ENV?: string } } }).process?.env?.NODE_ENV !==
  "production";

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
  if (development && value !== undefined && authoredDefaultValue !== undefined)
    console.warn("Combobox received both value and defaultValue; value owns the state.");
  if (development && open !== undefined && authoredDefaultOpen !== undefined)
    console.warn("Combobox received both open and defaultOpen; open owns the state.");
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
  const localOpen = signal(defaultOpen);
  const hasEmpty = signal(false);
  const requested = open === undefined ? localOpen : open;
  const active = signal<string | null>(null);
  const warned = new Set<string>();
  const warn = (key: string, message: string) => {
    if (development && !warned.has(key)) {
      warned.add(key);
      console.warn(message);
    }
  };
  const records = derived(() => {
    const data = uniqueListboxItems(unwrap(items), (item) => item.value);
    for (const key of data.duplicates)
      warn(
        `duplicate:${key}`,
        `Combobox ${base}: duplicate item value ${JSON.stringify(key)} cannot be selected.`,
      );
    return data.items;
  });
  const hasPopupContent = () =>
    records.value.length > 0 || !!unwrap(loading) || (hasEmpty.value && draft.value.trim() !== "");
  const state: ComboboxState = {
    value: derived(() => unwrap(value === undefined ? localValue : value)),
    inputValue: draft,
    open: derived(
      () => !!unwrap(requested) && !unwrap(disabled) && !unwrap(readOnly) && hasPopupContent(),
    ),
    disabled: derived(() => !!unwrap(disabled)),
    readOnly: derived(() => !!unwrap(readOnly)),
  };
  const eligible = derived(() =>
    records.value.find((item) => item.value === state.value.value && !item.disabled),
  );
  const submitted = derived(() => {
    const item = eligible.value;
    return item &&
      (!enhanced.value || (!compositionDirty.value && draft.value === (item.label ?? item.value)))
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
  let alive = true;
  const session = createPopupSession<ComboboxOpenChangeReason, ComboboxResult>(
    requested,
    (origin) => ({
      ...origin,
      value: state.value.value,
    }),
  );
  const elements = new Map<string, Set<HTMLElement>>();
  const elementRevision = signal(0);
  const elementFor = (key: string) => {
    const found = elements.get(key);
    return found?.size === 1 ? [...found][0] : undefined;
  };
  const listbox = createListbox({
    id: base,
    focus: "virtual",
    loop: true,
    highlighted: active,
    get controller() {
      return scope.input ?? undefined;
    },
    items: () =>
      records.value.flatMap((item) => {
        const el = elementFor(item.value);
        return el
          ? [{ key: item.value, label: item.label ?? item.value, disabled: item.disabled, el }]
          : [];
      }),
  });
  const canWrite = () =>
    !state.disabled.value &&
    !state.readOnly.value &&
    !scope.input?.matches(":disabled") &&
    !scope.native?.matches(":disabled");
  const requestValue = (
    next: string | null,
    reason: ComboboxValueChangeReason,
    event?: Event,
    source?: "agent",
  ) => {
    if (!canWrite() || next === state.value.value || (value !== undefined && !onValueChange))
      return false;
    if (next !== null && !records.value.some((item) => item.value === next && !item.disabled))
      return false;
    const details = createChangeDetails(reason, event, source);
    onValueChange?.(next, details);
    if (details.canceled) return false;
    if (value === undefined || state.value.value === next) lastWrite = ++revision;
    if (value === undefined) localValue.value = next;
    if (state.value.value === next) {
      const item = records.value.find((item) => item.value === next && !item.disabled);
      draft.value = item ? (item.label ?? item.value) : "";
      draftDirty = false;
    }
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
  let tabClosing = false;
  const requestOpen = (
    next: boolean,
    reason: ComboboxOpenChangeReason,
    event?: Event,
    source?: "agent",
  ) => {
    if (next) tabClosing = false;
    if (
      (next && !canWrite()) ||
      next === !!unwrap(requested) ||
      (open !== undefined && !onOpenChange)
    )
      return false;
    if (
      !next &&
      (reason === "escape-key" || reason === "outside-press" || reason === "focus-out")
    ) {
      if (event) onDismissAttempt?.({ reason, event });
      if (!unwrap(dismissible)) return false;
    }
    const details = createChangeDetails(reason, event, source);
    const apply = () => {
      onOpenChange?.(next, details);
      if (details.canceled) return false;
      if (next && reason === "arrow-key" && open === undefined && !hasPopupContent()) return false;
      if (open === undefined) localOpen.value = next;
      popup.sync();
      return true;
    };
    return next ? apply() : session.close(details, apply);
  };
  const reveal = (key: string) =>
    queueMicrotask(() => {
      if (alive) elementFor(key)?.scrollIntoView?.({ block: "nearest" });
    });
  const keydown = (event: KeyboardEvent) => {
    if (!canWrite() || event.isComposing || event.keyCode === 229) return;
    const unmodified = !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
    const altOpen = event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (!state.open.value) {
        if (!unmodified && !altOpen) return;
        if (!requestOpen(true, "arrow-key", event)) return;
        event.preventDefault();
        if (unmodified) {
          const key = event.key;
          queueMicrotask(() => {
            if (!alive || !state.open.value || !scope.input) return;
            const Keyboard = scope.input.ownerDocument.defaultView!.KeyboardEvent;
            if (
              listbox.keydown(new Keyboard("keydown", { key, cancelable: true })) &&
              active.value !== null
            )
              reveal(active.value);
          });
        }
        return;
      }
      if (!unmodified) return;
      if (listbox.keydown(event) && active.value !== null) reveal(active.value);
    } else if (
      (event.key === "Home" || event.key === "End") &&
      unmodified &&
      state.open.value &&
      active.value !== null
    ) {
      if (listbox.keydown(event) && active.value !== null) reveal(active.value);
    } else if (event.key === "Enter" && unmodified) {
      if (!state.open.value || active.value === null || !elementFor(active.value)) return;
      event.preventDefault();
      scope.accept(active.value, event);
    } else if (event.key === "Escape" && state.open.value) {
      event.preventDefault();
      requestOpen(false, "escape-key", event);
    } else if (
      event.key === "Tab" &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey &&
      state.open.value
    ) {
      tabClosing = true;
      queueMicrotask(() => {
        tabClosing = false;
      });
      requestOpen(false, "focus-out", event);
    }
  };
  const popup = createPopup({
    getOpen: () => state.open.value,
    anchor: () => scope.input,
    requestClose: (reason, event) => {
      if (reason === "focus-out" && tabClosing) {
        tabClosing = false;
        return false;
      }
      return requestOpen(false, reason, event);
    },
  });
  const scope: Scope = {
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
    records,
    active,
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
    requestOpen,
    keydown,
    hasEmpty,
    activeId: () => {
      void elementRevision.value;
      return state.open.value ? listbox.activeId() : undefined;
    },
    idForKey: listbox.idForKey,
    register(key, element) {
      let entries = elements.get(key);
      if (!entries) elements.set(key, (entries = new Set()));
      entries.add(element);
      elementRevision.value++;
      if (entries.size > 1)
        warn(
          `rendered:${key}`,
          `Combobox ${base}: multiple rendered items use value ${JSON.stringify(key)}.`,
        );
      if (!records.value.some((item) => item.value === key))
        warn(
          `missing:${key}`,
          `Combobox ${base}: no unique item has value ${JSON.stringify(key)}.`,
        );
      return () => {
        entries!.delete(element);
        if (!entries!.size) elements.delete(key);
        elementRevision.value++;
      };
    },
    accept(key, event) {
      const item = records.value.find((item) => item.value === key && !item.disabled);
      if (!item || !elementFor(key)) return;
      const same = item.value === state.value.value;
      const accepted = same || requestValue(item.value, "item-press", event);
      if (!accepted) return;
      if (same) {
        draft.value = item.label ?? item.value;
        draftDirty = false;
        invalidated.value = false;
      }
      scope.editing?.clearComposition();
      compositionDirty.value = false;
      if (scope.input) scope.input.value = draft.value;
      syncNative();
      requestOpen(false, "item-press", event);
    },
    attach(element, settings) {
      popup.configure(settings);
      return popup.attach(element);
    },
  };
  const offOpen = state.open.subscribe((next) => {
    if (!next) active.value = null;
    popup.sync();
  });
  const offAvailability = derived(() => state.disabled.value || state.readOnly.value).subscribe(
    (unavailable) => {
      if (unavailable && open === undefined && localOpen.value) {
        requestOpen(false, "imperative");
        if (localOpen.value) {
          localOpen.value = false;
          popup.sync();
        }
      }
    },
  );
  const offItems = isSignal(items)
    ? items.subscribe(() => {
        if (
          active.value !== null &&
          !records.value.some((item) => item.value === active.value && !item.disabled)
        )
          active.value = null;
        if (
          !draftDirty &&
          !compositionDirty.value &&
          !scope.editing?.composing &&
          draft.value === "" &&
          eligible.value
        ) {
          draft.value = eligible.value.label ?? eligible.value.value;
          syncNative();
        }
      })
    : () => {};
  const reconcileNativeItems = isSignal(items)
    ? items.subscribe(() => {
        queueMicrotask(() => {
          if (alive) syncNative();
        });
      })
    : () => {};
  const offValue = isSignal(value)
    ? value.subscribe((next) => {
        const item = records.value.find((item) => item.value === next && !item.disabled);
        draft.value = item ? (item.label ?? item.value) : "";
        draftDirty = false;
      })
    : () => {};
  const offSubmitted = submittedIndex.subscribe(() => {
    queueMicrotask(() => {
      if (alive && scope.native) scope.native.selectedIndex = selectedIndex();
    });
  });
  const focus = () => {
    const input = scope.input;
    if (
      !input?.isConnected ||
      state.disabled.value ||
      input.matches(":disabled") ||
      activeElementInRoot(input) === input
    )
      return false;
    input.focus();
    return activeElementInRoot(input) === input;
  };
  const unbindController = comboboxController.bind(controller, {
    getValue: () => state.value.value,
    isOpen: () => state.open.value,
    setValue: (next, options) =>
      requestValue(next, options?.reason ?? "imperative", options?.event),
    setOpen: (next, options) => requestOpen(next, options?.reason ?? "imperative", options?.event),
    close: () => requestOpen(false, "imperative"),
    focus,
    open: (options) =>
      session.open(options?.signal, {
        show: () => requestOpen(true, "imperative"),
        hide: () => requestOpen(false, "imperative"),
        focus,
      }),
  });
  component.onCleanup(() => {
    alive = false;
    offOpen();
    offAvailability();
    offItems();
    reconcileNativeItems();
    offValue();
    offSubmitted();
    listbox.dispose();
    session.dispose();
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
                    draftDirty = false;
                    const item = eligible.value;
                    draft.value = item ? (item.label ?? item.value) : "";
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
    id: deferStaticAttribute(
      derived(() => (scope.enhanced.value ? scope.inputId.value : undefined)),
    ),
    hidden: derived(() => !scope.enhanced.value),
    type: "text",
    autoComplete: props.autoComplete ?? scope.rootProps.autoComplete ?? "off",
    role: "combobox",
    name: undefined,
    form: scope.form,
    required: undefined,
    disabled: scope.state.disabled,
    readOnly: scope.state.readOnly,
    "data-required": derived(() => !!unwrap(scope.required)),
    "data-disabled": scope.state.disabled,
    "data-readonly": scope.state.readOnly,
    "data-invalid": derived(() => {
      const invalid = unwrap(props["aria-invalid"] ?? scope.rootProps["aria-invalid"]);
      return invalid === undefined ? scope.invalid.value : invalid === true || invalid === "true";
    }),
    "aria-autocomplete": "list",
    "aria-required": derived(() => (unwrap(scope.required) ? "true" : undefined)),
    "aria-haspopup": "listbox",
    "aria-expanded": derived(() => String(scope.state.open.value)),
    "aria-controls": deferStaticAttribute(scope.listId),
    "aria-activedescendant": derived(() => scope.activeId()),
    "aria-describedby": props["aria-describedby"] ?? scope.rootProps["aria-describedby"],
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
  const bindings: Props = {
    ...props,
    type: "button",
    disabled: derived(() => scope.state.disabled.value || scope.state.readOnly.value),
    tabIndex: -1,
    "aria-label":
      props["aria-label"] ?? derived(() => unwrap(scope.labels)?.trigger ?? "Show suggestions"),
    "aria-expanded": derived(() => String(scope.state.open.value)),
    onMouseDown: (event: MouseEvent) => {
      if (typeof props.onMouseDown === "function") props.onMouseDown(event);
      if (!event.defaultPrevented) event.preventDefault();
    },
    onClick: (event: MouseEvent) => {
      if (typeof props.onClick === "function") props.onClick(event);
      if (!event.defaultPrevented) {
        scope.requestOpen(!scope.state.open.value, "trigger-press", shortcutOrigin(event));
        scope.input?.focus();
      }
    },
    ref: [
      composePartRef(scope.parts.trigger),
      ref,
      (element: HTMLElement) => registerPopupShortcut(element, shortcut),
    ],
    children,
  };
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
export function ComboboxList({ render, ref, children, ...props }: ComboboxPartProps) {
  const scope = useCombobox();
  scope.listId.value = typeof props.id === "string" ? props.id : `${scope.base}-list`;
  const bindings: Props = {
    ...props,
    id: scope.listId,
    role: "listbox",
    "aria-label": props["aria-label"] ?? derived(() => unwrap(scope.labels)?.list ?? "Suggestions"),
    ref: [composePartRef(scope.parts.list), ref],
    children:
      children ??
      keyed(
        scope.records,
        (item) => item.value,
        (item) => (
          <ComboboxItem value={item.value.value}>
            <ComboboxItemLabel />
            <ComboboxItemDescription />
          </ComboboxItem>
        ),
      ),
  };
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
  const bindings: Props = {
    ...props,
    id: scope.idForKey(value),
    role: "option",
    "aria-selected": derived(() => String(state.selected.value)),
    "aria-disabled": derived(() => (state.itemDisabled.value ? "true" : undefined)),
    "data-selected": state.selected,
    "data-highlighted": state.highlighted,
    "data-disabled": state.itemDisabled,
    hidden: derived(() => !item.value),
    onMouseDown: (event: MouseEvent) => {
      if (typeof props.onMouseDown === "function") props.onMouseDown(event);
      if (!event.defaultPrevented) event.preventDefault();
    },
    onClick: (event: MouseEvent) => {
      if (typeof props.onClick === "function") props.onClick(event);
      if (!event.defaultPrevented) scope.accept(value, shortcutOrigin(event));
    },
    ref: [
      composePartRef(scope.parts.item),
      ref,
      (element: HTMLElement) => scope.register(value, element),
      (element: HTMLElement) =>
        registerPopupShortcut(element, shortcut, () => scope.state.open.value),
    ],
    children: (
      <itemContext.Provider value={{ scope, item, state }}>
        {children ?? [<ComboboxItemLabel />, <ComboboxItemDescription />]}
      </itemContext.Provider>
    ),
  };
  return render ? render(bindings, state) : <div {...bindings} />;
}
export function ComboboxItemLabel({ render, ref, children, ...props }: ComboboxItemPartProps) {
  const item = useItem();
  const bindings: Props = {
    ...props,
    ref: [composePartRef(item.scope.parts.itemLabel), ref],
    children: children ?? derived(() => item.item.value?.label ?? item.item.value?.value ?? ""),
  };
  return render ? render(bindings, item.state) : <span {...bindings} />;
}
export function ComboboxItemDescription({
  render,
  ref,
  children,
  ...props
}: ComboboxItemPartProps) {
  const item = useItem();
  const bindings: Props = {
    ...props,
    hidden: derived(() => children === undefined && !item.item.value?.description),
    ref: [composePartRef(item.scope.parts.itemDescription), ref],
    children: children ?? derived(() => item.item.value?.description ?? ""),
  };
  return render ? render(bindings, item.state) : <span {...bindings} />;
}
export function ComboboxEmpty({ render, ref, children, ...props }: ComboboxPartProps) {
  const scope = useCombobox();
  scope.hasEmpty.value = true;
  const bindings: Props = {
    ...props,
    hidden: derived(
      () =>
        !!unwrap(scope.loading) ||
        scope.records.value.length > 0 ||
        !scope.state.inputValue.value.trim(),
    ),
    ref: [
      composePartRef(scope.parts.empty),
      ref,
      () => () => {
        scope.hasEmpty.value = false;
      },
    ],
    children: children ?? derived(() => unwrap(scope.labels)?.empty ?? "No matching suggestions"),
  };
  return render ? render(bindings, scope.state) : <p {...bindings} />;
}
export function ComboboxStatus({ render, ref, children, ...props }: ComboboxPartProps) {
  const scope = useCombobox();
  const bindings: Props = {
    ...props,
    role: "status",
    hidden: derived(() => !unwrap(scope.loading)),
    ref: [composePartRef(scope.parts.status), ref],
    children: children ?? derived(() => unwrap(scope.labels)?.loading ?? "Loading suggestions"),
  };
  return render ? render(bindings, scope.state) : <p {...bindings} />;
}
