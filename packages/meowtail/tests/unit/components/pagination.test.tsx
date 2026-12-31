import { expect, test } from "bun:test";
import { auditCSS } from "meowcss";
import { createRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { Pagination, createPaginationController, paginationEntries } from "../../../src";
import { createMeowtail } from "../../../src/registry";
import { standardAuditRules } from "../../../src/theme";
import { paginationStyles } from "../../../src/theme/components/pagination.styles";
import { mountComponent } from "./mount";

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
