import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { Table, createMeowtail } from "../../../src/index";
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
