import { expect, test } from "bun:test";
import {
  createRuntime,
  createThemePlugin,
  createPartDescriptor,
  composePartRef,
  defaultRuntime,
  h,
  raw,
  signal,
  type ClassValue,
  type Component,
  type RuntimePlugin,
  type WritableSignal,
  type Context,
} from "../../src/index";
import {
  createWebRenderer,
  defaultWebRenderer,
  deferStaticAttribute,
  getElementPart,
  render,
  renderToHtml,
  renderToHtmlWithRuntime,
} from "../../web/index";
import { createJSXRuntime } from "../../src/jsx-runtime";

test("replacement covers prebuilt, repeated, Signal and Promise children with its own lifecycle", async () => {
  await withTestDOM(async () => {
    let originals = 0;
    let mounts = 0;
    let cleanups = 0;
    const Original: Component = () => {
      originals++;
      return "original";
    };
    type ReplacementProps = Record<string, never>;
    function Replacement(
      _props: ReplacementProps,
      context: Context<typeof Replacement, ReplacementProps>,
    ) {
      mounts++;
      context.onCleanup(() => {
        cleanups++;
      });
      return h("aside", { ref: context.parts.root }, "placeholder");
    }
    Replacement.meta = { name: "replacement", parts: ["root"] } as const;
    const prebuilt = h(Original, {});
    const changing = signal(prebuilt);
    const runtime = createRuntime({
      plugins: [
        {
          render({ vnode }, next) {
            if (vnode.componentPart?.component === "replacement") {
              return next({ ...vnode, props: { ...vnode.props, "data-theme": "replacement" } });
            }
            return next(vnode);
          },
        },
      ],
    });
    const remove = runtime.replaceComponent(Original, Replacement);
    const web = createWebRenderer(runtime);
    const html = web.renderToHtml(prebuilt);
    expect(html).toContain("placeholder");
    expect(mounts).toBe(1);
    expect(cleanups).toBe(1);
    expect(html).toContain('data-theme="replacement"');
    const root = new TestElement("main");
    const mounted = web.render(
      [prebuilt, prebuilt, changing, Promise.resolve(prebuilt)],
      root as unknown as Element,
    );
    await new Promise<void>((resolve) => queueMicrotask(resolve));
    expect(originals).toBe(0);
    expect(mounts).toBe(5);
    expect((root.childNodes[0] as TestElement).tagName).toBe("aside");
    expect((root.childNodes[0] as TestElement).getAttribute("data-theme")).toBe("replacement");
    remove();
    changing.value = h(Original, {});
    await new Promise<void>((resolve) => queueMicrotask(resolve));
    expect(originals).toBe(1);
    expect(cleanups).toBe(2);
    mounted.unmount();
    expect(cleanups).toBe(5);
    expect(root.childNodes).toHaveLength(0);
  });
});

test("Web onError receives asynchronous rejection and component mount errors", async () => {
  await withTestDOM(async () => {
    const errors: unknown[] = [];
    const runtime = createRuntime();
    const web = createWebRenderer(runtime, {
      onError(error, phase) {
        expect(phase).toBe("async");
        errors.push(error);
      },
    });
    const rejection = new Error("rejected child");
    const failure = new Error("failed resolved component");
    const Broken: Component = () => {
      throw failure;
    };
    const mounted = web.render(
      [Promise.reject(rejection), Promise.resolve(h(Broken, {}))],
      new TestElement("main") as unknown as Element,
    );
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    expect(errors).toContain(rejection);
    expect(errors).toContain(failure);
    mounted.unmount();
  });
});

test("events without handler properties support signal replacement and unmount cleanup", async () => {
  await withTestDOM(async () => {
    const events: string[] = [];
    const handler = signal(() => {
      events.push("initial");
    });
    const host = new TestElement("main");
    const mounted = createWebRenderer(createRuntime()).render(
      h("span", { onFocusIn: handler }),
      host as unknown as Element,
    );
    const element = host.childNodes.find((node) => node instanceof TestElement)! as TestElement;
    element.dispatchEvent(new Event("focusin"));
    handler.value = () => {
      events.push("updated");
    };
    await new Promise<void>((resolve) => queueMicrotask(resolve));
    element.dispatchEvent(new Event("focusin"));
    mounted.unmount();
    element.dispatchEvent(new Event("focusin"));
    expect(events).toEqual(["initial", "updated"]);
  });
});

