import { expect, test } from "bun:test";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import {
  analyzeMeowtailThemePage,
  formatThemeAdvice,
  type ThemeAdvice,
} from "./meowtail-theme-advisor";

const fixture = (name: string) =>
  readFile(
    resolve(import.meta.dir, "../packages/meowtail/tests/fixtures/size-budget", name),
    "utf8",
  );

const THEME_IMPORT = 'import { defineMeowtailTheme } from "meowtail/theme";\n';
const SIMPLE_THEME = "const theme = defineMeowtailTheme();\n";

function analyze(lines: string[]): ThemeAdvice {
  return analyzeMeowtailThemePage(lines.join("\n"));
}

function expectBail(lines: string[], reason: string): void {
  const advice = analyze(lines);
  expect(advice.safe).toBe(false);
  expect(advice.groups).toEqual([]);
  expect(advice.snippet).toBeUndefined();
  expect(advice.reasons.join("\n")).toContain(reason);
}

function expectBailWith(prefix: string, body: string, reason: string): void {
  expectBail([prefix, THEME_IMPORT, SIMPLE_THEME, body], reason);
}

// form.tsx and dashboard.tsx are thin re-export entry shells for size-budget fixtures;
// the real single-file JSX lives in form-page.tsx and dashboard-page.tsx.
test("form fixture recommends assembleMeowtailTheme with exact groups", async () => {
  const advice = analyzeMeowtailThemePage(await fixture("form-page.tsx"));
  expect(advice.safe).toBe(true);
  expect(advice.groups).toEqual(["layoutStyleGroup", "cardStyleGroup", "formStyleGroup"]);
  expect(advice.preset).toBeUndefined();
  expect(advice.reasons).toEqual([]);
  expect(advice.snippet).toContain("assembleMeowtailTheme({");
  expect(advice.snippet).toContain("    formStyleGroup,");
  expect(advice.snippet).not.toContain("buttonStyleGroup");
  expect(advice.snippet).not.toContain("tableStyleGroup");
});

test("dashboard fixture recommends assembleMeowtailTheme with exact groups", async () => {
  const advice = analyzeMeowtailThemePage(await fixture("dashboard-page.tsx"));
  expect(advice.safe).toBe(true);
  expect(advice.groups).toEqual([
    "buttonStyleGroup",
    "cardStyleGroup",
    "pageShellStyleGroup",
    "statusStyleGroup",
    "dataDisplayStyleGroup",
  ]);
  expect(advice.preset).toBeUndefined();
  expect(advice.reasons).toEqual([]);
  expect(advice.snippet).toContain("dataDisplayStyleGroup,");
  expect(advice.snippet).not.toContain("layoutStyleGroup");
  expect(advice.snippet).not.toContain("tableStyleGroup,");
});

test("re-export entry shells bail out conservatively", async () => {
  for (const [entry, target] of [
    ["form.tsx", "./form-page"],
    ["dashboard.tsx", "./dashboard-page"],
  ] as const) {
    const advice = analyzeMeowtailThemePage(await fixture(entry));
    expect(advice.safe).toBe(false);
    expect(advice.groups).toEqual([]);
    expect(advice.snippet).toBeUndefined();
    const reasons = advice.reasons.join("\n");
    expect(reasons).toContain(`module re-export from "${target}"`);
    expect(reasons).toContain(
      'missing direct value import of defineMeowtailTheme from "meowtail/theme"',
    );
    expect(reasons).toContain("expected exactly one defineMeowtailTheme call, found 0");
  }
});

test("desktop fixture bails out on uncovered shell components", async () => {
  const advice = analyzeMeowtailThemePage(await fixture("desktop.tsx"));
  expect(advice.safe).toBe(false);
  const reasons = advice.reasons.join("\n");
  expect(reasons).toContain('uncovered Meowtail component or export "AppBar"');
  expect(reasons).toContain('uncovered Meowtail component or export "SidebarProvider"');
  expect(reasons).toContain('uncovered Meowtail component or export "WindowTitleBar"');
});

