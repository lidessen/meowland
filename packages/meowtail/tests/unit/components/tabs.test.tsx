import { expect, test } from "bun:test";
import { Window } from "happy-dom";
import { createRuntime, h, type Props } from "meowjsx";
import { unwrap, signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import {
  createTabsController,
  Tabs,
  TabsIndicator,
  TabsList,
  TabsPanel,
  TabsTab,
  type TabsProps,
} from "../../../src/components/tabs";
import { mountComponent } from "./mount";
import { checkDirection, checkPattern, checkSsrPurity } from "../pattern-kit";

const patternItems = ["One", "Two", "Three"].map((label) => ({
  value: label,
  label,
  content: label,
}));

function Views({
  items = patternItems,
  ...props
}: Omit<TabsProps, "items"> & {
  items?: readonly {
    value: string;
    label: string;
    content: string;
    disabled?: boolean;
  }[];
}) {
  return (
    <Tabs {...props}>
      <TabsList aria-label="Views">
        <TabsIndicator />
        {items.map((item) => (
          <TabsTab value={item.value} disabled={item.disabled}>
            {item.label}
          </TabsTab>
        ))}
      </TabsList>
      {items.map((item) => (
        <TabsPanel value={item.value}>{item.content}</TabsPanel>
      ))}
    </Tabs>
  );
}

function mountTabs(
  orientation: "horizontal" | "vertical" = "horizontal",
  activation: "automatic" | "manual" = "automatic",
) {
  const before = Object.getOwnPropertyDescriptors(globalThis);
  const dom = new Window();
  for (const name of ["document", "HTMLElement", "Element", "Node", "MutationObserver"] as const)
    Object.defineProperty(globalThis, name, {
      value: dom[name],
      configurable: true,
      writable: true,
    });
  const computedStyle = dom.getComputedStyle.bind(dom);
  dom.getComputedStyle = (element) =>
    new Proxy(computedStyle(element), {
      get(target, property, receiver) {
        if (property === "direction") return element.closest("[dir]")?.getAttribute("dir") || "ltr";
        return Reflect.get(target, property, receiver);
      },
    });
  const root = dom.document.createElement("div");
  dom.document.body.append(root);
  const rendered = createWebRenderer(createRuntime()).render(
    <Views
      id="pattern-tabs"

      items={patternItems}
      orientation={orientation}
      activation={activation}
    />,
    root as unknown as Element,
  );
  return {
    root: root as unknown as Element,
    unmount() {
      rendered.unmount();
      root.remove();
      for (const name of Reflect.ownKeys(globalThis))
        if (!Object.hasOwn(before, name)) Reflect.deleteProperty(globalThis, name);
      for (const name of Reflect.ownKeys(before))
        Object.defineProperty(globalThis, name, before[name as keyof typeof before]!);
    },
  };
}

test("tabs satisfy the composite pattern and mirror horizontal direction", async () => {
  const instance = mountTabs();
  try {
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    await checkPattern(instance.root, "tabs");
  } finally {
    instance.unmount();
  }
  await checkDirection(() => mountTabs());
});

test("vertical manual tabs move focus without selecting until activated", async () => {
  const instance = mountTabs("vertical", "manual");
  try {
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    const tabs = [...instance.root.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
    tabs[0]!.focus();
    const view = instance.root.ownerDocument.defaultView!;
    tabs[0]!.dispatchEvent(
      new view.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }),
    );
    expect(instance.root.ownerDocument.activeElement).toBe(tabs[1]!);
    expect(tabs[0]!.getAttribute("aria-selected")).toBe("true");
    tabs[1]!.click();
    await Promise.resolve();
    expect(tabs[1]!.getAttribute("aria-selected")).toBe("true");
  } finally {
    instance.unmount();
  }
});

test("tabs render on the server without impure global calls", () => {
  expect(
    checkSsrPurity(() =>
      createWebRenderer(createRuntime()).renderToHtml(
        <Views id="server-tabs" items={patternItems} />,
      ),
    ),
  ).toContain('role="tablist"');
});

test("tabs keep panels mounted while controlled selection remains caller-owned", () => {
  const runtime = createRuntime();
  const buttons: Props[] = [];
  const panels: Props[] = [];
  runtime.use({
    render({ vnode }, next) {
      if (vnode.props.role === "tab") buttons.push(vnode.props);
      if (vnode.props.role === "tabpanel") panels.push(vnode.props);
      return next(vnode);
    },
  });
  const selected = signal("first");
  const requested: string[] = [];
  const html = createWebRenderer(runtime).renderToHtml(
    <Views
      id="test-tabs"

      value={selected}
      onValueChange={(value: string) => requested.push(value)}
      items={[
        { value: "first", label: "First", content: "First content" },
        { value: "second", label: "Second", content: "Second content" },
      ]}
    />,
  );
  expect(html).toContain('aria-hidden="true"');
  expect(html).toContain("First content");
  expect(html).toContain("Second content");
  (buttons[1]!.onClick as (event: Event) => void)(new Event("click"));
  expect(requested).toEqual(["second"]);
  expect(unwrap(buttons[0]!["aria-selected"])).toBe("true");
  expect(unwrap(panels[1]!.hidden)).toBe(true);
});