test("signal text updates preserve the DOM text node", async () => {
  await withTestDOM(async () => {
    const value = signal<string | number>("hello");
    const root = new TestElement("main");
    const mounted = createWebRenderer(createRuntime()).render(value, root as unknown as Element);
    const text = root.childNodes[1] as TestText;
    value.value = 42;
    await Promise.resolve();
    expect(root.childNodes[1]).toBe(text);
    expect(text.data).toBe("42");
    value.value = "world";
    await Promise.resolve();
    expect(root.childNodes[1]).toBe(text);
    expect(text.data).toBe("world");
    mounted.unmount();
  });
});

test("signal style updates leave sibling properties and cssText intact", async () => {
  await withTestDOM(async () => {
    const color = signal<string | undefined>("blue");
    const root = new TestElement("main");
    const mounted = createWebRenderer(createRuntime()).render(
      h("div", { style: { color, backgroundColor: "red" } }),
      root as unknown as Element,
    );
    const style = (root.childNodes[0] as TestElement).style;
    const resets = style.resets;
    color.value = "green";
    await Promise.resolve();
    expect(style.getPropertyValue("color")).toBe("green");
    expect(style.getPropertyValue("background-color")).toBe("red");
    expect(style.resets).toBe(resets);
    color.value = undefined;
    await Promise.resolve();
    expect(style.getPropertyValue("color")).toBe("");
    expect(style.getPropertyValue("background-color")).toBe("red");
    expect(style.resets).toBe(resets);
    mounted.unmount();
  });
});

class TestNode extends EventTarget {
  parentNode: TestNode | null = null;
  readonly childNodes: TestNode[] = [];

  insertBefore(node: TestNode, before: TestNode | null): TestNode {
    node.remove();
    const index = before === null ? -1 : this.childNodes.indexOf(before);
    if (index < 0) this.childNodes.push(node);
    else this.childNodes.splice(index, 0, node);
    node.parentNode = this;
    return node;
  }

  remove(): void {
    if (!this.parentNode) return;
    const index = this.parentNode.childNodes.indexOf(this);
    if (index >= 0) this.parentNode.childNodes.splice(index, 1);
    this.parentNode = null;
  }
}

class TestStyle {
  private text = "";
  resets = 0;
  get cssText(): string {
    return this.text;
  }
  set cssText(value: string) {
    this.text = value;
    this.resets++;
    this.properties.clear();
  }
  private readonly properties = new Map<string, string>();

  setProperty(name: string, value: string): void {
    this.properties.set(name, value);
  }

  removeProperty(name: string): void {
    this.properties.delete(name);
  }
  getPropertyValue(name: string): string {
    return this.properties.get(name) ?? "";
  }
}

class TestElement extends TestNode {
  readonly attributes = new Map<string, string>();
  readonly style = new TestStyle();
  innerHTML = "";

  constructor(
    readonly tagName: string,
    readonly namespaceURI = "http://www.w3.org/1999/xhtml",
  ) {
    super();
  }

  get localName(): string {
    return this.tagName.toLowerCase();
  }

  setAttribute(name: string, value: string): void {
    this.attributes.set(name, value);
  }

  removeAttribute(name: string): void {
    this.attributes.delete(name);
  }

  getAttribute(name: string): string | null {
    return this.attributes.get(name) ?? null;
  }

  hasAttribute(name: string): boolean {
    return this.attributes.has(name);
  }

  toggleAttribute(name: string, force?: boolean): boolean {
    const next = force ?? !this.attributes.has(name);
    if (next) this.setAttribute(name, "");
    else this.removeAttribute(name);
    return next;
  }
}

class TestText extends TestNode {
  constructor(public data: string) {
    super();
  }
}

class TestComment extends TestNode {
  constructor(readonly data: string) {
    super();
  }
}

/**
 * A writable global definition. Another test file in the suite may have left a
 * non-writable `document` behind, so the harness defines the property instead of
 * assigning to it.
 */
function defineGlobal(name: string, value: unknown): void {
  Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
}

