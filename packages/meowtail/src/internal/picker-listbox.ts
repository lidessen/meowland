import { composePartRef, keyed, type Child, type PartDescriptor, type Props } from "meowjsx";
import { deferStaticAttribute } from "meowjsx/web";
import {
  derived,
  isSignal,
  signal,
  unwrap,
  type MaybeSignal,
  type ReadableSignal,
  type WritableSignal,
} from "meowjsx/signal";
import { createListbox, uniqueListboxItems } from "../behaviors";
import { focusElementIfAvailable } from "../shared/dom-root";
import {
  createChangeDetails,
  type ChangeDetails,
  type PopupChangeReason,
} from "../shared/change-details";
import { createPopup, registerPopupShortcut, type PopupEngineOptions } from "./popup";
import { revealPopupItem } from "./popup-position";
import { canDismissPopup, createPopupSession } from "./popup-session";
import { development } from "./part-scope";
import { shortcutOrigin } from "./shortcuts";

/** Popup-local paint priority. Hover never moves real or virtual keyboard focus. */
export function createPickerHighlightModality(open: ReadableSignal<boolean>) {
  const keyboard = signal(false);
  const dispose = open.subscribe((next) => {
    if (!next) keyboard.value = false;
  });
  const contentBindings = (props: Props): Props => ({
    "data-keyboard-navigation": keyboard,
    onPointerMove: (event: PointerEvent) => {
      if (typeof props.onPointerMove === "function") props.onPointerMove(event);
      if (
        !event.defaultPrevented &&
        event.pointerType !== "touch" &&
        (event.movementX !== 0 || event.movementY !== 0)
      )
        keyboard.value = false;
    },
  });
  return { keyboard, contentBindings, dispose };
}

export interface PickerItemRecord {
  value: string;
  label?: string;
  description?: string;
  disabled?: boolean;
}

export interface SuggestionLabels {
  trigger?: string;
  list?: string;
  empty?: string;
  loading?: string;
}

export type SuggestionOpenReason = PopupChangeReason | "input-edit" | "item-press" | "arrow-key";

/**
 * Deduplicates picker records by value and tracks unique rendered option elements.
 * @behaviors uniqueListboxItems
 */
export function createPickerItemRegistry<T extends { value: string }>(
  name: string,
  id: string,
  items: MaybeSignal<readonly T[]>,
  onRegisterChange?: () => void,
) {
  const warned = new Set<string>();
  const warn = (key: string, message: string) => {
    if (development() && !warned.has(key)) {
      warned.add(key);
      console.warn(message);
    }
  };
  const records = derived(() => {
    const unique = uniqueListboxItems(unwrap(items), (item) => item.value);
    for (const key of unique.duplicates)
      warn(
        `duplicate:${key}`,
        `${name} ${id}: duplicate item value ${JSON.stringify(key)} cannot be selected.`,
      );
    return unique.items;
  });
  const elements = new Map<string, Set<HTMLElement>>();
  const elementFor = (key: string) => {
    const found = elements.get(key);
    return found?.size === 1 ? [...found][0] : undefined;
  };
  const register = (key: string, element: HTMLElement) => {
    let entries = elements.get(key);
    if (!entries) elements.set(key, (entries = new Set()));
    entries.add(element);
    onRegisterChange?.();
    if (entries.size > 1)
      warn(
        `rendered:${key}`,
        `${name} ${id}: multiple rendered items use value ${JSON.stringify(key)}.`,
      );
    if (!records.value.some((item) => item.value === key))
      warn(`missing:${key}`, `${name} ${id}: no unique item has value ${JSON.stringify(key)}.`);
    return () => {
      entries!.delete(element);
      if (!entries!.size) elements.delete(key);
      onRegisterChange?.();
    };
  };
  return { records, elementFor, register };
}

