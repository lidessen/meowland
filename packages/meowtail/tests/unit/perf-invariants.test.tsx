import { expect, test } from "bun:test";
import { Window } from "happy-dom";
import { createRuntime, h, signal } from "meowjsx";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  Table,
  Tabs,
  TabsList,
  TabsPanel,
  TabsTab,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "../../src/components";
import { createOverlayHost, OverlayHost } from "../../src/internal/overlay-host";
import { createScrollAreaEngine } from "../../src/internal/scroll-area";
import { registerElementShortcut } from "../../src/internal/shortcuts";
import { mountComponent } from "./components/mount";

test("closed popups attach zero global document listeners and trigger zero getBoundingClientRect on pointerdown", async () => {
  const count = 20;
  let docPointerDownAdds = 0;
  let docFocusInAdds = 0;
  let docKeyDownAdds = 0;
  let rectReads = 0;

  const mounted = mountComponent(
    <div>
      {Array.from({ length: count }, (_, index) => (
        <Menu>
          <MenuTrigger>Menu {index}</MenuTrigger>
          <MenuContent>
            <MenuItem>Action {index}</MenuItem>
          </MenuContent>
        </Menu>
      ))}
      {Array.from({ length: count }, (_, index) => (
        <Tooltip>
          <TooltipTrigger>Tip {index}</TooltipTrigger>
          <TooltipContent>Hint {index}</TooltipContent>
        </Tooltip>
      ))}
    </div>,
    createRuntime(),
    { popover: true },
  );

  try {
    await Promise.resolve();
    const panels = [...mounted.host.querySelectorAll<HTMLElement>("[popover]")];
    expect(panels.length).toBeGreaterThanOrEqual(count);

    for (const panel of panels) {
      const origRect = panel.getBoundingClientRect.bind(panel);
      panel.getBoundingClientRect = () => {
        rectReads++;
        return origRect();
      };
    }

    // Dispatching outside pointerdown and keydown while all popups are closed must not measure any popup.
    document.body.dispatchEvent(
      new window.PointerEvent("pointerdown", { bubbles: true }) as unknown as Event,
    );
    document.body.dispatchEvent(
      new window.KeyboardEvent("keydown", { key: "a", bubbles: true }) as unknown as Event,
    );
    expect(rectReads).toBe(0);

    // Mounting another closed menu should add 0 document pointerdown/focusin/keydown listeners while closed.
    const origAdd = document.addEventListener.bind(document);
    document.addEventListener = (
      type: string,
      listener: EventListenerOrEventListenerObject,
      options?: boolean | AddEventListenerOptions,
    ) => {
      if (type === "pointerdown") docPointerDownAdds++;
      if (type === "focusin") docFocusInAdds++;
      if (type === "keydown") docKeyDownAdds++;
      return origAdd(type, listener, options);
    };
    const extra = mountComponent(
      <Menu>
        <MenuTrigger>Extra</MenuTrigger>
        <MenuContent>
          <MenuItem>Item</MenuItem>
        </MenuContent>
      </Menu>,
      createRuntime(),
      { popover: true },
    );
    await Promise.resolve();
    expect([docPointerDownAdds, docFocusInAdds, docKeyDownAdds]).toEqual([0, 0, 0]);
    extra.unmount();
  } finally {
    mounted.unmount();
  }
});

test("OverlayHost never runs document.querySelectorAll('*') on focusin", async () => {
  const host = createOverlayHost();
  const mounted = mountComponent(
    <OverlayHost host={host}>
      <div>
        {Array.from({ length: 50 }, (_, index) => (
          <button type="button">Item {index}</button>
        ))}
      </div>
    </OverlayHost>,
    createRuntime(),
  );

  try {
    await Promise.resolve();
    let wildcardQueries = 0;
    const origQSA = document.querySelectorAll.bind(document);
    document.querySelectorAll = ((selector: string) => {
      if (selector === "*") wildcardQueries++;
      return origQSA(selector);
    }) as typeof document.querySelectorAll;

    const button = mounted.host.querySelector("button")!;
    const FocusEventCtor = document.defaultView!.Event;
    button.dispatchEvent(new FocusEventCtor("focusin", { bubbles: true }) as unknown as Event);
    button.dispatchEvent(new FocusEventCtor("focusin", { bubbles: true }) as unknown as Event);

    expect(wildcardQueries).toBe(0);
  } finally {
    mounted.unmount();
  }
});