async function withTestDOM<T>(run: () => T | Promise<T>): Promise<T> {
  const globals = globalThis as unknown as Record<string, unknown>;
  const previousDocument = globals.document;
  const previousHTMLElement = globals.HTMLElement;
  defineGlobal("document", {
    createElement: (tagName: string) => new TestElement(tagName),
    createElementNS: (namespace: string, tagName: string) => new TestElement(tagName, namespace),
    createTextNode: (data: string) => new TestText(data),
    createComment: (data: string) => new TestComment(data),
  });
  defineGlobal("HTMLElement", TestElement);

  try {
    return await run();
  } finally {
    if (previousDocument === undefined) delete globals.document;
    else defineGlobal("document", previousDocument);
    if (previousHTMLElement === undefined) delete globals.HTMLElement;
    else defineGlobal("HTMLElement", previousHTMLElement);
  }
}

test("nested class lists agree in static HTML and Web and retain theme classes", async () => {
  await withTestDOM(async () => {
    type CardProps = { className: ClassValue };
    function Card(props: CardProps, context: Context<typeof Card, CardProps>) {
      return h("section", { ...props, ref: context.parts.root });
    }
    Card.meta = { name: "class-card", parts: ["root"] } as const;
    const themeClass = signal<ClassValue>(["themed", [false, "surface"]]);
    const runtime = createRuntime({
      plugins: [createThemePlugin({ name: "classes", resolve: () => ({ className: themeClass }) })],
    });
    const classes = ["host", [null, false, undefined, "", { toString: () => "custom" }]] as const;
    const vnode = runtime.h(Card, { className: classes });
    const web = createWebRenderer(runtime);
    expect(web.renderToHtml(vnode)).toBe(
      '<section class="host custom themed surface" data-slot="class-card"></section>',
    );
    expect(web.renderToHtml(runtime.h("svg", { class: ["vector", ["icon"]] }))).toBe(
      '<svg class="vector icon"></svg>',
    );
    expect(web.renderToHtml(runtime.h("div", { className: [false, null, []] }))).toBe(
      "<div></div>",
    );
    const host = new TestElement("main");
    const mounted = web.render(vnode, host as unknown as Element);
    const element = host.childNodes[0] as TestElement;
    expect(element.getAttribute("class")).toBe("host custom themed surface");
    themeClass.value = ["updated"];
    await Promise.resolve();
    expect(element.getAttribute("class")).toBe("host custom updated");
    mounted.unmount();
  });
});

test("class lists rebind nested structural Signals even when the class text is unchanged", () => {
  const source = (initial: ClassValue) => {
    let value = initial;
    const listeners = new Set<(value: ClassValue) => void>();
    return {
      get value() {
        return value;
      },
      subscribe(listener: (value: ClassValue) => void) {
        listeners.add(listener);
        return () => {
          listeners.delete(listener);
        };
      },
      set(next: ClassValue) {
        value = next;
        for (const listener of listeners) listener(value);
      },
      get subscribers() {
        return listeners.size;
      },
    };
  };
  return withTestDOM(() => {
    const first = source("same");
    const second = source("same");
    const outer = source([first, first]);
    const runtime = createRuntime();
    const web = createWebRenderer(runtime);
    const vnode = runtime.h("div", { className: ["base", outer] });
    expect(web.renderToHtml(vnode)).toBe('<div class="base same same"></div>');
    expect(outer.subscribers).toBe(0);
    const host = new TestElement("main");
    const mounted = web.render(vnode, host as unknown as Element);
    const element = host.childNodes[0] as TestElement;
    expect(first.subscribers).toBe(1);
    outer.set([second, second]);
    expect(element.getAttribute("class")).toBe("base same same");
    expect(first.subscribers).toBe(0);
    expect(second.subscribers).toBe(1);
    second.set("changed");
    expect(element.getAttribute("class")).toBe("base changed changed");
    outer.set([false, null, undefined]);
    expect(element.getAttribute("class")).toBe("base");
    expect(second.subscribers).toBe(0);
    outer.set([second]);
    mounted.unmount();
    expect(outer.subscribers).toBe(0);
    expect(second.subscribers).toBe(0);
    second.set("detached");
    expect(element.getAttribute("class")).toBe("base changed");
  });
});

test("class-list subscription failures release acquired sources", () =>
  withTestDOM(() => {
    let subscribers = 0;
    const first = {
      value: "first",
      subscribe() {
        subscribers++;
        return () => {
          subscribers--;
        };
      },
    };
    const failure = new Error("class subscription failed");
    const broken = {
      value: "broken",
      subscribe() {
        throw failure;
      },
    };
    const host = new TestElement("main");
    expect(() =>
      createWebRenderer(createRuntime()).render(
        h("div", { className: [first, broken] }),
        host as unknown as Element,
      ),
    ).toThrow(failure);
    expect(subscribers).toBe(0);
    expect(host.childNodes).toHaveLength(0);
    const cyclic: ClassValue[] = [];
    cyclic.push(cyclic);
    expect(() => renderToHtml(h("div", { className: cyclic }))).toThrow("Cyclic className value");
  }));

