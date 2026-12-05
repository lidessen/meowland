import { expect, test } from "bun:test";
import {
  AsyncBoundary,
  createAbortController,
  createAbortedSignal,
  createRuntime,
  lazy,
  signal,
} from "../../src/runtime";
import { renderToHtml, renderToHtmlAsync, renderToHtmlStream } from "../../web/index";
import type { RenderStrategy } from "../../src/renderer";

test("abort controllers support native and fallback signals", () => {
  const native = createAbortController();
  expect(native.signal).toBeInstanceOf(AbortSignal);
  const saved = globalThis.AbortController;
  try {
    // Exercise the core without the optional host capability.
    (globalThis as { AbortController?: typeof AbortController }).AbortController = undefined;
    const controller = createAbortController();
    let calls = 0;
    const listener = () => calls++;
    controller.signal.addEventListener("abort", listener, { once: true });
    controller.abort("reason");
    controller.abort("other");
    expect([controller.signal.aborted, controller.signal.reason, calls]).toEqual([
      true,
      "reason",
      1,
    ]);
    expect(createAbortedSignal().aborted).toBe(true);
  } finally {
    globalThis.AbortController = saved;
  }
});

test("component signals allocate lazily and abort on disposal", () => {
  const runtime = createRuntime();
  let count = 0;
  const Native = globalThis.AbortController;
  class Counting extends Native {
    constructor() {
      super();
      count++;
    }
  }
  globalThis.AbortController = Counting;
  try {
    const sync = runtime.targetHooks.invokeComponent(() => null, {});
    sync.dispose();
    expect(count).toBe(0);
    let aborted = false;
    let read!: { readonly aborted: boolean };
    const async = runtime.targetHooks.invokeComponent((_props, context) => {
      read = context.abortSignal;
      context.abortSignal.addEventListener("abort", () => {
        aborted = true;
      });
      return null;
    }, {});
    async.dispose();
    expect([count, read.aborted, aborted]).toEqual([1, true, true]);
  } finally {
    globalThis.AbortController = Native;
  }
});

test("lazy deduplicates, caches and retries", async () => {
  let calls = 0;
  const component = () => "loaded";
  const load = lazy(async () => {
    calls++;
    if (calls === 1) throw new Error("failed");
    return component;
  });
  const first = load.preload();
  expect(load.preload()).toBe(first);
  await expect(first).rejects.toThrow("failed");
  expect(await load.preload()).toBe(component);
  expect(load.peek()).toBe(component);
  expect(calls).toBe(2);
});

test("boundary loads and retries lazy components", async () => {
  const runtime = createRuntime();
  const renderer = runtime.createRenderer(strategy());
  const root = renderer.createElement("root");
  let calls = 0;
  const load = lazy(async () => {
    calls++;
    if (calls === 1) throw new Error("failed");
    return () => "loaded";
  });
  let retry = () => {};
  const mounted = renderer.render(
    runtime.h(AsyncBoundary, {
      fallback: "loading",
      error: (_error, again) => {
        retry = again;
        return "error";
      },
      children: runtime.h(load, {}),
    }),
    root,
  );
  const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
  await tick();
  expect(
    root.children
      .filter((node) => node.kind === "text")
      .map((node) => node.value)
      .join(""),
  ).toBe("error");
  retry();
  await tick();
  expect(
    root.children
      .filter((node) => node.kind === "text")
      .map((node) => node.value)
      .join(""),
  ).toBe("loaded");
  mounted.unmount();
});

type Node = { kind: string; value: string; parent: Node | null; children: Node[] };
function strategy(): RenderStrategy<Node> {
  const node = (kind: string, value: string): Node => ({ kind, value, parent: null, children: [] });
  return {
    createText: (value) => node("text", value),
    createElement: (value) => node("element", value),
    createMarker: (value) => node("marker", value),
    getNextSibling(target) {
      return target.parent?.children[target.parent.children.indexOf(target) + 1] ?? null;
    },
    insert(parent, child, before) {
      if (child.parent) child.parent.children.splice(child.parent.children.indexOf(child), 1);
      const index = before ? parent.children.indexOf(before) : parent.children.length;
      parent.children.splice(index, 0, child);
      child.parent = parent;
    },
    remove(target) {
      if (target.parent) target.parent.children.splice(target.parent.children.indexOf(target), 1);
      target.parent = null;
    },
    setProperty() {
      return () => {};
    },
  };
}

test("boundary keeps resolved content while a new lazy child loads", async () => {
  const runtime = createRuntime();
  const renderer = runtime.createRenderer(strategy());
  const root = renderer.createElement("root");
  let finish!: (component: () => string) => void;
  const load = lazy(
    () =>
      new Promise<() => string>((resolve) => {
        finish = resolve;
      }),
  );
  const child = signal<import("../../src/types").Child>("first");
  const mount = renderer.render(
    runtime.h(AsyncBoundary, { children: child, fallback: "loading", keepPrevious: true }),
    root,
  );
  const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
  await tick();
  child.value = runtime.h(load, {});
  await tick();
  const text = () =>
    root.children
      .filter((node) => node.kind === "text")
      .map((node) => node.value)
      .join("");
  expect(text()).toBe("first");
  finish(() => "second");
  await tick();
  expect(text()).toBe("second");
  mount.unmount();
});

test("async HTML resolves lazy content, promises, iterables and boundary errors", async () => {
  const runtime = createRuntime();
  const load = lazy(async () => () => "loaded");
  async function* values() {
    yield "old";
    yield "latest &";
  }
  const tree = runtime.h(
    "div",
    {},
    runtime.h(load, {}),
    Promise.resolve(" promise"),
    values(),
    runtime.h(AsyncBoundary, {
      children: ["discarded", runtime.h(() => Promise.reject(new Error("failed")), {})],
      error: (error) => `error: ${(error as Error).message}`,
    }),
  );
  expect(() => renderToHtml(Promise.resolve("async"))).toThrow("cannot render async content");
  expect(await renderToHtmlAsync(tree)).toBe("<div>loaded promiselatest &amp;error: failed</div>");
});

test("streaming emits the shell and completes boundaries out of order", async () => {
  const runtime = createRuntime();
  let slow!: (value: string) => void;
  let fast!: (value: string) => void;
  const slowPromise = new Promise<string>((resolve) => {
    slow = resolve;
  });
  const fastPromise = new Promise<string>((resolve) => {
    fast = resolve;
  });
  const tree = runtime.h(
    "main",
    {},
    runtime.h(AsyncBoundary, { fallback: "slow loading", children: slowPromise }),
    runtime.h(AsyncBoundary, { fallback: "fast loading", children: fastPromise }),
  );
  const iterator = renderToHtmlStream(tree, { nonce: "abc123" })[Symbol.asyncIterator]();
  let shell = "";
  while (!shell.includes("</main>")) shell += (await iterator.next()).value;
  expect(shell).toContain("<!--meow-b-start:1-->slow loading<!--meow-b-end:1-->");
  expect(shell).toContain("fast loading");
  fast("fast");
  const first = (await iterator.next()).value as string;
  expect(first).toContain('<template id="meow-t-2">fast</template>');
  expect(first).toContain('nonce="abc123"');
  slow("slow");
  expect((await iterator.next()).value).toContain('<template id="meow-t-1">slow</template>');
  expect((await iterator.next()).done).toBe(true);
  const ordered: string[] = [];
  for await (const chunk of renderToHtmlStream(tree, { mode: "in-order" })) ordered.push(chunk);
  expect(ordered.join("")).toBe("<main>slowfast</main>");
});
