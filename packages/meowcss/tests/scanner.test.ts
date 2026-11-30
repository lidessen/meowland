import { expect, mock, test } from "bun:test";
import { Window } from "happy-dom";
import { createRuntime, h, signal } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { createMeowCssScanner, type UtilityResolver } from "../src/web";

const resolve: UtilityResolver = (name) =>
  ({
    a: { declarations: "color: red;", bucket: 1, order: "a" },
    b: { declarations: "display: grid;", bucket: 0, order: "b" },
  })[name] ?? null;

function setup(scanner: ReturnType<typeof createMeowCssScanner>) {
  const document = new Window().document as unknown as Document;
  const container = document.createElement("main");
  return { document, container, web: createWebRenderer(createRuntime({ plugins: [scanner] })) };
}

test("static classes are scanned once and available for SSR", () => {
  const resolver = mock(resolve);
  const scanner = createMeowCssScanner({ resolve: resolver });
  const { web } = setup(scanner);
  const tree = h("div", { className: "a a", class: "b a" });
  web.renderToHtml(tree);
  web.renderToHtml(tree);
  expect(resolver).toHaveBeenCalledTimes(2);
  expect(scanner.cssText()).toBe(".b { display: grid; }\n.a { color: red; }");
});

test("signals update shared styles and unsubscribe alongside an existing ref", async () => {
  const scanner = createMeowCssScanner({ resolve });
  const { web, document, container } = setup(scanner);
  const value = signal("a");
  const ref = mock(() => mock(() => {}));
  const previous = globalThis.document;
  Object.defineProperty(globalThis, "document", { value: document, configurable: true });
  try {
    const first = web.render(h("div", { className: value, ref }), container);
    const second = web.render(h("div", { class: "a" }), document.createElement("main"));
    const style = document.querySelector("style[data-meowcss-runtime]")!;
    expect(document.querySelectorAll("style[data-meowcss-runtime]")).toHaveLength(1);
    expect(style.textContent).toBe(".a { color: red; }");
    value.value = "b";
    await Promise.resolve();
    expect(style.textContent).toBe(".b { display: grid; }\n.a { color: red; }");
    first.unmount();
    expect(ref).toHaveBeenCalledTimes(1);
    value.value = "hover:a";
    await Promise.resolve();
    expect(scanner.cssText()).not.toContain("hover");
    expect(style.isConnected).toBe(true);
    second.unmount();
    expect(style.isConnected).toBe(false);
  } finally {
    Object.defineProperty(globalThis, "document", { value: previous, configurable: true });
  }
});

test("modifiers escape selectors and sort independently of scan order", () => {
  const scanner = createMeowCssScanner({ resolve });
  const { web } = setup(scanner);
  web.renderToHtml(h("div", { className: "hover:a md:b dark:a focus-visible:a a" }));
  expect(scanner.cssText()).toBe(
    [
      ".a { color: red; }",
      "@media (min-width: 768px) { .md\\:b { display: grid; } }",
      '[data-meowui-color-scheme="dark"] .dark\\:a { color: red; }',
      ".hover\\:a:hover { color: red; }",
      ".focus-visible\\:a:focus-visible { color: red; }",
    ].join("\n"),
  );
});

test("unknown classes obey ignore, warn once, and throw", () => {
  const warn = console.warn;
  const log = mock(() => {});
  console.warn = log;
  try {
    for (const mode of ["ignore", "warn"] as const) {
      const scanner = createMeowCssScanner({ resolve, onUnknownClass: mode });
      const { web } = setup(scanner);
      web.renderToHtml(h("div", { className: "missing missing bogus:a" }));
      web.renderToHtml(h("div", { className: "missing" }));
      expect(scanner.cssText()).toBe("");
    }
    expect(log).toHaveBeenCalledTimes(2);
    const { web } = setup(createMeowCssScanner({ resolve, onUnknownClass: "throw" }));
    expect(() => web.renderToHtml(h("div", { className: "missing" }))).toThrow("missing");
  } finally {
    console.warn = warn;
  }
});
