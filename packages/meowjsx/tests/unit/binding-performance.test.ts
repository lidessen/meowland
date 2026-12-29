import { expect, test } from "bun:test";
import { Window } from "happy-dom";
import { createRuntime, createThemePlugin, h, type Context } from "../../src/index";
import { createReactiveEffect } from "../../src/reactive";
import { batch, derived, mapSignal, signal } from "../../src/signal";
import { createDomStrategy } from "../../web/strategy";

test.each([8, 128])("one row update stays local among %i mounted rows", async (size) => {
  const window = new Window();
  const document = window.document as unknown as Document;
  const root = document.createElement("main");
  const dom = createDomStrategy();
  const idle = { reads: 0, setups: 0, attrWrites: 0, textWrites: 0, treeWrites: 0 };
  const work = { ...idle };
  function count<Args extends unknown[], Result>(
    key: keyof typeof work,
    operation: (...args: Args) => Result,
  ) {
    return (...args: Args) => {
      work[key]++;
      return operation(...args);
    };
  }
  // Keep node creation local and count writes at the real DOM strategy boundary.
  const renderer = createRuntime().createRenderer({
    ...dom,
    createElement: (tag) => document.createElement(tag),
    createMarker: (kind) => document.createComment(kind),
    createText: (value) => document.createTextNode(value),
    setProperty: count("attrWrites", dom.setProperty),
    setText: count("textWrites", dom.setText!),
    insert: count("treeWrites", dom.insert),
    remove: count("treeWrites", dom.remove),
  });
  const index = Math.floor(size / 2);
  const source = signal(0);
  const rows = Array.from({ length: size }, (_, i) => {
    const input = i === index ? source : signal(0);
    const value = derived(() => {
      work.reads++;
      return String(input.value % 3);
    });
    return h(() => {
      work.setups++;
      return h("span", { "data-value": value }, value);
    }, {});
  });
  const mounted = renderer.render(rows, root);
  let active = true;
  const update = async (first: number, last: number) => {
    Object.assign(work, idle);
    batch(() => {
      source.set(first);
      source.set(last);
    });
    await Promise.resolve();
  };
  try {
    await Promise.resolve();
    expect(work).toMatchObject({ reads: size, setups: size });
    const element = root.children.item(index)!;
    const text = element.lastChild!;
    expect(text.nodeType).toBe(text.TEXT_NODE);
    await update(1, 2);
    expect(work).toEqual({ ...idle, reads: 1, attrWrites: 1, textWrites: 1 });
    expect(root.children.item(index) === element).toBe(true);
    expect(element.lastChild === text).toBe(true);
    expect(element.getAttribute("data-value")).toBe("2");
    expect(text.nodeValue).toBe("2");
    await update(3, 5);
    expect(work).toEqual({ ...idle, reads: 1 });
    active = false;
    mounted.unmount();
    expect(root.childNodes).toHaveLength(0);
    await update(6, 7);
    expect(work).toEqual(idle);
  } finally {
    if (active) mounted.unmount();
    window.close();
  }
});

test("mapSignal deduplicates and preserves versioned caching in downstream deriveds", () => {
  const source = signal(1);
  let mappings = 0;
  let downstreamReads = 0;
  const parity = mapSignal(source, (value) => {
    mappings++;
    return value % 2;
  });
  const label = derived(() => {
    downstreamReads++;
    return parity.value === 0 ? "even" : "odd";
  });

  expect(label.value).toBe("odd");
  expect([mappings, downstreamReads]).toEqual([1, 1]);

  const emitted: string[] = [];
  const stop = label.subscribe((value) => emitted.push(value));
  // Versioned chain reuses cached evaluation on first subscribe without double evaluation.
  expect([mappings, downstreamReads]).toEqual([1, 1]);

  batch(() => source.set(3));
  expect(emitted).toEqual([]);
  expect([mappings, downstreamReads]).toEqual([2, 1]);

  batch(() => source.set(4));
  expect(emitted).toEqual(["even"]);
  expect([mappings, downstreamReads]).toEqual([3, 2]);
  stop();
});

test("createReactiveEffect keeps upstream derived attached and runs once on asymmetric diamonds", () => {
  const source = signal(1);
  let subscribes = 0;
  let unsubscribes = 0;
  const originalSubscribe = source.subscribe;
  source.subscribe = (listener) => {
    subscribes++;
    const off = originalSubscribe(listener);
    return () => {
      unsubscribes++;
      off();
    };
  };

  const doubled = derived(() => source.value * 2);
  const keepLive = doubled.subscribe(() => {});
  const seen: Array<[number, number]> = [];
  const stop = createReactiveEffect(() => {
    seen.push([source.value, doubled.value]);
  });

  expect(seen).toEqual([[1, 2]]);
  expect([subscribes, unsubscribes]).toEqual([2, 0]);

  batch(() => source.set(2));
  batch(() => source.set(3));

  expect(seen).toEqual([
    [1, 2],
    [2, 4],
    [3, 6],
  ]);
  // No detach/re-attach thrashing across re-runs when dependencies are unchanged.
  expect([subscribes, unsubscribes]).toEqual([2, 0]);

  stop();
  keepLive();
  expect(unsubscribes).toBe(2);
});

