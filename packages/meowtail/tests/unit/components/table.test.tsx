import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { Table, createTableController, type TableRow } from "../../../src";
import { createMeowtail } from "../../../src/registry";
import { tableStyles } from "../../../src/theme/components/table.styles";
import { createAgentBridge } from "../../../src/agent/bridge";
import { mountComponent } from "./mount";

const columns = [
  { id: "name", header: "Name", sortable: true, width: 160 },
  { id: "size", header: "Size", sortable: true, align: "end" as const, resizable: true },
];
const rows = [
  { id: "alpha", label: "Select alpha.md", cells: ["alpha.md", "12 KB"] },
  { id: "notes", label: "Select notes.txt", cells: ["notes.txt", "4 KB"] },
];

test("table names the grid and marks the active sort", () => {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const html = createWebRenderer(runtime).renderToHtml(
    <Table
      aria-label="Workspace files"
      columns={columns}
      rows={rows}
      defaultSort={{ columnId: "name", direction: "asc" }}
    />,
  );
  expect(html).toContain('aria-label="Workspace files"');
  expect(html).toContain('aria-sort="ascending"');
  expect(html).toContain("alpha.md");
  expect(html).not.toContain("Select all rows");
});

test("sortable headers report the next direction to the caller", async () => {
  const seen: string[] = [];
  const view = mountComponent(
    <Table
      aria-label="Files"
      columns={columns}
      rows={rows}
      defaultSort={{ columnId: "name", direction: "asc" }}
      onSortChange={(sort, details) =>
        seen.push(`${sort.columnId}:${sort.direction}:${details.reason}`)
      }
    />,
  );
  try {
    view.host.querySelector<HTMLButtonElement>("button")!.click();
    await Promise.resolve();
    expect(seen).toEqual(["name:desc:sort-press"]);
  } finally {
    view.unmount();
  }
});

test("selectable tables toggle rows and the header mixed state", () => {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const html = createWebRenderer(runtime).renderToHtml(
    <Table
      aria-label="Files"
      selectable
      columns={columns}
      rows={rows}
      defaultSelected={["alpha"]}
    />,
  );
  expect(html).toContain("Select all rows");
  expect(html).toContain("Select alpha.md");
  expect(html).toContain('data-row-id="alpha"');
});

test("table selection does not expose child checkbox agent actions", () => {
  const view = mountComponent(
    <Table
      aria-label="Files"
      selectable
      columns={columns}
      rows={rows}
      defaultSelected={["alpha"]}
    />,
  );
  try {
    const bridge = createAgentBridge({ root: view.host });
    const checkboxes = bridge
      .snapshot()
      .filter((node) => node.part === "checkbox" || node.part === "checkbox-input");
    expect(checkboxes.length).toBeGreaterThan(0);
    expect(
      checkboxes.every(
        (node) => !node.actions.includes("setChecked") && !node.actions.includes("click"),
      ),
    ).toBe(true);
    const header = view.host.querySelector<HTMLInputElement>('[aria-label="Select all rows"]')!;
    expect(header.indeterminate).toBe(true);
    header.click();
    expect(header.indeterminate).toBe(false);
    expect(header.checked).toBe(true);
  } finally {
    view.unmount();
  }
});

test("the last column fills the row while the table keeps a minimum width", () => {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const html = createWebRenderer(runtime).renderToHtml(
    <Table
      aria-label="Files"
      selectable
      columns={[columns[0]!, { ...columns[1]!, width: 120 }]}
      rows={rows}
    />,
  );
  expect(html).toContain("width:160px");
  expect(html).not.toContain("width:120px");
  // Selection column + both preferred widths.
  expect(html).toContain("--table-min-width:324px");
});

test("column minimums reach the headings and the last column fills by width alone", () => {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const html = createWebRenderer(runtime).renderToHtml(
    <Table
      aria-label="Amounts"
      columns={[
        { id: "amount", header: "Amount", align: "end", width: 82 },
        { id: "note", header: "Note", width: 120 },
      ]}
      rows={[{ id: "row", cells: ["8,928.00", "Routine line item"] }]}
    />,
  );
  expect(html).toContain("width:82px;min-inline-size:82px");
  expect(html).toContain("min-inline-size:120px");
  expect(html).not.toContain("width:120px");
});

