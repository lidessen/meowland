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
import { createListbox, isTypeaheadKey, uniqueListboxItems } from "../behaviors";
import { defineController } from "../internal/controller";
import { bindAgentActions } from "../internal/agent-actions";
import { bindFormReset } from "../internal/native-form";
import {
  createPopup,
  registerPopupShortcut,
  type PopupEngineOptions,
  type PopupAnchor,
} from "../internal/popup";
import { createPopupSession } from "../internal/popup-session";
import { shortcutOrigin } from "../internal/shortcuts";
import {
  createChangeDetails,
  type ChangeDetails,
  type PopupChangeReason,
  type SelectionChangeReason,
} from "../shared/change-details";
import { elementId } from "../shared/element-id";
import { activeElementInRoot } from "../shared/dom-root";
import { registerFieldControlId } from "../internal/field-control-context";
import { Icon } from "../icons/icon";

export interface SelectItemData {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
  group?: string;
}
export type SelectValueChangeReason = SelectionChangeReason;
export type SelectOpenChangeReason = PopupChangeReason | "item-press";
export interface SelectResult {
  reason: SelectOpenChangeReason | "abort" | "unmount";
  source: ChangeDetails<SelectOpenChangeReason>["source"];
  value: string | null;
}
export interface SelectController {
  getValue(): string | null;
  isOpen(): boolean;
  setValue(
    value: string | null,
    options?: { reason?: SelectValueChangeReason; event?: Event },
  ): boolean;
  setOpen(open: boolean, options?: { reason?: SelectOpenChangeReason; event?: Event }): boolean;
  open(options?: { signal?: AbortSignal }): Promise<SelectResult>;
  close(): boolean;
  focus(): boolean;
}
const selectController = defineController<SelectController>("Select", {
  getValue: null,
  isOpen: false,
  setValue: false,
  setOpen: false,
  open: () => Promise.resolve({ reason: "unmount", source: "programmatic", value: null }),
  close: false,
  focus: false,
});

export function createSelectController(): SelectController {
  return selectController.create();
}

export interface SelectState {
  readonly value: ReadableSignal<string | null>;
  readonly open: ReadableSignal<boolean>;
  readonly disabled: ReadableSignal<boolean>;
  readonly readOnly: ReadableSignal<boolean>;
}
export interface SelectItemState extends SelectState {
  readonly selected: ReadableSignal<boolean>;
  readonly highlighted: ReadableSignal<boolean>;
  readonly itemDisabled: ReadableSignal<boolean>;
}
export interface SelectProps extends Props {
  /** Item values are unique; a Signal updates an open list in place. */
  items: MaybeSignal<readonly SelectItemData[]>;
  value?: MaybeSignal<string | null>;
  defaultValue?: string | null;
  onValueChange?: (value: string | null, details: ChangeDetails<SelectValueChangeReason>) => void;
  open?: MaybeSignal<boolean>;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: ChangeDetails<SelectOpenChangeReason>) => void;
  dismissible?: MaybeSignal<boolean>;
  onDismissAttempt?: (attempt: { reason: SelectOpenChangeReason; event: Event }) => void;
  disabled?: MaybeSignal<boolean>;
  /** Live. Allows focus and submission without accepting a new selection. */
  readOnly?: MaybeSignal<boolean>;
  required?: MaybeSignal<boolean>;
  name?: string;
  form?: string;
  id?: MaybeSignal<string>;
  labels?: MaybeSignal<SelectLabels>;
  controller?: SelectController;
  render?: (props: Props, state: SelectState) => Child;
}
export interface SelectLabels {
  placeholder?: string;
  search?: string;
  empty?: string;
}
export interface SelectPartProps extends Props {
  render?: (props: Props, state: SelectState) => Child;
}
export interface SelectTriggerProps extends SelectPartProps {
  shortcut?: string;
}
export interface SelectContentProps extends SelectPartProps {
  side?: "top" | "bottom" | "left" | "right";
  align?: "start" | "center" | "end";
  sideOffset?: number;
  alignOffset?: number;
  collisionPadding?: number;
  anchor?: PopupAnchor;
}
export interface SelectItemProps extends Props {
  /** Fixed for this item's mount; it must identify exactly one root item. */
  value: string;
  shortcut?: string;
  render?: (props: Props, state: SelectItemState) => Child;
}
export interface SelectItemPartProps extends Props {
  render?: (props: Props, state: SelectItemState) => Child;
}