test("reactive className evaluates once on mount and coalesces signal + derived updates", () => {
  const window = new Window();
  const document = window.document as unknown as Document;
  const root = document.createElement("main");
  const dom = createDomStrategy();
  let classWrites = 0;
  const renderer = createRuntime().createRenderer({
    ...dom,
    createElement: (tag) => document.createElement(tag),
    createMarker: (kind) => document.createComment(kind),
    createText: (value) => document.createTextNode(value),
    setProperty(node, name, value) {
      if (name === "class" || name === "className") classWrites++;
      return dom.setProperty(node, name, value);
    },
  });

  const a = signal("a1");
  let derivedReads = 0;
  const b = derived(() => {
    derivedReads++;
    return `${a.value}-b`;
  });
  const mounted = renderer.render(h("div", { className: ["base", a, b] }), root);
  try {
    expect(classWrites).toBe(1);
    expect(derivedReads).toBe(1);
    const el = root.firstElementChild!;
    expect(el.getAttribute("class")).toBe("base a1 a1-b");

    classWrites = 0;
    derivedReads = 0;
    batch(() => {
      a.set("a2");
    });
    expect(classWrites).toBe(1);
    expect(derivedReads).toBe(1);
    expect(el.getAttribute("class")).toBe("base a2 a2-b");
  } finally {
    mounted.unmount();
    window.close();
  }
});

test("reactive style objects and merged theme styles update keys in place without cssText reset", () => {
  const window = new Window();
  const document = window.document as unknown as Document;
  const previousHTMLElement = globalThis.HTMLElement;
  Object.defineProperty(globalThis, "HTMLElement", {
    configurable: true,
    writable: true,
    value: window.HTMLElement,
  });

  const root = document.createElement("main");
  const dom = createDomStrategy();
  const themeBg = signal("white");
  const userColor = signal<string | undefined>("blue");
  const userGap = signal<string | undefined>("8px");

  function Card(props: Record<string, unknown>, context: Context<typeof Card>) {
    return h("div", { ...props, ref: context.parts.root });
  }
  Card.meta = { name: "perf-card", parts: ["root"] } as const;

  const runtime = createRuntime({
    plugins: [
      createThemePlugin({
        name: "perf-theme",
        resolve: () => ({
          style: derived(() => ({ backgroundColor: themeBg.value, padding: "4px" })),
        }),
      }),
    ],
  });
  const renderer = runtime.createRenderer({
    ...dom,
    createElement: (tag) => document.createElement(tag),
    createMarker: (kind) => document.createComment(kind),
    createText: (value) => document.createTextNode(value),
  });

  const userStyle = derived(() => ({
    color: userColor.value,
    gap: userGap.value,
  }));
  const mounted = renderer.render(h(Card, { style: userStyle }), root);
  try {
    const el = root.firstElementChild as unknown as HTMLElement;
    let cssTextResets = 0;
    const setProps: string[] = [];
    const removedProps: string[] = [];
    const origSetProperty = el.style.setProperty.bind(el.style);
    const origRemoveProperty = el.style.removeProperty.bind(el.style);
    const cssTextDescriptor = Object.getOwnPropertyDescriptor(
      Object.getPrototypeOf(el.style),
      "cssText",
    )!;
    Object.defineProperty(el.style, "cssText", {
      configurable: true,
      get: () => cssTextDescriptor.get!.call(el.style),
      set: (value: string) => {
        cssTextResets++;
        cssTextDescriptor.set!.call(el.style, value);
      },
    });
    el.style.setProperty = (prop: string, val: string) => {
      setProps.push(prop);
      return origSetProperty(prop, val);
    };
    el.style.removeProperty = (prop: string) => {
      removedProps.push(prop);
      return origRemoveProperty(prop);
    };

    batch(() => {
      themeBg.set("ivory");
      userColor.set("navy");
      userGap.set(undefined);
    });

    expect(cssTextResets).toBe(0);
    expect(setProps).toEqual(["color", "background-color"]);
    expect(removedProps).toEqual(["gap"]);
    expect(el.style.getPropertyValue("padding")).toBe("4px");
    expect(el.style.getPropertyValue("background-color")).toBe("ivory");
    expect(el.style.getPropertyValue("color")).toBe("navy");
    expect(el.style.getPropertyValue("gap")).toBe("");
  } finally {
    mounted.unmount();
    if (previousHTMLElement === undefined)
      delete (globalThis as unknown as Record<string, unknown>).HTMLElement;
    else
      Object.defineProperty(globalThis, "HTMLElement", {
        configurable: true,
        writable: true,
        value: previousHTMLElement,
      });
    window.close();
  }
});

