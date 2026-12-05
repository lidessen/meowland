import { expect, test } from "bun:test";
import { createReactiveEffect, derived } from "../../src/reactive";
import {
  batch,
  createRuntime,
  h,
  isAsyncIterable,
  isPromiseLike,
  signal,
  type Context,
} from "../../src/runtime";
import { renderToHtmlWithRuntime } from "../../web/index";
import type { RenderStrategy } from "../../src/renderer";

test("first use rejects slot collisions between different component names", () => {
  const Page = Object.assign(() => null, { meta: { name: "test-page", parts: ["pageHeader"] } });
  const Header = Object.assign(() => null, {
    meta: { name: "test-page-page-header", parts: ["root"] },
  });
  const runtime = createRuntime();
  renderToHtmlWithRuntime(runtime, runtime.h(Page, null));
  expect(() => renderToHtmlWithRuntime(runtime, runtime.h(Header, null))).toThrow(
    "share data-slot test-page-page-header",
  );
});

class TestNode {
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
  cssText = "";
  private readonly properties = new Map<string, string>();

  setProperty(name: string, value: string): void {
    this.properties.set(name, value);
  }
}

class TestHostNode extends TestNode {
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
  constructor(readonly data: string) {
    super();
  }
}

class TestComment extends TestNode {
  constructor(readonly data: string) {
    super();
  }
}

test("signal notifies subscribers on the next microtask", async () => {
  const count = signal(0);
  const values: number[] = [];

  count.subscribe((value) => values.push(value));
  count.value = 1;

  expect(values).toEqual([]);
  await Promise.resolve();
  expect(values).toEqual([1]);
});

test("batch merges multiple writes into one notification", () => {
  const count = signal(0);
  const values: number[] = [];

  count.subscribe((value) => values.push(value));
  batch(() => {
    count.value = 1;
    count.value = 2;
  });

  expect(values).toEqual([2]);
});

test("derived notifies on the next microtask and reads the current value immediately", async () => {
  const count = signal(1);
  const doubled = derived(() => count.value * 2);
  const values: number[] = [];

  doubled.subscribe((value) => values.push(value));
  expect(doubled.value).toBe(2);
  count.value = 4;
  expect(doubled.value).toBe(8);
  expect(values).toEqual([]);
  await Promise.resolve();
  expect(values).toEqual([8]);
});

test("derived skips notifications Object.is treats as the same value", async () => {
  const count = signal(1);
  const positive = derived(() => count.value > 0);
  const values: boolean[] = [];

  positive.subscribe((value) => values.push(value));
  count.value = 2;
  await Promise.resolve();
  expect(values).toEqual([]);
  count.value = 0;
  await Promise.resolve();
  expect(values).toEqual([false]);
});

test("derived tracks every signal a read touches and batch collapses those writes", () => {
  const left = signal(1);
  const right = signal(1);
  const sum = derived(() => left.value + right.value);
  const values: number[] = [];

  sum.subscribe((value) => values.push(value));
  batch(() => {
    left.value = 2;
    right.value = 3;
  });
  expect(values).toEqual([5]);
});

test("derived replaces dependencies that a later read no longer touches", async () => {
  const mode = signal<"a" | "b">("a");
  const alpha = signal(1);
  const beta = signal(2);
  const value = derived(() => (mode.value === "a" ? alpha.value : beta.value));
  const values: number[] = [];

  value.subscribe((next) => values.push(next));
  alpha.value = 3;
  await Promise.resolve();
  beta.value = 9;
  await Promise.resolve();
  expect(values).toEqual([3]);
  mode.value = "b";
  await Promise.resolve();
  beta.value = 8;
  await Promise.resolve();
  alpha.value = 1;
  await Promise.resolve();
  expect(values).toEqual([3, 9, 8]);
});

