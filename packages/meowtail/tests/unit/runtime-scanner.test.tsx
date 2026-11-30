import { expect, test } from "bun:test";
import { Window } from "happy-dom";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { irisTheme, resolveTailwindClass, uiTokens } from "meowtail/theme";
import { createMeowUITheme, createTailwind } from "meowtail/web";

const classes =
  "flex flex-col gap-3 p-4 bg-card text-foreground border rounded-md md:grid-cols-2 hover:bg-muted";

function documentForTest(): Document {
  const dom = new Window() as unknown as Record<string, unknown>;
  for (const key of ["document", "HTMLElement", "HTMLInputElement", "Element", "Node"])
    Object.defineProperty(globalThis, key, { value: dom[key], configurable: true, writable: true });
  return dom.document as Document;
}

function expectRules(text: string) {
  expect(text).toContain(`background-color: ${uiTokens.surface.raised}`);
  expect(text).toContain(`color: ${uiTokens.ink.primary}`);
  expect(text).toContain(`gap: ${uiTokens.space.section}`);
  expect(text).toContain("@media (min-width: 768px)");
  expect(text).toContain(".hover\\:bg-muted:hover");
}

test("createTailwind generates rules and removes its stylesheet on unmount", () => {
  const document = documentForTest();
  const root = document.createElement("main");
  const scanner = createTailwind();
  const mounted = createWebRenderer(createRuntime({ plugins: [scanner] })).render(
    h("div", { className: classes }),
    root,
  );
  expectRules(scanner.cssText());
  const style = document.querySelector("style[data-meowcss-runtime]");
  expectRules(style?.textContent ?? "");
  mounted.unmount();
  expect(document.querySelector("style[data-meowcss-runtime]")).toBeNull();
});

test("createMeowUITheme enables tailwind scanning by default and supports opting out", () => {
  const document = documentForTest();
  const root = document.createElement("main");
  const mounted = createWebRenderer(
    createRuntime({ plugins: [createMeowUITheme({ theme: irisTheme })] }),
  ).render(h("div", { className: classes }), root);
  expectRules(document.querySelector("style[data-meowcss-runtime]")?.textContent ?? "");
  mounted.unmount();
  expect(document.querySelector("style[data-meowcss-runtime]")).toBeNull();

  const disabledMount = createWebRenderer(
    createRuntime({ plugins: [createMeowUITheme({ theme: irisTheme, tailwind: false })] }),
  ).render(h("div", { className: classes }), root);
  expect(document.querySelector("style[data-meowcss-runtime]")).toBeNull();
  disabledMount.unmount();
});

test("resolveTailwindClass rejects unknown names and orders directional spacing after shorthands", () => {
  expect(resolveTailwindClass("unknown")).toBeNull();
  expect(resolveTailwindClass("px-4")!.bucket).toBeGreaterThan(resolveTailwindClass("p-4")!.bucket);
  expect(resolveTailwindClass("pt-4")!.bucket).toBeGreaterThan(
    resolveTailwindClass("py-4")!.bucket,
  );
});