export interface SuggestionPickerConfig<TItem extends PickerItemRecord, TValue> {
  name: string;
  id: string;
  items: MaybeSignal<readonly TItem[]>;
  open: MaybeSignal<boolean> | undefined;
  defaultOpen: boolean;
  onOpenChange?: (open: boolean, details: ChangeDetails<SuggestionOpenReason>) => void;
  dismissible: MaybeSignal<boolean>;
  onDismissAttempt?: (attempt: { reason: SuggestionOpenReason; event: Event }) => void;
  loading: MaybeSignal<boolean>;
  disabled: ReadableSignal<boolean>;
  readOnly: ReadableSignal<boolean>;
  getInput(): HTMLInputElement | null;
  getText(): string;
  getValue(): TValue;
  canWrite(): boolean;
  onAccept(value: string, event?: Event): void;
  onItemsChange?(): void;
}

/**
 * Shared virtual-focus listbox, keyboard, reveal, popup, and lifecycle engine for editable pickers.
 * @behaviors createListbox, uniqueListboxItems
 */
export function createSuggestionPicker<TItem extends PickerItemRecord, TValue>(
  config: SuggestionPickerConfig<TItem, TValue>,
) {
  const localOpen = signal(config.defaultOpen);
  const requested = config.open === undefined ? localOpen : config.open;
  const active = signal<string | null>(null);
  const hasEmpty = signal(false);
  const elementRevision = signal(0);
  const registry = createPickerItemRegistry(config.name, config.id, config.items, () => {
    elementRevision.value++;
  });
  const { records, elementFor, register } = registry;
  const hasPopupContent = () =>
    records.value.length > 0 ||
    !!unwrap(config.loading) ||
    (hasEmpty.value && config.getText().trim() !== "");
  const isOpen = derived(
    () =>
      !!unwrap(requested) && !config.disabled.value && !config.readOnly.value && hasPopupContent(),
  );
  let alive = true;
  let popupElement: HTMLElement | null = null;
  let tabClosing = false;
  const triggers = new Set<HTMLElement>();
  const session = createPopupSession<
    SuggestionOpenReason,
    {
      reason: SuggestionOpenReason | "abort" | "unmount";
      source: ChangeDetails<SuggestionOpenReason>["source"];
      value: TValue;
    }
  >(requested, (origin) => ({
    ...origin,
    value: config.getValue(),
  }));
  const listbox = createListbox({
    id: config.id,
    focus: "virtual",
    loop: true,
    highlighted: active,
    get controller() {
      return config.getInput() ?? undefined;
    },
    items: () =>
      records.value.flatMap((item) => {
        const el = elementFor(item.value);
        return el
          ? [{ key: item.value, label: item.label ?? item.value, disabled: item.disabled, el }]
          : [];
      }),
  });
  const reveal = (key: string) =>
    queueMicrotask(() => {
      if (!alive || !popupElement) return;
      const target = elementFor(key);
      if (target) revealPopupItem(target, popupElement);
    });
  const requestOpen = (
    next: boolean,
    reason: SuggestionOpenReason,
    event?: Event,
    source?: "agent",
  ) => {
    if (next) tabClosing = false;
    if (
      (next && !config.canWrite()) ||
      next === !!unwrap(requested) ||
      (config.open !== undefined && !config.onOpenChange)
    )
      return false;
    if (!canDismissPopup(next, reason, event, config.dismissible, config.onDismissAttempt))
      return false;
    const details = createChangeDetails(reason, event, source);
    const apply = () => {
      config.onOpenChange?.(next, details);
      if (details.canceled) return false;
      if (next && reason === "arrow-key" && config.open === undefined && !hasPopupContent())
        return false;
      if (config.open === undefined) localOpen.value = next;
      popup.sync();
      return true;
    };
    return next ? apply() : session.close(details, apply);
  };
  const keydown = (event: KeyboardEvent) => {
    if (!config.canWrite() || event.isComposing || event.keyCode === 229) return;
    const unmodified = !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
    const altOpen = event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (!isOpen.value) {
        if (!unmodified && !altOpen) return;
        if (!requestOpen(true, "arrow-key", event)) return;
        event.preventDefault();
        if (unmodified) {
          const key = event.key;
          queueMicrotask(() => {
            const input = config.getInput();
            if (!alive || !isOpen.value || !input) return;
            const Keyboard = input.ownerDocument.defaultView!.KeyboardEvent;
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
      isOpen.value &&
      active.value !== null
    ) {
      if (listbox.keydown(event) && active.value !== null) reveal(active.value);
    } else if (event.key === "Enter" && unmodified) {
      if (!isOpen.value || active.value === null || !elementFor(active.value)) return;
      event.preventDefault();
      config.onAccept(active.value, event);
    } else if (event.key === "Escape" && isOpen.value) {
      event.preventDefault();
      requestOpen(false, "escape-key", event);
    } else if (
      event.key === "Tab" &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey &&
      isOpen.value
    ) {
      tabClosing = true;
      queueMicrotask(() => {
        tabClosing = false;
      });
      requestOpen(false, "focus-out", event);
    }
  };
  const popup = createPopup({
    getOpen: () => isOpen.value,
    anchor: config.getInput,
    isInside: (path) => {
      for (const trigger of triggers) if (path.includes(trigger)) return true;
      return false;
    },
    requestClose: (reason, event) => {
      if (reason === "focus-out" && tabClosing) {
        tabClosing = false;
        return false;
      }
      return requestOpen(false, reason, event);
    },
  });
  const offOpen = isOpen.subscribe((next) => {
    if (!next) active.value = null;
    popup.sync();
  });
  const offAvailability = derived(() => config.disabled.value || config.readOnly.value).subscribe(
    (unavailable) => {
      if (unavailable && config.open === undefined && localOpen.value) {
        requestOpen(false, "imperative");
        if (localOpen.value) {
          localOpen.value = false;
          popup.sync();
        }
      }
    },
  );
  const offItems = isSignal(config.items)
    ? config.items.subscribe(() => {
        if (
          active.value !== null &&
          !records.value.some((item) => item.value === active.value && !item.disabled)
        )
          active.value = null;
        config.onItemsChange?.();
      })
    : () => {};
  const focus = () => focusElementIfAvailable(config.getInput(), config.disabled.value);
  return {
    records,
    elementFor,
    register,
    active,
    hasEmpty,
    open: isOpen,
    openSession: (signal?: AbortSignal) =>
      session.open(signal, {
        show: () => requestOpen(true, "imperative"),
        hide: () => requestOpen(false, "imperative"),
        focus,
      }),
    requestOpen,
    keydown,
    activeId: () => {
      void elementRevision.value;
      return isOpen.value ? listbox.activeId() : undefined;
    },
    idForKey: listbox.idForKey,
    attach(element: HTMLElement, settings: Partial<PopupEngineOptions>) {
      popupElement = element;
      popup.configure(settings);
      const detach = popup.attach(element);
      return () => {
        detach();
        if (popupElement === element) popupElement = null;
      };
    },
    triggerRef(element: HTMLElement) {
      triggers.add(element);
      return () => {
        triggers.delete(element);
      };
    },
    focus,
    dispose() {
      alive = false;
      popupElement = null;
      triggers.clear();
      offOpen();
      offAvailability();
      offItems();
      listbox.dispose();
      session.dispose();
    },
  };
}

export function suggestionTriggerBindings(
  props: Props,
  scope: {
    parts: { trigger: PartDescriptor<string, string> };
    labels: MaybeSignal<SuggestionLabels> | undefined;
    state: {
      open: ReadableSignal<boolean>;
      disabled: ReadableSignal<boolean>;
      readOnly: ReadableSignal<boolean>;
    };
    input: HTMLInputElement | null;
    requestOpen(open: boolean, reason: "trigger-press", event?: Event): boolean;
    triggerRef(element: HTMLElement): () => void;
  },
  ref: Props["ref"],
  children: Child | undefined,
  shortcut?: string,
  useShortcutOrigin?: boolean,
): Props {
  return {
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
        scope.requestOpen(
          !scope.state.open.value,
          "trigger-press",
          useShortcutOrigin ? shortcutOrigin(event) : event,
        );
        scope.input?.focus();
      }
    },
    ref: [
      composePartRef(scope.parts.trigger),
      scope.triggerRef,
      ref,
      ...(shortcut ? [(element: HTMLElement) => registerPopupShortcut(element, shortcut)] : []),
    ],
    children,
  };
}

export function suggestionListBindings(
  props: Props,
  scope: {
    parts: { list: PartDescriptor<string, string> };
    base: string;
    listId: WritableSignal<string>;
    labels: MaybeSignal<SuggestionLabels> | undefined;
    records: ReadableSignal<readonly { value: string }[]>;
  },
  ref: Props["ref"],
  children: Child | undefined,
  renderDefaultItem: (value: string) => Child,
): Props {
  scope.listId.value = typeof props.id === "string" ? props.id : `${scope.base}-list`;
  return {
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
        (item) => renderDefaultItem(item.value.value),
      ),
  };
}