test("derived stops listening after its last subscriber leaves", async () => {
  const count = signal(0);
  const doubled = derived(() => count.value * 2);
  const values: number[] = [];
  const stop = doubled.subscribe((value) => values.push(value));

  count.value = 1;
  await Promise.resolve();
  stop();
  count.value = 2;
  await Promise.resolve();
  expect(values).toEqual([2]);
  expect(doubled.value).toBe(4);
});

test("an effect that reads a derived signal runs once per source change", async () => {
  const count = signal(1);
  const doubled = derived(() => count.value * 2);
  let runs = 0;
  const stop = createReactiveEffect(() => {
    void doubled.value;
    runs += 1;
  });

  expect(runs).toBe(1);
  count.value = 2;
  await Promise.resolve();
  expect(runs).toBe(2);
  expect(doubled.value).toBe(4);
  stop();
});

test("derived throws when a read calls itself", () => {
  const value = derived(() => value.value);
  expect(() => value.value).toThrow("derived read is cyclic");
});

test("runtime can bind its component and Signal semantics to a target renderer", async () => {
  const runtime = createRuntime();
  const root = new TestHostNode("main");
  const strategy: RenderStrategy<TestNode> = {
    createText: (value) => new TestText(value),
    createElement: (type) => new TestHostNode(type),
    createMarker: (kind) => new TestComment(`meowjsx:${kind}`),
    getNextSibling(node) {
      const parent = node.parentNode;
      if (!parent) return null;
      const index = parent.childNodes.indexOf(node);
      return index >= 0 ? (parent.childNodes[index + 1] ?? null) : null;
    },
    insert(parent, node, before) {
      parent.insertBefore(node, before ?? null);
    },
    remove(node) {
      node.remove();
    },
    setProperty(node, name, value) {
      if (node instanceof TestHostNode) {
        if (value === null || value === undefined || value === false) node.removeAttribute(name);
        else node.setAttribute(name, value === true ? "" : String(value));
      }
    },
  };
  const target = runtime.createRenderer(strategy);
  const label = signal("before");
  const view = target.render(runtime.h("p", { title: label }, label), root);

  const paragraph = root.childNodes[0] as TestHostNode;
  expect(paragraph.getAttribute("title")).toBe("before");
  expect((paragraph.childNodes[1] as TestText).data).toBe("before");

  label.value = "after";
  await Promise.resolve();
  expect(paragraph.getAttribute("title")).toBe("after");
  expect((paragraph.childNodes[1] as TestText).data).toBe("after");

  view.unmount();
  expect(root.childNodes).toEqual([]);
});

test("target renderers preserve component parts", () => {
  function Card(
    _props: Record<string, never>,
    context: Context<typeof Card, Record<string, never>>,
  ) {
    return h("article", { ref: context.parts.root }, "ready");
  }
  Card.meta = { name: "target-card", parts: ["root"] } as const;
  const runtime = createRuntime();
  const strategy: RenderStrategy<TestNode> = {
    createText: (value) => new TestText(value),
    createElement: (type) => new TestHostNode(type),
    createMarker: (kind) => new TestComment(`meowjsx:${kind}`),
    getNextSibling(node) {
      const parent = node.parentNode;
      if (!parent) return null;
      const index = parent.childNodes.indexOf(node);
      return index >= 0 ? (parent.childNodes[index + 1] ?? null) : null;
    },
    insert(parent, node, before) {
      parent.insertBefore(node, before ?? null);
    },
    remove(node) {
      node.remove();
    },
    setProperty() {},
  };
  const root = new TestHostNode("main");

  let seenPart: string | undefined;
  let mountCount = 0;
  const target = runtime.createRenderer(strategy, {
    onMount(vnode) {
      seenPart = vnode.componentPart?.part;
      mountCount += 1;
      return () => {
        mountCount -= 1;
      };
    },
  });
  const view = target.render(runtime.h(Card, null), root);
  expect(seenPart).toBe("root");
  expect(mountCount).toBe(1);
  view.unmount();
  expect(mountCount).toBe(0);
});