test("registerElementShortcut does zero getClientRects layout reads on non-matching keys", () => {
  const dom = new Window();
  const doc = dom.document as unknown as Document;
  const cleanups: Array<() => void> = [];
  let clientRectReads = 0;
  let activations = 0;

  try {
    for (let i = 0; i < 20; i++) {
      const button = doc.createElement("button");
      doc.body.append(button);
      Object.defineProperty(button, "getClientRects", {
        configurable: true,
        value: () => {
          clientRectReads++;
          return [{ width: 10, height: 10 }] as unknown as DOMRectList;
        },
      });
      cleanups.push(
        registerElementShortcut(
          button,
          `Mod+${String.fromCharCode(65 + (i % 26))}`,
          () => 0,
          () => {
            activations++;
          },
        ),
      );
    }

    // Typing ordinary keys without modifiers must not touch DOM layout.
    doc.dispatchEvent(
      new dom.KeyboardEvent("keydown", { key: "x", bubbles: true }) as unknown as Event,
    );
    doc.dispatchEvent(
      new dom.KeyboardEvent("keydown", { key: "a", bubbles: true }) as unknown as Event,
    );
    expect(clientRectReads).toBe(0);
    expect(activations).toBe(0);

    // Matching chord activates cleanly.
    const isApple = /Mac|iPhone|iPad/.test(dom.navigator.platform ?? "");
    doc.dispatchEvent(
      new dom.KeyboardEvent("keydown", {
        key: "a",
        metaKey: isApple,
        ctrlKey: !isApple,
        bubbles: true,
      }) as unknown as Event,
    );
    expect(activations).toBe(1);
    expect(clientRectReads).toBe(1);
  } finally {
    for (const cleanup of cleanups) cleanup();
    dom.close();
  }
});

test("ScrollArea update performs zero write-then-read forced reflows during scroll", () => {
  const dom = new Window();
  const doc = dom.document as unknown as Document;
  const previousGetComputedStyle = globalThis.getComputedStyle;
  Object.defineProperty(globalThis, "getComputedStyle", {
    configurable: true,
    writable: true,
    value: dom.getComputedStyle.bind(dom),
  });

  try {
    const root = doc.createElement("div");
    const viewport = doc.createElement("div");
    const content = doc.createElement("div");
    const barY = doc.createElement("div");
    const thumbY = doc.createElement("div");
    const barX = doc.createElement("div");
    const thumbX = doc.createElement("div");
    barY.append(thumbY);
    barX.append(thumbX);
    viewport.append(content);
    root.append(viewport, barY, barX);
    doc.body.append(root);

    let layoutDirty = false;
    let forcedReflows = 0;

    const markWrite = () => {
      layoutDirty = true;
    };
    const markRead = () => {
      if (layoutDirty) forcedReflows++;
    };

    for (const el of [root, barY, barX, thumbY, thumbX]) {
      const origToggle = el.toggleAttribute.bind(el);
      el.toggleAttribute = (name: string, force?: boolean) => {
        markWrite();
        return origToggle(name, force);
      };
      const origSetAttr = el.setAttribute.bind(el);
      el.setAttribute = (name: string, value: string) => {
        markWrite();
        return origSetAttr(name, value);
      };
      const origSetProp = el.style.setProperty.bind(el.style);
      el.style.setProperty = (name: string, value: string) => {
        markWrite();
        return origSetProp(name, value);
      };
    }

    Object.defineProperties(viewport, {
      scrollHeight: { get: () => (markRead(), 1000) },
      clientHeight: { get: () => (markRead(), 200) },
      scrollWidth: { get: () => (markRead(), 800) },
      clientWidth: { get: () => (markRead(), 400) },
    });
    Object.defineProperty(barY, "clientHeight", { get: () => (markRead(), 200) });
    Object.defineProperty(barX, "clientWidth", { get: () => (markRead(), 400) });

    const origGCS = globalThis.getComputedStyle;
    Object.defineProperty(globalThis, "getComputedStyle", {
      configurable: true,
      writable: true,
      value: (el: Element) => {
        markRead();
        return origGCS(el);
      },
    });

    const engine = createScrollAreaEngine({
      type: "always",
      scrollHideDelay: 0,
      stickToEnd: false,
    });
    const cleanups = [
      engine.attachRoot(root),
      engine.attachViewport(viewport),
      engine.attachContent(content),
      engine.attachBar("y", barY),
      engine.attachThumb("y", thumbY),
      engine.attachBar("x", barX),
      engine.attachThumb("x", thumbX),
    ];

    layoutDirty = false;
    forcedReflows = 0;
    viewport.scrollTop = 120;
    viewport.scrollLeft = 80;
    viewport.dispatchEvent(new dom.Event("scroll") as unknown as Event);

    expect(forcedReflows).toBe(0);
    expect(thumbY.style.transform).toContain("translateY(");
    expect(thumbX.style.transform).toContain("translateX(");

    for (const cleanup of cleanups) cleanup();
  } finally {
    if (previousGetComputedStyle === undefined)
      delete (globalThis as unknown as Record<string, unknown>).getComputedStyle;
    else
      Object.defineProperty(globalThis, "getComputedStyle", {
        configurable: true,
        writable: true,
        value: previousGetComputedStyle,
      });
    dom.close();
  }
});

