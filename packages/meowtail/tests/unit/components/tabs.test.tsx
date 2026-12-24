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

interface LayoutHarnessOptions {
  indicator?: boolean;
  initialValue?: string;
  activation?: "automatic" | "manual";
  widths?: number[];
  listWidth?: number;
}

function createLayoutHarness({
  items = [
    { value: "profile", label: "Profile" },
    { value: "notifications", label: "Notification preferences" },
    { value: "api-keys", label: "API keys" },
  ],
}: {
  items?: readonly { value: string; label: string }[];
} = {}) {
  const before = Object.getOwnPropertyDescriptors(globalThis);
  const dom = new Window();
  for (const name of ["document", "HTMLElement", "Element", "Node"] as const)
    Object.defineProperty(globalThis, name, {
      value: dom[name],
      configurable: true,
      writable: true,
    });

  const frames = new Map<unknown, FrameRequestCallback>();
  let nextFrame = 1;
  Object.defineProperty(dom, "requestAnimationFrame", {
    value: (callback: FrameRequestCallback) => {
      const id = nextFrame++;
      frames.set(id, callback);
      return id;
    },
    configurable: true,
    writable: true,
  });
  Object.defineProperty(dom, "cancelAnimationFrame", {
    value: (id: unknown) => {
      frames.delete(id);
    },
    configurable: true,
    writable: true,
  });

  const observers: {
    targets: { target: Node; options?: MutationObserverInit }[];
    callback: MutationCallback;
    disconnected: boolean;
  }[] = [];

  class FakeMutationObserver {
    record: (typeof observers)[number];
    constructor(callback: MutationCallback) {
      this.record = { targets: [], callback, disconnected: false };
      observers.push(this.record);
    }
    observe(target: Node, options?: MutationObserverInit) {
      this.record.targets.push({ target, options });
    }
    disconnect() {
      this.record.disconnected = true;
    }
    takeRecords() {
      return [];
    }
  }

  Object.defineProperty(globalThis, "MutationObserver", {
    value: FakeMutationObserver,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(dom, "MutationObserver", {
    value: FakeMutationObserver,
    configurable: true,
    writable: true,
  });

  const resizeListeners: (() => void)[] = [];
  const origAdd = dom.addEventListener.bind(dom);
  const origRemove = dom.removeEventListener.bind(dom);
  Object.defineProperty(dom, "addEventListener", {
    value: (
      type: string,
      listener: Parameters<typeof origAdd>[1],
      options?: Parameters<typeof origAdd>[2],
    ) => {
      if (type === "resize" && typeof listener === "function")
        resizeListeners.push(listener as () => void);
      return origAdd(type, listener, options);
    },
    configurable: true,
    writable: true,
  });
  Object.defineProperty(dom, "removeEventListener", {
    value: (type: string, listener: Parameters<typeof origRemove>[1]) => {
      if (type === "resize" && typeof listener === "function") {
        const idx = resizeListeners.indexOf(listener as () => void);
        if (idx >= 0) resizeListeners.splice(idx, 1);
      }
      return origRemove(type, listener);
    },
    configurable: true,
    writable: true,
  });

  const computedStyle = dom.getComputedStyle.bind(dom);
  dom.getComputedStyle = (element) =>
    new Proxy(computedStyle(element), {
      get(target, property, receiver) {
        if (property === "direction") return element.closest("[dir]")?.getAttribute("dir") || "ltr";
        if (
          property === "scrollPaddingLeft" ||
          property === "scrollPaddingRight" ||
          property === "scrollPaddingTop" ||
          property === "scrollPaddingBottom"
        )
          return "0px";
        return Reflect.get(target, property, receiver);
      },
    });

  let gap = 0;
  let listWidth = 320;
  let scrollLeft = 0;
  let ancestorScrolled = 0;
  let scrollIntoViewCalls = 0;
  const widths = [70, 180, 90];

  const ancestor = dom.document.createElement("div");
  dom.document.body.append(ancestor);
  const ancestorProto = ancestor as unknown as HTMLElement;
  ancestorProto.scrollBy = () => {
    ancestorScrolled++;
  };

  const mounted: { unmount(): void }[] = [];
  const mountOne = ({
    indicator = true,
    initialValue = "profile",
    activation = "manual",
    widths: customWidths,
    listWidth: customListWidth,
  }: LayoutHarnessOptions = {}) => {
    if (customListWidth !== undefined) listWidth = customListWidth;
    const itemWidths = customWidths ?? widths;
    const value = signal<string | null>(initialValue);
    const host = dom.document.createElement("div");
    ancestor.append(host);
    const rendered = createWebRenderer(createRuntime()).render(
      <Tabs
        value={value}
        onValueChange={(next) => {
          value.value = next;
        }}
        activation={activation}
      >
        <TabsList aria-label="Views">
          {indicator && <TabsIndicator />}
          {items.map((item) => (
            <TabsTab value={item.value}>{item.label}</TabsTab>
          ))}
        </TabsList>
      </Tabs>,
      host as unknown as Element,
    );
    const list = host.querySelector('[role="tablist"]') as unknown as HTMLElement;
    const tabs = [...host.querySelectorAll('[role="tab"]')] as unknown as HTMLElement[];

    const totalWidth = () =>
      itemWidths.reduce((sum, w) => sum + w, 0) + Math.max(0, itemWidths.length - 1) * gap;

    Object.defineProperties(list, {
      clientWidth: { get: () => listWidth, configurable: true },
      clientHeight: { get: () => 36, configurable: true },
      clientLeft: { get: () => 0, configurable: true },
      clientTop: { get: () => 0, configurable: true },
      scrollWidth: { get: totalWidth, configurable: true },
      scrollHeight: { get: () => 36, configurable: true },
      scrollLeft: {
        get: () => scrollLeft,
        set: (next: number) => {
          scrollLeft = Math.max(0, Math.min(Math.max(0, totalWidth() - listWidth), next));
        },
        configurable: true,
      },
      scrollTop: { get: () => 0, configurable: true },
    });
    list.getBoundingClientRect = () =>
      ({
        left: 0,
        top: 0,
        right: listWidth,
        bottom: 36,
        width: listWidth,
        height: 36,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      }) as DOMRect;
    list.scrollBy = (arg1?: ScrollToOptions | number, arg2?: number) => {
      const left = typeof arg1 === "number" ? arg1 : (arg1?.left ?? 0);
      const top = typeof arg1 === "number" ? (arg2 ?? 0) : (arg1?.top ?? 0);
      if (top) ancestorScrolled += top;
      const max = Math.max(0, totalWidth() - listWidth);
      scrollLeft = Math.max(0, Math.min(max, scrollLeft + left));
    };

    for (const [index, tab] of tabs.entries()) {
      tab.scrollIntoView = () => {
        scrollIntoViewCalls++;
      };
      tab.getBoundingClientRect = () => {
        let start = 0;
        for (let i = 0; i < index; i++) start += itemWidths[i]! + gap;
        const left = start - scrollLeft;
        const width = itemWidths[index]!;
        return {
          left,
          top: 0,
          right: left + width,
          bottom: 36,
          width,
          height: 36,
          x: left,
          y: 0,
          toJSON: () => ({}),
        } as DOMRect;
      };
    }

    const entry = {
      list,
      tabs,
      indicator: host.querySelector(
        '[data-slot="tabs-indicator"]',
      ) as unknown as HTMLElement | null,
      value,
      unmount() {
        rendered.unmount();
        host.remove();
      },
    };
    mounted.push(entry);
    return entry;
  };

  const flushFrames = () => {
    const batch = [...frames.values()];
    frames.clear();
    for (const callback of batch) callback(0);
    return batch.length;
  };

  const notifyMutations = (target: Node, type: MutationRecordType = "attributes") => {
    for (const observer of observers) {
      if (observer.disconnected) continue;
      const hit = observer.targets.some(
        (entry) =>
          entry.target === target || (entry.options?.subtree && entry.target.contains(target)),
      );
      if (hit)
        observer.callback(
          [{ type, target } as unknown as MutationRecord],
          observer as unknown as MutationObserver,
        );
    }
  };

  return {
    dom,
    observers,
    resizeListeners,
    mountOne,
    flushFrames,
    notifyMutations,
    setGap(next: number, target: Node) {
      gap = next;
      notifyMutations(target, "attributes");
    },
    getScrollLeft: () => scrollLeft,
    setUserScroll(list: HTMLElement, next: number) {
      list.scrollLeft = next;
      list.dispatchEvent(new dom.Event("scroll") as unknown as Event);
    },
    getAncestorScrolled: () => ancestorScrolled,
    getScrollIntoViewCalls: () => scrollIntoViewCalls,
    cleanup() {
      for (const entry of mounted) entry.unmount();
      ancestor.remove();
      for (const name of Reflect.ownKeys(globalThis))
        if (!Object.hasOwn(before, name)) Reflect.deleteProperty(globalThis, name);
      for (const name of Reflect.ownKeys(before))
        Object.defineProperty(globalThis, name, before[name as keyof typeof before]!);
    },
  };
}

for (const indicator of [true, false]) {
  const mode = indicator ? "with indicator" : "without indicator";

  test(`manual-mode End -> Enter -> gap 0 to 12px reveals active tab (${mode})`, async () => {
    const harness = createLayoutHarness();
    try {
      const mounted = harness.mountOne({
        indicator,
        initialValue: "profile",
        activation: "manual",
      });
      await Promise.resolve();
      harness.flushFrames();

      const [profile, , apiKeys] = mounted.tabs;
      // 70 + 180 + 90 = 340px inside 320px list => initial scrollLeft 0, apiKeys right = 340.
      expect(harness.getScrollLeft()).toBe(0);
      profile!.focus();
      profile!.dispatchEvent(
        new harness.dom.KeyboardEvent("keydown", {
          key: "End",
          bubbles: true,
          cancelable: true,
        }) as unknown as KeyboardEvent,
      );
      expect(harness.getScrollLeft()).toBe(20);
      expect(apiKeys!.getBoundingClientRect().right).toBe(320);

      apiKeys!.click();
      await Promise.resolve();
      harness.notifyMutations(apiKeys!, "attributes");
      harness.flushFrames();
      expect(apiKeys!.getAttribute("aria-selected")).toBe("true");
      expect(harness.getScrollLeft()).toBe(20);

      // Gap 0 -> 12px adds 24px (2 gaps); list width remains 320px.
      harness.setGap(12, mounted.list);
      harness.flushFrames();
      expect(harness.getScrollLeft()).toBe(44);
      expect(apiKeys!.getBoundingClientRect().right).toBe(320);
      expect(harness.getAncestorScrolled()).toBe(0);
      expect(harness.getScrollIntoViewCalls()).toBe(0);
      if (indicator) {
        expect(mounted.indicator!.getAttribute("data-measured")).toBe("");
        expect(mounted.indicator!.style.getPropertyValue("--tabs-indicator-x")).toBe("274px");
      }
    } finally {
      harness.cleanup();
    }
  });

  test(`initial and programmatic selection reveal active tab (${mode})`, async () => {
    const harness = createLayoutHarness();
    try {
      const mounted = harness.mountOne({
        indicator,
        initialValue: "api-keys",
        activation: "manual",
      });
      await Promise.resolve();
      harness.flushFrames();
      expect(harness.getScrollLeft()).toBe(20);
      expect(mounted.tabs[2]!.getBoundingClientRect().right).toBe(320);

      // Programmatic change to first tab reveals it.
      mounted.value.value = "profile";
      await Promise.resolve();
      harness.notifyMutations(mounted.tabs[0]!, "attributes");
      harness.flushFrames();
      expect(harness.getScrollLeft()).toBe(0);

      // Focus stays on old active tab; programmatic change still reveals new active tab.
      mounted.tabs[0]!.focus();
      mounted.value.value = "api-keys";
      await Promise.resolve();
      harness.notifyMutations(mounted.tabs[2]!, "attributes");
      harness.flushFrames();
      expect(harness.getScrollLeft()).toBe(20);

      // Subsequent layout change still keeps the newly active tab revealed.
      harness.setGap(12, mounted.list);
      harness.flushFrames();
      expect(harness.getScrollLeft()).toBe(44);
      expect(harness.getAncestorScrolled()).toBe(0);
      expect(harness.getScrollIntoViewCalls()).toBe(0);
    } finally {
      harness.cleanup();
    }
  });

  test(`manual focused tab precedence and deliberate user scroll are respected (${mode})`, async () => {
    const harness = createLayoutHarness();
    try {
      const mounted = harness.mountOne({
        indicator,
        initialValue: "profile",
        activation: "manual",
      });
      await Promise.resolve();
      harness.flushFrames();

      const [profile, , apiKeys] = mounted.tabs;
      profile!.focus();
      profile!.dispatchEvent(
        new harness.dom.KeyboardEvent("keydown", {
          key: "End",
          bubbles: true,
          cancelable: true,
        }) as unknown as KeyboardEvent,
      );
      expect(harness.getScrollLeft()).toBe(20);
      expect(profile!.getAttribute("aria-selected")).toBe("true");

      // Layout change preserves manually focused tab instead of snapping back to active tab.
      harness.setGap(12, mounted.list);
      harness.flushFrames();
      expect(harness.getScrollLeft()).toBe(44);
      expect(apiKeys!.getBoundingClientRect().right).toBe(320);

      // Programmatic selection change also respects manual focus on another tab.
      mounted.value.value = "notifications";
      await Promise.resolve();
      harness.notifyMutations(mounted.tabs[1]!, "attributes");
      harness.flushFrames();
      expect(harness.getScrollLeft()).toBe(44);

      // Activate focused tab, then deliberately scroll it out of view.
      apiKeys!.click();
      await Promise.resolve();
      harness.notifyMutations(apiKeys!, "attributes");
      harness.flushFrames();
      harness.setUserScroll(mounted.list, 0);
      harness.setGap(20, mounted.list);
      harness.flushFrames();
      expect(harness.getScrollLeft()).toBe(0);
    } finally {
      harness.cleanup();
    }
  });
}

test("document head observer and window resize listener are shared and indicator adds no observers", async () => {
  const harness = createLayoutHarness();
  try {
    const first = harness.mountOne({ indicator: true });
    const countWithOneIndicator = harness.observers.length;
    const second = harness.mountOne({ indicator: false });
    await Promise.resolve();
    harness.flushFrames();

    const headObservers = harness.observers.filter((observer) =>
      observer.targets.some(
        (entry) => entry.target === (harness.dom.document.head as unknown as Node),
      ),
    );
    expect(headObservers).toHaveLength(1);
    expect(harness.resizeListeners).toHaveLength(1);
    // first (indicator: true) creates 1 shared head observer + 1 list observer = 2.
    // second (indicator: false) reuses the shared head observer + 1 list observer = +1.
    expect(countWithOneIndicator).toBe(2);
    expect(harness.observers).toHaveLength(3);

    // Indicator mutations do not schedule extra frames or trigger loops.
    harness.notifyMutations(first.indicator!, "attributes");
    expect(harness.flushFrames()).toBe(0);

    // Steady-state indicator writes are zero on subsequent layout pass.
    let attrWrites = 0;
    const origSetProperty = first.indicator!.style.setProperty.bind(first.indicator!.style);
    first.indicator!.style.setProperty = (name: string, val: string) => {
      attrWrites++;
      origSetProperty(name, val);
    };
    harness.notifyMutations(first.list, "attributes");
    harness.flushFrames();
    expect(attrWrites).toBe(0);

    first.unmount();
    expect(headObservers[0]!.disconnected).toBe(false);
    expect(harness.resizeListeners).toHaveLength(1);

    second.unmount();
    expect(headObservers[0]!.disconnected).toBe(true);
    expect(harness.resizeListeners).toHaveLength(0);
  } finally {
    harness.cleanup();
  }
});

test("TabsList updates --tabs-count and --tabs-index without wiping imperative inline styles", async () => {
  const cases: { name: string; style: Props["style"]; expectedHost?: [string, string] }[] = [
    { name: "undefined", style: undefined },
    { name: "object", style: { borderTopWidth: "1px" }, expectedHost: ["border-top-width", "1px"] },
    { name: "string", style: "padding-inline: 8px", expectedHost: ["padding-inline", "8px"] },
  ];

  for (const entry of cases) {
    const value = signal("profile");
    const items = signal(["profile", "notifications", "api-keys"]);
    const mounted = mountComponent(
      <Tabs value={value}>
        <TabsList aria-label="Views" style={entry.style}>
          {items.value.map((item) => (
            <TabsTab value={item}>{item}</TabsTab>
          ))}
        </TabsList>
      </Tabs>,
    );
    try {
      await Promise.resolve();
      await Promise.resolve();
      const list = mounted.host.querySelector('[role="tablist"]') as HTMLElement;
      expect(list.style.getPropertyValue("--tabs-count")).toBe("3");
      expect(list.style.getPropertyValue("--tabs-index")).toBe("0");
      if (entry.expectedHost) {
        expect(list.style.getPropertyValue(entry.expectedHost[0])).toBe(entry.expectedHost[1]);
      }

      list.style.width = "320px";
      list.style.gap = "12px";

      value.value = "api-keys";
      await Promise.resolve();
      expect(list.style.getPropertyValue("--tabs-index")).toBe("2");
      expect(list.style.getPropertyValue("--tabs-count")).toBe("3");
      expect(list.style.width).toBe("320px");
      expect(list.style.gap).toBe("12px");
      if (entry.expectedHost) {
        expect(list.style.getPropertyValue(entry.expectedHost[0])).toBe(entry.expectedHost[1]);
      }
    } finally {
      mounted.unmount();
      await Promise.resolve();
    }

    const html = createWebRenderer(createRuntime()).renderToHtml(
      <Tabs value="api-keys">
        <TabsList aria-label="Views" style={entry.style}>
          <TabsTab value="profile">Profile</TabsTab>
          <TabsTab value="notifications">Notification preferences</TabsTab>
          <TabsTab value="api-keys">API keys</TabsTab>
        </TabsList>
      </Tabs>,
    );
    expect(html).toContain("--tabs-count:3");
    expect(html).toContain("--tabs-index:2");
  }
});

for (const indicator of [true, false]) {
  const mode = indicator ? "with indicator" : "without indicator";

  test(`delayed programmatic scroll after End + gap change does not lose reveal (${mode})`, async () => {
    const harness = createLayoutHarness();
    try {
      const mounted = harness.mountOne({
        indicator,
        initialValue: "profile",
        activation: "manual",
      });
      await Promise.resolve();
      harness.flushFrames();

      const [profile, , apiKeys] = mounted.tabs;
      profile!.focus();
      profile!.dispatchEvent(
        new harness.dom.KeyboardEvent("keydown", {
          key: "End",
          bubbles: true,
          cancelable: true,
        }) as unknown as KeyboardEvent,
      );
      expect(harness.getScrollLeft()).toBe(20);

      // Gap grows before the async scroll event for scrollLeft=20 is delivered.
      harness.setGap(12, mounted.list);
      mounted.list.dispatchEvent(new harness.dom.Event("scroll") as unknown as Event);
      harness.flushFrames();

      expect(harness.getScrollLeft()).toBe(44);
      expect(apiKeys!.getBoundingClientRect().right).toBe(320);
    } finally {
      harness.cleanup();
    }
  });

  test(`delayed programmatic scroll after programmatic selection + gap change does not lose reveal (${mode})`, async () => {
    const harness = createLayoutHarness();
    try {
      const mounted = harness.mountOne({
        indicator,
        initialValue: "profile",
        activation: "manual",
      });
      await Promise.resolve();
      harness.flushFrames();

      harness.setGap(12, mounted.list);
      harness.flushFrames();
      mounted.tabs[0]!.focus();

      mounted.value.value = "api-keys";
      await Promise.resolve();
      harness.notifyMutations(mounted.tabs[2]!, "attributes");
      harness.flushFrames();
      expect(harness.getScrollLeft()).toBe(44);

      // Gap grows before the async scroll event for scrollLeft=44 is delivered.
      harness.setGap(20, mounted.list);
      mounted.list.dispatchEvent(new harness.dom.Event("scroll") as unknown as Event);
      harness.flushFrames();

      expect(harness.getScrollLeft()).toBe(60);
      expect(mounted.tabs[2]!.getBoundingClientRect().right).toBe(320);
    } finally {
      harness.cleanup();
    }
  });

  test(`deliberate user scroll right after Enter is not overwritten by stale reveal or gap change (${mode})`, async () => {
    const harness = createLayoutHarness();
    try {
      const mounted = harness.mountOne({
        indicator,
        initialValue: "profile",
        activation: "manual",
      });
      await Promise.resolve();
      harness.flushFrames();

      const [profile, notifications, apiKeys] = mounted.tabs;
      profile!.focus();
      profile!.dispatchEvent(
        new harness.dom.KeyboardEvent("keydown", {
          key: "End",
          bubbles: true,
          cancelable: true,
        }) as unknown as KeyboardEvent,
      );
      harness.setGap(12, mounted.list);
      harness.flushFrames();
      expect(harness.getScrollLeft()).toBe(44);

      mounted.value.value = "notifications";
      await Promise.resolve();
      harness.notifyMutations(notifications!, "attributes");
      harness.flushFrames();
      expect(harness.getScrollLeft()).toBe(44);

      // Enter flips aria-selected to apiKeys and queues measure(), but the user scrolls
      // away before that rAF executes.
      apiKeys!.click();
      await Promise.resolve();
      harness.notifyMutations(apiKeys!, "attributes");
      expect(apiKeys!.getAttribute("aria-selected")).toBe("true");
      harness.setUserScroll(mounted.list, 0);
      harness.flushFrames();
      expect(harness.getScrollLeft()).toBe(0);

      harness.setGap(20, mounted.list);
      harness.flushFrames();
      expect(harness.getScrollLeft()).toBe(0);
    } finally {
      harness.cleanup();
    }
  });
}
