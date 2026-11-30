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
import { bindAgentActions } from "../internal/agent-actions";
import {
  createPopup,
  registerPopupShortcut,
  type PopupEngineOptions,
  type PopupAnchor,
} from "../internal/popup";
import { shortcutOrigin } from "../internal/shortcuts";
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
const controllers = new WeakMap<AutocompleteController, AutocompleteController>();
export function createAutocompleteController(): AutocompleteController {
  const controller: AutocompleteController = {
    getValue: () => controllers.get(controller)?.getValue() ?? "",
    isOpen: () => controllers.get(controller)?.isOpen() ?? false,
    setValue: (next, options) => controllers.get(controller)?.setValue(next, options) ?? false,
    setOpen: (next, options) => controllers.get(controller)?.setOpen(next, options) ?? false,
    open: (options) =>
      controllers.get(controller)?.open(options) ??
      Promise.resolve({ reason: "unmount", source: "programmatic", value: "" }),
    close: () => controllers.get(controller)?.close() ?? false,
    focus: () => controllers.get(controller)?.focus() ?? false,
  };
  return controller;
}
export interface AutocompleteProps extends Props {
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
  name?: string;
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
  state: AutocompleteState;
  base: string;
  inputId: ReadableSignal<string>;
  inputIdInput: ReturnType<typeof signal<MaybeSignal<string | undefined>>>;
  listId: ReturnType<typeof signal<string>>;
  rootProps: Props;
  name?: string;
  form?: string;
  required: MaybeSignal<boolean>;
  loading: MaybeSignal<boolean>;
  hasEmpty: ReturnType<typeof signal<boolean>>;
  records: ReadableSignal<readonly AutocompleteItemData[]>;
  active: ReturnType<typeof signal<string | null>>;
  input: HTMLInputElement | null;
  requestValue(
    value: string,
    reason: AutocompleteValueChangeReason,
    event?: Event,
    source?: "agent",
  ): boolean;
  reset(): void;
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

/** A free-text input with host-provided suggestions. */
export function Autocomplete(
  {
    id: providedId,
    items,
    suggestions: _suggestions,
    onAccept: _onAccept,
    loadingMessage: _loadingMessage,
    listLabel: _listLabel,
    emptyMessage: _emptyMessage,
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
  const defaultValue = authoredDefaultValue ?? "";
  const defaultOpen = authoredDefaultOpen ?? false;
  const base = typeof providedId === "string" ? providedId : elementId("autocomplete");
  const inputIdInput = signal<MaybeSignal<string | undefined>>(providedId ?? base);
  const localValue = signal(defaultValue);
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
  const state: AutocompleteState = {
    value: derived(() => unwrap(value === undefined ? localValue : value)),
    open: derived(
      () =>
        !!unwrap(requested) &&
        !unwrap(disabled) &&
        !unwrap(readOnly) &&
        (records.value.length > 0 ||
          !!unwrap(loading) ||
          (hasEmpty.value &&
            (value === undefined ? localValue.value : unwrap(value)).trim() !== "")),
    ),
    disabled: derived(() => !!unwrap(disabled)),
    readOnly: derived(() => !!unwrap(readOnly)),
  };
  let alive = true;
  let pending: ((result: AutocompleteResult) => void) | undefined;
  let pendingCleanup = () => {};
  let closeResult: AutocompleteResult | undefined;
  const finish = (result: AutocompleteResult) => {
    const resolve = pending;
    pending = undefined;
    pendingCleanup();
    pendingCleanup = () => {};
    resolve?.(result);
  };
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
    if (!canWrite() || next === state.value.value || (value !== undefined && !onValueChange))
      return false;
    const details = createChangeDetails(reason, event, source);
    onValueChange?.(next, details);
    if (details.canceled) return false;
    if (value === undefined) localValue.value = next;
    return true;
  };
  const requestOpen = (
    next: boolean,
    reason: AutocompleteOpenChangeReason,
    event?: Event,
    source?: "agent",
  ) => {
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
    onOpenChange?.(next, details);
    if (details.canceled) return false;
    if (!next) closeResult = { reason, source: details.source, value: state.value.value };
    if (open === undefined) localOpen.value = next;
    if (!next) active.value = null;
    popup.sync();
    if (!next && !state.open.value && pending) {
      finish(closeResult!);
      closeResult = undefined;
    }
    return true;
  };
  const reveal = (key: string) =>
    queueMicrotask(() => {
      if (alive) elementFor(key)?.scrollIntoView?.({ block: "nearest" });
    });
  const keydown = (event: KeyboardEvent) => {
    if (!canWrite() || event.isComposing) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (!state.open.value) {
        requestOpen(true, "arrow-key", event);
        event.preventDefault();
        if (!event.altKey && !event.ctrlKey && !event.metaKey) {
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
      if (listbox.keydown(event) && active.value !== null) reveal(active.value);
    } else if ((event.key === "Home" || event.key === "End") && active.value !== null) {
      if (listbox.keydown(event) && active.value !== null) reveal(active.value);
    } else if (event.key === "Enter") {
      if (!state.open.value || active.value === null || !elementFor(active.value)) return;
      event.preventDefault();
      scope.accept(active.value, event);
    } else if (event.key === "Escape" && state.open.value) {
      event.preventDefault();
      requestOpen(false, "escape-key", event);
    } else if (event.key === "Tab" && state.open.value) requestOpen(false, "focus-out", event);
  };
  const popup = createPopup({
    getOpen: () => state.open.value,
    anchor: () => scope.input,
    requestClose: (reason, event) => requestOpen(false, reason, event),
  });
  const scope: Scope = {
    parts: component.parts,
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
    reset() {
      if (value === undefined) localValue.value = defaultValue;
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
      const accepted =
        item.value === state.value.value || requestValue(item.value, "item-press", event);
      if (scope.input) scope.input.value = state.value.value;
      if (accepted) requestOpen(false, "item-press", event);
    },
    attach(element, settings) {
      popup.configure(settings);
      return popup.attach(element);
    },
  };
  const offOpen = state.open.subscribe((next) => {
    popup.sync();
    if (!next && pending && !unwrap(requested)) {
      finish(
        closeResult ?? { reason: "imperative", source: "programmatic", value: state.value.value },
      );
      closeResult = undefined;
    }
  });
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
  if (controller) {
    if (controllers.has(controller))
      throw new Error("An Autocomplete controller can control one mounted Autocomplete");
    controllers.set(controller, {
      getValue: () => state.value.value,
      isOpen: () => state.open.value,
      setValue: (next, options) =>
        requestValue(next, options?.reason ?? "imperative", options?.event),
      setOpen: (next, options) =>
        requestOpen(next, options?.reason ?? "imperative", options?.event),
      close: () => requestOpen(false, "imperative"),
      focus,
      open(options) {
        if (pending) finish({ reason: "abort", source: "programmatic", value: state.value.value });
        if (options?.signal?.aborted)
          return Promise.resolve({
            reason: "abort",
            source: "programmatic",
            value: state.value.value,
          });
        return new Promise((resolve) => {
          pending = resolve;
          const abort = () => {
            finish({ reason: "abort", source: "programmatic", value: state.value.value });
            requestOpen(false, "imperative");
          };
          options?.signal?.addEventListener("abort", abort, { once: true });
          pendingCleanup = () => options?.signal?.removeEventListener("abort", abort);
          if (!unwrap(requested) && !requestOpen(true, "imperative"))
            finish({ reason: "imperative", source: "programmatic", value: state.value.value });
          else focus();
        });
      },
    });
  }
  component.onCleanup(() => {
    alive = false;
    offOpen();
    offItems();
    listbox.dispose();
    finish({ reason: "unmount", source: "programmatic", value: state.value.value });
    if (controller) controllers.delete(controller);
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
  let composing = false;
  const composingState = signal(false);
  const compositionValue = signal(scope.state.value.value);
  const displayedValue = derived(() =>
    composingState.value ? compositionValue.value : scope.state.value.value,
  );
  let compositionFinished = false;
  let previousSelection:
    | {
        start: number | null;
        end: number | null;
        direction: "forward" | "backward" | "none" | null;
      }
    | undefined;
  let keyboard: KeyboardEvent | undefined;
  const applyInput = (event: Event) => {
    const input = event.currentTarget as HTMLInputElement;
    if (!event.defaultPrevented)
      scope.requestValue(
        input.value,
        "input-edit",
        keyboard && event.timeStamp - keyboard.timeStamp < 750 ? keyboard : event,
      );
    keyboard = undefined;
    if (input.value !== scope.state.value.value) {
      input.value = scope.state.value.value;
      if (
        previousSelection?.start !== null &&
        previousSelection?.start !== undefined &&
        previousSelection.end !== null
      )
        input.setSelectionRange(
          previousSelection.start,
          previousSelection.end,
          previousSelection.direction ?? undefined,
        );
    }
    previousSelection = undefined;
    scope.active.value = null;
    scope.requestOpen(true, "input-edit", event);
  };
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
    "data-invalid": derived(() => {
      const invalid = unwrap(props["aria-invalid"] ?? scope.rootProps["aria-invalid"]);
      return invalid === true || invalid === "true";
    }),
    "aria-autocomplete": "list",
    "aria-haspopup": "listbox",
    "aria-expanded": derived(() => String(scope.state.open.value)),
    "aria-controls": deferStaticAttribute(scope.listId),
    "aria-activedescendant": derived(() => scope.activeId()),
    "aria-describedby": props["aria-describedby"] ?? scope.rootProps["aria-describedby"],
    "aria-invalid": props["aria-invalid"] ?? scope.rootProps["aria-invalid"],
    value: displayedValue,
    onBeforeInput(event: InputEvent) {
      if (typeof props.onBeforeInput === "function") props.onBeforeInput(event);
      const input = event.currentTarget as HTMLInputElement;
      if (!composing || !previousSelection)
        previousSelection = {
          start: input.selectionStart,
          end: input.selectionEnd,
          direction: input.selectionDirection,
        };
    },
    onInput(event: Event) {
      if (typeof props.onInput === "function") props.onInput(event);
      if (composing || (event as InputEvent).isComposing) return;
      if (compositionFinished) {
        compositionFinished = false;
        if ((event.currentTarget as HTMLInputElement).value === scope.state.value.value) return;
      }
      applyInput(event);
    },
    onCompositionStart(event: CompositionEvent) {
      compositionValue.value = (event.currentTarget as HTMLInputElement).value;
      composing = true;
      composingState.value = true;
      if (typeof props.onCompositionStart === "function") props.onCompositionStart(event);
    },
    onCompositionEnd(event: CompositionEvent) {
      composing = false;
      if (typeof props.onCompositionEnd === "function") props.onCompositionEnd(event);
      applyInput(event);
      composingState.value = false;
      compositionFinished = true;
    },
    onKeyDown(event: KeyboardEvent) {
      if (typeof props.onKeyDown === "function") props.onKeyDown(event);
      keyboard = event.defaultPrevented ? undefined : event;
      if (!event.defaultPrevented && !composing) scope.keydown(event);
    },
    ref: [
      composePartRef(scope.parts.input),
      () => releaseFieldId,
      ref,
      (element: HTMLInputElement) => {
        scope.input = element;
        let active = true;
        let owner: HTMLFormElement | null = null;
        let timer: ReturnType<typeof setTimeout> | undefined;
        element.defaultValue = scope.state.value.value;
        const reset = (event: Event) => {
          clearTimeout(timer);
          timer = setTimeout(() => {
            if (!active || event.defaultPrevented) return;
            scope.reset();
            element.value = scope.state.value.value;
            scope.requestOpen(false, "imperative");
          }, 0);
        };
        queueMicrotask(() => {
          if (active) {
            owner = element.form;
            owner?.addEventListener("reset", reset);
          }
        });
        return () => {
          active = false;
          clearTimeout(timer);
          owner?.removeEventListener("reset", reset);
          if (scope.input === element) scope.input = null;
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
    "aria-label": props["aria-label"] ?? "Show suggestions",
    "aria-expanded": derived(() => String(scope.state.open.value)),
    onMouseDown: (event: MouseEvent) => event.preventDefault(),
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
    "aria-label": props["aria-label"] ?? "Suggestions",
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
    children: children ?? "No matching suggestions",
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
    children: children ?? "Loading suggestions",
  };
  return render ? render(bindings, scope.state) : <p {...bindings} />;
}
