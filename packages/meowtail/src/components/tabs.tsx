import {
  composePartRef,
  createContext,
  h,
  useContext,
  type Child,
  type Context,
  type Props,
} from "meowjsx";
import {
  derived,
  isSignal,
  signal,
  unwrap,
  type MaybeSignal,
  type ReadableSignal,
} from "meowjsx/signal";
import { deferStaticAttribute } from "meowjsx/web";
import { createRovingFocus, type FocusItem } from "../behaviors";
import { defineController } from "../internal/controller";
import { bindAgentActions } from "../internal/agent-actions";
import {
  createActivationOrigin,
  createChangeDetails,
  type ChangeDetails,
  type SelectionChangeReason,
} from "../shared/change-details";
import { elementId } from "../shared/element-id";
import { layoutStyle } from "../shared/layout-style";
import { containedHost, HostContext, hostEdgeSignal, type HostEdge } from "../shared/host-context";
import {
  focusTabInList,
  observeTabsList,
  tabKeyTarget,
  type TabsListObserver,
} from "./tabs.layout";
import { tabsCount, tabsIndex } from "./tabs.options";
import { attachPartAttributes } from "../internal/part-attributes";
export { tabsCount, tabsIndex } from "./tabs.options";

export type TabsChangeReason = SelectionChangeReason;
export type TabsOrientation = "horizontal" | "vertical";
export type TabsActivation = "automatic" | "manual";

export interface TabsController {
  getValue(): string | null;
  setValue(value: string, options?: { reason?: TabsChangeReason; event?: Event }): boolean;
  focus(value: string): boolean;
}

const tabsController = defineController<TabsController>("Tabs", {
  getValue: null,
  setValue: false,
  focus: false,
});

export function createTabsController(): TabsController {
  return tabsController.create();
}

export interface TabsState {
  readonly value: ReadableSignal<string | null>;
  readonly orientation: ReadableSignal<TabsOrientation>;
}
export interface TabsTabState extends TabsState {
  readonly selected: ReadableSignal<boolean>;
  readonly disabled: ReadableSignal<boolean>;
}
export interface TabsPanelState extends TabsState {
  readonly selected: ReadableSignal<boolean>;
}
export interface TabsProps extends Props {
  items?: never;
  label?: never;
  value?: MaybeSignal<string | null>;
  defaultValue?: string;
  onValueChange?: (value: string, details: ChangeDetails<TabsChangeReason>) => void;
  orientation?: MaybeSignal<TabsOrientation>;
  activation?: MaybeSignal<TabsActivation>;
  controller?: TabsController;
  render?: (props: Props, state: TabsState) => Child;
}
export interface TabsPartProps extends Props {
  render?: (props: Props, state: TabsState) => Child;
}
export interface TabsTabProps extends Props {
  /** Identity used to associate this part with its record; fixed for the mount. */
  value: string;
  disabled?: MaybeSignal<boolean>;
  render?: (props: Props, state: TabsTabState) => Child;
}
export interface TabsPanelProps extends Props {
  /** Identity used to associate this part with its record; fixed for the mount. */
  value: string;
  /** Live edge contract for tables, groups and terminals in this panel. */
  edge?: MaybeSignal<HostEdge>;
  render?: (props: Props, state: TabsPanelState) => Child;
}

interface Tab {
  readonly value: string;
  readonly id: ReadableSignal<string>;
  readonly disabled: ReadableSignal<boolean>;
  element?: HTMLElement;
}
interface Panel {
  readonly value: string;
  readonly id: ReadableSignal<string>;
}
interface TabsScope {
  readonly parts: Context<typeof Tabs>["parts"];
  readonly state: TabsState;
  readonly tabs: ReadableSignal<readonly Tab[]>;
  readonly panels: ReadableSignal<readonly Panel[]>;
  readonly stop: ReadableSignal<string | null>;
  addTab(tab: Tab): () => void;
  addPanel(panel: Panel): () => void;
  isManual(): boolean;
  registerListObserver(observer: TabsListObserver): () => void;
  registerIndicator(indicator: HTMLElement): () => void;
  getIndicators(): readonly HTMLElement[];
  partId(part: "tab" | "panel", value: string): string;
  refreshOrder(): void;
  focusTab(value: string): void;
  keydown(event: KeyboardEvent): void;
  select(value: string, reason: TabsChangeReason, event?: Event): boolean;
}

