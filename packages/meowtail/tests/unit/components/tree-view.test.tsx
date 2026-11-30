import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { checkPattern, checkSsrPurity } from "../pattern-kit";
import { mountComponent } from "./mount";
import { createAgentBridge } from "../../../src/agent";
import {
  TreeView,
  createMeowtail,
  createTreeViewController,
  type TreeViewItem,
} from "../../../src/index";

function html(view: unknown) {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  return createWebRenderer(runtime).renderToHtml(view as never);
}

test("tree items carry level, position, expansion and selection; closed groups stay mounted", () => {
  const output = html(
    <TreeView
      aria-label="Files"
      defaultExpanded={["src"]}
      defaultValue="index"
      items={[
        {
          id: "src",
          label: "src",
          children: [
            { id: "index", label: "index.ts" },
            { id: "lib", label: "lib", children: [{ id: "deep", label: "deep.ts" }] },
          ],
        },
        { id: "locked", label: ".env", disabled: true },
      ]}
    />,
  );
  const item = (id: string) => new RegExp(`<li [^>]*data-tree-id="${id}"[^>]*>`).exec(output)![0];
  expect(output).toContain('aria-label="Files"');
  expect(output).toContain('role="tree"');
  expect(item("src")).toContain('aria-level="1"');
  expect(item("src")).toContain('aria-expanded="true"');
  expect(item("src")).toContain('aria-setsize="2"');
  expect(item("index")).toContain('aria-level="2"');
  expect(item("index")).toContain('aria-selected="true"');
  // The selection is the tab stop.
  expect(item("index")).toContain('tabindex="0"');
  expect(output.match(/tabindex="0"/g)).toHaveLength(1);
  expect(item("lib")).toContain('aria-expanded="false"');
  expect(item("lib")).toContain('aria-posinset="2"');
  // A closed branch keeps its subtree mounted and hidden.
  expect(item("deep")).toContain('aria-level="3"');
  expect(item("locked")).toContain('aria-disabled="true"');
  expect(item("locked")).not.toContain("aria-selected");
  expect(item("index")).not.toContain("aria-expanded");
});

test("tree satisfies the composite pattern and disabled items remain focusable but not selectable", async () => {
  const selected: (string | null)[] = [];
  const view = mountComponent(
    <TreeView
      aria-label="Files"
      onValueChange={(id) => selected.push(id)}
      items={[
        { id: "one", label: "One" },
        { id: "locked", label: "Locked", disabled: true },
        { id: "three", label: "Three" },
      ]}
    />,
  );
  try {
    await checkPattern(view.host, "tree");
    const rows = view.host.querySelectorAll<HTMLElement>('[role="treeitem"]');
    const key = (value: string) =>
      view.host.ownerDocument.activeElement!.dispatchEvent(
        new view.host.ownerDocument.defaultView!.KeyboardEvent("keydown", {
          key: value,
          bubbles: true,
          cancelable: true,
        }),
      );
    rows[0]!.focus();
    key("ArrowDown");
    expect(view.host.ownerDocument.activeElement).toBe(rows[1]);
    key("Enter");
    key(" ");
    expect(selected).toEqual([]);
    key("ArrowDown");
    expect(view.host.ownerDocument.activeElement).toBe(rows[2]);
    key("ArrowUp");
    expect(view.host.ownerDocument.activeElement).toBe(rows[1]);
  } finally {
    view.unmount();
  }
});

test("tree renders on the server without impure global calls", () => {
  expect(
    checkSsrPurity(() =>
      html(<TreeView aria-label="Files" items={[{ id: "one", label: "One" }]} />),
    ),
  ).toContain('role="tree"');
});

test("effective TreeView selection recovers across host refresh and both write paths can be canceled", async () => {
  const nodes: readonly TreeViewItem[] = [
    { id: "branch", label: "Branch", disabled: true, children: [{ id: "child", label: "Child" }] },
    { id: "other", label: "Other" },
  ];
  const items = signal(nodes);
  const controller = createTreeViewController("multiple");
  const changes: unknown[] = [];
  const view = mountComponent(
    <TreeView
      aria-label="Project"
      mode="multiple"
      defaultValue={["child", "other"]}
      defaultExpanded={["branch"]}
      items={items}
      controller={controller}
      onExpandedChange={(ids, details) => {
        changes.push([ids, details.source]);
        if (ids.length === 0) details.cancel();
      }}
      onValueChange={(next, details) => {
        changes.push([next, details.source]);
        if (details.source === "agent") details.cancel();
      }}
    />,
  );
  try {
    expect(controller.getValue()).toEqual(["child", "other"]);
    expect(controller.getExpanded()).toEqual(["branch"]);
    expect(controller.setExpanded([])).toBe(false);
    expect(controller.setValue(["branch"])).toBe(false);
    items.value = [{ id: "other", label: "Other", disabled: true }];
    expect(controller.getValue()).toBe(null);
    expect(controller.getExpanded()).toEqual([]);
    items.value = nodes;
    expect(controller.getValue()).toEqual(["child", "other"]);
    expect(controller.getExpanded()).toEqual(["branch"]);
    const bridge = createAgentBridge({ root: view.host, authorize: () => true });
    const target = bridge.query({ part: "tree-view" })[0]!;
    await expect(
      bridge.act({ targetRef: target.ref, type: "setValue", value: ["other"] }),
    ).rejects.toThrow("refused");
    expect(controller.setValue(["other"])).toBe(true);
    expect(controller.setValue(["other", "other"])).toBe(false);
    expect(controller.setValue([])).toBe(true);
    expect(controller.getValue()).toBe(null);
    expect(changes).toEqual([
      [[], "programmatic"],
      [["other"], "agent"],
      [["other"], "programmatic"],
      [null, "programmatic"],
    ]);
  } finally {
    view.unmount();
  }
  expect(controller.getValue()).toBe(null);
  expect(controller.focus("other")).toBe(false);
});