test("selection and sort callbacks run before local writes and may reject them", async () => {
  const seen: string[] = [];
  const view = mountComponent(
    <Table
      aria-label="Files"
      selectable
      columns={columns}
      rows={rows}
      defaultSelected={["alpha"]}
      defaultSort={{ columnId: "name", direction: "asc" }}
      onSelectedChange={(ids, details) => {
        seen.push(`${ids.join(",")}:${details.reason}`);
        details.cancel();
      }}
      onSortChange={(sort, details) => {
        seen.push(`${sort.direction}:${details.reason}`);
        details.cancel();
      }}
    />,
  );
  try {
    const header = view.host.querySelector<HTMLInputElement>('[aria-label="Select all rows"]')!;
    expect(header.indeterminate).toBe(true);
    header.click();
    await Promise.resolve();
    expect(header.indeterminate).toBe(true);
    expect(header.checked).toBe(false);
    expect(view.host.querySelector('[data-row-id="alpha"]')!.hasAttribute("data-selected")).toBe(
      true,
    );
    const sort = view.host.querySelector<HTMLButtonElement>("button")!;
    sort.click();
    await Promise.resolve();
    expect(sort.closest("th")!.getAttribute("aria-sort")).toBe("ascending");
    expect(seen).toEqual(["alpha,notes:select-all-press", "desc:sort-press"]);
  } finally {
    view.unmount();
  }
});

test("a controlled owner can apply selection and sorting on the next microtask", async () => {
  const selected = signal<readonly string[]>([]);
  const sort = signal<{ columnId: string; direction: "asc" | "desc" } | undefined>(undefined);
  const view = mountComponent(
    <Table
      aria-label="Files"
      selectable
      columns={columns}
      rows={rows}
      selected={selected}
      onSelectedChange={(ids) =>
        queueMicrotask(() => {
          selected.value = ids;
        })
      }
      sort={sort}
      onSortChange={(next) =>
        queueMicrotask(() => {
          sort.value = next;
        })
      }
    />,
  );
  try {
    const row = view.host.querySelector<HTMLInputElement>('[aria-label="Select alpha.md"]')!;
    const header = view.host.querySelector<HTMLInputElement>('[aria-label="Select all rows"]')!;
    row.click();
    expect(row.checked).toBe(false);
    await Promise.resolve();
    await Promise.resolve();
    expect(row.checked).toBe(true);
    expect(header.indeterminate).toBe(true);
    const button = view.host.querySelector<HTMLButtonElement>("button")!;
    button.click();
    await Promise.resolve();
    await Promise.resolve();
    expect(button.closest("th")!.getAttribute("aria-sort")).toBe("ascending");
  } finally {
    view.unmount();
  }
});

test("selection excludes disabled rows and all exposed checkbox actions stay suppressed", async () => {
  const seen: (readonly string[])[] = [];
  const data = [...rows, { id: "locked", label: "Locked", cells: ["locked", "0"], disabled: true }];
  const view = mountComponent(
    <Table
      aria-label="Files"
      selectable
      columns={columns}
      rows={data}
      onSelectedChange={(ids) => seen.push(ids)}
    />,
  );
  try {
    const locked = view.host.querySelector<HTMLInputElement>('[aria-label="Locked"]')!;
    expect(locked.disabled).toBe(true);
    view.host.querySelector<HTMLInputElement>('[aria-label="Select all rows"]')!.click();
    await Promise.resolve();
    expect(seen).toEqual([["alpha", "notes"]]);
    expect(locked.checked).toBe(false);
    const bridge = createAgentBridge({ root: view.host });
    expect(
      bridge
        .snapshot()
        .filter((node) => node.part === "checkbox" || node.part === "checkbox-input")
        .every((node) => !node.actions.includes("setChecked") && !node.actions.includes("click")),
    ).toBe(true);
  } finally {
    view.unmount();
  }
});