interface SelectScope {
  parts: Context<typeof Select>["parts"];
  state: SelectState;
  id: string;
  triggerId: ReadableSignal<string>;
  triggerIdInput: ReturnType<typeof signal<MaybeSignal<string>>>;
  contentId: ReturnType<typeof signal<string>>;
  listId: ReturnType<typeof signal<string>>;
  valueId: ReturnType<typeof signal<string>>;
  hasValuePart: ReturnType<typeof signal<boolean>>;
  required: MaybeSignal<boolean>;
  triggerProps: Props;
  labels: ReadableSignal<Required<SelectLabels>>;
  records: ReadableSignal<readonly SelectItemData[]>;
  query: ReturnType<typeof signal<string>>;
  highlighted: ReturnType<typeof signal<string | null>>;
  searching: ReturnType<typeof signal<boolean>>;
  invalid: ReturnType<typeof signal<boolean>>;
  validation: ReturnType<typeof signal<string>>;
  trigger: HTMLElement | null;
  content: HTMLElement | null;
  search: HTMLInputElement | null;
  native: HTMLSelectElement | null;
  matches(item: SelectItemData): boolean;
  eligibleSelected(): string | null;
  scrollContentToTop(): void;
  register(value: string, element: HTMLElement): () => void;
  requestValue(
    value: string | null,
    reason: SelectValueChangeReason,
    event?: Event,
    source?: "agent",
  ): boolean;
  requestOpen(
    open: boolean,
    reason: SelectOpenChangeReason,
    event?: Event,
    source?: "agent",
  ): boolean;
  choose(value: string, event?: Event): void;
  keydown(event: KeyboardEvent): void;
  focusInitial(typeahead?: string): void;
  attachContent(element: HTMLElement, settings: Partial<PopupEngineOptions>): () => void;
}
interface ItemScope {
  group: SelectScope;
  item: ReadableSignal<SelectItemData | undefined>;
  state: SelectItemState;
}
const selectContext = createContext<SelectScope | null>(null);
const itemContext = createContext<ItemScope | null>(null);
const groupContext = createContext<{
  labelId: ReturnType<typeof signal<string | undefined>>;
} | null>(null);
function useSelect() {
  const scope = useContext(selectContext);
  if (!scope) throw new Error("Select parts require a Select");
  return scope;
}
function useItem() {
  const scope = useContext(itemContext);
  if (!scope) throw new Error("Select item parts require a SelectItem");
  return scope;
}
const development =
  (globalThis as { process?: { env?: { NODE_ENV?: string } } }).process?.env?.NODE_ENV !==
  "production";

/**
 * A button-triggered single selection with composable popup and native form participation.
 * @keyboard ArrowDown, ArrowUp | Open choices from the trigger or navigate available options. The search field also passes these keys to the list.
 * @keyboard Home, End | Move to the first or last available option from the trigger or list. The search field keeps its editing behavior.
 * @keyboard PageUp, PageDown | Move through the open list by a page.
 * @keyboard Enter, Space | Open the list from the trigger or choose its active option. In the search field, only Enter is a selection key.
 * @keyboard Typing | Open the picker from its trigger. In the list, type an option label or use the search field when present.
 * @keyboard Escape | Request close of the choices.
 * @keyboard Tab | Request close and follow native focus order.
 */