test("reactive addEventListener bindings swap handlers in place without re-attaching", () => {
  const window = new Window();
  const document = window.document as unknown as Document;
  const root = document.createElement("main");
  const dom = createDomStrategy();
  const renderer = createRuntime().createRenderer({
    ...dom,
    createElement: (tag) => document.createElement(tag),
    createMarker: (kind) => document.createComment(kind),
    createText: (value) => document.createTextNode(value),
  });

  const calls: string[] = [];
  const handler = signal(() => calls.push("first"));
  const mounted = renderer.render(h("span", { "on:customping": handler }), root);
  try {
    const el = root.firstElementChild as unknown as HTMLElement;
    let adds = 0;
    let removes = 0;
    const origAdd = el.addEventListener.bind(el);
    const origRemove = el.removeEventListener.bind(el);
    el.addEventListener = (...args: Parameters<HTMLElement["addEventListener"]>) => {
      adds++;
      return origAdd(...args);
    };
    el.removeEventListener = (...args: Parameters<HTMLElement["removeEventListener"]>) => {
      removes++;
      return origRemove(...args);
    };

    el.dispatchEvent(new window.Event("customping") as unknown as Event);
    batch(() => handler.set(() => calls.push("second")));
    el.dispatchEvent(new window.Event("customping") as unknown as Event);

    expect(calls).toEqual(["first", "second"]);
    expect([adds, removes]).toEqual([0, 0]);
  } finally {
    mounted.unmount();
    window.close();
  }
});

test.each([10, 100])(
  "unmounting a %i-row subtree removes only the root host node while running all descendant cleanups",
  (size) => {
    const window = new Window();
    const document = window.document as unknown as Document;
    const root = document.createElement("main");
    const dom = createDomStrategy();
    let removes = 0;
    const renderer = createRuntime().createRenderer({
      ...dom,
      createElement: (tag) => document.createElement(tag),
      createMarker: (kind) => document.createComment(kind),
      createText: (value) => document.createTextNode(value),
      remove(node) {
        removes++;
        dom.remove(node);
      },
    });

    let refCleanups = 0;
    let componentCleanups = 0;
    const itemSignal = signal("live");
    const Row = (_props: Record<string, never>, context: Context<typeof Row>) => {
      context.onCleanup(() => {
        componentCleanups++;
      });
      return h(
        "div",
        {
          ref: () => () => {
            refCleanups++;
          },
        },
        h("span", { title: itemSignal }, itemSignal),
      );
    };

    const mounted = renderer.render(
      h(
        "section",
        {},
        Array.from({ length: size }, () => h(Row, {})),
      ),
      root,
    );
    try {
      removes = 0;
      mounted.unmount();
      expect(removes).toBe(1);
      expect(refCleanups).toBe(size);
      expect(componentCleanups).toBe(size);
      expect(root.childNodes).toHaveLength(0);
    } finally {
      window.close();
    }
  },
);

test("duplicate signal emissions short-circuit on host props and signal child regions", () => {
  const window = new Window();
  const document = window.document as unknown as Document;
  const root = document.createElement("main");
  const dom = createDomStrategy();
  let propWrites = 0;
  let creates = 0;
  let removes = 0;
  const renderer = createRuntime().createRenderer({
    ...dom,
    createElement(tag) {
      creates++;
      return document.createElement(tag);
    },
    createMarker: (kind) => document.createComment(kind),
    createText: (value) => document.createTextNode(value),
    setProperty(node, name, value) {
      propWrites++;
      return dom.setProperty(node, name, value);
    },
    remove(node) {
      removes++;
      dom.remove(node);
    },
  });

  const propListeners = new Set<(v: string) => void>();
  const externalProp = {
    value: "same",
    subscribe(fn: (v: string) => void) {
      propListeners.add(fn);
      return () => propListeners.delete(fn);
    },
  };
  const childNode = h("p", {}, "same");
  const childListeners = new Set<(v: unknown) => void>();
  const externalChild = {
    value: childNode as unknown,
    subscribe(fn: (v: unknown) => void) {
      childListeners.add(fn);
      return () => childListeners.delete(fn);
    },
  };

  const mounted = renderer.render(h("div", { title: externalProp }, externalChild), root);
  try {
    propWrites = 0;
    creates = 0;
    removes = 0;

    for (const fn of propListeners) fn("same");
    for (const fn of childListeners) fn(childNode);

    expect([propWrites, creates, removes]).toEqual([0, 0, 0]);
  } finally {
    mounted.unmount();
    window.close();
  }
});