test("controller writes sort and selection through the same cancelable change path", () => {
  const controller = createTableController();
  const seen: string[] = [];
  let refuse = false;
  const rowsWithLocked = [...rows, { id: "locked", cells: ["locked.txt", "1 KB"], disabled: true }];
  const view = mountComponent(
    <Table
      aria-label="Files"
      selectable
      controller={controller}
      columns={[...columns, { id: "kind", header: "Kind" }]}
      rows={rowsWithLocked}
      defaultSort={{ columnId: "name", direction: "asc" }}
      onSortChange={(sort, details) => {
        seen.push(`sort:${sort.columnId}:${sort.direction}:${details.reason}`);
        if (refuse) details.cancel();
      }}
      onSelectedChange={(ids, details) => {
        seen.push(`selected:${ids.join(",")}:${details.reason}`);
        if (refuse) details.cancel();
      }}
    />,
  );
  try {
    expect(controller.getSort()).toEqual({ columnId: "name", direction: "asc" });
    expect(controller.setSort({ columnId: "name", direction: "asc" })).toBe(false);
    expect(controller.setSort({ columnId: "kind", direction: "asc" })).toBe(false);
    expect(controller.setSort({ columnId: "missing", direction: "asc" })).toBe(false);
    expect(seen).toEqual([]);
    expect(controller.setSort({ columnId: "size", direction: "desc" })).toBe(true);
    expect(controller.getSort()).toEqual({ columnId: "size", direction: "desc" });
    refuse = true;
    expect(controller.setSort({ columnId: "name", direction: "desc" })).toBe(false);
    expect(controller.getSort()).toEqual({ columnId: "size", direction: "desc" });
    refuse = false;
    expect(controller.setSelected(["alpha", "missing"])).toBe(false);
    expect(controller.setSelected(["locked"])).toBe(false);
    expect(controller.setSelected([])).toBe(false);
    expect(controller.setSelected(["alpha", "alpha", "notes"])).toBe(true);
    expect(controller.getSelected()).toEqual(["alpha", "notes"]);
    expect(controller.setSelected(["notes", "alpha"])).toBe(false);
    refuse = true;
    expect(controller.setSelected(["alpha"])).toBe(false);
    expect(controller.getSelected()).toEqual(["alpha", "notes"]);
    expect(seen).toEqual([
      "sort:size:desc:imperative",
      "sort:name:desc:imperative",
      "selected:alpha,notes:imperative",
      "selected:alpha:imperative",
    ]);
  } finally {
    view.unmount();
  }
  expect(controller.getSelected()).toEqual([]);
  expect(controller.setSort({ columnId: "name", direction: "desc" })).toBe(false);
});

test("a controlled table reports acceptance once its owner is asked and refuses without a callback", () => {
  const sort = signal<{ columnId: string; direction: "asc" | "desc" } | undefined>(undefined);
  const selected = signal<readonly string[]>([]);
  const controller = createTableController();
  const asked: string[] = [];
  const view = mountComponent(
    <Table
      aria-label="Files"
      selectable
      controller={controller}
      columns={columns}
      rows={rows}
      sort={sort}
      selected={selected}
      onSortChange={(next) => asked.push(`${next.columnId}:${next.direction}`)}
    />,
  );
  try {
    expect(controller.setSort({ columnId: "name", direction: "asc" })).toBe(true);
    expect(controller.getSort()).toBeUndefined();
    expect(asked).toEqual(["name:asc"]);
    expect(controller.setSelected(["alpha"])).toBe(false);
  } finally {
    view.unmount();
  }
});