test("DOM ref receives the host element before insertion and cleans up once on removal", async () => {
  await withTestDOM(async () => {
    const root = new TestElement("main");
    let received: Element | undefined;
    let cleanups = 0;
    const child = signal(
      h(
        "button",
        {
          ref: (element: Element) => {
            received = element;
            expect(element.parentNode).toBeNull();
            expect(element.childNodes).toHaveLength(0);
            return () => {
              cleanups++;
            };
          },
        },
        "Open",
      ),
    );
    const mounted = createWebRenderer(createRuntime()).render(child, root as unknown as Element);
    expect(received).toBe(
      root.childNodes.find((node) => node instanceof TestElement) as unknown as Element,
    );
    expect((received as unknown as TestElement).tagName).toBe("button");
    expect((received as unknown as TestElement).hasAttribute("ref")).toBe(false);
    child.value = h("span", null, "Removed");
    await Promise.resolve();
    await Promise.resolve();
    expect(cleanups).toBe(1);
    mounted.unmount();
    mounted.unmount();
    expect(cleanups).toBe(1);
  });
});

test("composed refs call in order and clean up in reverse once", async () => {
  await withTestDOM(async () => {
    const events: string[] = [];
    const root = new TestElement("main");
    const runtime = createRuntime();
    const vnode = runtime.h("button", {
      ref: [
        (element: Element) => {
          events.push(`first:${element.tagName}`);
          return () => events.push("cleanup:first");
        },
        [
          false,
          undefined,
          (element: Element) => {
            events.push(`second:${element.tagName}`);
            return () => events.push("cleanup:second");
          },
        ],
        null,
      ],
    });
    const mounted = createWebRenderer(runtime).render(vnode, root as unknown as Element);
    expect(events).toEqual(["first:button", "second:button"]);
    mounted.unmount();
    mounted.unmount();
    expect(events).toEqual(["first:button", "second:button", "cleanup:second", "cleanup:first"]);
  });
});

test("ref mount failure rolls back every acquired cleanup and preserves the callback error", async () => {
  await withTestDOM(async () => {
    const events: string[] = [];
    const root = new TestElement("main");
    const failure = new Error("ref failed");
    const vnode = h("button", {
      ref: [
        () => () => {
          events.push("cleanup:first");
          throw new Error("cleanup failed");
        },
        () => () => events.push("cleanup:second"),
        () => {
          throw failure;
        },
      ],
    });
    expect(() =>
      createWebRenderer(createRuntime()).render(vnode, root as unknown as Element),
    ).toThrow(failure);
    expect(events).toEqual(["cleanup:second", "cleanup:first"]);
    expect(root.childNodes).toHaveLength(0);
  });
});

test("ref cleanup failure still releases every binding and removes the host once", async () => {
  await withTestDOM(async () => {
    const events: string[] = [];
    const root = new TestElement("main");
    const failure = new Error("cleanup failed");
    const vnode = h("button", {
      ref: [
        () => () => events.push("first"),
        () => () => {
          events.push("second");
          throw failure;
        },
        () => () => events.push("third"),
      ],
    });
    const mounted = createWebRenderer(createRuntime()).render(vnode, root as unknown as Element);
    expect(() => mounted.unmount()).toThrow(failure);
    expect(events).toEqual(["third", "second", "first"]);
    expect(root.childNodes).toHaveLength(0);
    mounted.unmount();
    expect(events).toEqual(["third", "second", "first"]);
  });
});

test("child or insertion failure rolls back mounted refs and preserves the mount error", async () => {
  await withTestDOM(async () => {
    for (const stage of ["child", "insertion"]) {
      const events: string[] = [];
      const failure = new Error(`${stage} failed`);
      const Failure: Component = () => {
        throw failure;
      };
      class RejectingRoot extends TestElement {
        override insertBefore(_node: TestNode, _before: TestNode | null): TestNode {
          throw failure;
        }
      }
      const root = stage === "child" ? new TestElement("main") : new RejectingRoot("main");
      const vnode = h(
        "section",
        {
          ref: [
            () => () => {
              events.push("first");
              throw new Error("rollback failed");
            },
            () => () => events.push("second"),
          ],
        },
        stage === "child" ? h(Failure, {}) : "ready",
      );
      expect(() =>
        createWebRenderer(createRuntime()).render(vnode, root as unknown as Element),
      ).toThrow(failure);
      expect(events).toEqual(["second", "first"]);
      expect(root.childNodes).toHaveLength(0);
    }
  });
});

