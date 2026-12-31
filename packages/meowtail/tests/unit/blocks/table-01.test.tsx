import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { CustomersTable } from "../../../blocks/table-01";
import { createMeowtail } from "../../../src/registry";
import { mountComponent } from "../components/mount";

async function flush() {
  await Promise.resolve();
  await Promise.resolve();
}

function mountCustomersTable() {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const mounted = mountComponent(<CustomersTable />, runtime);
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

  const search = mounted.host.querySelector<HTMLInputElement>(
    'input[aria-label="Search customers"]',
  )!;
  const statusSelect = mounted.host.querySelector<HTMLSelectElement>(
    'select[aria-label="Filter by status"]',
  )!;
  const tableRoot = mounted.host.querySelector<HTMLElement>('[data-slot="table"]')!;
  const scroller = tableRoot.querySelector<HTMLElement>('[data-slot="table-scroller"]')!;
  const pagination = mounted.host.querySelector<HTMLElement>('nav[aria-label="Customer pages"]')!;
  const summary = mounted.host.querySelector<HTMLElement>('[data-slot="text"][role="status"]')!;
  const empties = [...mounted.host.querySelectorAll<HTMLElement>('[data-slot="empty"]')];
  const sourceEmpty = empties.find((el) => el.textContent?.includes("No customers yet"))!;
  const filterEmpty = empties.find((el) => el.textContent?.includes("No matching customers"))!;
  const clearButton = filterEmpty.querySelector<HTMLButtonElement>("button")!;
  const bulkButtons = () =>
    [...mounted.host.querySelectorAll<HTMLButtonElement>("button")].filter(
      (button) =>
        button.textContent?.trim() === "Send reminder" || button.textContent?.trim() === "Suspend",
    );
  const bodyRows = () => [...tableRoot.querySelectorAll("tbody tr")];

  const setSearch = async (value: string) => {
    search.value = value;
    search.dispatchEvent(new view.Event("input", { bubbles: true }));
    await flush();
  };
  const setStatus = async (value: "all" | "Active" | "Invited" | "Suspended") => {
    statusSelect.value = value;
    statusSelect.dispatchEvent(new view.Event("change", { bubbles: true }));
    await flush();
  };
  const clickPage = async (page: number) => {
    const button = [
      ...pagination.querySelectorAll<HTMLButtonElement>('[data-slot="pagination-page"]'),
    ].find((el) => el.getAttribute("aria-label") === `Page ${page}`);
    if (!button) throw new Error(`Page ${page} button not found`);
    button.click();
    await flush();
  };
  const visibleClearButtons = () =>
    [...mounted.host.querySelectorAll<HTMLButtonElement>("button")].filter(
      (button) => button.textContent?.trim() === "Clear filters" && !button.closest("[hidden]"),
    );

  return {
    ...mounted,
    view,
    search,
    statusSelect,
    tableRoot,
    scroller,
    pagination,
    summary,
    sourceEmpty,
    filterEmpty,
    clearButton,
    bulkButtons,
    bodyRows,
    setSearch,
    setStatus,
    clickPage,
    visibleClearButtons,
    cleanup() {
      if (prevWin) Object.defineProperty(globalThis, "window", prevWin);
      if (prevGetComputedStyle)
        Object.defineProperty(globalThis, "getComputedStyle", prevGetComputedStyle);
      mounted.unmount();
    },
  };
}