test("tabs connect panels to their tabs and ignore disabled selection", () => {
  for (const controlled of [false, true]) {
    const runtime = createRuntime();
    const tabs: Props[] = [];
    const panels: Props[] = [];
    runtime.use({
      render({ vnode }, next) {
        if (vnode.props.role === "tab") tabs.push(vnode.props);
        if (vnode.props.role === "tabpanel") panels.push(vnode.props);
        return next(vnode);
      },
    });
    const value = signal("two");
    const changes: string[] = [];
    createWebRenderer(runtime).renderToHtml(
      <Views
        id="views"

        value={controlled ? value : undefined}
        onValueChange={(next: string) => changes.push(next)}
        items={[
          { value: "one", label: "One", content: "First page" },
          { value: "two", label: "Two", content: "Second page" },
          { value: "three", label: "Three", content: "Unavailable", disabled: true },
        ]}
      />,
    );
    expect(unwrap(tabs[1]!["aria-controls"])).toBe(unwrap(panels[1]!.id));
    expect(unwrap(panels[1]!["aria-labelledby"])).toBe(unwrap(tabs[1]!.id));
    expect(unwrap(tabs[1]!["aria-selected"])).toBe(controlled ? "true" : "false");
    expect(unwrap(panels[1]!.hidden)).toBe(!controlled);
    expect(unwrap(tabs[controlled ? 1 : 0]!.tabIndex)).toBe(0);
    (tabs[2]!.onClick as (event: Event) => void)(new Event("click"));
    expect(changes).toEqual([]);
  }
});

test("tabs without an id generate distinct, connected ARIA references", () => {
  const runtime = createRuntime();
  const tabs: Props[] = [];
  const panels: Props[] = [];
  runtime.use({
    render({ vnode }, next) {
      if (vnode.props.role === "tab") tabs.push(vnode.props);
      if (vnode.props.role === "tabpanel") panels.push(vnode.props);
      return next(vnode);
    },
  });
  const items = [
    { value: "first", label: "First", content: "First content" },
    { value: "second", label: "Second", content: "Second content" },
  ];
  const renderer = createWebRenderer(runtime);
  renderer.renderToHtml(<Views items={items} />);
  renderer.renderToHtml(<Views items={items} />);

  expect(tabs).toHaveLength(4);
  for (const [index, tab] of tabs.entries()) {
    expect(unwrap(tab["aria-controls"])).toBe(unwrap(panels[index]!.id));
    expect(unwrap(panels[index]!["aria-labelledby"])).toBe(unwrap(tab.id));
  }
  expect(unwrap(tabs[0]!.id)).not.toBe(unwrap(tabs[2]!.id));
});

test("an authored id connects parts in reverse order and rejected changes leave state alone", async () => {
  const unavailable = signal(true);
  const held = signal("first");
  const controller = createTabsController();
  const reasons: string[] = [];
  const mounted = mountComponent(
    <Tabs
      value={held}
      controller={controller}
      onValueChange={(next, details) => {
        reasons.push(details.reason);
        if (next === "second") details.cancel();
      }}
    >
      <TabsPanel value="first" id="author-panel">
        First content
      </TabsPanel>
      <TabsPanel value="second">Second content</TabsPanel>
      <TabsList aria-label="Views">
        <TabsTab value="first" id="author-tab">
          First
        </TabsTab>
        <TabsTab value="second" disabled={unavailable}>
          Second
        </TabsTab>
      </TabsList>
    </Tabs>,
  );
  try {
    await Promise.resolve();
    const first = mounted.host.querySelector("#author-tab")!;
    expect(first.getAttribute("aria-controls")).toBe("author-panel");
    expect(mounted.host.querySelector("#author-panel")?.getAttribute("aria-labelledby")).toBe(
      "author-tab",
    );
    expect(controller.setValue("second")).toBe(false);
    expect(reasons).toEqual([]);
    unavailable.value = false;
    await Promise.resolve();
    expect(controller.setValue("second")).toBe(false);
    expect(reasons).toEqual(["imperative"]);
    expect(controller.getValue()).toBe("first");
    expect(first.getAttribute("aria-selected")).toBe("true");
  } finally {
    mounted.unmount();
  }
  expect(controller.focus("first")).toBe(false);
});

test("keyboard navigation skips custom-rendered disabled tabs and leaves canceled selection in place", async () => {
  const changes: string[] = [];
  const mounted = mountComponent(
    <Tabs
      onValueChange={(next, details) => {
        changes.push(next);
        details.cancel();
      }}
    >
      <TabsList aria-label="Views">
        <TabsTab value="first">First</TabsTab>
        <TabsTab value="locked" disabled render={(props) => <div {...props} />}>
          Locked
        </TabsTab>
        <TabsTab value="last">Last</TabsTab>
      </TabsList>
    </Tabs>,
  );
  try {
    await Promise.resolve();
    const [first, locked, last] = mounted.host.querySelectorAll<HTMLElement>('[role="tab"]');
    expect(locked!.getAttribute("aria-disabled")).toBe("true");
    expect(locked!.hasAttribute("data-disabled")).toBe(true);
    first!.focus();
    first!.dispatchEvent(
      new mounted.host.ownerDocument.defaultView!.KeyboardEvent("keydown", {
        key: "ArrowRight",
        bubbles: true,
        cancelable: true,
      }),
    );
    await Promise.resolve();
    expect(mounted.host.ownerDocument.activeElement).toBe(last!);
    expect(last!.tabIndex).toBe(0);
    expect(first!.getAttribute("aria-selected")).toBe("true");
    expect(changes).toEqual(["last"]);
  } finally {
    mounted.unmount();
  }
});