test("part refs bypass create hooks, preserve one identity, and static output omits callbacks", async () => {
  await withTestDOM(async () => {
    let createCalls = 0;
    let callbackCalls = 0;
    let element: Element | undefined;
    const runtime = createRuntime({
      plugins: [
        {
          create(context, next) {
            createCalls++;
            return next(context);
          },
        },
      ],
    });
    const part = createPartDescriptor("part-card", "root", { title: "original" });
    const vnode = runtime.h(
      "section",
      {
        ref: [
          part,
          [part],
          (node: Element) => {
            element = node;
            expect(getElementPart(node)?.component).toBe("part-card");
            callbackCalls++;
          },
        ],
      },
      "ready",
    );
    expect(vnode.raw).toBe(true);
    expect(vnode.componentPart).toEqual({
      component: "part-card",
      part: "root",
      componentProps: { title: "original" },
    });
    expect(createCalls).toBe(0);
    expect(renderToHtml(vnode)).toBe('<section data-slot="part-card">ready</section>');
    expect(callbackCalls).toBe(0);
    const host = new TestElement("main") as unknown as Element;
    const mounted = createWebRenderer(runtime).render(vnode, host);
    expect(callbackCalls).toBe(1);
    expect(getElementPart(element!)).toEqual(vnode.componentPart!);
    element!.setAttribute("data-slot", "foreign");
    expect(getElementPart(element!)?.component).toBe("part-card");
    mounted.unmount();
    expect(getElementPart(element!)).toBeUndefined();
    expect(() =>
      runtime.h("section", { ref: [part, createPartDescriptor("part-card", "body")] }),
    ).toThrow("cannot bind multiple distinct parts");
  });
});

test("ordinary refs pass through create hooks without duplicate normalization", async () => {
  await withTestDOM(async () => {
    let createCalls = 0;
    const events: string[] = [];
    const runtime = createRuntime({
      plugins: [
        {
          create(context, next) {
            createCalls++;
            return next({ ...context, props: { ...context.props, title: "hooked" } });
          },
        },
      ],
    });
    const ref = () => {
      events.push("ref");
    };
    const vnode = runtime.h("input", { ref: [ref, ref] });
    expect(createCalls).toBe(1);
    expect(vnode.props.title).toBe("hooked");
    const root = new TestElement("main");
    createWebRenderer(createRuntime()).render(vnode, root as unknown as Element);
    expect(events).toEqual(["ref", "ref"]);
  });
});

test("automatic JSX reuses a part descriptor across hosts and still runs render hooks", async () => {
  await withTestDOM(async () => {
    const rendered: string[] = [];
    const mounted: Element[] = [];
    const runtime = createRuntime({
      overrides: { span: () => "replacement" },
      plugins: [
        {
          render({ vnode }, next) {
            if (vnode.componentPart) rendered.push(vnode.componentPart.part);
            return next(vnode);
          },
        },
      ],
    });
    const automatic = createJSXRuntime(runtime);
    function Repeated(_props: { title: string }, context: Context<typeof Repeated>) {
      const item = context.parts.item;
      return automatic.jsxs("section", {
        ref: context.parts.root,
        children: ["first", "second"].map((label) =>
          automatic.jsx("span", {
            ref: [item, (element: Element) => mounted.push(element)],
            children: label,
          }),
        ),
      });
    }
    Repeated.meta = { name: "repeated-parts", parts: ["root", "item"] } as const;
    const node = automatic.jsx(Repeated, { title: "original" });
    expect(renderToHtml(node)).toBe(
      '<section data-slot="repeated-parts"><span data-slot="repeated-parts-item">first</span><span data-slot="repeated-parts-item">second</span></section>',
    );
    expect(mounted).toHaveLength(0);
    rendered.length = 0;
    const root = new TestElement("main");
    const view = createWebRenderer(runtime).render(node, root as unknown as Element);
    expect(mounted).toHaveLength(2);
    expect(new Set(mounted).size).toBe(2);
    expect(mounted.map((element) => element.tagName)).toEqual(["span", "span"]);
    expect(rendered).toEqual(["root", "item", "item"]);
    view.unmount();
    expect(root.childNodes).toHaveLength(0);
  });
});