export function Select(
  {
    items,
    value,
    defaultValue = null,
    onValueChange,
    open,
    defaultOpen = false,
    onOpenChange,
    dismissible = true,
    onDismissAttempt,
    disabled = false,
    readOnly = false,
    required = false,
    name,
    form,
    id: providedId,
    labels,
    controller,
    render,
    children,
    ref,
    ...props
  }: SelectProps,
  context: Context<typeof Select>,
) {
  const id = typeof providedId === "string" ? providedId : elementId("select");
  const triggerIdInput = signal<MaybeSignal<string>>(providedId ?? id);
  const localValue = signal<string | null>(defaultValue);
  let revision = 0;
  const localOpen = signal(defaultOpen);
  const current = value === undefined ? localValue : value;
  const currentOpen = open === undefined ? localOpen : open;
  const requestedOpen = () => !!unwrap(currentOpen);
  const state: SelectState = {
    value: derived(() => unwrap(current)),
    open: derived(() => !unwrap(readOnly) && !unwrap(disabled) && requestedOpen()),
    disabled: derived(() => !!unwrap(disabled)),
    readOnly: derived(() => !!unwrap(readOnly)),
  };
  const warned = new Set<string>();
  const warn = (key: string, message: string) => {
    if (development && !warned.has(key)) {
      warned.add(key);
      console.warn(message);
    }
  };
  const records = derived(() => {
    const unique = uniqueListboxItems(unwrap(items), (item) => item.value);
    for (const key of unique.duplicates)
      warn(
        `duplicate:${key}`,
        `Select ${id}: duplicate item value ${JSON.stringify(key)} cannot be selected.`,
      );
    return unique.items;
  });
  const emptyCode = derived(() => {
    let code = "\u0001";
    while (records.value.some((item) => item.value === code)) code += "\u0001";
    return code;
  });
  const nativeValue = () =>
    state.value.value === null
      ? ""
      : state.value.value === ""
        ? emptyCode.value
        : state.value.value;
  const query = signal("");
  const highlighted = signal<string | null>(null);
  const searching = signal(false);
  const invalid = signal(false);
  const validation = signal("");
  const elements = new Map<string, Set<HTMLElement>>();
  let submission: HTMLInputElement | undefined;
  let disposed = false;
  const session = createPopupSession<SelectOpenChangeReason, SelectResult>(
    currentOpen,
    (origin) => ({ ...origin, value: state.value.value }),
  );
  let pendingOpenFocus = false;
  let wasOpen = state.open.value;
  const matches = (item: SelectItemData) =>
    `${item.label} ${item.value}`
      .toLocaleLowerCase()
      .includes(query.value.trim().toLocaleLowerCase());
  const eligibleSelected = () => {
    const selected = state.value.value;
    return selected !== null &&
      records.value.some((item) => item.value === selected && !item.disabled)
      ? selected
      : null;
  };
  const scrollContentToTop = () => {
    if (scope.content) scope.content.scrollTop = 0;
  };
  const revealItem = (element: HTMLElement) => {
    const boundary = scope.content;
    if (!boundary || !boundary.contains(element)) return;
    let container: HTMLElement | null = element.parentElement;
    while (container && container !== boundary) {
      const style = container.ownerDocument.defaultView?.getComputedStyle(container);
      const scrollable = style?.overflowY === "auto" || style?.overflowY === "scroll";
      if (scrollable && container.scrollHeight > container.clientHeight) break;
      container = container.parentElement;
    }
    const scroller = container ?? boundary;
    if (scroller.scrollHeight <= scroller.clientHeight) return;
    const bounds = scroller.getBoundingClientRect();
    const item = element.getBoundingClientRect();
    const scale = bounds.height / scroller.offsetHeight || 1;
    const style = scroller.ownerDocument.defaultView?.getComputedStyle(scroller);
    const padTop =
      (parseFloat(style?.borderTopWidth ?? "0") || 0) + (parseFloat(style?.paddingTop ?? "0") || 0);
    const padBottom =
      (parseFloat(style?.borderBottomWidth ?? "0") || 0) +
      (parseFloat(style?.paddingBottom ?? "0") || 0);
    const topEdge = bounds.top + padTop * scale;
    const bottomEdge = bounds.bottom - padBottom * scale;
    if (item.top < topEdge)
      scroller.scrollTop = Math.max(
        0,
        scroller.scrollTop + Math.floor((item.top - topEdge) / scale),
      );
    else if (item.bottom > bottomEdge)
      scroller.scrollTop += Math.ceil((item.bottom - bottomEdge) / scale);
  };
  const itemElement = (key: string) => {
    const found = elements.get(key);
    return found?.size === 1 ? [...found][0] : undefined;
  };
  const listbox = createListbox({
    id,
    focus: "real",
    loop: true,
    highlighted,
    items: () =>
      records.value.flatMap((item) => {
        const el = itemElement(item.value);
        return el && matches(item)
          ? [{ key: item.value, label: item.label, disabled: item.disabled, el }]
          : [];
      }),
  });
  const highlightAndReveal = (key: string) => {
    if (!listbox.highlight(key)) return false;
    const el = itemElement(key);
    if (el) revealItem(el);
    return true;
  };
  const prepareOpen = () => {
    query.value = "";
    highlighted.value = eligibleSelected();
    scrollContentToTop();
  };
  const canInteract = () =>
    !state.disabled.value &&
    !state.readOnly.value &&
    !scope.trigger?.matches(":disabled") &&
    !scope.native?.matches(":disabled");
  const syncForm = () => {
    if (scope.native) scope.native.value = nativeValue();
    if (submission) {
      const selected = state.value.value;
      if (selected === null || name === undefined) submission.removeAttribute("name");
      else submission.name = name;
      submission.value = selected ?? "";
    }
  };
  const requestValue = (
    next: string | null,
    reason: SelectValueChangeReason,
    event?: Event,
    source?: "agent",
  ) => {
    if (!canInteract() || next === state.value.value || (value !== undefined && !onValueChange))
      return false;
    if (next !== null && !records.value.some((item) => item.value === next && !item.disabled))
      return false;
    const details = createChangeDetails(reason, event, source);
    onValueChange?.(next, details);
    if (details.canceled) return false;
    if (value === undefined) {
      revision++;
      localValue.value = next;
    }
    invalid.value = false;
    validation.value = "";
    syncForm();
    return true;
  };
  const requestOpen = (
    next: boolean,
    reason: SelectOpenChangeReason,
    event?: Event,
    source?: "agent",
  ) => {
    if (
      (next && !canInteract()) ||
      next === requestedOpen() ||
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
      if (open === undefined) localOpen.value = next;
      const isNowOpen = state.open.value;
      if (next) {
        if (isNowOpen && !wasOpen) {
          wasOpen = true;
          prepareOpen();
        }
        pendingOpenFocus = !isNowOpen;
      } else {
        pendingOpenFocus = false;
        if (!isNowOpen && wasOpen) {
          wasOpen = false;
          highlighted.value = null;
        }
      }
      popup.sync();
      return true;
    };
    return next ? apply() : session.close(details, apply);
  };
  const focusInitial = (typeahead?: string) =>
    queueMicrotask(() => {
      if (disposed || !state.open.value) return;
      if (searching.value && scope.search) {
        scope.search.focus();
        if (typeahead) {
          const end = scope.search.value.length;
          try {
            scope.search.setSelectionRange(end, end);
          } catch {
            // Non-text inputs may reject setSelectionRange.
          }
        }
      } else {
        const available = records.value.filter((item) => !item.disabled && matches(item));
        const key = available.some((item) => item.value === highlighted.value)
          ? highlighted.value
          : (available[0]?.value ?? null);
        if (typeahead && scope.trigger) {
          highlighted.value = null;
          const Keyboard = scope.trigger.ownerDocument.defaultView!.KeyboardEvent;
          listbox.keydown(new Keyboard("keydown", { key: typeahead, cancelable: true }));
          if (highlighted.value === null && key !== null) highlightAndReveal(key);
          else if (highlighted.value !== null) {
            const el = itemElement(highlighted.value);
            if (el) revealItem(el);
          }
        } else if (key !== null) highlightAndReveal(key);
      }
    });
  const keydown = (event: KeyboardEvent) => {
    if (!canInteract() || event.isComposing || event.altKey || event.ctrlKey || event.metaKey)
      return;
    const inSearch = event.target === scope.search;
    if (event.key === "Tab" && state.open.value) {
      requestOpen(false, "focus-out", event);
      return;
    }
    if (event.key === "Escape" && state.open.value) {
      event.preventDefault();
      requestOpen(false, "escape-key", event);
      return;
    }
    if (!state.open.value) {
      if (
        ["ArrowDown", "ArrowUp", "Home", "End", "Enter", " "].includes(event.key) ||
        isTypeaheadKey(event)
      ) {
        const typeahead = isTypeaheadKey(event) && event.key !== " " ? event.key : undefined;
        event.preventDefault();
        if (requestOpen(true, "trigger-press", event)) {
          const available = records.value.filter((item) => !item.disabled);
          if (event.key === "Home") highlighted.value = available[0]?.value ?? null;
          else if (
            event.key === "End" ||
            (event.key === "ArrowUp" && !available.some((item) => item.value === state.value.value))
          )
            highlighted.value = available.at(-1)?.value ?? null;
          if (typeahead && searching.value) {
            query.value = typeahead;
            highlighted.value = available.find((item) => matches(item))?.value ?? null;
          }
          focusInitial(typeahead);
        }
      }
      return;
    }
    if (inSearch && !["ArrowDown", "ArrowUp", "Enter"].includes(event.key)) return;
    if (event.key === "Enter" || (event.key === " " && !inSearch)) {
      const available = records.value.filter((item) => !item.disabled && matches(item));
      const selected = available.some((item) => item.value === highlighted.value)
        ? highlighted.value!
        : available[0]?.value;
      if (selected !== undefined) {
        event.preventDefault();
        scope.choose(selected, event);
      }
      return;
    }
    if (inSearch && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
      const current = highlighted.value;
      if (current !== null && highlightAndReveal(current)) {
        event.preventDefault();
        return;
      }
    }
    if (listbox.keydown(event) && highlighted.value !== null) {
      const el = itemElement(highlighted.value);
      if (el) revealItem(el);
    }
  };
  const popup = createPopup({
    getOpen: () => state.open.value,
    anchor: () => scope.trigger,
    requestClose: (reason, event) => requestOpen(false, reason, event),
  });
  const scope: SelectScope = {
    parts: context.parts,
    state,
    id,
    triggerId: derived(() => unwrap(triggerIdInput.value)),
    triggerIdInput,
    contentId: signal(`${id}-panel`),
    listId: signal(`${id}-list`),
    valueId: signal(`${id}-value`),
    hasValuePart: signal(false),
    required,
    triggerProps: props,
    labels: derived(() => ({
      placeholder: unwrap(labels)?.placeholder ?? "Select an option",
      search: unwrap(labels)?.search ?? "Search options",
      empty: unwrap(labels)?.empty ?? "No matching options",
    })),
    records,
    query,
    highlighted,
    searching,
    invalid,
    validation,
    trigger: null,
    content: null,
    search: null,
    native: null,
    matches,
    eligibleSelected,
    scrollContentToTop,
    register(key, element) {
      let entries = elements.get(key);
      if (!entries) elements.set(key, (entries = new Set()));
      entries.add(element);
      if (entries.size > 1)
        warn(
          `rendered:${key}`,
          `Select ${id}: multiple rendered items use value ${JSON.stringify(key)}.`,
        );
      if (!records.value.some((item) => item.value === key))
        warn(
          `missing:${key}`,
          `Select ${id}: rendered item ${JSON.stringify(key)} is not a unique record in items.`,
        );
      return () => {
        entries!.delete(element);
        if (!entries!.size) elements.delete(key);
      };
    },
    requestValue,
    requestOpen,
    keydown,
    focusInitial,
    choose(key, event) {
      if (!canInteract()) return;
      const record = records.value.find((item) => item.value === key);
      if (!record || record.disabled || !matches(record) || !itemElement(key)) return;
      const accepted = key === state.value.value || requestValue(key, "item-press", event);
      if (accepted) requestOpen(false, "item-press", event);
    },
    attachContent(element, settings) {
      popup.configure(settings);
      return popup.attach(element);
    },
  };
  if (wasOpen) highlighted.value = eligibleSelected();
  const unsubscribeOpen = state.open.subscribe((next) => {
    const opened = !wasOpen && next;
    wasOpen = next;
    if (opened) {
      prepareOpen();
      popup.sync();
      if (pendingOpenFocus) {
        pendingOpenFocus = false;
        focusInitial();
      }
      return;
    }
    if (!next) highlighted.value = null;
    popup.sync();
  });
  const unsubscribeValue = state.value.subscribe((next) => {
    if (!state.open.value || next === null) return;
    const entry = records.value.find((item) => item.value === next && !item.disabled);
    if (!entry || !matches(entry) || highlighted.value === next) return;
    const active = scope.trigger ? activeElementInRoot(scope.trigger) : null;
    const focusInList = !!active && active !== scope.search && !!scope.content?.contains(active);
    if (focusInList) highlightAndReveal(next);
    else highlighted.value = next;
  });
  const unsubscribeItems = isSignal(items)
    ? items.subscribe(() => {
        const hadFocusInList =
          !!scope.content &&
          !!scope.trigger &&
          scope.content.contains(activeElementInRoot(scope.trigger)) &&
          activeElementInRoot(scope.trigger) !== scope.search;
        if (
          highlighted.value !== null &&
          !records.value.some((item) => item.value === highlighted.value && !item.disabled)
        )
          highlighted.value = null;
        if (state.open.value)
          queueMicrotask(() => {
            if (disposed || !state.open.value) return;
            const next = listbox.reconcile();
            if (hadFocusInList && !searching.value && next !== null) {
              const active = scope.trigger ? activeElementInRoot(scope.trigger) : null;
              if (
                !active ||
                active === scope.trigger?.ownerDocument.body ||
                !scope.content?.contains(active) ||
                active.matches(":disabled")
              )
                highlightAndReveal(next);
            }
          });
      })
    : () => {};
  const unsubscribeDisabled = isSignal(disabled)
    ? disabled.subscribe((next) => {
        if (next && requestedOpen()) requestOpen(false, "imperative");
      })
    : () => {};
  const unsubscribeReadOnly = state.readOnly.subscribe((next) => {
    if (!next) return;
    invalid.value = false;
    validation.value = "";
    if (requestedOpen()) requestOpen(false, "imperative");
  });
  const focus = () => {
    if (
      !scope.trigger?.isConnected ||
      state.disabled.value ||
      scope.trigger.matches(":disabled") ||
      scope.trigger === activeElementInRoot(scope.trigger)
    )
      return false;
    scope.trigger.focus();
    return scope.trigger === activeElementInRoot(scope.trigger);
  };
  const unbindController = selectController.bind(controller, {
    getValue: () => state.value.value,
    isOpen: () => state.open.value,
    setValue: (next, options) =>
      requestValue(next, options?.reason ?? "imperative", options?.event),
    setOpen: (next, options) => requestOpen(next, options?.reason ?? "imperative", options?.event),
    close: () => requestOpen(false, "imperative"),
    focus,
    open: (options) => {
      if (!canInteract())
        return Promise.resolve({
          reason: options?.signal?.aborted ? "abort" : "imperative",
          source: "programmatic",
          value: state.value.value,
        });
      return session.open(options?.signal, {
        show: () => requestOpen(true, "imperative"),
        hide: () => requestOpen(false, "imperative"),
        focus: focusInitial,
      });
    },
  });
  context.onCleanup(() => {
    disposed = true;
    unsubscribeOpen();
    unsubscribeValue();
    unsubscribeItems();
    unsubscribeDisabled();
    unsubscribeReadOnly();
    listbox.dispose();
    session.dispose();
    unbindController();
  });
  const nativeRef = (element: HTMLSelectElement) => {
    scope.native = element;
    const releaseReset = bindFormReset(
      element,
      () => revision,
      (superseded) => {
        if (scope.native !== element) return;
        if (value === undefined && !superseded) localValue.value = defaultValue;
        syncForm();
        invalid.value = false;
        validation.value = "";
        requestOpen(false, "imperative");
      },
      { defer: "task" },
    );
    queueMicrotask(() => {
      if (scope.native === element && element.isConnected) element.value = nativeValue();
    });
    return () => {
      releaseReset();
      if (scope.native === element) scope.native = null;
    };
  };
  const bindings: Props = {
    hidden: props.hidden,
    "data-open": state.open,
    "data-disabled": state.disabled,
    "data-readonly": state.readOnly,
    ref: [
      composePartRef(context.parts.root),
      ref,
      (element: HTMLElement) =>
        bindAgentActions(element, context.parts.root, {
          setValue: (next) =>
            (typeof next === "string" || next === null) &&
            requestValue(next, "imperative", undefined, "agent"),
          setOpen: (next) =>
            typeof next === "boolean" && requestOpen(next, "imperative", undefined, "agent"),
        }),
    ],
    children: (
      <selectContext.Provider value={scope}>
        {children}
        <input
          type="hidden"
          name={derived(() => (state.value.value === null ? undefined : name))}
          form={form}
          value={derived(() => state.value.value ?? "")}
          disabled={state.disabled}
          ref={(element: HTMLInputElement) => {
            submission = element;
            return () => {
              if (submission === element) submission = undefined;
            };
          }}
        />
        <select
          id={`${id}-native`}
          form={form}
          value={derived(nativeValue)}
          required={required}
          disabled={derived(() => state.disabled.value || state.readOnly.value)}
          tabIndex={-1}
          aria-hidden="true"
          aria-labelledby={deferStaticAttribute(derived(() => scope.triggerId.value))}
          onChange={(event: Event) => {
            const raw = (event.currentTarget as HTMLSelectElement).value;
            requestValue(
              raw === emptyCode.value ? "" : raw === "" ? null : raw,
              "item-press",
              event,
            );
            if (scope.native) scope.native.value = nativeValue();
          }}
          onInvalid={(event: Event) => {
            event.preventDefault();
            invalid.value = true;
            validation.value = (event.currentTarget as HTMLSelectElement).validationMessage;
            scope.trigger?.focus();
          }}
          ref={[context.parts.native, nativeRef]}
        >
          <option value="" defaultSelected={defaultValue === null}>
            {derived(() => scope.labels.value.placeholder)}
          </option>
          {keyed(
            records,
            (item) => item.value,
            (item) => (
              <option
                value={derived(() =>
                  item.value.value === "" ? emptyCode.value : item.value.value,
                )}
                disabled={derived(() => !!item.value.disabled)}
                defaultSelected={item.value.value === defaultValue}
              >
                {derived(() => item.value.label)}
              </option>
            ),
          )}
        </select>
        <span id={`${id}-validation`} role="alert" ref={context.parts.validation}>
          {validation}
        </span>
      </selectContext.Provider>
    ),
  };
  return render ? render(bindings, state) : <div {...bindings} />;
}
Select.meta = {
  name: "select",
  parts: [
    "root",
    "trigger",
    "value",
    "icon",
    "indicator",
    "content",
    "list",
    "item",
    "itemLabel",
    "itemDescription",
    "group",
    "groupLabel",
    "search",
    "empty",
    "native",
    "validation",
  ],
  agent: ["setValue", "setOpen"],
} as const;

