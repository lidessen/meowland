import { expect, test } from "bun:test";
import { Window } from "happy-dom";
import { createRuntime, h, signal } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { createClassScanner, type ClassEngine } from "meowcss/web";

/** An engine that knows `a` and `b`, builds cumulatively and can be made ready on demand. */
function fakeEngine() {
  const seen = new Set<string>();
  const calls: string[][] = [];
  let open!: () => void;
  let isReady = false;
  const rules: Record<string, string> = { a: ".a { color: red; }", b: ".b { display: grid; }" };
  const engine: ClassEngine = {
    ready: new Promise<void>((resolve) => {
      open = () => {
        isReady = true;
        resolve();
      };
    }),
    build(candidates) {
      calls.push([...candidates]);
      for (const name of candidates) seen.add(name);
      if (!isReady) return "";
      return [...seen]
        .filter((name) => rules[name])
        .sort()
        .map((name) => rules[name])
        .join("\n");
    },
  };
  return { engine, calls, open: () => open() };
}

function setup(scanner: ReturnType<typeof createClassScanner>) {
  const document = new Window().document as unknown as Document;
  const container = document.createElement("main");
  return { document, container, web: createWebRenderer(createRuntime({ plugins: [scanner] })) };
}

test("classes seen before the engine is ready are built once it is", async () => {
  const fake = fakeEngine();
  const scanner = createClassScanner({ engine: fake.engine });
  const { web } = setup(scanner);
  const tree = h("div", { className: "a a", class: ["b", false, "missing"] });
  web.renderToHtml(tree);
  web.renderToHtml(tree);
  expect(scanner.cssText()).toBe("");
  fake.open();
  await scanner.ready;
  expect(scanner.cssText()).toBe(".a { color: red; }\n.b { display: grid; }");
  // Repeated names reach the engine once while rendering; readiness replays the set.
  expect(fake.calls.slice(0, 2)).toEqual([
    ["a", "b", "missing"],
    ["a", "b", "missing"],
  ]);
});

test("class values that stringify to class names are scanned", async () => {
  const fake = fakeEngine();
  fake.open();
  const scanner = createClassScanner({ engine: fake.engine });
  await scanner.ready;
  const { web } = setup(scanner);
  const value = Object.freeze({ className: "a", toString: () => "a" });
  web.renderToHtml(h("div", { className: [value, "b"] }));
  expect(scanner.cssText()).toBe(".a { color: red; }\n.b { display: grid; }");
});

test("signals update one shared sheet and unsubscribe alongside an existing ref", async () => {
  const fake = fakeEngine();
  fake.open();
  const scanner = createClassScanner({ engine: fake.engine });
  await scanner.ready;
  const { web, document, container } = setup(scanner);
  const value = signal("a");
  let refCalls = 0;
  const ref = () => {
    refCalls++;
  };
  const previous = globalThis.document;
  Object.defineProperty(globalThis, "document", { value: document, configurable: true });
  try {
    const first = web.render(h("div", { className: value, ref }), container);
    const second = web.render(h("div", { class: "a" }), document.createElement("main"));
    const style = document.querySelector("style[data-meowcss-runtime]")!;
    expect(document.querySelectorAll("style[data-meowcss-runtime]")).toHaveLength(1);
    await Promise.resolve();
    expect(style.textContent).toBe(".a { color: red; }");
    value.value = "b";
    await Promise.resolve();
    await Promise.resolve();
    expect(style.textContent).toBe(".a { color: red; }\n.b { display: grid; }");
    first.unmount();
    expect(refCalls).toBe(1);
    const sent = fake.calls.length;
    value.value = "gone";
    await Promise.resolve();
    await Promise.resolve();
    expect(fake.calls).toHaveLength(sent);
    expect(style.isConnected).toBe(true);
    second.unmount();
    expect(style.isConnected).toBe(false);
  } finally {
    Object.defineProperty(globalThis, "document", { value: previous, configurable: true });
  }
});

test("mounting many elements with fresh classes batches engine.build and style writes per microtask", async () => {
  const fake = fakeEngine();
  fake.open();
  const scanner = createClassScanner({ engine: fake.engine });
  await scanner.ready;
  fake.calls.length = 0;

  const { web, document, container } = setup(scanner);
  const previous = globalThis.document;
  Object.defineProperty(globalThis, "document", { value: document, configurable: true });
  try {
    const items = Array.from({ length: 50 }, (_, index) =>
      h("div", { className: `cls-${index} a b` }),
    );
    const mounted = web.render(h("section", {}, items), container);
    const style = document.querySelector("style[data-meowcss-runtime]")!;
    let styleWrites = 0;
    const descriptor = Object.getOwnPropertyDescriptor(
      document.defaultView!.Element.prototype,
      "textContent",
    )!;
    Object.defineProperty(style, "textContent", {
      configurable: true,
      get: () => descriptor.get!.call(style),
      set: (next: string) => {
        styleWrites++;
        descriptor.set!.call(style, next);
      },
    });

    await Promise.resolve();
    expect(fake.calls).toHaveLength(1);
    expect(fake.calls[0]).toHaveLength(52);
    expect(styleWrites).toBe(1);
    expect(style.textContent).toBe(".a { color: red; }\n.b { display: grid; }");
    mounted.unmount();
  } finally {
    Object.defineProperty(globalThis, "document", { value: previous, configurable: true });
  }
});
