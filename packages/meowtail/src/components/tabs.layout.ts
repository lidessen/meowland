import type { FocusItem } from "../behaviors";
import type { TabsOrientation } from "./tabs";

const tabList = '[role="tablist"]';

export function tabKeyTarget(
  event: KeyboardEvent,
  available: readonly FocusItem[],
  orientation: TabsOrientation,
) {
  if (
    event.defaultPrevented ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    event.isComposing ||
    !available.length
  )
    return;

  const current = Math.max(
    0,
    available.findIndex(({ el }) => el === event.currentTarget),
  );
  if (event.key === "Home") return available[0];
  if (event.key === "End") return available.at(-1);

  let step: number;
  if (orientation === "vertical") {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    step = event.key === "ArrowDown" ? 1 : -1;
  } else {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    const element = available[current]!.el;
    const rtl = element.ownerDocument.defaultView?.getComputedStyle(element).direction === "rtl";
    step = (event.key === "ArrowRight" ? 1 : -1) * (rtl ? -1 : 1);
  }
  return available[(current + step + available.length) % available.length];
}

function scrollPadding(value: string, size: number) {
  const amount = parseFloat(value) || 0;
  return value.endsWith("%") ? (amount / 100) * size : amount;
}

function revealOffset(start: number, end: number, portStart: number, portEnd: number) {
  // A tab larger than the scrollport can already span both edges.
  if (start < portStart && end > portEnd) return 0;
  if (start < portStart) return Math.max(start - portStart, Math.min(0, end - portEnd));
  if (end > portEnd) return Math.min(end - portEnd, Math.max(0, start - portStart));
  return 0;
}

function revealDelta(
  tab: HTMLElement,
  list: HTMLElement,
  style: CSSStyleDeclaration,
  tabRect: DOMRect = tab.getBoundingClientRect(),
  listRect: DOMRect = list.getBoundingClientRect(),
) {
  const left = listRect.left + list.clientLeft;
  const top = listRect.top + list.clientTop;
  const width = list.clientWidth;
  const height = list.clientHeight;
  return {
    x: revealOffset(
      tabRect.left,
      tabRect.right,
      left + scrollPadding(style.scrollPaddingLeft, width),
      left + width - scrollPadding(style.scrollPaddingRight, width),
    ),
    y: revealOffset(
      tabRect.top,
      tabRect.bottom,
      top + scrollPadding(style.scrollPaddingTop, height),
      top + height - scrollPadding(style.scrollPaddingBottom, height),
    ),
  };
}

function isTabVisible(
  tab: HTMLElement,
  list: HTMLElement,
  style: CSSStyleDeclaration,
  tabRect: DOMRect = tab.getBoundingClientRect(),
  listRect?: DOMRect,
) {
  if (!tabRect.width || !tabRect.height || !list.clientWidth || !list.clientHeight) return false;
  const { x, y } = revealDelta(tab, list, style, tabRect, listRect);
  return Math.abs(x) <= 1 && Math.abs(y) <= 1;
}

function revealTabInList(tab: HTMLElement, list: HTMLElement, style: CSSStyleDeclaration) {
  const { x, y } = revealDelta(tab, list, style);
  const left = x !== 0 && list.scrollWidth > list.clientWidth ? x : 0;
  const top = y !== 0 && list.scrollHeight > list.clientHeight ? y : 0;
  if (!left && !top) return false;
  const prevLeft = list.scrollLeft;
  const prevTop = list.scrollTop;
  list.scrollBy({ left, top, behavior: "instant" });
  return list.scrollLeft !== prevLeft || list.scrollTop !== prevTop;
}

interface DocumentLayoutEntry {
  readonly view: Window;
  readonly subscribers: Set<() => void>;
  readonly headObserver?: MutationObserver;
  readonly notify: () => void;
}

const documentLayouts = new WeakMap<Document, DocumentLayoutEntry>();

function subscribeDocumentLayout(doc: Document, subscriber: () => void): () => void {
  const view = doc.defaultView;
  if (!view) return () => {};
  let entry = documentLayouts.get(doc);
  if (!entry) {
    const subscribers = new Set<() => void>();
    const notify = () => {
      for (const listener of subscribers) listener();
    };
    const headObserver = view.MutationObserver ? new view.MutationObserver(notify) : undefined;
    // Stylesheet text and theme installation can alter gaps without resizing any tab.
    if (doc.head) {
      headObserver?.observe(doc.head, {
        childList: true,
        characterData: true,
        subtree: true,
      });
    }
    view.addEventListener("resize", notify);
    entry = { view, subscribers, headObserver, notify };
    documentLayouts.set(doc, entry);
  }
  entry.subscribers.add(subscriber);
  return () => {
    const current = documentLayouts.get(doc);
    if (!current) return;
    current.subscribers.delete(subscriber);
    if (current.subscribers.size === 0) {
      current.headObserver?.disconnect();
      current.view.removeEventListener("resize", current.notify);
      documentLayouts.delete(doc);
    }
  };
}