test("agent-session fixture bails out on chat family and complex theme config", async () => {
  const advice = analyzeMeowtailThemePage(await fixture("agent-session.tsx"));
  expect(advice.safe).toBe(false);
  const reasons = advice.reasons.join("\n");
  expect(reasons).toContain('escape-hatch module import "meowtail/chat"');
  expect(reasons).toContain('unsupported meowtail/theme export "chatStyles"');
  expect(reasons).toContain("complex defineMeowtailTheme configuration: families");
});

test("bails on opaque and local multi-file dependencies", () => {
  for (const specifier of ["third-party", "@scope/pkg", "lucide", "react"]) {
    expectBailWith(
      `import { thing } from "${specifier}";`,
      "void thing;",
      `opaque dependency import "${specifier}"`,
    );
  }
  for (const specifier of ["./helper", "../shared/theme", "/tmp/theme", "file:///tmp/a.js"]) {
    expectBailWith(
      `import { helper } from "${specifier}";`,
      "void helper;",
      `local multi-file import "${specifier}"`,
    );
  }
});

test("bails on dynamic and escape-hatch modules", () => {
  for (const specifier of ["meowtail/json", "meowjsx/json", "meowtail/chat"]) {
    expectBailWith(
      `import data from "${specifier}";`,
      "void data;",
      `escape-hatch module import "${specifier}"`,
    );
  }
  expectBail(
    [THEME_IMPORT, SIMPLE_THEME, 'const mod = import("meowtail");', "void mod;"],
    "dynamic import(...)",
  );
  expectBail(
    [THEME_IMPORT, SIMPLE_THEME, 'const mod = require("meowtail");', "void mod;"],
    "dynamic require(...)",
  );
  expectBail(
    ['import * as MT from "meowtail";', THEME_IMPORT, SIMPLE_THEME, "void MT;"],
    "namespace import",
  );
});

test("bails on overrides, replaceComponent, and unclean createMeowtail usage", () => {
  const setup = [
    'import { createRuntime } from "meowjsx";',
    'import { createMeowtail } from "meowtail/registry";',
    THEME_IMPORT,
    SIMPLE_THEME,
  ];
  expectBail(
    [...setup, "const runtime = createRuntime({ plugins: [createMeowtail()], overrides: {} });"],
    "overrides escape hatch",
  );
  expectBail(
    [
      ...setup,
      "declare function replaceComponent(a: unknown, b: unknown): void; replaceComponent(1, 2);",
    ],
    "replaceComponent escape hatch",
  );
  expectBail(
    [...setup, "const plugin = createMeowtail();"],
    "createMeowtail used outside createRuntime({ plugins: [createMeowtail()] })",
  );
  expectBail(
    [...setup, "const runtime = createRuntime({ plugins: [createMeowtail({})] });"],
    "createRuntime plugins must be [createMeowtail()]",
  );
});

test("bails on JSX spread, DOM-slot attributes, and meow-* classes", () => {
  const prefix = 'import { Card } from "meowtail";';
  expectBailWith(prefix, "const el = <Card {...{}} />;", "JSX spread {...props}");
  expectBailWith(prefix, 'const el = <div data-slot="x" />;', "direct data-slot attribute");
  expectBailWith(
    prefix,
    'const el = <div data-meowcss-part="x" />;',
    "direct data-meowcss-part attribute",
  );
  expectBailWith(prefix, 'const el = <div class="meow-card" />;', "direct meow-* class attribute");
  expectBailWith(
    prefix,
    'const el = <div className={"meow-" + "card"} />;',
    "direct meow-* class attribute",
  );
});

test("bails on raw HTML and dynamic h(...) calls", () => {
  expectBailWith(
    "",
    'const html = "<b>x</b>"; const el = <div dangerouslySetInnerHTML={{ __html: html }} />;',
    "dangerouslySetInnerHTML escape hatch",
  );
  expectBailWith("", 'const el = <div />; el.innerHTML = "x";', "innerHTML escape hatch");
  expectBailWith("", 'const value = raw("<b>x</b>");', "raw(...) escape hatch");
  expectBailWith(
    'import { h } from "meowjsx";',
    "const tag = 1; const el = h(tag, {});",
    "dynamic h(...) call",
  );
  expectBailWith('import { h } from "meowjsx";', "const el = h(...[]);", "dynamic h(...) call");
});

