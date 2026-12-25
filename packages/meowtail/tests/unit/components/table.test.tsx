import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { Table, createMeowtail, createTableController } from "../../../src/index";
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