test("render hooks normalize refs they add and preserve callback cleanup", async () => {
  await withTestDOM(async () => {
    const events: string[] = [];
    const part = createPartDescriptor("hook-part", "root");
    const runtime = createRuntime({
      plugins: [
        {
          render({ vnode }, next) {
            return next({
              ...vnode,
              props: {
                ...vnode.props,
                ref: [
                  part,
                  () => {
                    events.push("mount");
                    return () => events.push("cleanup");
                  },
                ],
              },
            });
          },
        },
      ],
    });
    const vnode = runtime.h("div", {});
    const web = createWebRenderer(runtime);
    expect(web.renderToHtml(vnode)).toBe('<div data-slot="hook-part"></div>');
    expect(events).toEqual([]);
    const root = new TestElement("main");
    const view = web.render(vnode, root as unknown as Element);
    expect(events).toEqual(["mount"]);
    view.unmount();
    expect(events).toEqual(["mount", "cleanup"]);
  });
});

test("static HTML resolves an opted-in attribute after visiting its sibling once", () => {
  const targetId = signal<string | undefined>(undefined);
  let setups = 0;
  function Target() {
    setups += 1;
    targetId.value = 'content "quoted"';
    return h("div", { id: targetId });
  }
  const html = renderToHtml([
    h("button", { "aria-controls": deferStaticAttribute(targetId), title: targetId }, "Open"),
    h(Target, null),
  ]);
  expect(html).toBe(
    '<button aria-controls="content &quot;quoted&quot;">Open</button><div id="content &quot;quoted&quot;"></div>',
  );
  expect(setups).toBe(1);
});

test("static HTML neither invokes nor serializes ref", () => {
  let calls = 0;
  const ref = (_element: Element) => {
    calls++;
  };
  expect(renderToHtml(h("button", { ref }, "Open"))).toBe("<button>Open</button>");
  expect(calls).toBe(0);
});

test("renderToHtml unwraps signals in children and attributes", () => {
  const title = signal("before");
  const label = signal("Hello");

  expect(renderToHtml(h("p", { title }, label))).toBe('<p title="before">Hello</p>');
  title.value = "after";
  label.value = "World";

  expect(renderToHtml(h("p", { title }, label))).toBe('<p title="after">World</p>');
});

test("browser rendering preserves SVG namespaces for nested vector elements", async () => {
  await withTestDOM(async () => {
    const runtime = createRuntime();
    const web = createWebRenderer(runtime);
    const root = new TestElement("main");
    web.render(
      runtime.h("svg", { viewBox: "0 0 10 10" }, runtime.h("path", { d: "M0 0h10v10Z" })),
      root as unknown as Element,
    );

    const svg = root.childNodes[0] as TestElement;
    const path = svg.childNodes[0] as TestElement;
    expect(svg.namespaceURI).toBe("http://www.w3.org/2000/svg");
    expect(path.namespaceURI).toBe("http://www.w3.org/2000/svg");

    const foreignRoot = new TestElement("main");
    web.render(
      runtime.h(
        "svg",
        null,
        runtime.h("foreignObject", null, runtime.h("div", null, "HTML content")),
      ),
      foreignRoot as unknown as Element,
    );
    const foreignObject = (foreignRoot.childNodes[0] as TestElement).childNodes[0] as TestElement;
    const htmlChild = foreignObject.childNodes[0] as TestElement;
    expect(foreignObject.namespaceURI).toBe("http://www.w3.org/2000/svg");
    expect(htmlChild.namespaceURI).toBe("http://www.w3.org/1999/xhtml");
  });
});

