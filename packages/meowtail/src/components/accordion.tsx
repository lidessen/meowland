import {
  composePartRef,
  createContext,
  h,
  useContext,
  type Child,
  type Context,
  type Props,
} from "meowjsx";
import { derived, signal, unwrap, type MaybeSignal, type ReadableSignal } from "meowjsx/signal";
import { createRovingFocus } from "../behaviors";
import { Icon } from "../icons/icon";
import { bindAgentActions } from "../internal/agent-actions";
import {
  createActivationOrigin,
  createChangeDetails,
  type ChangeDetails,
  type SelectionChangeReason,
} from "../shared/change-details";
import { elementId } from "../shared/element-id";

export type AccordionMode = "single" | "multiple";
export type AccordionValue = string | readonly string[] | null;
export type AccordionChangeReason = SelectionChangeReason;

export interface AccordionController {
  getValue(): AccordionValue;
  setValue(value: AccordionValue): boolean;
  toggle(value: string): boolean;
}

const controllers = new WeakMap<AccordionController, AccordionController>();
export function createAccordionController(): AccordionController {
  const controller: AccordionController = {
    getValue: () => controllers.get(controller)?.getValue() ?? null,
    setValue: (value) => controllers.get(controller)?.setValue(value) ?? false,
    toggle: (value) => controllers.get(controller)?.toggle(value) ?? false,
  };
  return controller;
}

export interface AccordionState {
  readonly value: ReadableSignal<AccordionValue>;
}

export interface AccordionItemState extends AccordionState {
  readonly open: ReadableSignal<boolean>;
  readonly disabled: ReadableSignal<boolean>;
}

export interface AccordionProps extends Props {
  label?: never;
  items?: never;
  role?: never;
  type?: never;
  mode?: AccordionMode;
  value?: MaybeSignal<AccordionValue>;
  defaultValue?: AccordionValue;
  /** Whether a single open item can be closed by activating it again. */
  deselectable?: MaybeSignal<boolean>;
  onValueChange?: (value: AccordionValue, details: ChangeDetails<AccordionChangeReason>) => void;
  controller?: AccordionController;
  render?: (props: Props, state: AccordionState) => Child;
}

export interface AccordionItemProps extends Props {
  /** Identity used to associate this part with its record; fixed for the mount. */
  value: string;
  disabled?: MaybeSignal<boolean>;
  render?: (props: Props, state: AccordionItemState) => Child;
}

export interface AccordionPartProps extends Props {
  render?: (props: Props, state: AccordionItemState) => Child;
}

interface Entry {
  readonly value: string;
  readonly disabled: ReadableSignal<boolean>;
  trigger?: HTMLElement;
}

interface AccordionScope {
  readonly parts: Context<typeof Accordion>["parts"];
  readonly state: AccordionState;
  name(): string | undefined;
  add(entry: Entry): () => void;
  toggle(value: string, reason: AccordionChangeReason, event?: Event): boolean;
  keydown(event: KeyboardEvent): void;
}

const accordionScope = createContext<AccordionScope | null>(null);
const itemScope = createContext<{
  scope: AccordionScope;
  entry: Entry;
  state: AccordionItemState;
} | null>(null);

function keys(value: AccordionValue): readonly string[] {
  return value === null ? [] : typeof value === "string" ? [value] : value;
}

function same(left: AccordionValue, right: AccordionValue) {
  const previous = keys(left);
  const next = keys(right);
  return previous.length === next.length && previous.every((key) => next.includes(key));
}

/**
 * A group of native disclosures with one controlled or uncontrolled selection.
 * @keyboard Enter, Space | Request a change to the focused trigger's expanded state.
 * @keyboard ArrowDown, ArrowUp | Move focus through enabled triggers in document order.
 * @keyboard Home, End | Focus the first or last enabled trigger.
 */