test("agent actions set the sort and selection through the cancelable change path", async () => {
  const seen: string[] = [];
  const view = mountComponent(
    <Table
      aria-label="Files"
      selectable
      columns={columns}
      rows={rows}
      onSortChange={(sort, details) => seen.push(`${sort.columnId}:${details.source}`)}
      onSelectedChange={(ids, details) => {
        seen.push(`${ids.join(",")}:${details.source}`);
        if (ids.length > 1) details.cancel();
      }}
    />,
  );
  try {
    const bridge = createAgentBridge({ root: view.host, authorize: () => true });
    const table = bridge.query({ part: "table" })[0]!;
    expect(table.actions).toEqual(["setSort", "setSelected"]);
    await bridge.act({
      targetRef: table.ref,
      type: "setSort",
      value: { columnId: "size", direction: "desc" },
    });
    await bridge.act({ targetRef: table.ref, type: "setSelected", value: ["alpha"] });
    await expect(
      bridge.act({ targetRef: table.ref, type: "setSelected", value: ["alpha", "notes"] }),
    ).rejects.toThrow("refused");
    await expect(
      bridge.act({ targetRef: table.ref, type: "setSort", value: { columnId: "name" } }),
    ).rejects.toThrow("refused");
    expect(seen).toEqual(["size:agent", "alpha:agent", "alpha,notes:agent"]);
  } finally {
    view.unmount();
  }
});

test("end-aligned cells mark short plain-text quantities without mutating textContent", () => {
  const positives = [
    "128.75 GB",
    "100,200.50 USD",
    "-4.2 ms",
    "\u22124.2 ms",
    "+4.2 ms",
    "12.5 MiB/s",
    "99.9 %",
    "100.200,50 EUR",
    "20 \u00b0C",
    "250 \u03bcs",
    "250 \u00b5s",
    "12.5 m/s\u00b2",
  ];
  const view = mountComponent(
    <Table
      aria-label="Metrics"
      columns={[
        { id: "default", header: "Default" },
        { id: "start", header: "Start", align: "start" },
        { id: "center", header: "Center", align: "center" as never },
        { id: "value", header: "Value", align: "end" },
      ]}
      rows={positives.map((sample, index) => ({
        id: `pos-${index}`,
        cells: [sample, sample, sample, sample],
      }))}
    />,
  );
  try {
    for (const heading of view.host.querySelectorAll("th")) {
      expect(heading.hasAttribute("data-quantity")).toBe(false);
    }
    positives.forEach((sample, index) => {
      const cells = view.host.querySelectorAll(`tr[data-row-id="pos-${index}"] td`);
      expect(cells[0]!.hasAttribute("data-quantity")).toBe(false);
      expect(cells[1]!.hasAttribute("data-quantity")).toBe(false);
      expect(cells[2]!.hasAttribute("data-quantity")).toBe(false);
      expect(cells[3]!.getAttribute("data-quantity")).toBe("true");
      expect(cells[3]!.textContent).toBe(sample);
      expect(cells[3]!.textContent).not.toContain("\u00a0");
    });
  } finally {
    view.unmount();
  }
});

test("non-quantity text, long values, and nested content stay unmarked", () => {
  const negatives: readonly (string | number | ReturnType<typeof h> | readonly string[])[] = [
    "128.75 GB remaining",
    "Total 100 USD",
    "100 USD (estimated)",
    "128.75 GB / 256 GB",
    "12,345,678,901,234.56 USD",
    "128.75 superlongunit",
    "128.75",
    "99.9%",
    "1.2.3.4 host",
    "128.75 GB.",
    "128.75\nGB",
    "128.75 GB\n",
    "2026-12-25",
    "12:30 PM",
    "",
    128.75,
    <span>128.75 GB</span>,
    ["128.75", " ", "GB"],
  ];
  const view = mountComponent(
    <Table
      aria-label="Metrics"
      columns={[
        { id: "label", header: "Label" },
        { id: "value", header: "Value", align: "end" },
      ]}
      rows={negatives.map((sample, index) => ({
        id: `neg-${index}`,
        cells: [`Case ${index}`, sample as never],
      }))}
    />,
  );
  try {
    negatives.forEach((_, index) => {
      const cell = view.host.querySelector(`tr[data-row-id="neg-${index}"] td:last-child`)!;
      expect(cell.hasAttribute("data-quantity")).toBe(false);
    });
  } finally {
    view.unmount();
  }
});