test("bails on unknown or uncovered Meowtail components", () => {
  for (const name of [
    "StatGroup",
    "EmptyStack",
    "Page",
    "Badge",
    "Dialog",
    "GithubIcon",
    "AssistantMark",
    "MeowlandMark",
  ]) {
    expectBailWith(
      `import { ${name} } from "meowtail";`,
      `void ${name};`,
      `uncovered Meowtail component or export "${name}"`,
    );
  }
});

test("bails on unsupported meowtail/theme exports", () => {
  for (const name of [
    "alertTokens",
    "chartTokens",
    "chatTokens",
    "codeHighlightTokens",
    "chatStyles",
  ]) {
    expectBail(
      [
        `import { defineMeowtailTheme, ${name} } from "meowtail/theme";`,
        SIMPLE_THEME,
        `void ${name};`,
      ],
      `unsupported meowtail/theme export "${name}"`,
    );
  }
});

test("bails on complex defineMeowtailTheme configurations", () => {
  for (const config of [
    "{ families: [] }",
    '{ density: "compact" }',
    '{ palette: "iris" }',
    "{ tokens: [] }",
    "{ styles: [] }",
    '{ preset: standardPreset, density: "compact" }',
  ]) {
    expectBail(
      [
        'import { defineMeowtailTheme, standardPreset } from "meowtail/theme";',
        `const theme = defineMeowtailTheme(${config});`,
      ],
      "complex defineMeowtailTheme configuration",
    );
  }
  expectBail(
    [
      'import { defineMeowtailTheme, standardPreset } from "meowtail/theme";',
      "const customPreset = standardPreset;",
      "const theme = defineMeowtailTheme({ preset: customPreset });",
    ],
    "custom or unknown preset configuration",
  );
  expectBail(
    [
      'import { defineMeowtailTheme as defineTheme } from "meowtail/theme";',
      "const theme = defineTheme();",
    ],
    "aliased defineMeowtailTheme import",
  );
  expectBail(
    [
      THEME_IMPORT,
      "function shadow(defineMeowtailTheme: () => unknown) { return defineMeowtailTheme(); }",
      "void shadow;",
    ],
    "shadowed defineMeowtailTheme binding",
  );
  expectBail([THEME_IMPORT, "void 1;"], "found 0");
  expectBail(
    [THEME_IMPORT, "const a = defineMeowtailTheme();", "const b = defineMeowtailTheme();"],
    "found 2",
  );
  expectBail(
    [THEME_IMPORT, "const config = {}; const theme = defineMeowtailTheme(config);"],
    "non-literal defineMeowtailTheme configuration",
  );
  expectBail(
    [THEME_IMPORT, "const config = {}; const theme = defineMeowtailTheme({ ...config });"],
    "non-literal defineMeowtailTheme configuration",
  );
  expectBail(
    [
      'import { defineMeowtailTheme, standardPreset } from "meowtail/theme";',
      'const key = "preset"; const theme = defineMeowtailTheme({ [key]: standardPreset });',
    ],
    "non-literal defineMeowtailTheme configuration",
  );
});

