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
import { normalizeSingleLineText } from "../internal/text-control";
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
const development =
  (globalThis as { process?: { env?: { NODE_ENV?: string } } }).process?.env?.NODE_ENV !==
  "production";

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
  if (development && value !== undefined && authoredDefaultValue !== undefined)
    console.warn("Autocomplete received both value and defaultValue; value owns the state.");
  if (development && open !== undefined && authoredDefaultOpen !== undefined)
    console.warn("Autocomplete received both open and defaultOpen; open owns the state.");
  const defaultValue = normalizeSingleLineText(authoredDefaultValue ?? "");
  const defaultOpen = authoredDefaultOpen ?? false;
  const base = typeof providedId === "string" ? providedId : elementId("autocomplete");
  const inputIdInput = signal<MaybeSignal<string | undefined>>(providedId ?? base);
  const localValue = signal(defaultValue);
  let revision = 0;
  let lastWrite = 0;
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
        `Autocomplete ${base}: duplicate item value ${JSON.stringify(key)} cannot be selected.`,
      );
    return data.items;
  });
  const text = derived(() =>
    value === undefined ? localValue.value : normalizeSingleLineText(unwrap(value)),
  );
  const hasPopupContent = () =>
    records.value.length > 0 || !!unwrap(loading) || (hasEmpty.value && text.value.trim() !== "");
  const state: AutocompleteState = {
    value: text,
    open: derived(
      () => !!unwrap(requested) && !unwrap(disabled) && !unwrap(readOnly) && hasPopupContent(),
    ),
    disabled: derived(() => !!unwrap(disabled)),
    readOnly: derived(() => !!unwrap(readOnly)),
  };
  let alive = true;
  const session = createPopupSession<AutocompleteOpenChangeReason, AutocompleteResult>(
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
    !state.disabled.value && !state.readOnly.value && !scope.input?.matches(":disabled");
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
  let tabClosing = false;
  const requestOpen = (
    next: boolean,
    reason: AutocompleteOpenChangeReason,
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
    listId: signal(`${base}-list`),
    rootProps: props,
    name,
    form,
    required,
    loading,
    records,
    active,
    input: null,
    requestValue,
    requestOpen,
    keydown,
    hasEmpty,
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
          `Autocomplete ${base}: multiple rendered items use value ${JSON.stringify(key)}.`,
        );
      if (!records.value.some((item) => item.value === key))
        warn(
          `missing:${key}`,
          `Autocomplete ${base}: no unique item has value ${JSON.stringify(key)}.`,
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
      const next = normalizeSingleLineText(item.value);
      const accepted = next === state.value.value || requestValue(next, "item-press", event);
      if (!accepted) return;
      scope.editing?.clearComposition();
      if (scope.input) scope.input.value = state.value.value;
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
      })
    : () => {};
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
  const unbindController = autocompleteController.bind(controller, {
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
    id: deferStaticAttribute(scope.inputId),
    type: "text",
    autoComplete: props.autoComplete ?? scope.rootProps.autoComplete ?? "off",
    role: "combobox",
    name: scope.name,
    form: scope.form,
    required: scope.required,
    disabled: scope.state.disabled,
    readOnly: scope.state.readOnly,
    "data-required": derived(() => !!unwrap(scope.required)),
    "data-disabled": scope.state.disabled,
    "data-readonly": scope.state.readOnly,
    "data-invalid": deferStaticAttribute(derived(() => invalid.value === "true")),
    "aria-autocomplete": "list",
    "aria-haspopup": "listbox",
    "aria-expanded": derived(() => String(scope.state.open.value)),
    "aria-controls": deferStaticAttribute(scope.listId),
    "aria-activedescendant": derived(() => scope.activeId()),
    "aria-describedby": props["aria-describedby"] ?? scope.rootProps["aria-describedby"],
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
        scope.requestOpen(!scope.state.open.value, "trigger-press", event);
        scope.input?.focus();
      }
    },
    ref: [composePartRef(scope.parts.trigger), ref],
    children,
  };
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
          <AutocompleteItem value={item.value.value}>
            <AutocompleteItemLabel />
            <AutocompleteItemDescription />
          </AutocompleteItem>
        ),
      ),
  };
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
  const bindings: Props = {
    ...props,
    id: scope.idForKey(value),
    role: "option",
    "aria-selected": derived(() => String(state.highlighted.value)),
    "aria-disabled": derived(() => (state.itemDisabled.value ? "true" : undefined)),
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
        {children ?? [<AutocompleteItemLabel />, <AutocompleteItemDescription />]}
      </itemContext.Provider>
    ),
  };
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
  scope.hasEmpty.value = true;
  const bindings: Props = {
    ...props,
    hidden: derived(
      () =>
        !!unwrap(scope.loading) ||
        scope.records.value.length > 0 ||
        !scope.state.value.value.trim(),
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