test("CustomersTable empty state sits outside the scroller, clears filters with focus, and avoids nested cards", async () => {
  const ctx = mountCustomersTable();
  try {
    expect(ctx.tableRoot.getAttribute("data-host-edge")).toBe("shared");
    expect(ctx.scroller.contains(ctx.filterEmpty)).toBe(false);
    expect(ctx.scroller.contains(ctx.sourceEmpty)).toBe(false);
    expect(ctx.filterEmpty.getAttribute("data-option-empty-density")).toBe("compact");
    expect(ctx.sourceEmpty.getAttribute("data-option-empty-density")).toBe("compact");
    expect(ctx.sourceEmpty.querySelector("button")).toBeNull();
    expect(ctx.filterEmpty.hidden).toBe(true);
    expect(ctx.sourceEmpty.hidden).toBe(true);
    expect(ctx.pagination.hidden).toBe(false);
    expect(ctx.summary.hidden).toBe(false);
    expect(ctx.summary.textContent).toBe("14 customers");
    expect(ctx.bulkButtons()).toHaveLength(2);
    expect(ctx.bulkButtons().every((button) => !button.hidden && button.disabled)).toBe(true);
    expect(ctx.visibleClearButtons()).toHaveLength(0);

    // Select a row, go to page 2, scroll right, then filter to zero matches.
    const firstCheckbox = ctx.tableRoot.querySelector<HTMLInputElement>(
      'tbody input[type="checkbox"]',
    )!;
    firstCheckbox.click();
    await flush();
    expect(ctx.summary.hidden).toBe(false);
    expect(ctx.summary.textContent).toBe("1 of 14 selected");
    expect(ctx.bulkButtons().every((button) => !button.hidden && !button.disabled)).toBe(true);

    await ctx.clickPage(2);
    ctx.scroller.scrollLeft = 240;
    await ctx.setStatus("Invited");
    expect(ctx.bodyRows()).toHaveLength(3);
    expect(ctx.pagination.hidden).toBe(true);
    expect(ctx.summary.hidden).toBe(false);
    expect(ctx.summary.textContent).toBe("3 customers");
    expect(ctx.bulkButtons().every((button) => !button.hidden && button.disabled)).toBe(true);
    expect(ctx.scroller.scrollLeft).toBe(0);

    // Singular grammar for one match.
    await ctx.setStatus("all");
    await ctx.setSearch("Priya");
    expect(ctx.bodyRows()).toHaveLength(1);
    expect(ctx.summary.hidden).toBe(false);
    expect(ctx.summary.textContent).toBe("1 customer");
    expect(ctx.pagination.hidden).toBe(true);

    // Zero matches show only the filtered compact empty state and hide bulk actions + count line.
    ctx.scroller.scrollLeft = 180;
    await ctx.setStatus("Invited");
    await ctx.setSearch("no-such-customer");
    expect(ctx.bodyRows()).toHaveLength(0);
    expect(ctx.tableRoot.hidden).toBe(false);
    expect(ctx.search.closest("[hidden]")).toBeNull();
    expect(ctx.statusSelect.closest("[hidden]")).toBeNull();
    expect(ctx.bulkButtons()).toHaveLength(2);
    expect(ctx.bulkButtons().every((button) => button.hidden)).toBe(true);
    expect(ctx.filterEmpty.hidden).toBe(false);
    expect(ctx.filterEmpty.textContent).toContain("Try another name or status.");
    expect(ctx.filterEmpty.textContent).not.toContain("0 customers");
    expect(ctx.sourceEmpty.hidden).toBe(true);
    expect(ctx.visibleClearButtons()).toHaveLength(1);
    expect(ctx.pagination.hidden).toBe(true);
    expect(ctx.summary.hidden).toBe(true);
    expect(ctx.scroller.scrollLeft).toBe(0);

    // Clear filters clears both inputs, restores page 1, count, bulk buttons, resets scroll, and focuses SearchInput.
    ctx.scroller.scrollLeft = 200;
    ctx.clearButton.click();
    await flush();
    expect(ctx.search.value).toBe("");
    expect(ctx.statusSelect.value).toBe("all");
    expect(ctx.host.ownerDocument.activeElement).toBe(ctx.search);
    expect(ctx.bodyRows()).toHaveLength(5);
    expect(ctx.pagination.hidden).toBe(false);
    expect(ctx.summary.hidden).toBe(false);
    expect(ctx.summary.textContent).toBe("14 customers");
    expect(ctx.bulkButtons().every((button) => !button.hidden && button.disabled)).toBe(true);
    expect(ctx.filterEmpty.hidden).toBe(true);
    expect(ctx.sourceEmpty.hidden).toBe(true);
    expect(ctx.scroller.scrollLeft).toBe(0);

    // Sorting still works after clearing filters.
    const planSort = [...ctx.tableRoot.querySelectorAll<HTMLButtonElement>("thead button")].find(
      (button) => button.textContent?.trim() === "Plan",
    )!;
    planSort.click();
    await flush();
    expect(planSort.closest("th")?.getAttribute("aria-sort")).toBe("ascending");
    expect(ctx.bodyRows()[0]!.querySelectorAll("td")[2]!.textContent).toBe("Business");
    planSort.click();
    await flush();
    expect(planSort.closest("th")?.getAttribute("aria-sort")).toBe("descending");
    expect(ctx.bodyRows()[0]!.querySelectorAll("td")[2]!.textContent).toBe("Team");
  } finally {
    ctx.cleanup();
  }
});

