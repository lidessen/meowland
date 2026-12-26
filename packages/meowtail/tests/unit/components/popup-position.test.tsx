import { expect, test } from "bun:test";
import { Window } from "happy-dom";
import { createPopupPosition, revealPopupItem } from "../../../src/internal/popup-position";

function rect(x: number, y: number, width: number, height: number): DOMRect {
  return {
    x,
    y,
    left: x,
    top: y,
    right: x + width,
    bottom: y + height,
    width,
    height,
    toJSON: () => ({}),
  } as DOMRect;
}

function setupPopup(options?: {
  viewportHeight?: number;
  viewportWidth?: number;
  anchorRect?: DOMRect;
  rowCount?: number;
  rowHeight?: number;
  pad?: number;
  border?: number;
}) {
  const before = Object.getOwnPropertyDescriptors(globalThis);
  const dom = new Window({
    width: options?.viewportWidth ?? 800,
    height: options?.viewportHeight ?? 400,
  });
  const doc = dom.document;
  const win = dom.window;
  for (const name of [
    "window",
    "document",
    "HTMLElement",
    "HTMLInputElement",
    "Element",
    "Node",
    "MutationObserver",
    "DOMRect",
    "getComputedStyle",
  ] as const) {
    const value = name === "getComputedStyle" ? win.getComputedStyle.bind(win) : win[name];
    Object.defineProperty(globalThis, name, {
      value,
      configurable: true,
      writable: true,
    });
  }
  let viewportHeight = options?.viewportHeight ?? 400;
  let viewportWidth = options?.viewportWidth ?? 800;
  let anchorRect = options?.anchorRect ?? rect(20, 100, 180, 36);
  const rowCount = options?.rowCount ?? 30;
  const rowHeight = options?.rowHeight ?? 32;
  const pad = options?.pad ?? 6;
  const border = options?.border ?? 1;

  Object.defineProperty(win, "innerHeight", {
    configurable: true,
    get: () => viewportHeight,
  });
  Object.defineProperty(win, "innerWidth", {
    configurable: true,
    get: () => viewportWidth,
  });
  Object.defineProperty(doc.documentElement, "clientHeight", {
    configurable: true,
    get: () => viewportHeight,
  });
  Object.defineProperty(doc.documentElement, "clientWidth", {
    configurable: true,
    get: () => viewportWidth,
  });

  const open = true;
  const opened = new WeakSet<Element>();
  const originalMatches = win.HTMLElement.prototype.matches;
  win.HTMLElement.prototype.matches = function matches(this: Element, selector: string) {
    return selector === ":popover-open" ? opened.has(this) : originalMatches.call(this, selector);
  };

  const anchor = doc.createElement("input");
  anchor.id = "anchor";
  anchor.getBoundingClientRect = () => anchorRect as never;
  Object.defineProperties(anchor, {
    offsetWidth: { configurable: true, get: () => anchorRect.width },
    offsetHeight: { configurable: true, get: () => anchorRect.height },
  });

  const panel = doc.createElement("div");
  panel.id = "panel";
  panel.style.paddingTop = `${pad}px`;
  panel.style.paddingBottom = `${pad}px`;
  panel.style.borderTopWidth = `${border}px`;
  panel.style.borderBottomWidth = `${border}px`;
  panel.style.borderTopStyle = "solid";
  panel.style.borderBottomStyle = "solid";
  opened.add(panel as unknown as Element);

  let naturalContentHeight = rowCount * rowHeight + pad * 2;
  let scrollTop = 0;
  const maxHeightWrites: string[] = [];
  let inlineMaxHeight = "";
  const rawStyle = panel.style;
  const renderedHeight = () => {
    const clamped = inlineMaxHeight ? parseFloat(inlineMaxHeight) : Infinity;
    return Math.min(naturalContentHeight + border * 2, clamped);
  };
  const renderedClientHeight = () => Math.max(0, renderedHeight() - border * 2);
  const clampScroll = () => {
    const max = Math.max(0, naturalContentHeight - renderedClientHeight());
    if (scrollTop > max) scrollTop = max;
    if (scrollTop < 0) scrollTop = 0;
  };
  // Mirror browser behavior: clearing maxHeight immediately unclamps height and clamps scrollTop to 0.
  const styleProxy = new Proxy(rawStyle, {
    get(target, prop, receiver) {
      if (prop === "maxHeight") return inlineMaxHeight;
      const value = Reflect.get(target, prop, receiver);
      return typeof value === "function" ? value.bind(target) : value;
    },
    set(target, prop, value) {
      if (prop === "maxHeight") {
        const next = String(value ?? "");
        maxHeightWrites.push(next);
        inlineMaxHeight = next;
        clampScroll();
        return Reflect.set(target, prop, next);
      }
      return Reflect.set(target, prop, value);
    },
  });
  Object.defineProperty(panel, "style", {
    configurable: true,
    get: () => styleProxy,
  });

  Object.defineProperties(panel, {
    scrollTop: {
      configurable: true,
      get: () => scrollTop,
      set: (value: number) => {
        scrollTop = value;
        clampScroll();
      },
    },
    scrollHeight: { configurable: true, get: () => naturalContentHeight },
    clientHeight: { configurable: true, get: () => renderedClientHeight() },
    offsetHeight: { configurable: true, get: () => renderedHeight() },
    offsetWidth: { configurable: true, get: () => 200 },
  });

  const panelTop = () => {
    const top = parseFloat(panel.style.top);
    return Number.isFinite(top) ? top : 0;
  };
  panel.getBoundingClientRect = () => rect(20, panelTop(), 200, renderedHeight()) as never;

  const items: HTMLElement[] = [];
  for (let i = 0; i < rowCount; i++) {
    const item = doc.createElement("div");
    item.id = `opt-${i}`;
    item.tabIndex = -1;
    item.textContent = `Option ${i}`;
    item.getBoundingClientRect = () =>
      rect(20, panelTop() + border + pad + i * rowHeight - scrollTop, 200, rowHeight) as never;
    panel.append(item);
    items.push(item as unknown as HTMLElement);
  }

  doc.body.append(anchor, panel);

  const pos = createPopupPosition(
    panel as unknown as HTMLElement,
    {
      getOpen: () => open,
      requestClose: () => true,
      anchor: () => anchor as unknown as HTMLElement,
      side: "bottom",
      align: "start",
      sideOffset: 6,
      collisionPadding: 8,
    },
    () => true,
  );

  const flush = async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
    for (let i = 0; i < 6; i++) await Promise.resolve();
  };

  return {
    doc,
    win,
    anchor: anchor as unknown as HTMLElement,
    panel: panel as unknown as HTMLElement,
    items: items as unknown as HTMLElement[],
    pos,
    maxHeightWrites,
    flush,
    setViewportHeight: (next: number) => {
      viewportHeight = next;
    },
    setAnchorRect: (next: DOMRect) => {
      anchorRect = next;
    },
    setContentHeight: (next: number) => {
      naturalContentHeight = next;
      clampScroll();
    },
    dispose: () => {
      pos.dispose();
      dom.close();
      for (const name of Reflect.ownKeys(globalThis))
        if (!Object.hasOwn(before, name)) Reflect.deleteProperty(globalThis, name);
      for (const name of Reflect.ownKeys(before))
        Object.defineProperty(globalThis, name, before[name as keyof typeof before]!);
    },
  };
}