test("data-quantity updates reactively when row data or cell signals change", async () => {
  const cellSignal = signal<unknown>("128.75 GB");
  const rowsSignal = signal<readonly TableRow[]>([
    { id: "row-replace", cells: ["Disk", "128.75 GB"] },
    { id: "row-signal", cells: ["Throughput", cellSignal] },
  ]);
  const view = mountComponent(
    <Table
      aria-label="Metrics"
      columns={[
        { id: "name", header: "Name" },
        { id: "value", header: "Value", align: "end" },
      ]}
      rows={rowsSignal}
    />,
  );
  try {
    const replacedCell = view.host.querySelector('tr[data-row-id="row-replace"] td:last-child')!;
    const signalCell = view.host.querySelector('tr[data-row-id="row-signal"] td:last-child')!;
    expect(replacedCell.getAttribute("data-quantity")).toBe("true");
    expect(replacedCell.textContent).toBe("128.75 GB");
    expect(signalCell.getAttribute("data-quantity")).toBe("true");
    expect(signalCell.textContent).toBe("128.75 GB");

    rowsSignal.value = [
      { id: "row-replace", cells: ["Disk", "128.75 GB remaining"] },
      { id: "row-signal", cells: ["Throughput", cellSignal] },
    ];
    await Promise.resolve();
    expect(replacedCell.hasAttribute("data-quantity")).toBe(false);
    expect(replacedCell.textContent).toBe("128.75 GB remaining");

    rowsSignal.value = [
      { id: "row-replace", cells: ["Disk", <span>128.75 GB</span>] },
      { id: "row-signal", cells: ["Throughput", cellSignal] },
    ];
    await Promise.resolve();
    expect(replacedCell.hasAttribute("data-quantity")).toBe(false);

    rowsSignal.value = [
      { id: "row-replace", cells: ["Disk", "-4.2 ms"] },
      { id: "row-signal", cells: ["Throughput", cellSignal] },
    ];
    await Promise.resolve();
    expect(replacedCell.getAttribute("data-quantity")).toBe("true");
    expect(replacedCell.textContent).toBe("-4.2 ms");

    cellSignal.value = "Total 100 USD";
    await Promise.resolve();
    expect(signalCell.hasAttribute("data-quantity")).toBe(false);
    expect(signalCell.textContent).toBe("Total 100 USD");

    cellSignal.value = <span>12.5 MiB/s</span>;
    await Promise.resolve();
    expect(signalCell.hasAttribute("data-quantity")).toBe(false);

    cellSignal.value = "12.5 MiB/s";
    await Promise.resolve();
    expect(signalCell.getAttribute("data-quantity")).toBe("true");
    expect(signalCell.textContent).toBe("12.5 MiB/s");
  } finally {
    view.unmount();
  }
});

test("resize handles expose distinct names, focusability and width values", async () => {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const html = createWebRenderer(runtime).renderToHtml(
    <Table
      aria-label="Files"
      columns={[
        { id: "name", header: "Name", width: 160 },
        { id: "size", header: "Size", width: 120, minWidth: 100 },
        { id: "locked", header: "Locked", resizable: false },
      ]}
      rows={rows}
    />,
  );
  expect(html).toContain('aria-label="Resize column Name"');
  expect(html).toContain('aria-label="Resize column Size"');
  expect(html).not.toContain('aria-label="Resize column Locked"');
  expect(html).toContain('role="separator"');
  expect(html).toContain('aria-orientation="vertical"');
  expect(html).toContain('tabindex="0"');
  expect(html).toContain('aria-valuenow="160"');
  expect(html).toContain('aria-valuemin="120"');
  expect(html).toContain('aria-valuetext="160px"');
  expect(html).toContain('aria-valuemin="100"');

  const labels = signal<{ resizeColumn?: string }>({});
  const view = mountComponent(
    <Table
      aria-label="Files"
      columns={[{ id: "name", header: "Name", width: 160 }]}
      rows={rows}
      labels={labels}
    />,
  );
  try {
    const handle = view.host.querySelector("[data-slot='table-resize']")!;
    expect(handle.getAttribute("aria-label")).toBe("Resize column Name");
    labels.value = { resizeColumn: "Adjust width for" };
    await Promise.resolve();
    expect(handle.getAttribute("aria-label")).toBe("Adjust width for Name");
  } finally {
    view.unmount();
  }
});

