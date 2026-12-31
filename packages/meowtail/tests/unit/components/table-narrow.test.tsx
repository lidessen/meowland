import { expect, test } from "bun:test";
import { Window } from "happy-dom";
import { createRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { Table, type TableRow } from "../../../src";
import { createMeowtail } from "../../../src/registry";

const columns = [
  { id: "order", header: "Order", width: 124, minWidth: 88 },
  { id: "customer", header: "Customer", minWidth: 160 },
  { id: "status", header: "Status", minWidth: 160 },
  { id: "total", header: "Total", align: "end" as const, minWidth: 160 },
];
// 124 + 3 * 160: the table's own minimum width, so stacking starts when it stops fitting.
const threshold = 604;
const rows: TableRow[] = [
  { id: "#5128", cells: ["#5128", "Priya Nair", "Paid", "$184.00"] },
  { id: "#5127", cells: ["#5127", "Tomas Lindqvist", "Shipping", "$62.50"] },
];

/** A ResizeObserver the test drives by hand, keyed by the observed element. */
class FakeResizeObserver {
  static observers = new Set<FakeResizeObserver>();
  element: Element | undefined;
  disconnected = false;
  constructor(private readonly callback: (entries: unknown[]) => void) {
    FakeResizeObserver.observers.add(this);
  }
  observe(element: Element) {
    this.element = element;
  }
  unobserve() {}
  disconnect() {
    this.disconnected = true;
    FakeResizeObserver.observers.delete(this);
  }
  static resize(element: Element, width: number) {
    for (const observer of FakeResizeObserver.observers)
      if (observer.element === element)
        observer.callback([{ contentRect: { width }, target: element }]);
  }
}

function runtime() {
  const instance = createRuntime();
  instance.use(createMeowtail());
  return instance;
}

function mount(node: unknown) {
  const window = new Window();
  (window as unknown as { ResizeObserver: unknown }).ResizeObserver = FakeResizeObserver;
  const dom = window as unknown as Record<string, unknown>;
  for (const key of [
    "document",
    "HTMLElement",
    "HTMLInputElement",
    "Element",
    "Node",
    "MutationObserver",
    "ResizeObserver",
    "requestAnimationFrame",
    "cancelAnimationFrame",
  ]) {
    Object.defineProperty(globalThis, key, { value: dom[key], configurable: true, writable: true });
  }
  const host = document.createElement("div");
  document.body.append(host);
  const mounted = createWebRenderer(runtime()).render(node as never, host);
  return {
    host,
    window,
    unmount() {
      mounted.unmount();
      host.remove();
      FakeResizeObserver.observers.clear();
    },
  };
}
const flush = async () => {
  // The stacked flip applies on the next animation frame, outside the observer delivery.
  await new Promise((done) => requestAnimationFrame(done));
  await new Promise((done) => setTimeout(done, 0));
};

function narrowTable(props: Record<string, unknown> = {}) {
  return mount(
    h(Table, { "aria-label": "Recent orders", narrow: "stack", columns, rows, ...props }),
  );
}

test("a below-threshold container stacks and an above-threshold one does not", async () => {
  const view = narrowTable();
  try {
    const root = view.host.querySelector('[data-slot="table"]')!;
    const scroller = view.host.querySelector('[data-slot="table-scroller"]')!;
    expect(root.hasAttribute("data-narrow")).toBe(false);
    // Not laid out yet: a zero measurement is ignored.
    FakeResizeObserver.resize(scroller, 0);
    await flush();
    expect(root.hasAttribute("data-narrow")).toBe(false);
    FakeResizeObserver.resize(scroller, threshold);
    await flush();
    expect(root.hasAttribute("data-narrow")).toBe(false);
    FakeResizeObserver.resize(scroller, threshold - 0.5);
    await flush();
    expect(root.getAttribute("data-narrow")).toBe("true");
    FakeResizeObserver.resize(scroller, threshold);
    await flush();
    expect(root.hasAttribute("data-narrow")).toBe(false);
  } finally {
    view.unmount();
  }
});

test("stacking removes resize handles from the tab order and preserves column widths", async () => {
  const view = narrowTable();
  try {
    const root = view.host.querySelector('[data-slot="table"]')!;
    const scroller = view.host.querySelector('[data-slot="table-scroller"]')!;
    const handles = view.host.querySelectorAll<HTMLElement>('[data-slot="table-resize"]');
    const handle = handles[0]!;
    const heading = handle.closest("th")!;
    expect(handle.tabIndex).toBe(0);
    expect(handle.hidden).toBe(false);
    FakeResizeObserver.resize(scroller, threshold - 1);
    await flush();
    expect(root.getAttribute("data-narrow")).toBe("true");
    expect([...handles].map((item) => item.tabIndex)).toEqual([-1, -1, -1, -1]);
    expect(handle.hidden).toBe(true);

    const arrow = new document.defaultView!.KeyboardEvent("keydown", {
      key: "ArrowRight",
      bubbles: true,
      cancelable: true,
    });
    handle.dispatchEvent(arrow);
    await flush();
    expect(arrow.defaultPrevented).toBe(false);
    expect(heading.style.width).toBe("124px");
    expect(handle.getAttribute("aria-valuenow")).toBe("124");

    FakeResizeObserver.resize(scroller, threshold);
    await flush();
    expect(root.hasAttribute("data-narrow")).toBe(false);
    expect(handle.tabIndex).toBe(0);
    expect(handle.hidden).toBe(false);
  } finally {
    view.unmount();
  }
});

test("narrow=scroll-inline never sets data-narrow even below the threshold", async () => {
  const view = narrowTable({ narrow: "scroll-inline" });
  try {
    const root = view.host.querySelector('[data-slot="table"]')!;
    const scroller = view.host.querySelector('[data-slot="table-scroller"]')!;
    FakeResizeObserver.resize(scroller, 200);
    await flush();
    expect(root.hasAttribute("data-narrow")).toBe(false);
  } finally {
    view.unmount();
  }
});

test("body cells carry their header as data-label; non-text headers do not", () => {
  const runtimeInstance = createRuntime();
  runtimeInstance.use(createMeowtail());
  const html = createWebRenderer(runtimeInstance).renderToHtml(
    h(Table, {
      "aria-label": "Recent orders",
      narrow: "stack",
      columns: [...columns, { id: "actions", header: h("span", null, "Actions"), minWidth: 160 }],
      rows: [{ id: "row", cells: ["#5128", "Priya Nair", "Paid", "$184.00", "View"] }],
    }),
  );
  expect(html).toContain('data-label="Order"');
  expect(html).toContain('data-label="Customer"');
  expect(html).toContain('data-label="Total"');
  expect(html).not.toContain('data-label="Actions"');
});

test("the observer disconnects on unmount and when narrow flips back", async () => {
  const narrow = signal<"scroll-inline" | "stack">("stack");
  const view = narrowTable({ narrow });
  try {
    expect(FakeResizeObserver.observers.size).toBe(1);
    const observer = [...FakeResizeObserver.observers][0]!;
    narrow.value = "scroll-inline";
    await flush();
    expect(observer.disconnected).toBe(true);
    expect(FakeResizeObserver.observers.size).toBe(0);
    const root = view.host.querySelector('[data-slot="table"]')!;
    expect(root.hasAttribute("data-narrow")).toBe(false);
    narrow.value = "stack";
    await flush();
    expect(FakeResizeObserver.observers.size).toBe(1);
    expect([...FakeResizeObserver.observers][0]!.disconnected).toBe(false);
  } finally {
    view.unmount();
  }
  expect(FakeResizeObserver.observers.size).toBe(0);
});

test("the stacked transition keeps every node and the focused control", async () => {
  const selectableRows: TableRow[] = [
    { id: "alpha", label: "Select alpha.md", cells: ["alpha.md", "12 KB"] },
    { id: "notes", label: "Select notes.txt", cells: ["notes.txt", "4 KB"] },
  ];
  const selectableColumns = [
    { id: "name", header: "Name", width: 160 },
    { id: "size", header: "Size", align: "end" as const, minWidth: 160 },
  ];
  const view = narrowTable({ selectable: true, columns: selectableColumns, rows: selectableRows });
  try {
    const scroller = view.host.querySelector('[data-slot="table-scroller"]')!;
    const checkbox = view.host.querySelector<HTMLInputElement>('[aria-label="Select alpha.md"]')!;
    const row = view.host.querySelector('[data-row-id="alpha"]')!;
    const cell = view.host.querySelector('[data-slot="table-cell"]')!;
    checkbox.focus();
    expect(checkbox.checked).toBe(false);
    FakeResizeObserver.resize(scroller, 100);
    await flush();
    expect(view.host.querySelector('[data-slot="table"]')!.getAttribute("data-narrow")).toBe(
      "true",
    );
    // The same nodes survive: no cell, row or control was remounted.
    expect(view.host.contains(row)).toBe(true);
    expect(view.host.contains(cell)).toBe(true);
    expect(document.activeElement).toBe(checkbox);
    checkbox.click();
    await flush();
    expect(checkbox.checked).toBe(true);
    expect(row.getAttribute("data-selected")).toBe("true");
  } finally {
    view.unmount();
  }
});