test("position() preserves maxHeight and scrollTop across repeated repositions and mutations", async () => {
  const ctx = setupPopup({ viewportHeight: 360, anchorRect: rect(20, 100, 180, 36) });
  try {
    ctx.pos.reanchor();
    ctx.pos.position();
    await ctx.flush();
    const initialMaxHeight = ctx.panel.style.maxHeight;
    expect(initialMaxHeight).toBe("210px");

    ctx.panel.scrollTop = 320;
    expect(ctx.panel.scrollTop).toBe(320);
    ctx.maxHeightWrites.length = 0;

    // Direct reposition (autoUpdate / visualViewport) must not clear maxHeight.
    ctx.pos.position();
    await ctx.flush();
    expect(ctx.maxHeightWrites).toEqual([]);
    expect(ctx.panel.style.maxHeight).toBe(initialMaxHeight);
    expect(ctx.panel.scrollTop).toBe(320);

    // Content text mutation triggering MutationObserver must keep scrollTop intact.
    ctx.items[0]!.textContent = "Updated option 0";
    await new Promise((resolve) => setTimeout(resolve, 0));
    await ctx.flush();
    expect(ctx.maxHeightWrites).toEqual([]);
    expect(ctx.panel.scrollTop).toBe(320);
  } finally {
    ctx.dispose();
  }
});