export function suggestionItemBindings(
  props: Props,
  scope: {
    parts: { item: PartDescriptor<string, string> };
    state: { open: ReadableSignal<boolean> };
    idForKey(value: string): string;
    accept(value: string, event?: Event): void;
    register(value: string, element: HTMLElement): () => void;
  },
  value: string,
  item: ReadableSignal<unknown>,
  state: {
    highlighted: ReadableSignal<boolean>;
    itemDisabled: ReadableSignal<boolean>;
    selected?: ReadableSignal<boolean>;
  },
  ref: Props["ref"],
  shortcut: string | undefined,
  content: Child,
): Props {
  return {
    ...props,
    id: scope.idForKey(value),
    role: "option",
    "aria-selected": derived(() => String((state.selected ?? state.highlighted).value)),
    "aria-disabled": derived(() => (state.itemDisabled.value ? "true" : undefined)),
    ...(state.selected ? { "data-selected": state.selected } : {}),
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
      ...(shortcut
        ? [
            (element: HTMLElement) =>
              registerPopupShortcut(element, shortcut, () => scope.state.open.value),
          ]
        : []),
    ],
    children: content,
  };
}

export function suggestionEmptyBindings(
  props: Props,
  scope: {
    parts: { empty: PartDescriptor<string, string> };
    hasEmpty: WritableSignal<boolean>;
    loading: MaybeSignal<boolean>;
    records: ReadableSignal<readonly unknown[]>;
    labels: MaybeSignal<SuggestionLabels> | undefined;
  },
  text: ReadableSignal<string>,
  ref: Props["ref"],
  children: Child | undefined,
): Props {
  scope.hasEmpty.value = true;
  return {
    ...props,
    hidden: derived(
      () => !!unwrap(scope.loading) || scope.records.value.length > 0 || !text.value.trim(),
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
}

export function suggestionInputAriaBindings(
  props: Props,
  rootProps: Props,
  scope: {
    state: {
      open: ReadableSignal<boolean>;
      disabled: ReadableSignal<boolean>;
      readOnly: ReadableSignal<boolean>;
    };
    required: MaybeSignal<boolean>;
    listId: ReadableSignal<string>;
    activeId(): string | undefined;
  },
): Props {
  return {
    type: "text",
    autoComplete: props.autoComplete ?? rootProps.autoComplete ?? "off",
    role: "combobox",
    disabled: scope.state.disabled,
    readOnly: scope.state.readOnly,
    "data-required": derived(() => !!unwrap(scope.required)),
    "data-disabled": scope.state.disabled,
    "data-readonly": scope.state.readOnly,
    "aria-autocomplete": "list",
    "aria-haspopup": "listbox",
    "aria-expanded": derived(() => String(scope.state.open.value)),
    "aria-controls": deferStaticAttribute(scope.listId),
    "aria-activedescendant": derived(() => scope.activeId()),
    "aria-describedby": props["aria-describedby"] ?? rootProps["aria-describedby"],
  };
}
