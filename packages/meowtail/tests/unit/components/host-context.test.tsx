import { expect, test } from "bun:test";
import { createRuntime, Fragment, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { Card, CardContent, Grid, ItemGroup, Stack, Table } from "../../../src";
import { createMeowtail } from "../../../src/registry";
import { CodeBlock, Terminal } from "../../../src/content";
import { mountComponent } from "./mount";

const columns = [{ id: "name", header: "Name" }];
const rows = [{ id: "one", cells: ["One"] }];

function table(name: string) {
  return <Table aria-label={name} columns={columns} rows={rows} />;
}

function mount(node: Parameters<typeof mountComponent>[0]) {
  return mountComponent(node, createRuntime({ plugins: [createMeowtail()] }));
}

function edge(host: HTMLElement, name: string) {
  return host
    .querySelector(`[aria-label="${name}"]`)
    ?.closest('[data-slot="table"]')
    ?.getAttribute("data-host-edge");
}

test("CardContent forwards a live edge Signal to Table", async () => {
  const current = signal<"contained" | "shared" | "bleed-inline">("shared");
  const view = mount(
    <Card>
      <CardContent edge={current}>{table("Reactive")}</CardContent>
    </Card>,
  );
  try {
    expect(edge(view.host, "Reactive")).toBe("shared");
    current.value = "bleed-inline";
    await Promise.resolve();
    expect(edge(view.host, "Reactive")).toBe("bleed-inline");
    current.value = "contained";
    await Promise.resolve();
    expect(edge(view.host, "Reactive")).toBe("contained");
  } finally {
    view.unmount();
  }
});

test("Table cells isolate nested tables and code surfaces from the outer edge", () => {
  const view = mount(
    <Card>
      <CardContent edge="bleed-inline">
        <Table
          aria-label="Outer"
          columns={columns}
          rows={[
            {
              id: "nested",
              cells: [
                <Fragment>
                  {table("Nested")}
                  <CodeBlock code="bun run check" />
                </Fragment>,
              ],
            },
          ]}
        />
      </CardContent>
    </Card>,
  );
  try {
    expect(edge(view.host, "Outer")).toBe("bleed-inline");
    expect(edge(view.host, "Nested")).toBe("contained");
    const code = view.host.querySelector('[data-slot="code-block"]')!;
    expect(code.closest('[data-slot="table-cell"]')).not.toBeNull();
    expect(code.querySelector("code")?.textContent).toContain("bun run check");
  } finally {
    view.unmount();
  }
});

test("Grid contains bleed children while CardContent crosses Stack", () => {
  const view = mount(
    <Card>
      <CardContent edge="bleed-inline">
        <Stack>{table("Forwarded")}</Stack>
        <Grid>{table("Grid child")}</Grid>
      </CardContent>
    </Card>,
  );
  try {
    expect(edge(view.host, "Forwarded")).toBe("bleed-inline");
    expect(edge(view.host, "Grid child")).toBe("contained");
  } finally {
    view.unmount();
  }
});

test("ItemGroup and Terminal follow shared and bleeding CardContent edges", async () => {
  const current = signal<"shared" | "bleed-inline">("shared");
  const view = mount(
    <Card>
      <CardContent edge={current}>
        <ItemGroup />
        <Terminal output="done" />
      </CardContent>
    </Card>,
  );
  try {
    const group = view.host.querySelector('[data-slot="item-group"]')!;
    const terminal = view.host.querySelector('[data-slot="terminal"]')!;
    expect(group.getAttribute("data-host-edge")).toBe("shared");
    expect(terminal.getAttribute("data-host-edge")).toBe("shared");
    current.value = "bleed-inline";
    await Promise.resolve();
    expect(group.getAttribute("data-host-edge")).toBe("bleed-inline");
    expect(terminal.getAttribute("data-host-edge")).toBe("bleed-inline");
  } finally {
    view.unmount();
  }
});