test("position() preserves wheel scrollTop when active real or virtual focus is scrolled out of view", async () => {
  const ctx = setupPopup({ viewportHeight: 360, anchorRect: rect(20, 100, 180, 36) });
  try {
    ctx.pos.reanchor();
    ctx.pos.position();
    await ctx.flush();

    // Virtual focus on the last item (Combobox pattern), then user wheel-scrolls up to top.
    ctx.anchor.focus();
    ctx.anchor.setAttribute("aria-activedescendant", "opt-29");
    ctx.panel.scrollTop = 0;
    ctx.pos.position();
    await ctx.flush();
    expect(ctx.panel.scrollTop).toBe(0);

    // Shrinking availableHeight while the active item is already off-screen must not yank scrollTop.
    ctx.setViewportHeight(320);
    ctx.pos.position();
    await ctx.flush();
    expect(ctx.panel.style.maxHeight).toBe("170px");
    expect(ctx.panel.scrollTop).toBe(0);

    // Real focus on an off-screen item (Select/Menu pattern) must also preserve wheel scrollTop.
    ctx.anchor.removeAttribute("aria-activedescendant");
    ctx.items[29]!.focus();
    ctx.panel.scrollTop = 128;
    ctx.pos.position();
    await ctx.flush();
    expect(ctx.panel.scrollTop).toBe(128);

    ctx.setViewportHeight(290);
    ctx.pos.position();
    await ctx.flush();
    expect(ctx.panel.scrollTop).toBe(128);
  } finally {
    ctx.dispose();
  }
});

test("position() keeps a visible virtual-focused or real-focused item visible when viewport shrinks", async () => {
  const ctx = setupPopup({ viewportHeight: 360, anchorRect: rect(20, 100, 180, 36) });
  try {
    ctx.pos.reanchor();
    ctx.pos.position();
    await ctx.flush();

    // Scroll virtual-focused last option into view.
    ctx.anchor.focus();
    ctx.anchor.setAttribute("aria-activedescendant", "opt-29");
    revealPopupItem(ctx.items[29]!, ctx.panel);
    await ctx.flush();
    const bottomBefore = ctx.items[29]!.getBoundingClientRect().bottom;
    const panelBottomBefore = ctx.panel.getBoundingClientRect().bottom - 7;
    expect(bottomBefore).toBeLessThanOrEqual(panelBottomBefore + 1);

    // Shrink viewport so maxHeight drops by 50px; virtual-focused item must stay visible.
    ctx.setViewportHeight(310);
    ctx.pos.position();
    await ctx.flush();
    expect(ctx.panel.style.maxHeight).toBe("160px");
    expect(ctx.items[29]!.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      ctx.panel.getBoundingClientRect().bottom - 7 + 1,
    );

    // Same for real focus inside the popup.
    ctx.anchor.removeAttribute("aria-activedescendant");
    ctx.items[29]!.focus();
    ctx.setViewportHeight(280);
    ctx.pos.position();
    await ctx.flush();
    expect(ctx.panel.style.maxHeight).toBe("130px");
    expect(ctx.items[29]!.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      ctx.panel.getBoundingClientRect().bottom - 7 + 1,
    );
  } finally {
    ctx.dispose();
  }
});

test("position() flips using unclamped scrollHeight without clearing maxHeight", async () => {
  // Start in a small viewport so maxHeight is clamped small on bottom-start.
  const ctx = setupPopup({
    viewportHeight: 260,
    anchorRect: rect(20, 100, 180, 36),
    rowCount: 12,
    rowHeight: 32,
  });
  try {
    ctx.pos.reanchor();
    ctx.pos.position();
    await ctx.flush();
    expect(ctx.panel.dataset.side).toBe("bottom");
    expect(ctx.panel.style.maxHeight).toBe("110px");

    ctx.panel.scrollTop = 100;
    ctx.maxHeightWrites.length = 0;

    // Expand viewport with anchor lower down: bottom has 150px, top has 386px, natural is ~396px.
    // Even though current maxHeight is only 110px (which would fit in 150px), flip must see natural
    // height and move to top-start without ever clearing maxHeight to "".
    ctx.setViewportHeight(600);
    ctx.setAnchorRect(rect(20, 400, 180, 36));
    ctx.pos.position();
    await ctx.flush();

    expect(ctx.maxHeightWrites).not.toContain("");
    expect(ctx.panel.dataset.side).toBe("top");
    expect(ctx.panel.style.maxHeight).toBe("386px");
  } finally {
    ctx.dispose();
  }
});