test("accepts safe built-in presets, allowed tokens, clean createMeowtail, and literal h", () => {
  const advice = analyze([
    'import { createRuntime, h } from "meowjsx";',
    'import { Button } from "meowtail";',
    'import { Icon, iconNames } from "meowtail/icons";',
    'import { createMeowtail } from "meowtail/registry";',
    'import { defineMeowtailTheme, irisPreset, logoTokens, uiTokens } from "meowtail/theme";',
    "const theme = defineMeowtailTheme({ preset: irisPreset });",
    "const runtime = createRuntime({ plugins: [createMeowtail()] });",
    "void [runtime, Icon, iconNames, logoTokens, uiTokens, h, Button];",
    'const el = h("div", { class: "plain" });',
    "void el;",
  ]);
  expect(advice.safe).toBe(true);
  expect(advice.groups).toEqual(["buttonStyleGroup"]);
  expect(advice.preset).toBe("irisPreset");
  expect(advice.snippet).toContain("irisPreset");
  expect(advice.snippet).toContain("  preset: irisPreset,");
  expect(advice.snippet).toContain("buttonStyleGroup");
  expect(advice.snippet).not.toContain("formStyleGroup");
});

test("deduplicates redundant narrow groups when broader groups cover them", () => {
  const advice = analyze([
    'import { Button, Form, PageFrame, Stack } from "meowtail";',
    THEME_IMPORT,
    "const theme = defineMeowtailTheme();",
    "void [Button, Form, PageFrame, Stack];",
  ]);
  expect(advice.safe).toBe(true);
  expect(advice.groups).toEqual(["pageShellStyleGroup", "formStyleGroup"]);
  expect(advice.snippet).not.toContain("buttonStyleGroup");
  expect(advice.snippet).not.toContain("layoutStyleGroup");
});

test("type-only imports from safe packages are allowed", () => {
  const advice = analyze([
    'import type { ButtonProps } from "meowtail";',
    'import { type TableColumn, Button } from "meowtail";',
    'import type { MeowtailTheme } from "meowtail/theme";',
    THEME_IMPORT,
    "const theme: MeowtailTheme = defineMeowtailTheme();",
    "type C = TableColumn; type B = ButtonProps; const b: B | undefined = undefined; void [theme, b, Button];",
  ]);
  expect(advice.safe).toBe(true);
  expect(advice.groups).toEqual(["buttonStyleGroup"]);
});

test("bails on unrecognized, aliased, member-expression, passed-in, and shadowed JSX components", () => {
  // Dynamically assigned / aliased component
  expectBailWith(
    "",
    "const C = (window as unknown as { control: () => unknown }).control; const el = <C />; void el;",
    'unrecognized JSX component "<C>"',
  );
  // Local alias of a known imported component
  expectBailWith(
    'import { Button } from "meowtail";',
    "const Btn = Button; const el = <Btn />; void el;",
    'unrecognized JSX component "<Btn>"',
  );
  // Member-expression JSX components (both uppercase and lowercase object)
  expectBailWith(
    "declare const Foo: { Bar: () => unknown };",
    "const el = <Foo.Bar />; void el;",
    'member-expression JSX component "<Foo.Bar>"',
  );
  expectBailWith(
    "declare const ui: { control: () => unknown };",
    "const el = <ui.control />; void el;",
    'member-expression JSX component "<ui.control>"',
  );
  // Namespaced JSX element
  expectBailWith("", "const el = <svg:path />; void el;", 'unsupported JSX element "<svg:path>"');
  // Component passed via parameter / props
  expectBailWith(
    "",
    "function Wrapper(props: { Comp: () => unknown }) { const { Comp } = props; return <Comp />; } void Wrapper;",
    'unrecognized JSX component "<Comp>"',
  );
  expectBailWith(
    "",
    "function Wrapper(props: { Comp: () => unknown }) { return <props.Comp />; } void Wrapper;",
    'member-expression JSX component "<props.Comp>"',
  );
  // Shadowed known named imports (declaration, parameter, destructuring, default parameter)
  expectBailWith(
    'import { Card } from "meowtail";',
    "const Card = () => null; const el = <Card />; void el;",
    'shadowed component import "Card"',
  );
  expectBailWith(
    'import { Button } from "meowtail";',
    "function render(Button: () => unknown) { return <Button />; } void render;",
    'shadowed component import "Button"',
  );
  expectBailWith(
    'import { Card } from "meowtail";',
    "function render({ comp: Card }: { comp: () => unknown }) { return <Card />; } void render;",
    'shadowed component import "Card"',
  );
  expectBailWith(
    'import { Card } from "meowtail";',
    "function render({ Card }: { Card: () => unknown }) { return <Card />; } void render;",
    'shadowed component import "Card"',
  );
  expectBailWith(
    'import { Button } from "meowtail";',
    "function render(Button = () => null) { return <Button />; } void render;",
    'shadowed component import "Button"',
  );
  expectBailWith(
    'import { Card } from "meowtail";',
    "function render() { return function Card() { return <Card />; }; } void render;",
    'shadowed component import "Card"',
  );
});

