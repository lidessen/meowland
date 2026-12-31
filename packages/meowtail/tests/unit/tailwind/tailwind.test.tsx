import { expect, test } from "bun:test";
import { Window } from "happy-dom";
import { createRuntime, h, signal } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { cn, defineMeowtailTheme, irisPreset, ui, uiTokens } from "meowtail/theme";
import { createMeowtailTheme } from "meowtail/web";
import { createTailwind, tailwindEngine } from "meowtail/tailwind";
import { tailwindThemeSource } from "../../../../../scripts/tailwind-theme";
import { tailwindThemeCss, tailwindThemeVersion } from "../../../src/web/tailwind-theme.generated";
import { corpus } from "./shadcn-corpus";

function documentForTest(): Document {
  const dom = new Window() as unknown as Record<string, unknown>;
  for (const key of ["document", "HTMLElement", "HTMLInputElement", "Element", "Node"])
    Object.defineProperty(globalThis, key, { value: dom[key], configurable: true, writable: true });
  return dom.document as Document;
}

const selector = (name: string) => `.${name.replace(/[^a-zA-Z0-9_-]/g, (c) => `\\${c}`)}`;

test("the embedded theme is the installed tailwindcss theme", () => {
  const source = tailwindThemeSource();
  expect(tailwindThemeVersion).toBe(source.version);
  expect(tailwindThemeCss).toBe(source.css);
});

test("the classes shadcn-style code writes compile", async () => {
  const engine = tailwindEngine();
  await engine.ready;
  const names = [
    ...new Set(Object.values(corpus).flatMap((lines) => lines.join(" ").split(/\s+/))),
  ];
  const css = engine.build(names);
  const missing = names.filter((name) => !css.includes(`${selector(name)}`));
  expect(missing.length / names.length).toBeLessThan(0.05);
});

test("shadcn names paint with Meowland tokens and dark follows the theme attribute", async () => {
  const engine = tailwindEngine();
  await engine.ready;
  const css = engine.build([
    "bg-card",
    "text-muted-foreground",
    "border-border",
    "dark:bg-muted",
    "text-sm",
    "p-4",
  ]);
  expect(css).toContain(`background-color: ${uiTokens.surface.raised}`);
  expect(css).toContain(`color: ${uiTokens.ink.secondary}`);
  expect(css).toContain(`border-color: ${uiTokens.line.edge}`);
  expect(css).toContain(`font-size: ${uiTokens.type.body}`);
  expect(css).toContain(`[data-meowcss-color-scheme="dark"]`);
  expect(css).toContain("prefers-color-scheme: dark");
  // Spacing keeps Tailwind's scale.
  expect(css).toMatch(/\.p-4 \{\s*padding: calc\(var\(--spacing\) \* 4\)/);
  // Utilities are unlayered so they win over the theme's unlayered part rules by order.
  expect(css).not.toContain("@layer utilities");
});

test("cn merges conflicting utilities and joins theme class values", () => {
  expect(cn("p-2 text-sm", false, ["p-4"], { hidden: false, flex: true })).toBe("text-sm p-4 flex");
  expect(cn(ui.font.mono, "p-4")).toBe(`${ui.font.mono.className} p-4`);
  expect(typeof cn()).toBe("string");
});

test("createTailwind fills one sheet after ready, follows signals and leaves with its last mount", async () => {
  const document = documentForTest();
  const scanner = createTailwind();
  const web = createWebRenderer(createRuntime({ plugins: [scanner] }));
  const value = signal("gap-3");
  const first = web.render(
    h("div", { className: ["flex", value] }),
    document.createElement("main"),
  );
  const second = web.render(h("div", { className: "p-4" }), document.createElement("main"));
  await scanner.ready;
  const style = document.querySelector("style[data-meowtail-tailwind]")!;
  expect(document.querySelectorAll("style[data-meowtail-tailwind]")).toHaveLength(1);
  expect(style.textContent).toContain(".gap-3");
  expect(style.textContent).toContain(".p-4");
  value.value = "gap-7";
  await Promise.resolve();
  await Promise.resolve();
  expect(style.textContent).toContain(".gap-7");
  first.unmount();
  expect(style.isConnected).toBe(true);
  second.unmount();
  expect(style.isConnected).toBe(false);
});

test("Tailwind utilities are an opt-in plug-in from meowtail/tailwind, separate from theme delivery", async () => {
  const document = documentForTest();
  const root = document.createElement("main");
  const assembled = defineMeowtailTheme({ preset: irisPreset });
  const theme = createMeowtailTheme({ theme: assembled });
  const mounted = createWebRenderer(createRuntime({ plugins: [theme] })).render(
    h("div", { className: "bg-muted" }),
    root,
  );
  await theme.ready;
  expect(document.querySelector("style[data-meowtail-tailwind]")).toBeNull();
  mounted.unmount();

  const scanner = createTailwind();
  const scanned = createWebRenderer(createRuntime({ plugins: [theme, scanner] })).render(
    h("div", { className: "bg-muted" }),
    root,
  );
  await scanner.ready;
  expect(document.querySelector("style[data-meowtail-tailwind]")?.textContent).toContain(
    ".bg-muted",
  );
  scanned.unmount();
  expect(document.querySelector("style[data-meowtail-tailwind]")).toBeNull();
});