/** Opens the selection list; author ARIA names and ids are forwarded. */
export function SelectTrigger({ render, ref, children, shortcut, ...props }: SelectTriggerProps) {
  const scope = useSelect();
  if (props.id !== undefined) scope.triggerIdInput.value = props.id as MaybeSignal<string>;
  const releaseFieldId = registerFieldControlId(scope.triggerId);
  const ariaInvalid = deferStaticAttribute(
    derived(() => {
      const authored = unwrap(props["aria-invalid"] ?? scope.triggerProps["aria-invalid"]);
      if (typeof authored === "boolean") return String(authored);
      return authored ?? (scope.invalid.value ? "true" : undefined);
    }),
  );
  const bindings: Props = {
    ...scope.triggerProps,
    ...props,
    id: deferStaticAttribute(scope.triggerId),
    type: "button",
    disabled: scope.state.disabled,
    "aria-disabled": derived(() =>
      scope.state.readOnly.value || (render && scope.state.disabled.value)
        ? "true"
        : unwrap(props["aria-disabled"]),
    ),
    "data-disabled": scope.state.disabled,
    "data-readonly": scope.state.readOnly,
    "data-required": scope.required,
    "data-invalid": deferStaticAttribute(derived(() => ariaInvalid.value === "true")),
    tabIndex: render
      ? derived(() => (scope.state.disabled.value ? -1 : (unwrap(props.tabIndex) ?? 0)))
      : props.tabIndex,
    "aria-required": derived(() => (unwrap(scope.required) ? "true" : undefined)),
    "aria-haspopup": deferStaticAttribute(
      derived(() => (scope.searching.value ? "dialog" : "listbox")),
    ),
    "aria-expanded": derived(() => String(scope.state.open.value)),
    "aria-controls": deferStaticAttribute(
      derived(() => (scope.searching.value ? scope.contentId.value : scope.listId.value)),
    ),
    "aria-invalid": ariaInvalid,
    "aria-describedby": deferStaticAttribute(
      derived(() =>
        [
          unwrap(props["aria-describedby"] ?? scope.triggerProps["aria-describedby"]),
          scope.hasValuePart.value ? scope.valueId.value : undefined,
          `${scope.id}-validation`,
        ]
          .filter(Boolean)
          .join(" "),
      ),
    ),
    onClick: (event: MouseEvent) => {
      if (
        scope.state.disabled.value ||
        scope.state.readOnly.value ||
        scope.trigger?.matches(":disabled")
      ) {
        event.preventDefault();
        return;
      }
      if (typeof props.onClick === "function") props.onClick(event);
      if (
        !event.defaultPrevented &&
        scope.requestOpen(!scope.state.open.value, "trigger-press", shortcutOrigin(event)) &&
        scope.state.open.value
      )
        scope.focusInitial();
    },
    onKeyDown: (event: KeyboardEvent) => {
      if (typeof props.onKeyDown === "function") props.onKeyDown(event);
      if (!event.defaultPrevented) scope.keydown(event);
    },
    ref: [
      composePartRef(scope.parts.trigger),
      () => releaseFieldId,
      ref,
      (element: HTMLElement) => {
        scope.trigger = element;
        const releaseShortcut = registerPopupShortcut(element, shortcut);
        return () => {
          releaseShortcut();
          if (scope.trigger === element) scope.trigger = null;
        };
      },
    ],
    children,
  };
  return render ? render(bindings, scope.state) : <button {...bindings} />;
}
export function SelectValue({ render, ref, children, ...props }: SelectPartProps) {
  const scope = useSelect();
  scope.valueId.value = typeof props.id === "string" ? props.id : `${scope.id}-value`;
  scope.hasValuePart.value = true;
  const caption = derived(
    () =>
      scope.records.value.find((item) => item.value === scope.state.value.value)?.label ??
      scope.labels.value.placeholder,
  );
  const bindings: Props = {
    ...props,
    id: scope.valueId,
    ref: [
      composePartRef(scope.parts.value),
      ref,
      () => () => {
        scope.hasValuePart.value = false;
      },
    ],
    children: children ?? caption,
  };
  return render ? render(bindings, scope.state) : <span {...bindings} />;
}
export function SelectIndicator({ render, ref, children, ...props }: SelectPartProps) {
  const scope = useSelect();
  const bindings: Props = {
    ...props,
    "aria-hidden": "true",
    ref: [composePartRef(scope.parts.indicator), ref],
    children: children ?? <Icon name="chevron-down" />,
  };
  return render ? render(bindings, scope.state) : <span {...bindings} />;
}
export function SelectIcon({ render, ref, ...props }: SelectPartProps) {
  const scope = useSelect();
  const bindings: Props = {
    ...props,
    "aria-hidden": "true",
    ref: [composePartRef(scope.parts.icon), ref],
  };
  return render ? render(bindings, scope.state) : <span {...bindings} />;
}
export function SelectContent({
  side = "bottom",
  align = "start",
  sideOffset,
  alignOffset,
  collisionPadding,
  anchor,
  render,
  ref,
  children,
  ...props
}: SelectContentProps) {
  const scope = useSelect();
  scope.contentId.value = typeof props.id === "string" ? props.id : `${scope.id}-panel`;
  const bindings: Props = {
    ...props,
    id: scope.contentId,
    popover: "manual",
    role: deferStaticAttribute(derived(() => (scope.searching.value ? "dialog" : undefined))),
    "aria-labelledby":
      props["aria-labelledby"] ??
      deferStaticAttribute(
        derived(() => (scope.searching.value ? scope.triggerId.value : undefined)),
      ),
    "data-open": scope.state.open,
    onKeyDown: (event: KeyboardEvent) => {
      if (typeof props.onKeyDown === "function") props.onKeyDown(event);
      if (!event.defaultPrevented) scope.keydown(event);
    },
    ref: [
      composePartRef(scope.parts.content),
      ref,
      (element: HTMLElement) => {
        scope.content = element;
        const release = scope.attachContent(element, {
          side,
          align,
          sideOffset,
          alignOffset,
          collisionPadding,
          positionAnchor: anchor,
        });
        return () => {
          release();
          if (scope.content === element) scope.content = null;
        };
      },
    ],
    children,
  };
  return render ? render(bindings, scope.state) : <div {...bindings} />;
}
type SelectRow =
  | { key: string; group: string; values: readonly string[] }
  | { key: string; value: string };