test("bails on dynamic JSX factory calls including createElement, jsx, jsxs, and jsxDEV", () => {
  for (const factory of ["h", "createElement", "jsx", "jsxs", "jsxDEV"]) {
    expectBailWith(
      `declare function ${factory}(...args: unknown[]): unknown;`,
      `const C = (window as unknown as { control: () => unknown }).control; const el = ${factory}(C, {}); void el;`,
      `dynamic ${factory}(...) call`,
    );
    expectBailWith(
      `declare const ns: { ${factory}(...args: unknown[]): unknown };`,
      `declare const Foo: { Bar: unknown }; const el = ns.${factory}(Foo.Bar, {}); void el;`,
      `dynamic ${factory}(...) call`,
    );
  }
  expectBailWith(
    'import { Button } from "meowtail"; declare function createElement(...args: unknown[]): unknown;',
    "function render(Button: unknown) { return createElement(Button, {}); } void render;",
    "dynamic createElement(...) call",
  );
  expectBailWith(
    'import { h } from "meowjsx";',
    'const customH = h; function f(h: (t: string, p: object) => unknown) { return h("div", {}); } void [customH, f];',
    'shadowed JSX factory binding "h"',
  );
  expectBailWith(
    'import { h as el } from "meowjsx";',
    "const C = 1; const node = el(C, {}); void node;",
    "dynamic el(...) call",
  );
  expectBailWith(
    "declare const ns: { createElement(...args: unknown[]): unknown };",
    'const C = 1; const node = ns["createElement"](C, {}); void node;',
    "dynamic createElement(...) call",
  );
  expectBailWith(
    "declare function jsxs(...args: unknown[]): unknown;",
    "const C = 1; const node = jsxs?.(C, {}); void node;",
    "dynamic jsxs(...) call",
  );
});

test("allows intrinsic HTML tags, unshadowed known named imports, and renamed object keys", () => {
  const advice = analyze([
    'import { h } from "meowjsx";',
    'import { Button, Card, CardContent } from "meowtail";',
    THEME_IMPORT,
    SIMPLE_THEME,
    "function view(props: { Card: unknown }) {",
    "  const { Card: hostCard } = props;",
    "  void hostCard;",
    "  return (",
    '    <div class="plain">',
    "      <section>",
    "        <my-widget />",
    "        <Card>",
    "          <CardContent>",
    '            <Button type="button">Save</Button>',
    "          </CardContent>",
    "        </Card>",
    "      </section>",
    "    </div>",
    "  );",
    "}",
    'const el = h(Button, { type: "button" });',
    "void [view, el];",
  ]);
  expect(advice.safe).toBe(true);
  expect(advice.groups).toEqual(["buttonStyleGroup", "cardStyleGroup"]);
});

test("formatThemeAdvice avoids claiming absolute safety and warns about host dynamic content", async () => {
  const safeOutput = formatThemeAdvice(analyzeMeowtailThemePage(await fixture("form-page.tsx")));
  expect(safeOutput).not.toContain("Safe to migrate");
  expect(safeOutput.toLowerCase()).toContain("host");
  expect(safeOutput.toLowerCase()).toContain("dynamic");
  expect(safeOutput).toContain("assembleMeowtailTheme");

  const bailOutput = formatThemeAdvice(analyzeMeowtailThemePage(await fixture("desktop.tsx")));
  expect(bailOutput).not.toContain("provably safe");
  expect(bailOutput).toContain("Keep defineMeowtailTheme");
});