const tabsScope = createContext<TabsScope | null>(null);
function useTabs() {
  const scope = useContext(tabsScope);
  if (!scope) throw new Error("Tabs parts require Tabs");
  return scope;
}

/**
 * Composes a tab list and its panels. Switching tabs preserves panel state.
 * @keyboard ArrowRight, ArrowLeft | Focus a neighboring tab in a horizontal list. Movement follows text direction.
 * @keyboard ArrowDown, ArrowUp | Focus a neighboring tab in a vertical list.
 * @keyboard Home, End | Focus the first or last available tab.
 * @keyboard Enter, Space | Select the focused tab in manual mode. Automatic mode selects as focus moves.
 */
export function Tabs(
  {
    id,
    value,
    defaultValue,
    onValueChange,
    orientation = "horizontal",
    activation = "automatic",
    controller,
    render,
    ref,
    children,
    ...props
  }: TabsProps,
  context: Context<typeof Tabs>,
) {
  const tabs = signal<readonly Tab[]>([]);
  const panels = signal<readonly Panel[]>([]);
  const indicators = new Set<HTMLElement>();
  const listObservers = new Set<TabsListObserver>();
  const selected = signal(defaultValue);
  const eligible = () => tabs.value.find((tab) => !tab.disabled.value)?.value ?? null;
  const state: TabsState = {
    value: derived(() => (value === undefined ? (selected.value ?? eligible()) : unwrap(value))),
    orientation: derived(() => unwrap(orientation)),
  };
  const stop = signal<string | null>(null);
  const roving = createRovingFocus({
    stop,
    get orientation() {
      return state.orientation.value;
    },
    items: (): FocusItem[] =>
      tabs.value.flatMap((tab) =>
        tab.element ? [{ key: tab.value, el: tab.element, disabled: tab.disabled.value }] : [],
      ),
  });
  let baseId: string | undefined;
  const select = (next: string, reason: TabsChangeReason, event?: Event, source?: "agent") => {
    const tab = tabs.value.find((item) => item.value === next);
    if (
      !tab ||
      tab.disabled.value ||
      tab.element?.matches(":disabled") ||
      state.value.value === next ||
      (value !== undefined && !onValueChange)
    )
      return false;
    const details = createChangeDetails(reason, event, source);
    onValueChange?.(next, details);
    if (details.canceled) return false;
    if (value === undefined) selected.value = next;
    return true;
  };
  const scope: TabsScope = {
    parts: context.parts,
    state,
    tabs,
    panels,
    stop: derived(() => {
      const byValue = (key: string | null) =>
        tabs.value.some((tab) => tab.value === key && !tab.disabled.value);
      if (byValue(stop.value)) return stop.value;
      return byValue(state.value.value) ? state.value.value : eligible();
    }),
    addTab(tab) {
      if (tabs.value.some((item) => item.value === tab.value))
        throw new Error(`Tabs already has tab "${tab.value}"`);
      tabs.value = [...tabs.value, tab];
      return () => {
        tabs.value = tabs.value.filter((item) => item !== tab);
      };
    },
    addPanel(panel) {
      if (panels.value.some((item) => item.value === panel.value))
        throw new Error(`Tabs already has panel "${panel.value}"`);
      panels.value = [...panels.value, panel];
      return () => {
        panels.value = panels.value.filter((item) => item !== panel);
      };
    },
    isManual() {
      return unwrap(activation) === "manual";
    },
    registerListObserver(observer) {
      listObservers.add(observer);
      return () => {
        listObservers.delete(observer);
      };
    },
    registerIndicator(indicator) {
      indicators.add(indicator);
      for (const observer of listObservers) observer.syncIndicators();
      return () => {
        indicators.delete(indicator);
        for (const observer of listObservers) observer.syncIndicators();
      };
    },
    getIndicators() {
      return [...indicators];
    },
    partId(part, key) {
      baseId ??= typeof id === "string" ? id : elementId("tabs");
      return `${baseId}-${part}-${encodeURIComponent(key)}`;
    },
    refreshOrder() {
      const entries = tabs.value;
      if (entries.some((tab) => !tab.element?.isConnected)) return;
      const ordered = [...entries].sort((left, right) => {
        const node = left.element!;
        const position = node.compareDocumentPosition(right.element!);
        if (position & node.DOCUMENT_POSITION_FOLLOWING) return -1;
        if (position & node.DOCUMENT_POSITION_PRECEDING) return 1;
        return 0;
      });
      if (ordered.some((tab, index) => tab !== entries[index])) tabs.value = ordered;
    },
    focusTab(next) {
      stop.value = next;
    },
    keydown(event) {
      scope.refreshOrder();
      const tab = tabKeyTarget(event, roving.available(), state.orientation.value);
      if (!tab) return;
      event.preventDefault();
      stop.value = tab.key;
      focusTabInList(tab.el);
      if (unwrap(activation) === "automatic") select(tab.key, "arrow-key", event);
    },
    select,
  };
  context.effect(() => {
    const active = state.value.value;
    if (active !== null && tabs.value.some((tab) => tab.value === active && !tab.disabled.value))
      stop.value = active;
  });
  context.onCleanup(() => roving.dispose());
  context.onCleanup(
    tabsController.bind(controller, {
      getValue: () => state.value.value,
      setValue: (next, options) => select(next, options?.reason ?? "imperative", options?.event),
      focus: roving.focus,
    }),
  );
  const bindings: Props = {
    ...props,
    id,
    "data-orientation": state.orientation,
    ref: [
      composePartRef(context.parts.root),
      (root: HTMLElement) =>
        bindAgentActions(root, context.parts.root, {
          setValue: (next) =>
            typeof next === "string" && select(next, "imperative", undefined, "agent"),
        }),
      ref,
    ],
    children: <tabsScope.Provider value={scope}>{containedHost(children)}</tabsScope.Provider>,
  };
  attachPartAttributes(bindings);
  return render ? render(bindings, state) : <div {...bindings} />;
}
Tabs.meta = {
  name: "tabs",
  parts: ["root", "list", "indicator", "tab", "panel"],
  agent: ["setValue"],
} as const;