export function Accordion(
  {
    id,
    mode = "single",
    value,
    defaultValue,
    deselectable = true,
    onValueChange,
    controller,
    render,
    ref,
    children,
    ...props
  }: AccordionProps,
  context: Context<typeof Accordion>,
) {
  const local = signal<AccordionValue>(defaultValue ?? (mode === "single" ? null : []));
  const state: AccordionState = {
    value: derived(() => {
      const current = value === undefined ? local.value : unwrap(value);
      return mode === "single" ? (keys(current)[0] ?? null) : [...new Set(keys(current))];
    }),
  };
  const entries = new Map<string, Entry>();
  const roving = createRovingFocus({
    orientation: "vertical",
    items: () =>
      [...entries.values()]
        .flatMap((entry) =>
          entry.trigger
            ? [{ key: entry.value, el: entry.trigger, disabled: entry.disabled.value }]
            : [],
        )
        .sort((left, right) => {
          const position = left.el.compareDocumentPosition(right.el);
          if (position & left.el.DOCUMENT_POSITION_FOLLOWING) return -1;
          if (position & left.el.DOCUMENT_POSITION_PRECEDING) return 1;
          return 0;
        }),
  });
  let groupId: string | undefined;
  const update = (
    next: AccordionValue,
    reason: AccordionChangeReason,
    event?: Event,
    source?: "agent",
  ) => {
    if (
      (mode === "multiple" ? !Array.isArray(next) : Array.isArray(next)) ||
      same(next, state.value.value) ||
      (value !== undefined && !onValueChange)
    )
      return false;
    const previous = keys(state.value.value);
    if (
      keys(next).some(
        (key) => !previous.includes(key) && (!entries.has(key) || entries.get(key)!.disabled.value),
      )
    )
      return false;
    const details = createChangeDetails(reason, event, source);
    onValueChange?.(next, details);
    if (details.canceled) return false;
    if (value === undefined) local.value = next;
    return true;
  };
  const toggle = (key: string, reason: AccordionChangeReason, event?: Event) => {
    const entry = entries.get(key);
    if (!entry || entry.disabled.value) return false;
    const current = keys(state.value.value);
    const open = current.includes(key);
    if (mode === "single") {
      if (open && !unwrap(deselectable)) return false;
      return update(open ? null : key, reason, event);
    }
    return update(open ? current.filter((item) => item !== key) : [...current, key], reason, event);
  };
  const scope: AccordionScope = {
    parts: context.parts,
    state,
    name: () =>
      mode === "single"
        ? (groupId ??= typeof id === "string" ? `${id}-items` : elementId("accordion"))
        : undefined,
    add(entry) {
      if (entries.has(entry.value)) throw new Error(`Accordion already has item "${entry.value}"`);
      entries.set(entry.value, entry);
      return () => {
        if (entries.get(entry.value) === entry) entries.delete(entry.value);
      };
    },
    toggle,
    keydown(event) {
      roving.keydown(event);
    },
  };
  context.onCleanup(() => roving.dispose());
  if (controller) {
    if (controllers.has(controller))
      throw new Error("An Accordion controller can control one mounted Accordion");
    controllers.set(controller, {
      getValue: () => state.value.value,
      setValue: (next) => update(next, "imperative"),
      toggle: (key) => toggle(key, "imperative"),
    });
    context.onCleanup(() => controllers.delete(controller));
  }
  const bindings: Props = {
    ...props,
    id,
    role: "group",
    ref: [
      composePartRef(context.parts.root),
      (root: HTMLElement) =>
        bindAgentActions(root, context.parts.root, {
          setValue: (next) =>
            (next === null ||
              typeof next === "string" ||
              (Array.isArray(next) && next.every((entry) => typeof entry === "string"))) &&
            update(next as AccordionValue, "imperative", undefined, "agent"),
        }),
      ref,
    ],
    children: <accordionScope.Provider value={scope}>{children}</accordionScope.Provider>,
  };
  return render ? render(bindings, state) : <div {...bindings} />;
}
Accordion.meta = {
  name: "accordion",
  parts: ["root", "item", "trigger", "indicator", "content"],
  agent: ["setValue"],
} as const;

/** Supplies native details semantics for one section. */
export function AccordionItem({
  value,
  disabled = false,
  render,
  children,
  ref,
  ...props
}: AccordionItemProps) {
  const scope = useContext(accordionScope);
  if (!scope) throw new Error("AccordionItem requires Accordion");
  const state: AccordionItemState = {
    ...scope.state,
    open: derived(() => keys(scope.state.value.value).includes(value)),
    disabled: derived(() => Boolean(unwrap(disabled))),
  };
  const entry: Entry = { value, disabled: state.disabled };
  const release = scope.add(entry);
  const bindings: Props = {
    ...props,
    open: state.open,
    name: scope.name(),
    "data-open": derived(() => (state.open.value ? "" : undefined)),
    "data-closed": derived(() => (state.open.value ? undefined : "")),
    "data-disabled": derived(() => (state.disabled.value ? "" : undefined)),
    onToggle(event: Event) {
      const details = event.currentTarget as HTMLDetailsElement;
      if (details.open !== state.open.value) details.open = state.open.value;
      if (typeof props.onToggle === "function") props.onToggle(event);
    },
    ref: [composePartRef(scope.parts.item), () => release, ref],
    children: <itemScope.Provider value={{ scope, entry, state }}>{children}</itemScope.Provider>,
  };
  return render ? render(bindings, state) : <details {...bindings} />;
}

function useItem() {
  const item = useContext(itemScope);
  if (!item) throw new Error("Accordion item parts require AccordionItem");
  return item;
}

/** Activates the native details element through the accordion's change event. */
export function AccordionTrigger({ render, ref, ...props }: AccordionPartProps) {
  const { scope, entry, state } = useItem();
  const origin = createActivationOrigin();
  const bindings: Props = {
    ...props,
    "aria-disabled": derived(() => (state.disabled.value ? "true" : undefined)),
    tabIndex: derived(() => (state.disabled.value ? -1 : unwrap(props.tabIndex))),
    onKeyDown(event: KeyboardEvent) {
      if (typeof props.onKeyDown === "function") props.onKeyDown(event);
      if (!event.defaultPrevented) origin.remember(event);
      scope.keydown(event);
    },
    onClick(event: MouseEvent) {
      if (typeof props.onClick === "function") props.onClick(event);
      if (event.defaultPrevented) return;
      event.preventDefault();
      scope.toggle(entry.value, "item-press", origin.take(event));
    },
    ref: [
      composePartRef(scope.parts.trigger),
      (element: HTMLElement) => {
        entry.trigger = element;
        return () => {
          entry.trigger = undefined;
        };
      },
      ref,
    ],
  };
  return render ? render(bindings, state) : <summary {...bindings} />;
}

/** Shows whether its item is expanded. */
export function AccordionIndicator({ render, ref, children, ...props }: AccordionPartProps) {
  const { scope, state } = useItem();
  const bindings: Props = {
    ...props,
    "aria-hidden": "true",
    children: children ?? <Icon name="chevron-right" />,
    ref: [composePartRef(scope.parts.indicator), ref],
  };
  return render ? render(bindings, state) : <span {...bindings} />;
}

/** Holds the section content without remounting it when it closes. */
export function AccordionContent({ render, ref, ...props }: AccordionPartProps) {
  const { scope, state } = useItem();
  const bindings: Props = { ...props, ref: [composePartRef(scope.parts.content), ref] };
  return render ? render(bindings, state) : <div {...bindings} />;
}
