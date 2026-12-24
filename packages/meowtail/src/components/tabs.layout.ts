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

export function focusTabInList(tab: HTMLElement) {
  tab.focus({ preventScroll: true });
  const list = tab.closest<HTMLElement>(tabList);
  const style = list?.ownerDocument.defaultView?.getComputedStyle(list);
  if (!list || !style) return;

  const tabRect = tab.getBoundingClientRect();
  const listRect = list.getBoundingClientRect();
  const left = listRect.left + list.clientLeft;
  const top = listRect.top + list.clientTop;
  const width = list.clientWidth;
  const height = list.clientHeight;
  const x = revealOffset(
    tabRect.left,
    tabRect.right,
    left + scrollPadding(style.scrollPaddingLeft, width),
    left + width - scrollPadding(style.scrollPaddingRight, width),
  );
  const y = revealOffset(
    tabRect.top,
    tabRect.bottom,
    top + scrollPadding(style.scrollPaddingTop, height),
    top + height - scrollPadding(style.scrollPaddingBottom, height),
  );
  if (x || y) list.scrollBy({ left: x, top: y, behavior: "instant" });
}

export function observeTabsIndicator(indicator: HTMLElement, getTabs: () => HTMLElement[]) {
  const view = indicator.ownerDocument.defaultView;
  if (!view) return;
  let frame: number | undefined;
  let list: HTMLElement | null = null;
  let observed = new Set<HTMLElement>();
  let previous: number[] = [];

  const schedule = () => {
    frame ??= view.requestAnimationFrame(measure);
  };
  const resize = view.ResizeObserver && new view.ResizeObserver(schedule);
  const mutations = new view.MutationObserver((records) => {
    if (records.some(({ target }) => !indicator.contains(target))) schedule();
  });

  function measure() {
    frame = undefined;
    if (!list) {
      list = indicator.closest<HTMLElement>(tabList);
      if (!list) return;
      mutations.observe(list, {
        attributes: true,
        childList: true,
        characterData: true,
        subtree: true,
      });
      for (let ancestor = list.parentElement; ancestor; ancestor = ancestor.parentElement)
        mutations.observe(ancestor, { attributes: true });
      // Stylesheet text and theme installation can alter gaps without resizing any tab.
      mutations.observe(list.ownerDocument.head, {
        childList: true,
        characterData: true,
        subtree: true,
      });
      resize?.observe(list, { box: "border-box" });
    }

    const tabs = getTabs().filter((tab) => tab.closest(tabList) === list);
    const targets = new Set(tabs);
    for (const tab of observed) if (!targets.has(tab)) resize?.unobserve(tab);
    for (const tab of targets) if (!observed.has(tab)) resize?.observe(tab, { box: "border-box" });
    observed = targets;

    const selected = tabs.find((tab) => tab.getAttribute("aria-selected") === "true");
    const rect = selected?.getBoundingClientRect();
    if (!rect?.width || !rect.height) {
      indicator.removeAttribute("data-measured");
      previous = [];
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
    // The marker is out of flow and never a resize target. Its writes are ignored above.
    for (const [index, name] of ["x", "y", "width", "height"].entries()) {
      const value = geometry[index]!;
      if (Math.abs(value - (previous[index] ?? Infinity)) < 0.01) continue;
      indicator.style.setProperty(`--tabs-indicator-${name}`, `${value}px`);
      previous[index] = value;
    }
    if (!indicator.hasAttribute("data-measured")) indicator.setAttribute("data-measured", "");
  }

  schedule();
  view.addEventListener("resize", schedule);
  return () => {
    if (frame !== undefined) view.cancelAnimationFrame(frame);
    view.removeEventListener("resize", schedule);
    mutations.disconnect();
    resize?.disconnect();
  };
}