/** Supplies the accessible name and orientation for the tab buttons. */
export function TabsList({ render, ref, ...props }: TabsPartProps) {
  const scope = useTabs();
  const count = derived(() => Math.max(1, scope.tabs.value.length));
  const index = derived(() =>
    Math.max(
      0,
      scope.tabs.value.findIndex((tab) => tab.value === scope.state.value.value),
    ),
  );
  const hostStyle = props.style;
  const updateTokensDirectly = typeof hostStyle === "string";
  // Per-property signals let meowjsx/web call setProperty for --tabs-count / --tabs-index
  // without resetting style.cssText and wiping imperative inline styles on the tablist.
  const styleRecord =
    hostStyle && typeof hostStyle === "object" && !Array.isArray(hostStyle) && !isSignal(hostStyle)
      ? { ...hostStyle, [tabsCount.name]: count, [tabsIndex.name]: index }
      : { [tabsCount.name]: count, [tabsIndex.name]: index };
  const style = isSignal(hostStyle)
    ? deferStaticAttribute(
        derived(() =>
          layoutStyle(unwrap(hostStyle), {
            [tabsCount.name]: count.value,
            [tabsIndex.name]: index.value,
          }),
        ),
      )
    : deferStaticAttribute({
        get value() {
          return updateTokensDirectly
            ? layoutStyle(hostStyle, {
                [tabsCount.name]: count.value,
                [tabsIndex.name]: index.value,
              })
            : styleRecord;
        },
        subscribe: () => () => {},
      });
  const bindings: Props = {
    ...props,
    role: "tablist",
    style,
    "aria-orientation": scope.state.orientation,
    "data-orientation": scope.state.orientation,
    ref: [
      composePartRef(scope.parts.list),
      (element: HTMLElement) => {
        const stopCount = updateTokensDirectly
          ? count.subscribe((next) => element.style.setProperty(tabsCount.name, String(next)))
          : undefined;
        const stopIndex = updateTokensDirectly
          ? index.subscribe((next) => element.style.setProperty(tabsIndex.name, String(next)))
          : undefined;
        const observer = observeTabsList(element, {
          getTabs: () => scope.tabs.value.flatMap((tab) => tab.element ?? []),
          getIndicators: () =>
            scope
              .getIndicators()
              .filter((indicator) => indicator.closest('[role="tablist"]') === element),
          isManual: () => scope.isManual(),
          onOrderChange: scope.refreshOrder,
        });
        const releaseObserver = scope.registerListObserver(observer);
        return () => {
          stopCount?.();
          stopIndex?.();
          releaseObserver();
          observer.dispose();
        };
      },
      ref,
    ],
  };
  attachPartAttributes(bindings);
  return render ? render(bindings, scope.state) : <div {...bindings} />;
}