test("revealPopupItem() scrolls only the popup scroller and respects padding without scrollIntoView", () => {
  const ctx = setupPopup({ viewportHeight: 360, anchorRect: rect(20, 100, 180, 36) });
  try {
    ctx.panel.style.maxHeight = "160px";
    let scrollIntoViewCalls = 0;
    ctx.items[20]!.scrollIntoView = () => {
      scrollIntoViewCalls++;
    };

    revealPopupItem(ctx.items[20]!, ctx.panel);
    expect(scrollIntoViewCalls).toBe(0);
    expect(ctx.panel.scrollTop).toBeGreaterThan(0);
    const edgeBottom = ctx.panel.getBoundingClientRect().bottom - 7;
    expect(ctx.items[20]!.getBoundingClientRect().bottom).toBeLessThanOrEqual(edgeBottom);
  } finally {
    ctx.dispose();
  }
});

test("revealPopupItem() prefers an inner scrollable container within the popup boundary", () => {
  const ctx = setupPopup({ viewportHeight: 360, anchorRect: rect(20, 100, 180, 36) });
  try {
    const inner = ctx.doc.createElement("div");
    inner.style.overflowY = "auto";
    let innerScrollTop = 0;
    Object.defineProperties(inner, {
      scrollTop: {
        configurable: true,
        get: () => innerScrollTop,
        set: (value: number) => {
          innerScrollTop = Math.max(0, Math.min(400, value));
        },
      },
      scrollHeight: { configurable: true, get: () => 560 },
      clientHeight: { configurable: true, get: () => 160 },
      offsetHeight: { configurable: true, get: () => 160 },
    });
    inner.getBoundingClientRect = () => rect(20, 100, 200, 160) as never;
    const option = ctx.doc.createElement("div");
    option.getBoundingClientRect = () => rect(20, 300 - innerScrollTop, 200, 32) as never;
    inner.append(option);
    ctx.panel.append(inner as unknown as Node);

    ctx.panel.style.maxHeight = "160px";
    ctx.panel.scrollTop = 48;
    revealPopupItem(option as unknown as HTMLElement, ctx.panel);
    expect(innerScrollTop).toBe(72);
    expect(ctx.panel.scrollTop).toBe(48);
  } finally {
    ctx.dispose();
  }
});

test("position() flips back when clamped content grows or shrinks near the bottom edge", async () => {
  const ctx = setupPopup({
    viewportHeight: 600,
    anchorRect: rect(20, 400, 180, 36),
    rowCount: 3,
    rowHeight: 32,
  });
  try {
    // 3 rows (~110px) fits in the 150px below anchor -> bottom-start.
    ctx.pos.reanchor();
    ctx.pos.position();
    await ctx.flush();
    expect(ctx.panel.dataset.side).toBe("bottom");
    expect(ctx.panel.style.maxHeight).toBe("150px");

    ctx.maxHeightWrites.length = 0;
    // Grow content to 12 rows (~396px): flip must detect overflow via scrollHeight and flip to top.
    ctx.setContentHeight(12 * 32 + 12);
    ctx.pos.position();
    await ctx.flush();
    expect(ctx.maxHeightWrites).not.toContain("");
    expect(ctx.panel.dataset.side).toBe("top");
    expect(ctx.panel.style.maxHeight).toBe("386px");

    // Shrink content back to 3 rows (~110px): fits below again -> flips back to bottom.
    ctx.setContentHeight(3 * 32 + 12);
    ctx.pos.position();
    await ctx.flush();
    expect(ctx.panel.dataset.side).toBe("bottom");
    expect(ctx.panel.style.maxHeight).toBe("150px");
  } finally {
    ctx.dispose();
  }
});