test("keyboard arrows resize a focused column without sorting and clamp at its minimum", async () => {
  const seen: string[] = [];
  const view = mountComponent(
    <Table
      aria-label="Files"
      columns={[
        { id: "name", header: "Name", sortable: true, width: 104, minWidth: 100 },
        { id: "size", header: "Size", width: 120 },
      ]}
      rows={rows}
      onSortChange={(sort) => seen.push(`${sort.columnId}:${sort.direction}`)}
    />,
  );
  try {
    const handle = view.host.querySelector<HTMLElement>('[aria-label="Resize column Name"]')!;
    const heading = handle.closest("th")!;
    const key = (name: string) =>
      handle.dispatchEvent(
        new document.defaultView!.KeyboardEvent("keydown", {
          key: name,
          bubbles: true,
          cancelable: true,
        }),
      );
    expect(handle.tabIndex).toBe(0);
    key("ArrowRight");
    await Promise.resolve();
    expect(heading.style.width).toBe("112px");
    expect(handle.getAttribute("aria-valuenow")).toBe("112");
    expect(handle.getAttribute("aria-valuetext")).toBe("112px");
    key("ArrowLeft");
    await Promise.resolve();
    key("ArrowLeft");
    await Promise.resolve();
    expect(heading.style.width).toBe("100px");
    expect(handle.getAttribute("aria-valuenow")).toBe("100");
    key("ArrowLeft");
    await Promise.resolve();
    expect(heading.style.width).toBe("100px");
    expect(handle.getAttribute("aria-valuenow")).toBe("100");
    key("Enter");
    key(" ");
    handle.click();
    await Promise.resolve();
    expect(seen).toEqual([]);
    expect(heading.getAttribute("aria-sort")).toBe("none");
  } finally {
    view.unmount();
  }
});

test("keyboard resizing follows text direction in RTL", async () => {
  const view = mountComponent(
    <div style={{ direction: "rtl" }}>
      <Table
        aria-label="Files"
        columns={[
          { id: "name", header: "Name", width: 160 },
          { id: "size", header: "Size", width: 120 },
        ]}
        rows={rows}
      />
    </div>,
  );
  try {
    const handle = view.host.querySelector<HTMLElement>('[aria-label="Resize column Name"]')!;
    const heading = handle.closest("th")!;
    const key = (name: string) =>
      handle.dispatchEvent(
        new document.defaultView!.KeyboardEvent("keydown", { key: name, bubbles: true }),
      );
    key("ArrowLeft");
    await Promise.resolve();
    expect(heading.style.width).toBe("168px");
    key("ArrowRight");
    await Promise.resolve();
    expect(heading.style.width).toBe("160px");
  } finally {
    view.unmount();
  }
});

test("the filling last column ignores keyboard shrinking and grows from its rendered width", async () => {
  const view = mountComponent(
    <Table
      aria-label="Files"
      columns={[
        { id: "name", header: "Name", width: 160 },
        { id: "size", header: "Size", width: 88, minWidth: 80 },
      ]}
      rows={rows}
    />,
  );
  try {
    const handle = view.host.querySelector<HTMLElement>('[aria-label="Resize column Size"]')!;
    const heading = handle.closest("th")!;
    const scroller = view.host.querySelector("[data-slot='table-scroller']")!;
    const table = view.host.querySelector("table")!;
    Object.defineProperty(heading, "offsetWidth", { configurable: true, get: () => 200 });
    Object.defineProperty(table, "offsetWidth", { configurable: true, get: () => 360 });
    Object.defineProperty(scroller, "clientWidth", { configurable: true, get: () => 360 });
    const key = (name: string) =>
      handle.dispatchEvent(
        new document.defaultView!.KeyboardEvent("keydown", { key: name, bubbles: true }),
      );
    expect(handle.getAttribute("aria-valuenow")).toBe("88");
    handle.focus();
    await Promise.resolve();
    expect(handle.getAttribute("aria-valuenow")).toBe("200");
    key("ArrowLeft");
    await Promise.resolve();
    expect(handle.getAttribute("aria-valuenow")).toBe("200");
    expect(heading.style.minInlineSize).toBe("88px");
    key("ArrowRight");
    await Promise.resolve();
    expect(handle.getAttribute("aria-valuenow")).toBe("208");
    expect(heading.style.minInlineSize).toBe("208px");
  } finally {
    view.unmount();
  }
});