/** Paints the position of the active tab within its list. */
export function TabsIndicator({ render, ref, ...props }: TabsPartProps) {
  const scope = useTabs();
  const bindings: Props = {
    ...props,
    "aria-hidden": "true",
    hidden: deferStaticAttribute(
      derived(() => !scope.tabs.value.some((tab) => tab.value === scope.state.value.value)),
    ),
    ref: [
      composePartRef(scope.parts.indicator),
      (element: HTMLElement) => scope.registerIndicator(element),
      ref,
    ],
  };
  attachPartAttributes(bindings);
  return render ? render(bindings, scope.state) : <span {...bindings} />;
}

/** A keyboard-reachable choice for the matching TabsPanel. */
export function TabsTab({ render, ref, id, value, disabled = false, ...props }: TabsTabProps) {
  const scope = useTabs();
  const state = {
    ...scope.state,
    selected: derived(() => scope.state.value.value === value && !unwrap(disabled)),
    disabled: derived(() => Boolean(unwrap(disabled))),
  };
  const panel = derived(() => scope.panels.value.find((panel) => panel.value === value));
  const tab: Tab = {
    value,
    id: derived(() => (unwrap(id) as string | undefined) ?? scope.partId("tab", value)),
    disabled: state.disabled,
  };
  const origin = createActivationOrigin();
  const release = scope.addTab(tab);
  const bindings: Props = {
    ...props,
    id: tab.id,
    role: "tab",
    "aria-controls": deferStaticAttribute(derived(() => panel.value?.id.value)),
    "aria-selected": deferStaticAttribute(derived(() => String(state.selected.value))),
    "data-selected": deferStaticAttribute(derived(() => (state.selected.value ? "" : undefined))),
    "data-disabled": derived(() => (state.disabled.value ? "" : undefined)),
    "aria-disabled": derived(() => (state.disabled.value ? "true" : undefined)),
    disabled: state.disabled,
    tabIndex: deferStaticAttribute(
      derived(() => (scope.stop.value === value && !state.disabled.value ? 0 : -1)),
    ),
    onFocus(event: FocusEvent) {
      if (typeof props.onFocus === "function") props.onFocus(event);
      if (!event.defaultPrevented) scope.focusTab(value);
    },
    onKeyDown(event: KeyboardEvent) {
      if (typeof props.onKeyDown === "function") props.onKeyDown(event);
      origin.remember(event);
      scope.keydown(event);
    },
    onClick(event: MouseEvent) {
      if (state.disabled.value) {
        event.preventDefault();
        return;
      }
      if (typeof props.onClick === "function") props.onClick(event);
      if (
        !event.defaultPrevented &&
        !state.selected.value &&
        !scope.select(value, "item-press", origin.take(event))
      )
        event.preventDefault();
    },
    ref: [
      composePartRef(scope.parts.tab),
      (element: HTMLElement) => {
        tab.element = element;
        queueMicrotask(scope.refreshOrder);
        return () => {
          tab.element = undefined;
          release();
        };
      },
      ref,
    ],
  };
  attachPartAttributes(bindings);
  return render ? render(bindings, state) : <button type="button" {...bindings} />;
}

/** Retains its DOM and exposes the name of its matching tab. */
export function TabsPanel({
  render,
  ref,
  id,
  value,
  edge = "contained",
  children,
  ...props
}: TabsPanelProps) {
  const scope = useTabs();
  const tab = derived(() => scope.tabs.value.find((tab) => tab.value === value));
  const state = {
    ...scope.state,
    selected: derived(
      () =>
        scope.state.value.value === value && tab.value !== undefined && !tab.value.disabled.value,
    ),
  };
  const panel: Panel = {
    value,
    id: derived(() => (unwrap(id) as string | undefined) ?? scope.partId("panel", value)),
  };
  const release = scope.addPanel(panel);
  const bindings: Props = {
    ...props,
    id: panel.id,
    role: "tabpanel",
    "aria-labelledby": deferStaticAttribute(
      derived(() => unwrap(props["aria-labelledby"]) ?? tab.value?.id.value),
    ),
    hidden: deferStaticAttribute(derived(() => !state.selected.value)),
    tabIndex: props.tabIndex ?? 0,
    children: <HostContext.Provider value={hostEdgeSignal(edge)}>{children}</HostContext.Provider>,
    ref: [composePartRef(scope.parts.panel), () => release, ref],
  };
  attachPartAttributes(bindings);
  return render ? render(bindings, state) : <div {...bindings} />;
}