test("promise and async iterable values are renderable child values", async () => {
  async function* values(): AsyncIterable<string> {
    yield "first";
  }

  expect(isPromiseLike(Promise.resolve("ready"))).toBe(true);
  expect(isAsyncIterable(values())).toBe(true);
  expect(isPromiseLike("ready")).toBe(false);

  const iterator = values();
  expect(await iterator[Symbol.asyncIterator]().next()).toEqual({
    done: false,
    value: "first",
  });
});

test("runtime.use accepts nested presets and returns a grouped cleanup", () => {
  const events: string[] = [];
  const runtime = createRuntime();
  const dispose = runtime.use([
    false,
    [
      {
        create(context, next) {
          events.push("active");
          return next(context);
        },
      },
    ],
    null,
  ]);

  runtime.h("span", null, "before");
  dispose();
  runtime.h("span", null, "after");

  expect(events).toEqual(["active"]);
});

test("plugin setup observes replacements and owns cleanup", () => {
  const Original = Object.assign(() => "original", { meta: { name: "example", parts: [] } });
  const Replacement = Object.assign(() => "replacement", { meta: { name: "example", parts: [] } });
  const Duplicate = Object.assign(() => "duplicate", { meta: { name: "example", parts: [] } });
  const runtime = createRuntime();
  const events: string[] = [];
  const view = runtime.h(Original, null);
  expect(renderToHtmlWithRuntime(runtime, view)).toBe("original");
  const dispose = runtime.use({
    replacements: [{ component: Original, replacement: Replacement }],
    setup({ runtime: setupRuntime, onCleanup }) {
      expect(setupRuntime).toBe(runtime);
      events.push(renderToHtmlWithRuntime(setupRuntime, view));
      onCleanup(() => events.push("registered cleanup"));
      return () => events.push("returned cleanup");
    },
  });
  expect(renderToHtmlWithRuntime(runtime, view)).toBe("replacement");
  expect(() => renderToHtmlWithRuntime(runtime, runtime.h(Duplicate, null))).toThrow(
    "name example is already in use",
  );
  dispose();
  dispose();
  expect(renderToHtmlWithRuntime(runtime, view)).toBe("original");
  expect(events).toEqual(["replacement", "returned cleanup", "registered cleanup"]);
});

test("hosts without a ref and components pass through create hooks exactly once", () => {
  const seen: unknown[] = [];
  const runtime = createRuntime({
    plugins: [
      {
        create(context, next) {
          seen.push(context.type);
          return next(context);
        },
      },
    ],
  });
  function Card() {
    return null;
  }
  const host = runtime.h("div", { id: "plain" }, "text");
  const component = runtime.h(Card, null);
  expect(seen).toEqual(["div", Card]);
  expect(host.props).toEqual({ id: "plain", children: "text" });
  expect(component.raw).toBeUndefined();
});

test("derived caches reads and invalidates synchronously through derived dependencies", () => {
  const source = signal(1);
  let reads = 0;
  const doubled = derived(() => {
    reads++;
    return source.value * 2;
  });
  const nested = derived(() => doubled.value + 1);
  expect(nested.value).toBe(3);
  expect(nested.value).toBe(3);
  expect(reads).toBe(1);
  source.value = 4;
  expect(nested.value).toBe(9);
  expect(nested.value).toBe(9);
  expect(reads).toBe(2);
});

test("derived coalesces diamond dependencies without intermediate values", async () => {
  const source = signal(1);
  const left = derived(() => source.value * 2);
  const right = derived(() => source.value * 3);
  let reads = 0;
  const sum = derived(() => {
    reads++;
    return left.value + right.value;
  });
  const values: number[] = [];
  sum.subscribe((value) => values.push(value));
  source.value = 2;
  await Promise.resolve();
  expect(values).toEqual([10]);
  expect(reads).toBe(2);
});