test("select value is applied after options mount and stays reactive", async () => {
  await withTestDOM(async () => {
    // Oxlint marks the overloaded method deprecated because of its legacy tag overload.
    // This fixture wraps the standard createElement API, not that overload.
    // oxlint-disable-next-line typescript/no-deprecated
    const original = document.createElement;
    let writes: { value: unknown; children: number }[] = [];
    // oxlint-disable-next-line typescript/no-deprecated
    document.createElement = ((tag: string) => {
      const node = original(tag);
      if (tag === "select")
        Object.defineProperty(node, "value", {
          configurable: true,
          set(value: unknown) {
            writes.push({ value, children: node.childNodes.length });
          },
        });
      return node;
      // oxlint-disable-next-line typescript/no-deprecated
    }) as typeof document.createElement;
    const value = signal("review");
    const runtime = createRuntime();
    const mounted = createWebRenderer(runtime).render(
      h(
        "select",
        { value },
        h("option", { value: "draft" }, "Draft"),
        h("option", { value: "review" }, "Review"),
      ),
      new TestElement("main") as unknown as Element,
    );
    expect(writes.at(-1)).toEqual({ value: "review", children: 2 });
    value.value = "draft";
    await new Promise<void>((resolve) => queueMicrotask(resolve));
    expect(writes.at(-1)).toEqual({ value: "draft", children: 2 });
    mounted.unmount();
    writes = [];
    value.value = "review";
    await new Promise<void>((resolve) => queueMicrotask(resolve));
    expect(writes).toEqual([]);
  });
});

test("raw HTML content replaces mounted children on the Web target", async () => {
  await withTestDOM(async () => {
    const runtime = createRuntime();
    const web = createWebRenderer(runtime);
    const root = new TestElement("main");
    web.render(
      runtime.h(
        "div",
        { dangerouslySetInnerHTML: { __html: "<b>raw</b>" } },
        runtime.h("span", null, "child"),
      ),
      root as unknown as Element,
    );

    const div = root.childNodes[0] as TestElement;
    expect(div.innerHTML).toBe("<b>raw</b>");
    expect(div.childNodes).toEqual([]);
    expect(
      renderToHtml(runtime.h("div", { dangerouslySetInnerHTML: { __html: "<b>raw</b>" } })),
    ).toBe("<div><b>raw</b></div>");
  });
});

test("a component can return a signal as its render result", () => {
  const label = signal("before");
  const Label: Component = () => label;

  expect(renderToHtml(h(Label, null))).toBe("before");
  label.value = "after";
  expect(renderToHtml(h(Label, null))).toBe("after");
});

test("runtime plugins can transform creation, rendering, and native element overrides", () => {
  const runtime = createRuntime();
  const web = createWebRenderer(runtime);
  const StandardButton: Component = ({ children, ...props }) =>
    runtime.raw("button", { ...props, className: "standard-button" }, children);
  const dispose = runtime.use({
    create(context, next) {
      return next({
        ...context,
        props: { ...context.props, "data-created": "yes" },
      });
    },
    render(context, next) {
      return next({
        ...context.vnode,
        props: { ...context.vnode.props, "data-rendered": "yes" },
      });
    },
    overrides: { button: StandardButton },
  });

  expect(web.renderToHtml(runtime.h("button", { type: "button" }, "Go"))).toBe(
    '<button type="button" data-created="yes" class="standard-button" data-rendered="yes">Go</button>',
  );

  dispose();
  expect(web.renderToHtml(runtime.h("button", { type: "button" }, "Go"))).toBe(
    '<button type="button">Go</button>',
  );
  expect(renderToHtml(raw("button", null, "Raw"))).toBe("<button>Raw</button>");
});

test("runtime plugins support presets, falsy entries, and enforce ordering", () => {
  const events: string[] = [];
  const plugin = (label: string, enforce?: "pre" | "post"): RuntimePlugin => ({
    name: `order-${label}`,
    enforce,
    create(context, next) {
      events.push(`create:${label}`);
      return next(context);
    },
    render(context, next) {
      events.push(`render:${label}`);
      return next(context.vnode);
    },
  });

  const runtime = createRuntime({
    plugins: [
      false,
      plugin("default"),
      [null, plugin("pre", "pre"), undefined],
      plugin("post", "post"),
    ],
  });
  const web = createWebRenderer(runtime);

  expect(web.renderToHtml(runtime.h("div", null, "ready"))).toBe("<div>ready</div>");
  expect(events).toEqual([
    "create:pre",
    "create:default",
    "create:post",
    "render:pre",
    "render:default",
    "render:post",
  ]);
});