export function SelectList({ render, ref, children, ...props }: SelectPartProps) {
  const scope = useSelect();
  scope.listId.value = typeof props.id === "string" ? props.id : `${scope.id}-list`;
  const rows = derived<readonly SelectRow[]>(() => {
    const result: SelectRow[] = [];
    const list = scope.records.value;
    for (let index = 0; index < list.length; index++) {
      const item = list[index]!;
      if (item.group && item.group !== list[index - 1]?.group) {
        const values: string[] = [];
        for (let end = index; end < list.length && list[end]!.group === item.group; end++)
          values.push(list[end]!.value);
        result.push({ key: `group:${item.group}:${index}`, group: item.group, values });
      }
      result.push({ key: `item:${item.value}`, value: item.value });
    }
    return result;
  });
  const content =
    children ??
    keyed(
      rows,
      (row) => row.key,
      (row) =>
        "group" in row.value ? (
          <SelectGroupLabel
            hidden={derived(() => {
              const current = row.value;
              return (
                "group" in current &&
                !current.values.some((value) => {
                  const entry = scope.records.value.find((item) => item.value === value);
                  return entry !== undefined && scope.matches(entry);
                })
              );
            })}
          >
            {row.value.group}
          </SelectGroupLabel>
        ) : (
          <SelectItem value={row.value.value} />
        ),
    );
  const bindings: Props = {
    ...props,
    id: scope.listId,
    role: "listbox",
    "aria-labelledby":
      props["aria-labelledby"] ??
      (props["aria-label"]
        ? undefined
        : deferStaticAttribute(derived(() => scope.triggerId.value))),
    ref: [composePartRef(scope.parts.list), ref],
    children: content,
  };
  return render ? render(bindings, scope.state) : <div {...bindings} />;
}
export function SelectItem({ value, render, ref, children, shortcut, ...props }: SelectItemProps) {
  const group = useSelect();
  const item = derived(() => group.records.value.find((entry) => entry.value === value));
  const state: SelectItemState = {
    ...group.state,
    selected: derived(() => group.state.value.value === value),
    highlighted: derived(() => group.highlighted.value === value),
    itemDisabled: derived(() => group.state.disabled.value || !item.value || !!item.value.disabled),
  };
  const itemScope = { group, item, state };
  let pointer: PointerEvent | undefined;
  const bindings: Props = {
    ...props,
    type: "button",
    role: "option",
    "aria-selected": derived(() => String(state.selected.value)),
    "aria-disabled": derived(() => (state.itemDisabled.value ? "true" : undefined)),
    disabled: state.itemDisabled,
    "data-selected": state.selected,
    "data-highlighted": state.highlighted,
    "data-disabled": state.itemDisabled,
    hidden: derived(() => !item.value || !group.matches(item.value)),
    tabIndex: derived(() => (group.state.open.value && state.highlighted.value ? 0 : -1)),
    onFocus: (event: FocusEvent) => {
      if (typeof props.onFocus === "function") props.onFocus(event);
      if (!event.defaultPrevented && !state.itemDisabled.value) group.highlighted.value = value;
    },
    onPointerMove: (event: PointerEvent) => {
      if (typeof props.onPointerMove === "function") props.onPointerMove(event);
      if (
        event.defaultPrevented ||
        event.pointerType === "touch" ||
        !group.state.open.value ||
        state.itemDisabled.value ||
        group.state.readOnly.value ||
        group.highlighted.value === value
      )
        return;
      group.highlighted.value = value;
      if (!group.searching.value)
        (event.currentTarget as HTMLElement).focus({ preventScroll: true });
    },
    onPointerDown: (event: PointerEvent) => {
      if (typeof props.onPointerDown === "function") props.onPointerDown(event);
      pointer = event.defaultPrevented ? undefined : event;
    },
    onClick: (event: MouseEvent) => {
      if (typeof props.onClick === "function") props.onClick(event);
      const origin =
        event.detail !== 0 && pointer && event.timeStamp - pointer.timeStamp < 750
          ? pointer
          : shortcutOrigin(event);
      pointer = undefined;
      if (!event.defaultPrevented) group.choose(value, origin);
    },
    ref: [
      composePartRef(group.parts.item),
      ref,
      (element: HTMLElement) => group.register(value, element),
      (element: HTMLElement) =>
        registerPopupShortcut(element, shortcut, () => group.state.open.value),
    ],
    children: (
      <itemContext.Provider value={itemScope}>
        {children ?? [<SelectItemLabel />, <SelectItemDescription />]}
      </itemContext.Provider>
    ),
  };
  return render ? render(bindings, state) : <button {...bindings} />;
}
export function SelectItemLabel({ render, ref, children, ...props }: SelectItemPartProps) {
  const item = useItem();
  const bindings: Props = {
    ...props,
    ref: [composePartRef(item.group.parts.itemLabel), ref],
    children: children ?? derived(() => item.item.value?.label ?? ""),
  };
  return render ? render(bindings, item.state) : <span {...bindings} />;
}
export function SelectItemDescription({ render, ref, children, ...props }: SelectItemPartProps) {
  const item = useItem();
  const bindings: Props = {
    ...props,
    hidden: derived(() => children === undefined && !item.item.value?.description),
    ref: [composePartRef(item.group.parts.itemDescription), ref],
    children: children ?? derived(() => item.item.value?.description ?? ""),
  };
  return render ? render(bindings, item.state) : <span {...bindings} />;
}
export function SelectGroup({ render, ref, children, ...props }: SelectPartProps) {
  const scope = useSelect();
  const group = { labelId: signal<string | undefined>(undefined) };
  const bindings: Props = {
    ...props,
    role: "group",
    "aria-labelledby":
      props["aria-labelledby"] ??
      (props["aria-label"] ? undefined : deferStaticAttribute(group.labelId)),
    ref: [composePartRef(scope.parts.group), ref],
    children: <groupContext.Provider value={group}>{children}</groupContext.Provider>,
  };
  return render ? render(bindings, scope.state) : <div {...bindings} />;
}
export function SelectGroupLabel({ render, ref, ...props }: SelectPartProps) {
  const scope = useSelect();
  const group = useContext(groupContext);
  const id = typeof props.id === "string" ? props.id : elementId("select-group-label");
  if (group) group.labelId.value = id;
  const bindings: Props = {
    ...props,
    id: group ? id : props.id,
    role: "presentation",
    ref: [composePartRef(scope.parts.groupLabel), ref],
  };
  return render ? render(bindings, scope.state) : <div {...bindings} />;
}
export function SelectSearch({ render, ref, ...props }: SelectPartProps) {
  const scope = useSelect();
  scope.searching.value = true;
  const bindings: Props = {
    ...props,
    type: "search",
    value: scope.query,
    placeholder: props.placeholder ?? derived(() => scope.labels.value.search),
    "aria-label": props["aria-label"] ?? derived(() => scope.labels.value.search),
    "aria-controls": deferStaticAttribute(derived(() => scope.listId.value)),
    onInput: (event: Event) => {
      if (typeof props.onInput === "function") props.onInput(event);
      if (!event.defaultPrevented) {
        scope.query.value = (event.currentTarget as HTMLInputElement).value;
        scope.scrollContentToTop();
        scope.highlighted.value =
          scope.query.value.trim() === ""
            ? (scope.eligibleSelected() ??
              scope.records.value.find((item) => !item.disabled)?.value ??
              null)
            : (scope.records.value.find((item) => !item.disabled && scope.matches(item))?.value ??
              null);
      }
    },
    ref: [
      composePartRef(scope.parts.search),
      ref,
      (element: HTMLInputElement) => {
        scope.search = element;
        return () => {
          scope.searching.value = false;
          if (scope.search === element) scope.search = null;
        };
      },
    ],
  };
  return render ? render(bindings, scope.state) : <input {...bindings} />;
}
export function SelectEmpty({ render, ref, children, ...props }: SelectPartProps) {
  const scope = useSelect();
  const bindings: Props = {
    ...props,
    role: "status",
    hidden: derived(() => scope.records.value.some((item) => scope.matches(item))),
    ref: [composePartRef(scope.parts.empty), ref],
    children: children ?? derived(() => scope.labels.value.empty),
  };
  return render ? render(bindings, scope.state) : <p {...bindings} />;
}