test("Tabs ignores documentElement focus-modality attribute changes and reads rect once on scroll", async () => {
  const mounted = mountComponent(
    <Tabs defaultValue="a">
      <TabsList>
        <TabsTab value="a">Tab A</TabsTab>
        <TabsTab value="b">Tab B</TabsTab>
      </TabsList>
      <TabsPanel value="a">Panel A</TabsPanel>
      <TabsPanel value="b">Panel B</TabsPanel>
    </Tabs>,
    createRuntime(),
    { popover: true },
  );

  try {
    // Allow initial mount + initial measure rAF to complete.
    await new Promise((resolve) => setTimeout(resolve, 25));

    let rafSchedules = 0;
    const origRAF = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = ((cb: FrameRequestCallback) => {
      rafSchedules++;
      return origRAF(cb);
    }) as typeof window.requestAnimationFrame;

    document.documentElement.setAttribute("data-meowtail-focus-modality", "keyboard");
    document.documentElement.setAttribute("data-meowtail-focus-modality", "pointer");
    await Promise.resolve();
    await new Promise((resolve) => setTimeout(resolve, 10));

    expect(rafSchedules).toBe(0);

    // Scrolling the tablist should not call target.getBoundingClientRect more than once.
    const list = mounted.host.querySelector<HTMLElement>('[role="tablist"]')!;
    const activeTab = mounted.host.querySelector<HTMLElement>(
      '[role="tab"][aria-selected="true"]',
    )!;
    Object.defineProperties(list, {
      clientWidth: { value: 200, configurable: true },
      clientHeight: { value: 40, configurable: true },
    });
    let tabRectCalls = 0;
    activeTab.getBoundingClientRect = () => {
      tabRectCalls++;
      return { left: 0, right: 80, top: 0, bottom: 40, width: 80, height: 40 } as DOMRect;
    };
    list.getBoundingClientRect = () =>
      ({ left: 0, right: 200, top: 0, bottom: 40, width: 200, height: 40 }) as DOMRect;

    list.dispatchEvent(new window.Event("scroll") as unknown as Event);
    expect(tabRectCalls).toBe(1);
  } finally {
    mounted.unmount();
  }
});

test("selectable Table uses indexed lookups instead of O(N^2) Array.includes/findIndex scans", async () => {
  const rows = signal(
    Array.from({ length: 80 }, (_, index) => ({
      id: `row-${index}`,
      cells: [`Name ${index}`, `${index}`],
    })),
  );
  const selected = signal<readonly string[]>(rows.value.map((r) => r.id));

  let includesCalls = 0;
  let findIndexCalls = 0;
  const origIncludes = Array.prototype.includes;
  const origFindIndex = Array.prototype.findIndex;

  const mounted = mountComponent(
    <Table
      aria-label="Performance test table"
      columns={[
        { id: "name", header: "Name" },
        { id: "value", header: "Value", align: "end" },
      ]}
      rows={rows}
      selectable
      selected={selected}
      onSelectedChange={(next) => {
        selected.value = next;
      }}
    />,
    createRuntime(),
  );

  try {
    await Promise.resolve();
    Array.prototype.includes = function (...args) {
      if (this.length >= 70) includesCalls++;
      return origIncludes.apply(this, args);
    };
    Array.prototype.findIndex = function (...args) {
      if (this.length >= 70) findIndexCalls++;
      return origFindIndex.apply(this, args);
    };

    // Updating selected and rows must stay linear, never O(N^2) scanning the 80-item arrays per row.
    selected.value = rows.value.slice(0, 79).map((r) => r.id);
    rows.value = rows.value.map((r) => ({ ...r }));
    await Promise.resolve();

    expect(includesCalls).toBe(0);
    expect(findIndexCalls).toBe(0);
  } finally {
    Array.prototype.includes = origIncludes;
    Array.prototype.findIndex = origFindIndex;
    mounted.unmount();
  }
});