test("components scope effects and cleanup with imported signals", async () => {
  await withTestDOM(async () => {
    type CardProps = { title: string; active: boolean };
    const events: string[] = [];
    let componentValue: WritableSignal<string> | undefined;
    function Card(props: CardProps, context: Context<typeof Card, CardProps>) {
      expect("signal" in context).toBe(false);
      componentValue = signal(props.title);
      context.effect(() => {
        events.push(`component:${componentValue?.value}`);
        return () => events.push("component cleanup");
      });
      context.onCleanup(() => events.push("component scope cleanup"));
      return h("article", { ref: context.parts.root }, componentValue);
    }
    Card.meta = { name: "lifecycle-card", parts: ["root"] } as const;

    const runtime = createRuntime();
    const web = createWebRenderer(runtime);
    const root = new TestElement("main");
    const mounted = web.render(
      runtime.h(Card, { title: "hello", active: false }),
      root as unknown as Element,
    );
    const element = root.childNodes[0] as TestElement;

    expect(element.tagName).toBe("article");
    expect(
      element.childNodes.some((node) => node instanceof TestText && node.data === "hello"),
    ).toBe(true);
    expect(events).toEqual(["component:hello"]);

    componentValue!.value = "updated";
    await Promise.resolve();
    await Promise.resolve();
    expect(events).toContain("component:updated");
    expect(
      element.childNodes.some((node) => node instanceof TestText && node.data === "updated"),
    ).toBe(true);

    mounted.unmount();
    mounted.unmount();
    expect(root.childNodes).toEqual([]);
    const afterUnmount = [...events];
    componentValue!.value = "after unmount";
    await Promise.resolve();
    await Promise.resolve();
    expect(events).toEqual(afterUnmount);
    expect(events).toEqual([
      "component:hello",
      "component cleanup",
      "component:updated",
      "component scope cleanup",
      "component cleanup",
    ]);
  });
});

test("a composed part exposes appearanceParts on the vnode without writing a stylesheet attribute", () => {
  function Inner({ ref, ...props }: Record<string, unknown>, context: Context<typeof Inner>) {
    return h("button", { ...props, ref: [context.parts.root, ref as never] });
  }
  Inner.meta = { name: "inner-button", parts: ["root"] } as const;
  function Outer(_props: Record<string, unknown>, context: Context<typeof Outer>) {
    return h(Inner, { ref: composePartRef(context.parts.trigger) }, "Open");
  }
  Outer.meta = { name: "outer-popover", parts: ["trigger"] } as const;
  const seen: unknown[] = [];
  const runtime = createRuntime({
    plugins: [
      {
        name: "observer",
        render({ vnode }, next) {
          if (vnode.appearanceParts) seen.push(vnode.appearanceParts);
          return next(vnode);
        },
      },
    ],
  });
  const html = renderToHtmlWithRuntime(runtime, runtime.h(Outer, {}));
  expect(html).toContain('data-slot="outer-popover-trigger"');
  expect(html).not.toContain("data-meowcss");
  expect(seen).toHaveLength(1);
});

test("top-level render shares identity and defaultRuntime container hooks with defaultWebRenderer.render", async () => {
  expect(render).toBe(defaultWebRenderer.render);
  await withTestDOM(async () => {
    const events: string[] = [];
    const root = new TestElement("div");
    const containerEl = root as unknown as Element;
    const uninstall = defaultRuntime.use({
      name: "shared-mount-probe",
      prepareContainer: ({ container, target }) => {
        if (container !== containerEl) return;
        events.push(`prepare:${target}`);
        return () => events.push(`release:${target}`);
      },
    });
    try {
      const label = signal("first");
      const firstMount = render(h("span", {}, label), containerEl);
      const span = root.childNodes[0] as TestElement;
      expect(span.tagName).toBe("span");
      const textOf = (el: TestElement) =>
        el.childNodes
          .filter((node): node is TestText => node instanceof TestText)
          .map((n) => n.data)
          .join("");
      expect(textOf(span)).toBe("first");
      label.value = "second";
      await Promise.resolve();
      expect(textOf(span)).toBe("second");
      firstMount.unmount();
      expect(root.childNodes).toEqual([]);

      const secondMount = defaultWebRenderer.render(h("em", {}, "via-default"), containerEl);
      const em = root.childNodes[0] as TestElement;
      expect(em.tagName).toBe("em");
      expect(textOf(em)).toBe("via-default");
      secondMount.unmount();
      expect(root.childNodes).toEqual([]);

      expect(events).toEqual(["prepare:web", "release:web", "prepare:web", "release:web"]);
    } finally {
      uninstall();
    }
  });
});