test("an explicit narrow width sets the default resize minimum", async () => {
  const view = mountComponent(
    <Table
      aria-label="Files"
      columns={[
        { id: "size", header: "Size", width: 88 },
        { id: "name", header: "Name", width: 160 },
      ]}
      rows={[]}
    />,
  );
  try {
    const handle = view.host.querySelector<HTMLElement>('[aria-label="Resize column Size"]')!;
    expect(handle.getAttribute("aria-valuemin")).toBe("88");
    expect(handle.getAttribute("aria-valuenow")).toBe("88");
    handle.dispatchEvent(
      new document.defaultView!.KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }),
    );
    await Promise.resolve();
    expect(handle.getAttribute("aria-valuenow")).toBe("88");
  } finally {
    view.unmount();
  }
});

test.each([
  { direction: "ltr", growX: 130, shrinkX: 0 },
  { direction: "rtl", growX: 70, shrinkX: 200 },
])(
  "pointer dragging follows $direction direction and clamps at the minimum",
  async ({ direction, growX, shrinkX }) => {
    const view = mountComponent(
      <div style={{ direction }}>
        <Table
          aria-label="Files"
          columns={[
            { id: "name", header: "Name", width: 180 },
            { id: "size", header: "Size", width: 120 },
          ]}
          rows={rows}
        />
      </div>,
    );
    try {
      const handle = view.host.querySelector<HTMLElement>('[aria-label="Resize column Name"]')!;
      const heading = handle.closest("th")!;
      Object.defineProperty(heading, "offsetWidth", { configurable: true, get: () => 180 });
      const Pointer = document.defaultView!.PointerEvent;
      handle.dispatchEvent(
        new Pointer("pointerdown", { bubbles: true, button: 0, clientX: 100, pointerId: 1 }),
      );
      handle.dispatchEvent(
        new Pointer("pointermove", { bubbles: true, clientX: growX, pointerId: 1 }),
      );
      await Promise.resolve();
      expect(heading.style.width).toBe("210px");
      expect(handle.getAttribute("aria-valuenow")).toBe("210");
      handle.dispatchEvent(
        new Pointer("pointermove", { bubbles: true, clientX: shrinkX, pointerId: 1 }),
      );
      handle.dispatchEvent(
        new Pointer("pointerup", { bubbles: true, clientX: shrinkX, pointerId: 1 }),
      );
      await Promise.resolve();
      expect(handle.getAttribute("aria-valuenow")).toBe("120");
    } finally {
      view.unmount();
    }
  },
);

test("resize focus reuses the divider line and keeps forced colors legible", () => {
  const rules = [...tableStyles.text.matchAll(/([^{}]*:focus-visible[^{}]*)\{([^}]*)\}/g)];
  const handleRule = rules.find(
    ([, selector]) => selector!.includes("table-resize") && !selector!.includes("::after"),
  );
  expect(handleRule).toBeDefined();
  expect(handleRule![2]).toMatch(/outline:\s*none;/);
  const focusRule = rules.find(
    ([, selector]) => selector!.includes("table-resize") && selector!.includes("::after"),
  );
  expect(focusRule).toBeDefined();
  expect(focusRule![1]).toContain(":has(");
  expect(focusRule![2]).toContain("background: var(--ui-state-focus);");
  expect(tableStyles.text).toContain("forced-color-adjust: none;");
  expect(tableStyles.text).toContain("background: Highlight;");
});

test("table stylesheet keeps nowrap scoped to non-stacked end-aligned quantity cells", () => {
  const match = tableStyles.text.match(
    /([^}]+table-cell[^}]*\[data-quantity="true"\][^{]*)\{([^}]*)\}/,
  );
  expect(match).not.toBeNull();
  const [, selector, body] = match!;
  expect(selector).toContain(':not([data-narrow="true"])');
  expect(selector).toContain('[data-align="end"]');
  expect(selector).toContain('[data-quantity="true"]');
  expect(selector).not.toContain("table-heading");
  expect(body).toContain("white-space: nowrap;");
});
