import { expect, test } from "bun:test";
import { auditCSS } from "meowcss";
import { createRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import {
  Pagination,
  createMeowtail,
  createPaginationController,
  paginationEntries,
} from "../../../src/index";
import { standardAuditRules } from "../../../src/theme";
import { paginationStyles } from "../../../src/theme/components/pagination.styles";
import { PaginationStory } from "../../../stories/pagination.stories";
import { mountComponent } from "./mount";

async function flush() {
  await Promise.resolve();
  await Promise.resolve();
}

function mountBuildRunsStory() {
  const mounted = mountComponent(PaginationStory.render(), runtime());
  const view = mounted.host.ownerDocument.defaultView!;
  const prevWin = Object.getOwnPropertyDescriptor(globalThis, "window");
  const prevGetComputedStyle = Object.getOwnPropertyDescriptor(globalThis, "getComputedStyle");
  Object.defineProperty(globalThis, "window", {
    value: view,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(globalThis, "getComputedStyle", {
    value: view.getComputedStyle.bind(view),
    configurable: true,
    writable: true,
  });

  const tableRoot = mounted.host.querySelector<HTMLElement>('[data-slot="table"]')!;
  const tableWrapper = tableRoot.parentElement as HTMLElement;

  const search = mounted.host.querySelector<HTMLInputElement>(
    'input[aria-label="Search build runs"]',
  )!;
  const resultSelect = mounted.host.querySelector<HTMLSelectElement>(
    'select[aria-label="Filter by result"]',
  )!;
  const nav = mounted.host.querySelector<HTMLElement>('nav[aria-label="Build run pages"]')!;
  const empties = [...mounted.host.querySelectorAll<HTMLElement>('[data-slot="empty"]')];
  const sourceEmpty = empties.find((el) => el.textContent?.includes("No build runs yet"))!;
  const filterEmpty = empties.find((el) => el.textContent?.includes("No matching build runs"))!;
  const note = nav.nextElementSibling as HTMLElement;
  const datasetInputs = [
    ...mounted.host.querySelectorAll<HTMLInputElement>(
      '[data-slot="segmented-control"] input[type="radio"]',
    ),
  ];
  const loadedDataset = datasetInputs.find((input) => input.value === "loaded")!;
  const emptyDataset = datasetInputs.find((input) => input.value === "empty")!;

  const setSearch = async (value: string) => {
    search.value = value;
    search.dispatchEvent(new view.Event("input", { bubbles: true }));
    await flush();
  };
  const setResult = async (value: "all" | "Passed" | "Failed") => {
    resultSelect.value = value;
    resultSelect.dispatchEvent(new view.Event("change", { bubbles: true }));
    await flush();
  };
  const setDataset = async (mode: "loaded" | "empty") => {
    const target = mode === "loaded" ? loadedDataset : emptyDataset;
    target.click();
    target.dispatchEvent(new view.Event("change", { bubbles: true }));
    await flush();
  };
  const clickPage = async (page: number) => {
    const button = [
      ...nav.querySelectorAll<HTMLButtonElement>('[data-slot="pagination-page"]'),
    ].find((el) => el.getAttribute("aria-label") === `Page ${page}`);
    if (!button) throw new Error(`Page ${page} button not found`);
    button.click();
    await flush();
  };
  const clickNav = async (part: "previous" | "next") => {
    nav.querySelector<HTMLButtonElement>(`[data-slot="pagination-${part}"]`)!.click();
    await flush();
  };
  const visibleClearButtons = () =>
    [...mounted.host.querySelectorAll<HTMLButtonElement>("button")].filter(
      (button) => button.textContent?.trim() === "Clear filters" && !button.closest("[hidden]"),
    );
  const bodyRows = () => [...tableRoot.querySelectorAll("tbody tr")];
  const headerTexts = () =>
    [...tableRoot.querySelectorAll("thead th")].map((th) => th.textContent?.trim());

  return {
    ...mounted,
    view,
    tableRoot,
    tableWrapper,
    search,
    resultSelect,
    nav,
    sourceEmpty,
    filterEmpty,
    note,
    setSearch,
    setResult,
    setDataset,
    clickPage,
    clickNav,
    visibleClearButtons,
    bodyRows,
    headerTexts,
    cleanup() {
      if (prevWin) Object.defineProperty(globalThis, "window", prevWin);
      if (prevGetComputedStyle)
        Object.defineProperty(globalThis, "getComputedStyle", prevGetComputedStyle);
      mounted.unmount();
    },
  };
}

function runtime() {
  const value = createRuntime();
  value.use(createMeowtail());
  return value;
}

function labels(page: number, count: number, siblings?: number) {
  return paginationEntries(page, count, siblings).map((entry) =>
    entry.kind === "page" ? entry.page : "…",
  );
}

test("a known total keeps first, last, the current window and gaps at a constant count", () => {
  expect(labels(1, 5)).toEqual([1, 2, 3, 4, 5]);
  expect(labels(1, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  expect(labels(1, 20)).toEqual([1, 2, 3, 4, 5, "…", 20]);
  expect(labels(4, 20)).toEqual([1, 2, 3, 4, 5, "…", 20]);
  expect(labels(5, 20)).toEqual([1, "…", 4, 5, 6, "…", 20]);
  expect(labels(17, 20)).toEqual([1, "…", 16, 17, 18, 19, 20]);
  expect(labels(20, 20)).toEqual([1, "…", 16, 17, 18, 19, 20]);
  expect(labels(10, 20, 2)).toEqual([1, "…", 8, 9, 10, 11, 12, "…", 20]);
  expect(labels(1, 0)).toEqual([]);
  // A page past a shrunken total keeps the window on the last pages instead of throwing.
  expect(labels(30, 20)).toEqual([1, "…", 16, 17, 18, 19, 20]);
});

test("invalid page facts are rejected rather than guessed", () => {
  expect(() => paginationEntries(0, 5)).toThrow(RangeError);
  expect(() => paginationEntries(1.5, 5)).toThrow(RangeError);
  expect(() => paginationEntries(1, -1)).toThrow(RangeError);
  expect(() => paginationEntries(1, 5, -1)).toThrow(RangeError);
});

test("known total renders a labeled landmark with the current page marked", () => {
  const mounted = mountComponent(
    <Pagination aria-label="Run pages" page={1} pageCount={3} onPageChange={() => {}} />,
    runtime(),
  );
  const nav = mounted.host.querySelector("nav")!;
  expect(nav.getAttribute("aria-label")).toBe("Run pages");
  expect(nav.getAttribute("data-slot")).toBe("pagination");
  const pages = [...nav.querySelectorAll('[data-slot="pagination-page"]')];
  expect(pages.map((button) => button.textContent)).toEqual(["1", "2", "3"]);
  expect(pages[0]!.getAttribute("aria-current")).toBe("page");
  expect(pages[0]!.getAttribute("aria-label")).toBe("Page 1");
  expect(pages[1]!.hasAttribute("aria-current")).toBe(false);
  // The theme shows this fact in place of the numbers when the bar is narrow.
  expect(nav.querySelector('[data-slot="pagination-status"]')!.textContent).toBe("Page 1 of 3");
  const previous = nav.querySelector('[data-slot="pagination-previous"]')!;
  expect(previous.getAttribute("aria-disabled")).toBe("true");
  // aria-disabled, not native disabled, so focus survives reaching a boundary.
  expect(previous.hasAttribute("disabled")).toBe(false);
  mounted.unmount();
});

test("clicks report the target page and the host decides; boundaries and busy do not report", async () => {
  const page = signal(1);
  const busy = signal(false);
  const calls: number[] = [];
  const mounted = mountComponent(
    <Pagination
      page={page}
      pageCount={10}
      busy={busy}
      onPageChange={(next) => {
        calls.push(next);
      }}
    />,
    runtime(),
  );
  const part = (name: string) =>
    mounted.host.querySelector<HTMLButtonElement>(`[data-slot="pagination-${name}"]`)!;
  part("previous").click();
  part("next").click();
  // The component does not move by itself: the host still holds page 1.
  expect(calls).toEqual([2]);
  expect(part("page").getAttribute("aria-current")).toBe("page");

  page.value = 10;
  await Promise.resolve();
  const pages = () => [
    ...mounted.host.querySelectorAll<HTMLButtonElement>('[data-slot="pagination-page"]'),
  ];
  expect(pages().map((button) => button.textContent)).toEqual(["1", "6", "7", "8", "9", "10"]);
  expect(part("next").getAttribute("aria-disabled")).toBe("true");
  part("next").click();
  pages()[0]!.click();
  expect(calls).toEqual([2, 1]);

  busy.value = true;
  await Promise.resolve();
  expect(mounted.host.querySelector("nav")!.getAttribute("aria-busy")).toBe("true");
  expect(part("previous").getAttribute("aria-disabled")).toBe("true");
  part("previous").click();
  pages()[0]!.click();
  expect(calls).toEqual([2, 1]);
  mounted.unmount();
});

test("an unknown total shows the page fact and lets the host say whether a later page exists", async () => {
  const page = signal(2);
  const hasNext = signal(true);
  const calls: number[] = [];
  const mounted = mountComponent(
    <Pagination
      page={page}
      hasNext={hasNext}
      labels={{ status: (value, total) => `Page ${value} of ${total ?? "many"}` }}
      onPageChange={(next) => {
        calls.push(next);
      }}
    />,
    runtime(),
  );
  const part = (name: string) =>
    mounted.host.querySelector<HTMLButtonElement>(`[data-slot="pagination-${name}"]`);
  expect(part("list")).toBeNull();
  expect(part("status")!.textContent).toBe("Page 2 of many");
  part("next")!.click();
  part("previous")!.click();
  expect(calls).toEqual([3, 1]);
  hasNext.value = false;
  page.value = 3;
  await Promise.resolve();
  expect(part("status")!.textContent).toBe("Page 3 of many");
  expect(part("next")!.getAttribute("aria-disabled")).toBe("true");
  part("next")!.click();
  expect(calls).toEqual([3, 1]);
  mounted.unmount();
});

test("pagination shares cancellation, bounds and live copy with its controller", async () => {
  const page = signal(4);
  const count = signal(8);
  const labels = signal({ next: "Forward" });
  const controller = createPaginationController();
  const calls: [number, string, string][] = [];
  const { host, unmount } = mountComponent(
    <Pagination
      page={page}
      pageCount={count}
      labels={labels}
      controller={controller}
      onPageChange={(target, details) => {
        calls.push([target, details.reason, details.source]);
        if (target === 5) details.cancel();
        else page.value = target;
      }}
      render={(bindings) => <nav {...bindings} data-testid="pages" />}
    />,
    runtime(),
  );
  const next = host.querySelector<HTMLButtonElement>('[data-slot="pagination-next"]')!;
  expect(next.textContent).toBe("Forward");
  expect(controller.setPage(5)).toBe(false);
  expect(controller.setPage(9)).toBe(false);
  next.click();
  expect(page.value).toBe(4);
  expect(calls).toEqual([
    [5, "imperative", "programmatic"],
    [5, "next-press", "virtual"],
  ]);
  count.value = 2;
  labels.value = { next: "Continue" };
  await Promise.resolve();
  expect(page.value).toBe(4);
  expect(host.querySelector('[aria-current="page"]')?.textContent).toBe("2");
  expect(next.textContent).toBe("Continue");
  expect(controller.setPage(2)).toBe(true);
  unmount();
  expect(controller.setPage(1)).toBe(false);
});

test("empty page counts hide the list and keep the empty status visible", async () => {
  const pageCount = signal(0);
  const mounted = mountComponent(
    <Pagination page={1} pageCount={pageCount} onPageChange={() => {}} />,
    runtime(),
  );
  const nav = mounted.host.querySelector("nav")!;
  const list = nav.querySelector<HTMLUListElement>('[data-slot="pagination-list"]')!;
  const status = nav.querySelector<HTMLSpanElement>('[data-slot="pagination-status"]')!;
  const previous = nav.querySelector<HTMLButtonElement>('[data-slot="pagination-previous"]')!;
  const next = nav.querySelector<HTMLButtonElement>('[data-slot="pagination-next"]')!;

  expect(list.hasAttribute("hidden")).toBe(true);
  expect(list.matches(":empty")).toBe(true);
  expect(status.textContent).toBe("No pages");
  expect(previous.getAttribute("aria-disabled")).toBe("true");
  expect(next.getAttribute("aria-disabled")).toBe("true");
  expect(previous.hasAttribute("disabled")).toBe(false);
  expect(next.hasAttribute("disabled")).toBe(false);

  pageCount.value = 3;
  await Promise.resolve();
  expect(list.hasAttribute("hidden")).toBe(false);
  expect(list.querySelectorAll('[data-slot="pagination-page"]').length).toBe(3);
  expect(status.textContent).toBe("Page 1 of 3");

  pageCount.value = 0;
  await Promise.resolve();
  expect(list.hasAttribute("hidden")).toBe(true);
  expect(list.matches(":empty")).toBe(true);
  expect(status.textContent).toBe("No pages");
  mounted.unmount();
});

test("unknown total updates cleanly across digit boundaries without mounting a list", async () => {
  const page = signal(99);
  const calls: number[] = [];
  const mounted = mountComponent(
    <Pagination
      page={page}
      hasNext
      onPageChange={(next) => {
        calls.push(next);
        page.value = next;
      }}
    />,
    runtime(),
  );
  const nav = mounted.host.querySelector("nav")!;
  const status = nav.querySelector<HTMLSpanElement>('[data-slot="pagination-status"]')!;
  const next = nav.querySelector<HTMLButtonElement>('[data-slot="pagination-next"]')!;

  expect(nav.querySelector('[data-slot="pagination-list"]')).toBeNull();
  expect(status.textContent).toBe("Page 99");
  next.click();
  await Promise.resolve();
  expect(status.textContent).toBe("Page 100");
  next.click();
  await Promise.resolve();
  expect(status.textContent).toBe("Page 101");
  expect(calls).toEqual([100, 101]);
  mounted.unmount();
});

test("pagination styles satisfy audit rules and encode stable slot and narrow-bar contracts", () => {
  expect(auditCSS(paginationStyles, standardAuditRules)).toEqual([]);
  const text = paginationStyles.text;
  expect(text).toContain("flex-wrap: nowrap");
  expect(text).toContain("grid-auto-flow: column");
  expect(text).toContain("grid-auto-columns: minmax(max-content, 1fr)");
  expect(text).toContain("min-width: 12ch");
  expect(text).toContain("text-align: center");
  expect(text).toContain(":where(:not([hidden]):not(:empty))");
  expect(text).toContain("[hidden]");
  expect(text).toContain(":empty");
  expect(text).toContain("@container meowui-pagination (max-width: 32rem)");
  expect(text).toContain("@container meowui-pagination (max-width: 24rem)");
  expect(text).toContain("clip-path: inset(50%)");
});

test("build runs story resets to page 1 when searching or changing filters from a later page", async () => {
  const story = mountBuildRunsStory();
  try {
    expect(story.tableRoot.getAttribute("data-host-edge")).toBe("shared");
    expect(story.note.textContent).toBe("Showing 1–5 of 112 runs.");
    expect(story.visibleClearButtons()).toEqual([]);

    await story.clickPage(3);
    expect(story.note.textContent).toBe("Showing 11–15 of 112 runs.");

    // Search from page 3 resets immediately to page 1 instead of showing an out-of-bounds blank page.
    await story.setSearch("#11");
    expect(story.bodyRows().map((row) => row.children[0]?.textContent)).toEqual([
      "Nightly build #11",
      "Nightly build #110",
      "Nightly build #111",
      "Nightly build #112",
    ]);
    expect(story.note.textContent).toBe("Showing 1–4 of 4 matching runs.");
    expect(story.nav.querySelector('[aria-current="page"]')?.getAttribute("aria-label")).toBe(
      "Page 1",
    );
    expect(story.visibleClearButtons()).toHaveLength(1);

    // Clear via toolbar button from filtered state and verify focus returns to search input.
    story.visibleClearButtons()[0]!.click();
    await flush();
    expect(story.search.value).toBe("");
    expect(story.resultSelect.value).toBe("all");
    expect(story.note.textContent).toBe("Showing 1–5 of 112 runs.");
    expect(document.activeElement).toBe(story.search);

    // Move to page 23 then filter by result: resets to page 1 with accurate matching range.
    await story.clickPage(23);
    expect(story.note.textContent).toBe("Showing 111–112 of 112 runs.");
    await story.setResult("Failed");
    expect(story.note.textContent).toBe("Showing 1–5 of 16 matching runs.");
    expect(story.nav.querySelector('[aria-current="page"]')?.getAttribute("aria-label")).toBe(
      "Page 1",
    );

    // Continuous paging across filtered multi-page list reaches partial last page (16 of 16) cleanly.
    await story.clickNav("next");
    await story.clickNav("next");
    await story.clickNav("next");
    expect(story.note.textContent).toBe("Showing 16 of 16 matching runs.");
    expect(story.bodyRows()).toHaveLength(1);
    await story.clickNav("previous");
    expect(story.note.textContent).toBe("Showing 11–15 of 16 matching runs.");
  } finally {
    story.cleanup();
  }
});

test("no-match filtering preserves input and headers, hides fake pagination, and restores focus on clear", async () => {
  const story = mountBuildRunsStory();
  try {
    await story.clickPage(2);
    await story.setResult("Failed");
    await story.setSearch("no-such-build-run");

    // Input, filter selection, and table column headers remain intact.
    expect(story.search.value).toBe("no-such-build-run");
    expect(story.search.disabled).toBe(false);
    expect(story.resultSelect.value).toBe("Failed");
    expect(story.resultSelect.disabled).toBe(false);
    expect(story.headerTexts()).toEqual(["Run", "Result", "Duration"]);
    expect(story.bodyRows()).toHaveLength(0);

    // Only the filtered empty state is shown; no contradictory count or fake/duplicate pagination.
    expect(story.filterEmpty.hasAttribute("hidden")).toBe(false);
    expect(story.sourceEmpty.hasAttribute("hidden")).toBe(true);
    expect(story.note.hasAttribute("hidden")).toBe(true);
    expect(story.nav.hasAttribute("hidden")).toBe(true);
    expect(story.nav.querySelector('[data-slot="pagination-list"]')?.hasAttribute("hidden")).toBe(
      true,
    );
    expect(story.nav.querySelectorAll('[data-slot="pagination-page"]').length).toBe(0);
    expect(story.nav.textContent).not.toContain("Page 1 of 0");

    // Single nearby Clear filters button inside the empty state restores state and focuses search.
    const clearButtons = story.visibleClearButtons();
    expect(clearButtons).toHaveLength(1);
    expect(story.filterEmpty.contains(clearButtons[0]!)).toBe(true);
    clearButtons[0]!.focus();
    clearButtons[0]!.click();
    await flush();

    expect(story.search.value).toBe("");
    expect(story.resultSelect.value).toBe("all");
    expect(story.note.hasAttribute("hidden")).toBe(false);
    expect(story.note.textContent).toBe("Showing 1–5 of 112 runs.");
    expect(story.nav.hasAttribute("hidden")).toBe(false);
    expect(story.nav.querySelector('[aria-current="page"]')?.getAttribute("aria-label")).toBe(
      "Page 1",
    );
    expect(story.filterEmpty.hasAttribute("hidden")).toBe(true);
    expect(story.sourceEmpty.hasAttribute("hidden")).toBe(true);
    expect(document.activeElement).toBe(story.search);
  } finally {
    story.cleanup();
  }
});

test("original empty source state is distinct from filter no-match and disables filter controls", async () => {
  const story = mountBuildRunsStory();
  try {
    // Enter a non-matching query first, then switch source data to empty.
    await story.setSearch("zzz");
    expect(story.filterEmpty.hasAttribute("hidden")).toBe(false);
    expect(story.visibleClearButtons()).toHaveLength(1);

    await story.setDataset("empty");
    expect(story.sourceEmpty.hasAttribute("hidden")).toBe(false);
    expect(story.filterEmpty.hasAttribute("hidden")).toBe(true);
    expect(story.visibleClearButtons()).toEqual([]);
    expect(story.search.disabled).toBe(true);
    expect(story.resultSelect.disabled).toBe(true);
    expect(story.headerTexts()).toEqual(["Run", "Result", "Duration"]);
    expect(story.bodyRows()).toHaveLength(0);
    expect(story.note.hasAttribute("hidden")).toBe(true);
    expect(story.nav.hasAttribute("hidden")).toBe(true);

    // Switching back to loaded data restores the filtered no-match state with query intact.
    await story.setDataset("loaded");
    expect(story.search.disabled).toBe(false);
    expect(story.resultSelect.disabled).toBe(false);
    expect(story.search.value).toBe("zzz");
    expect(story.sourceEmpty.hasAttribute("hidden")).toBe(true);
    expect(story.filterEmpty.hasAttribute("hidden")).toBe(false);
    expect(story.visibleClearButtons()).toHaveLength(1);
  } finally {
    story.cleanup();
  }
});

test("build runs story reserves full-page height on multi-page last pages and releases it for single-page or empty results", async () => {
  // Stub ResizeObserver and getBoundingClientRect before mount so the story measures its initial 5-row height.
  const runtimeInstance = runtime();
  const win = mountComponent(<div />, runtimeInstance);
  const view = win.host.ownerDocument.defaultView!;
  const observers = new Set<() => void>();
  const originalResizeObserver = view.ResizeObserver;
  const originalRect = view.HTMLElement.prototype.getBoundingClientRect;
  view.ResizeObserver = class {
    #callback: () => void;
    constructor(callback: ResizeObserverCallback) {
      this.#callback = () => callback([], this as unknown as ResizeObserver);
    }
    observe() {
      observers.add(this.#callback);
    }
    unobserve() {}
    disconnect() {
      observers.delete(this.#callback);
    }
  } as unknown as typeof ResizeObserver;
  view.HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
    if (this.getAttribute("data-slot") === "table") {
      const height = this.querySelectorAll("tbody tr").length === 5 ? 260 : 120;
      return {
        height,
        width: 600,
        top: 0,
        left: 0,
        right: 600,
        bottom: height,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      } as DOMRect;
    }
    return originalRect.call(this);
  };
  win.unmount();

  const { createWebRenderer } = await import("meowjsx/web");
  const host = view.document.createElement("div");
  view.document.body.append(host);
  const prevDoc = Object.getOwnPropertyDescriptor(globalThis, "document");
  const prevHtml = Object.getOwnPropertyDescriptor(globalThis, "HTMLElement");
  const prevInput = Object.getOwnPropertyDescriptor(globalThis, "HTMLInputElement");
  const prevEl = Object.getOwnPropertyDescriptor(globalThis, "Element");
  const prevNode = Object.getOwnPropertyDescriptor(globalThis, "Node");
  const prevMO = Object.getOwnPropertyDescriptor(globalThis, "MutationObserver");
  const prevRO = Object.getOwnPropertyDescriptor(globalThis, "ResizeObserver");
  Object.defineProperty(globalThis, "document", { value: view.document, configurable: true });
  Object.defineProperty(globalThis, "HTMLElement", { value: view.HTMLElement, configurable: true });
  Object.defineProperty(globalThis, "HTMLInputElement", {
    value: view.HTMLInputElement,
    configurable: true,
  });
  Object.defineProperty(globalThis, "Element", { value: view.Element, configurable: true });
  Object.defineProperty(globalThis, "Node", { value: view.Node, configurable: true });
  Object.defineProperty(globalThis, "MutationObserver", {
    value: view.MutationObserver,
    configurable: true,
  });
  Object.defineProperty(globalThis, "ResizeObserver", {
    value: view.ResizeObserver,
    configurable: true,
  });
  const rendered = createWebRenderer(runtimeInstance).render(PaginationStory.render(), host);
  try {
    await flush();
    const tableRoot = host.querySelector<HTMLElement>('[data-slot="table"]')!;
    const tableWrapper = tableRoot.parentElement as HTMLElement;
    const search = host.querySelector<HTMLInputElement>('input[aria-label="Search build runs"]')!;
    const resultSelect = host.querySelector<HTMLSelectElement>(
      'select[aria-label="Filter by result"]',
    )!;
    const nav = host.querySelector<HTMLElement>('nav[aria-label="Build run pages"]')!;
    const datasetEmpty = [
      ...host.querySelectorAll<HTMLInputElement>(
        '[data-slot="segmented-control"] input[type="radio"]',
      ),
    ].find((input) => input.value === "empty")!;
    const datasetLoaded = [
      ...host.querySelectorAll<HTMLInputElement>(
        '[data-slot="segmented-control"] input[type="radio"]',
      ),
    ].find((input) => input.value === "loaded")!;

    // Mount measurement ignored the transient pre-row DOM; ResizeObserver measures once 5 rows render.
    expect(tableRoot.querySelectorAll("tbody tr")).toHaveLength(5);
    expect(tableWrapper.style.minHeight).toBe("");
    for (const callback of observers) callback();
    await flush();
    expect(tableWrapper.style.minHeight).toBe("260px");

    // Partial last page (Page 23, 2 rows, pageCount = 23) keeps full-page height.
    [...nav.querySelectorAll<HTMLButtonElement>('[data-slot="pagination-page"]')]
      .find((el) => el.getAttribute("aria-label") === "Page 23")!
      .click();
    await flush();
    expect(tableRoot.querySelectorAll("tbody tr")).toHaveLength(2);
    expect(tableWrapper.style.minHeight).toBe("260px");

    // Filtered multi-page list ("Failed", 16 runs, pageCount = 4) keeps full-page height on Page 4 (1 row).
    resultSelect.value = "Failed";
    resultSelect.dispatchEvent(new view.Event("change", { bubbles: true }));
    await flush();
    [...nav.querySelectorAll<HTMLButtonElement>('[data-slot="pagination-page"]')]
      .find((el) => el.getAttribute("aria-label") === "Page 4")!
      .click();
    await flush();
    expect(tableRoot.querySelectorAll("tbody tr")).toHaveLength(1);
    expect(tableWrapper.style.minHeight).toBe("260px");

    // Single-page filtered result (pageCount = 1) releases reserved height.
    search.value = "#109";
    search.dispatchEvent(new view.Event("input", { bubbles: true }));
    await flush();
    expect(tableRoot.querySelectorAll("tbody tr")).toHaveLength(1);
    expect(tableWrapper.style.minHeight).toBe("");

    // No-match result (pageCount = 0) releases reserved height.
    search.value = "no-such-run";
    search.dispatchEvent(new view.Event("input", { bubbles: true }));
    await flush();
    expect(tableWrapper.style.minHeight).toBe("");

    // Clearing filters restores multi-page list and reserved height.
    [...host.querySelectorAll<HTMLButtonElement>("button")]
      .find(
        (button) => button.textContent?.trim() === "Clear filters" && !button.closest("[hidden]"),
      )!
      .click();
    await flush();
    expect(tableWrapper.style.minHeight).toBe("260px");

    // Source empty state releases reserved height and switching back restores it.
    datasetEmpty.click();
    datasetEmpty.dispatchEvent(new view.Event("change", { bubbles: true }));
    await flush();
    expect(tableWrapper.style.minHeight).toBe("");
    datasetLoaded.click();
    datasetLoaded.dispatchEvent(new view.Event("change", { bubbles: true }));
    await flush();
    expect(tableWrapper.style.minHeight).toBe("260px");
  } finally {
    rendered.unmount();
    host.remove();
    view.ResizeObserver = originalResizeObserver;
    view.HTMLElement.prototype.getBoundingClientRect = originalRect;
    if (prevDoc) Object.defineProperty(globalThis, "document", prevDoc);
    if (prevHtml) Object.defineProperty(globalThis, "HTMLElement", prevHtml);
    if (prevInput) Object.defineProperty(globalThis, "HTMLInputElement", prevInput);
    if (prevEl) Object.defineProperty(globalThis, "Element", prevEl);
    if (prevNode) Object.defineProperty(globalThis, "Node", prevNode);
    if (prevMO) Object.defineProperty(globalThis, "MutationObserver", prevMO);
    if (prevRO) Object.defineProperty(globalThis, "ResizeObserver", prevRO);
  }
});