test("CustomersTable keeps selections across pages, previews bulk scope, and clears all with focus recovery", async () => {
  const ctx = mountCustomersTable();
  try {
    const rowCheckbox = (name: string) =>
      ctx.tableRoot.querySelector<HTMLInputElement>(`tbody input[aria-label="Select ${name}"]`)!;
    const headerCheckbox = () =>
      ctx.tableRoot.querySelector<HTMLInputElement>('thead input[type="checkbox"]')!;
    const clearSelection = () =>
      ctx.host.querySelector<HTMLButtonElement>(
        'button[aria-label="Clear selection on all pages"]',
      )!;
    const notice = () =>
      ctx.host.querySelector<HTMLElement>('[data-slot="text"][aria-live="polite"]')!;
    const bulkButton = (label: string) =>
      ctx.bulkButtons().find((button) => button.textContent?.trim() === label)!;

    expect(headerCheckbox().getAttribute("aria-label")).toBe(
      "Select or deselect all customers on this page",
    );
    expect(clearSelection().hidden).toBe(false);
    expect(clearSelection().disabled).toBe(true);

    rowCheckbox("Aiko Tanaka").click();
    await flush();
    expect(ctx.summary.textContent).toBe("1 of 14 selected");
    await ctx.clickPage(2);
    expect(ctx.summary.textContent).toBe("1 of 14 selected · 1 on another page");

    // Select all on page 2 adds to the page 1 selection.
    headerCheckbox().click();
    await flush();
    expect(ctx.summary.textContent).toBe("6 of 14 selected · 1 on another page");
    expect(
      ctx
        .bodyRows()
        .every((row) => row.querySelector<HTMLInputElement>('input[type="checkbox"]')?.checked),
    ).toBe(true);

    // Bulk actions describe scope without clearing selection or claiming completion.
    bulkButton("Send reminder").click();
    await flush();
    expect(ctx.summary.textContent).toBe("6 of 14 selected · 1 on another page");
    expect(notice().hidden).toBe(false);
    expect(notice().textContent).toBe(
      "Send reminder would apply to 6 selected customers, including 1 on another page. No requests were sent.",
    );
    expect(clearSelection().hidden).toBe(false);
    expect(clearSelection().disabled).toBe(false);

    // Unchecking page 2 keeps the page 1 selection.
    headerCheckbox().click();
    await flush();
    expect(ctx.summary.textContent).toBe("1 of 14 selected · 1 on another page");
    expect(notice().hidden).toBe(true);
    await ctx.clickPage(1);
    expect(rowCheckbox("Aiko Tanaka").checked).toBe(true);

    // Clear selection clears every page and moves focus to the page select-all checkbox.
    await ctx.clickPage(2);
    headerCheckbox().click();
    await flush();
    expect(ctx.summary.textContent).toBe("6 of 14 selected · 1 on another page");
    clearSelection().click();
    await flush();
    expect(ctx.summary.textContent).toBe("14 customers");
    expect(clearSelection().hidden).toBe(false);
    expect(clearSelection().disabled).toBe(true);
    expect(notice().hidden).toBe(true);
    expect(ctx.host.ownerDocument.activeElement).toBe(headerCheckbox());
    await ctx.clickPage(1);
    expect(rowCheckbox("Aiko Tanaka").checked).toBe(false);
  } finally {
    ctx.cleanup();
  }
});

test("CustomersTable keeps selected IDs through sorting and clears selection when filters change", async () => {
  const ctx = mountCustomersTable();
  try {
    const rowCheckbox = (name: string) =>
      ctx.tableRoot.querySelector<HTMLInputElement>(`tbody input[aria-label="Select ${name}"]`)!;
    const clearSelection = () =>
      ctx.host.querySelector<HTMLButtonElement>(
        'button[aria-label="Clear selection on all pages"]',
      )!;

    rowCheckbox("Aiko Tanaka").click();
    await flush();
    await ctx.clickPage(2);
    rowCheckbox("Kenji Watanabe").click();
    await flush();
    expect(ctx.summary.textContent).toBe("2 of 14 selected · 1 on another page");

    // Sorting returns to page 1 while the same stable IDs stay selected across pages.
    const nameSort = [...ctx.tableRoot.querySelectorAll<HTMLButtonElement>("thead button")].find(
      (button) => button.textContent?.trim() === "Name",
    )!;
    nameSort.click();
    await flush();
    expect(nameSort.closest("th")?.getAttribute("aria-sort")).toBe("descending");
    expect(ctx.summary.textContent).toBe("2 of 14 selected · 2 on other pages");
    expect(
      ctx.pagination
        .querySelector('[data-slot="pagination-page"][aria-current="page"]')
        ?.getAttribute("aria-label"),
    ).toBe("Page 1");
    await ctx.clickPage(2);
    expect(rowCheckbox("Kenji Watanabe").checked).toBe(true);
    await ctx.clickPage(3);
    expect(rowCheckbox("Aiko Tanaka").checked).toBe(true);

    // Filtering clears the whole cross-page selection and returns to page 1.
    await ctx.setStatus("Active");
    expect(ctx.summary.textContent).toBe("9 customers");
    expect(clearSelection().hidden).toBe(false);
    expect(clearSelection().disabled).toBe(true);
    expect(ctx.tableRoot.querySelectorAll('tbody input[type="checkbox"]:checked')).toHaveLength(0);
    expect(
      ctx.pagination
        .querySelector('[data-slot="pagination-page"][aria-current="page"]')
        ?.getAttribute("aria-label"),
    ).toBe("Page 1");
    expect(ctx.bodyRows()).toHaveLength(5);

    await ctx.setStatus("all");
    expect(ctx.summary.textContent).toBe("14 customers");
    expect(ctx.bodyRows()).toHaveLength(5);
    expect(ctx.tableRoot.querySelectorAll('tbody input[type="checkbox"]:checked')).toHaveLength(0);
  } finally {
    ctx.cleanup();
  }
});