export interface TabsListObserver {
  syncIndicators(): void;
  reveal(tab: HTMLElement, style: CSSStyleDeclaration): void;
  dispose(): void;
}

const listObservers = new WeakMap<HTMLElement, TabsListObserver>();

export function focusTabInList(tab: HTMLElement) {
  tab.focus({ preventScroll: true });
  const list = tab.closest<HTMLElement>(tabList);
  const style = list?.ownerDocument.defaultView?.getComputedStyle(list);
  if (!list || !style) return;
  const observer = listObservers.get(list);
  if (observer) observer.reveal(tab, style);
  else revealTabInList(tab, list, style);
}

export interface TabsListObserverOptions {
  getTabs(): HTMLElement[];
  getIndicators(): HTMLElement[];
  isManual(): boolean;
  onOrderChange(): void;
}

export function observeTabsList(
  list: HTMLElement,
  options: TabsListObserverOptions,
): TabsListObserver {
  const win = list.ownerDocument.defaultView;
  if (!win) {
    return {
      syncIndicators() {},
      reveal() {},
      dispose() {},
    };
  }
  const view = win;

  let frame: number | undefined;
  let ancestorsObserved = false;
  let observedTabs = new Set<HTMLElement>();
  const indicatorGeometry = new WeakMap<HTMLElement, number[]>();
  const pendingProgrammatic: { left: number; top: number }[] = [];

  let lastActive: HTMLElement | null = null;
  let lastTarget: HTMLElement | null = null;
  let targetWasVisible = false;
  let manualFocus: HTMLElement | null = null;

  const schedule = () => {
    frame ??= view.requestAnimationFrame(measure);
  };

  const getListTabs = () => options.getTabs().filter((tab) => tab.closest(tabList) === list);

  const performReveal = (tab: HTMLElement, style: CSSStyleDeclaration) => {
    if (!revealTabInList(tab, list, style)) return;
    if (pendingProgrammatic.length >= 8) pendingProgrammatic.shift();
    pendingProgrammatic.push({ left: list.scrollLeft, top: list.scrollTop });
  };

  const isIndicatorTarget = (target: Node) =>
    options.getIndicators().some((indicator) => indicator === target || indicator.contains(target));

  const resize = view.ResizeObserver && new view.ResizeObserver(schedule);
  const mutations =
    view.MutationObserver &&
    new view.MutationObserver((records) => {
      if (
        records.some((record) => record.type === "childList" && !isIndicatorTarget(record.target))
      )
        options.onOrderChange();
      if (records.some(({ target }) => !isIndicatorTarget(target))) schedule();
    });

  const unsubscribeDocument = subscribeDocumentLayout(list.ownerDocument, schedule);

  const onScroll = () => {
    const left = list.scrollLeft;
    const top = list.scrollTop;
    const match = pendingProgrammatic.findIndex(
      (entry) => Math.abs(left - entry.left) <= 1 && Math.abs(top - entry.top) <= 1,
    );
    if (match >= 0) {
      pendingProgrammatic.splice(0, match + 1);
      return;
    }
    pendingProgrammatic.length = 0;

    if (!list.clientWidth || !list.clientHeight) return;
    const tabs = getListTabs();
    const active = tabs.find((tab) => tab.getAttribute("aria-selected") === "true") ?? null;
    if (manualFocus && !tabs.includes(manualFocus)) manualFocus = null;
    const manualOverride = options.isManual() && manualFocus !== null && manualFocus !== active;
    const target = manualOverride ? manualFocus : active;
    if (!target) return;

    const rect = target.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    // Deliberate user scroll takes precedence over an already-selected tab whose rAF
    // has not run yet (for example, Enter followed immediately by scrolling away).
    if (active && !manualOverride) lastActive = active;
    lastTarget = target;
    targetWasVisible = isTabVisible(target, list, view.getComputedStyle(list), rect);
  };

  const onFocusIn = (event: FocusEvent) => {
    if (!(event.target instanceof view.Element)) return;
    const tab = event.target.closest<HTMLElement>('[role="tab"]');
    if (!tab || tab.closest(tabList) !== list) return;
    manualFocus = tab;
    if (options.isManual()) {
      lastTarget = tab;
      targetWasVisible = isTabVisible(tab, list, view.getComputedStyle(list));
    }
  };

  const onFocusOut = (event: FocusEvent) => {
    const next = event.relatedTarget;
    if (next instanceof view.Node && list.contains(next)) return;
    manualFocus = null;
  };

  function clearIndicator(indicator: HTMLElement) {
    indicator.removeAttribute("data-measured");
    indicatorGeometry.delete(indicator);
  }

  function updateIndicators(indicators: HTMLElement[], active: HTMLElement | null) {
    const rect = active?.getBoundingClientRect();
    if (!rect?.width || !rect.height) {
      for (const indicator of indicators) clearIndicator(indicator);
      return;
    }

    // Absolute positioning uses the list's padding box in unscrolled coordinates.
    const bounds = list.getBoundingClientRect();
    const geometry = [
      rect.left - bounds.left - list.clientLeft + list.scrollLeft,
      rect.top - bounds.top - list.clientTop + list.scrollTop,
      rect.width,
      rect.height,
    ];
    for (const indicator of indicators) {
      const previous = indicatorGeometry.get(indicator) ?? [];
      // The marker is out of flow and never a resize target. Its writes are ignored above.
      for (const [index, name] of ["x", "y", "width", "height"].entries()) {
        const value = geometry[index]!;
        if (Math.abs(value - (previous[index] ?? Infinity)) < 0.01) continue;
        indicator.style.setProperty(`--tabs-indicator-${name}`, `${value}px`);
        previous[index] = value;
      }
      indicatorGeometry.set(indicator, previous);
      if (!indicator.hasAttribute("data-measured")) indicator.setAttribute("data-measured", "");
    }
  }

  const ancestorAttributes = [
    "hidden",
    "open",
    "class",
    "style",
    "dir",
    "aria-hidden",
    "data-state",
    "data-open",
    "data-closed",
  ];

  function measure() {
    frame = undefined;
    if (!ancestorsObserved && list.isConnected) {
      ancestorsObserved = true;
      for (let ancestor = list.parentElement; ancestor; ancestor = ancestor.parentElement)
        mutations?.observe(ancestor, { attributes: true, attributeFilter: ancestorAttributes });
    }

    const tabs = getListTabs();
    const targets = new Set(tabs);
    for (const tab of observedTabs) if (!targets.has(tab)) resize?.unobserve(tab);
    for (const tab of targets)
      if (!observedTabs.has(tab)) resize?.observe(tab, { box: "border-box" });
    observedTabs = targets;

    if (manualFocus && !targets.has(manualFocus)) manualFocus = null;

    const active = tabs.find((tab) => tab.getAttribute("aria-selected") === "true") ?? null;
    const indicators = options.getIndicators();

    if (!active) {
      lastActive = null;
      lastTarget = null;
      targetWasVisible = false;
      updateIndicators(indicators, null);
      return;
    }

    const activeRect = active.getBoundingClientRect();
    if (!activeRect.width || !activeRect.height || !list.clientWidth || !list.clientHeight) {
      updateIndicators(indicators, active);
      return;
    }

    const style = view.getComputedStyle(list);
    const manual = options.isManual();
    const activeChanged = active !== lastActive;
    const hadManualFocusOverride =
      manual && manualFocus !== null && manualFocus !== active && manualFocus !== lastActive;

    let target: HTMLElement;
    let shouldReveal: boolean;
    if (activeChanged && !hadManualFocusOverride) {
      if (manualFocus === lastActive) manualFocus = null;
      target = active;
      shouldReveal = true;
    } else if (manual && manualFocus !== null && manualFocus !== active) {
      target = manualFocus;
      shouldReveal = target === lastTarget && targetWasVisible;
    } else {
      target = active;
      shouldReveal = target === lastTarget && targetWasVisible;
    }

    if (shouldReveal) performReveal(target, style);

    lastActive = active;
    lastTarget = target;
    targetWasVisible = isTabVisible(target, list, style);

    updateIndicators(indicators, active);
  }

  mutations?.observe(list, {
    attributes: true,
    childList: true,
    characterData: true,
    subtree: true,
  });
  resize?.observe(list, { box: "border-box" });
  list.addEventListener("scroll", onScroll, { passive: true });
  list.addEventListener("focusin", onFocusIn);
  list.addEventListener("focusout", onFocusOut);

  const observer: TabsListObserver = {
    syncIndicators: schedule,
    reveal(tab, style) {
      performReveal(tab, style);
      lastTarget = tab;
      targetWasVisible = isTabVisible(tab, list, style);
    },
    dispose() {
      if (frame !== undefined) view.cancelAnimationFrame(frame);
      pendingProgrammatic.length = 0;
      unsubscribeDocument();
      list.removeEventListener("scroll", onScroll);
      list.removeEventListener("focusin", onFocusIn);
      list.removeEventListener("focusout", onFocusOut);
      mutations?.disconnect();
      resize?.disconnect();
      listObservers.delete(list);
    },
  };

  listObservers.set(list, observer);
  queueMicrotask(options.onOrderChange);
  schedule();
  return observer;
}
