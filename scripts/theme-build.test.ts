import { expect, test } from "bun:test";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  hoistSharedPartRefs,
  hoistSharedUiTokenRefs,
  inlineStaticOptionsCalls,
} from "./theme-build";

const fakeOptions = {
  when(values: Record<string, string>) {
    const attrs = Object.entries(values)
      .map(([k, v]) => `[data-option-demo-${k}="${v}"]`)
      .join("");
    return { toString: () => `&:where(${attrs})` };
  },
  attribute(axis: string) {
    return `data-option-demo-${axis}`;
  },
};

test("inlines static options.when and options.attribute calls and prunes unused import", async () => {
  const source = [
    'import { css } from "meowcss/meowjsx";',
    'import { demoOptions } from "./demo.options.js";',
    'export const s = css`.a { ${demoOptions.when({ size: "small" })} { color: red; } } .b[${demoOptions.attribute("tone")}] {}`;',
  ].join("\n");
  const result = await inlineStaticOptionsCalls("fixture.js", source, async () => fakeOptions);
  expect(result).not.toContain("demo.options.js");
  expect(result).toBe(
    'import { css } from "meowcss/meowjsx";\n' +
      'export const s = css`.a { &:where([data-option-demo-size="small"]) { color: red; } } .b[data-option-demo-tone] {}`;',
  );
});

test("inlines static options.attribute outside css tags and inside nested templates while preserving non-css when()", async () => {
  const source = [
    'import { css } from "meowcss/meowjsx";',
    'import { demoOptions } from "./demo.options.js";',
    'const attr = demoOptions.attribute("variant");',
    "const helper = (sel) => sel;",
    'export const s = css`${helper(`[${demoOptions.attribute("tone")}]`)} ${attr}`;',
  ].join("\n");
  const result = await inlineStaticOptionsCalls("fixture.js", source, async () => fakeOptions);
  expect(result).not.toContain("demo.options.js");
  expect(result).toContain('const attr = "data-option-demo-variant";');
  expect(result).toContain('helper(`[${"data-option-demo-tone"}]`)');

  const withWhen = [
    'import { demoOptions } from "./demo.options.js";',
    'export const cond = demoOptions.when({ size: "small" });',
  ].join("\n");
  const kept = await inlineStaticOptionsCalls("fixture.js", withWhen, async () => fakeOptions);
  expect(kept).toBe(withWhen);
});

test("inlines only module-scope option calls when local bindings shadow an import", async () => {
  const source = [
    'import { demoOptions as options } from "./demo.options.js";',
    'export const top = options.attribute("tone");',
    'export const fromParameter = (options) => css`${options.attribute("tone")}`;',
    "export const fromBlock = (() => {",
    "  if (enabled) {",
    "    const options = localOptions;",
    '    return css`${options.when({ size: "small" })} ${options.attribute("tone")}`;',
    "  }",
    "})();",
  ].join("\n");
  const result = await inlineStaticOptionsCalls("fixture.js", source, async () => fakeOptions);
  expect(result).toBe(
    source.replace(
      'export const top = options.attribute("tone");',
      'export const top = "data-option-demo-tone";',
    ),
  );
});

test("keeps options import and leaves non-literal calls untouched", async () => {
  const source = [
    'import { css } from "meowcss/meowjsx";',
    'import { demoOptions, other } from "./demo.options.js";',
    "const size = 'small';",
    'export const s = css`${demoOptions.when({ size })} ${demoOptions.attribute(axis)} ${demoOptions.when({ size: "lg" })}`;',
  ].join("\n");
  const result = await inlineStaticOptionsCalls("fixture.js", source, async (_spec, name) =>
    name === "demoOptions" ? fakeOptions : undefined,
  );
  expect(result).toContain('import { demoOptions, other } from "./demo.options.js";');
  expect(result).toContain("${demoOptions.when({ size })}");
  expect(result).toContain("${demoOptions.attribute(axis)}");
  expect(result).toContain('&:where([data-option-demo-size="lg"])');
});

test("keeps template spans when an options call throws", async () => {
  const source = [
    'import { demoOptions } from "./demo.options.js";',
    'export const s = css`${demoOptions.when({ size: "bad" })}`;',
  ].join("\n");
  const result = await inlineStaticOptionsCalls("fixture.js", source, async () => ({
    when() {
      throw new Error("invalid");
    },
    attribute() {
      throw new Error("invalid");
    },
  }));
  expect(result).toBe(source);
});

test("hoists aliased uiTokens leaf chains used >= 3 times into one shared module and avoids collisions", async () => {
  const dir = await mkdtemp(join(tmpdir(), "meow-theme-build-"));
  try {
    const a = join(dir, "a.styles.js");
    const b = join(dir, "b.styles.js");
    await writeFile(
      a,
      [
        'import { css } from "meowcss/meowjsx";',
        'import { uiTokens as t } from "./tokens.js";',
        "const _t0 = 1;",
        "export const s = css`",
        "  .a { color: ${t.ink.primary}; border-color: ${t.ink.primary}; }",
        "  .b { background: ${t.surface.canvas}; outline: ${t.space.group}; }",
        "  .d { prop: ${t.ink.primary.name}; dyn: ${t.space[key]}; }",
        "`;",
      ].join("\n"),
    );
    await writeFile(
      b,
      [
        'import { css } from "meowcss/meowjsx";',
        'import { uiTokens } from "./tokens.js";',
        "export const s = css`.x { color: ${uiTokens.ink.primary}; background: ${uiTokens.surface.canvas}; }`;",
      ].join("\n"),
    );
    const result = await hoistSharedUiTokenRefs(dir, [a, b]);
    expect(result.hoistedCount).toBe(1);
    expect(result.updatedFiles).toBe(2);
    const helper = await readFile(result.helperFile!, "utf8");
    expect(helper).toContain('import { uiTokens as _u } from "./tokens.js";');
    expect(helper).toContain("export const t0 = _u.ink.primary;");
    const outA = await readFile(a, "utf8");
    const outB = await readFile(b, "utf8");
    // `_t0` is already declared in a.styles.js, so its alias picks the next free name (`_t1`).
    expect(outA).toContain('import { t0 as _t1 } from "./_token-refs.js";');
    expect(outA).toContain("color: ${_t1};");
    expect(outA).toContain("const _t0 = 1;");
    expect(outA).toContain("background: ${t.surface.canvas};");
    expect(outA).toContain("${t.ink.primary.name}");
    expect(outA).toContain("${t.space[key]}");
    expect(outB).toContain('import { t0 as _t0 } from "./_token-refs.js";');
    expect(outB).toContain("color: ${_t0};");
    expect(outB).toContain("background: ${uiTokens.surface.canvas};");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("does not hoist uiTokens accesses inside nested functions", async () => {
  const dir = await mkdtemp(join(tmpdir(), "meow-theme-build-"));
  try {
    const file = join(dir, "a.styles.js");
    const source = [
      'import { css } from "meowcss/meowjsx";',
      'import { uiTokens } from "./tokens.js";',
      "export const make = () => css`${uiTokens.ink.primary} ${uiTokens.ink.primary} ${uiTokens.ink.primary}`;",
      "export const top = css`${uiTokens.ink.primary} ${uiTokens.ink.primary} ${() => uiTokens.ink.primary}`;",
    ].join("\n");
    await writeFile(file, source);
    const result = await hoistSharedUiTokenRefs(dir, [file]);
    expect(result.hoistedCount).toBe(0);
    expect(await readFile(file, "utf8")).toBe(source);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("hoists static parts() calls with @__PURE__ annotations and reuses const bindings", async () => {
  const dir = await mkdtemp(join(tmpdir(), "meow-theme-parts-"));
  try {
    const a = join(dir, "a.styles.js");
    const b = join(dir, "b.styles.js");
    await writeFile(
      a,
      [
        'import { css, parts } from "meowcss/meowjsx";',
        'const buttonPartRefs = parts("button");',
        'const inlineRoot = parts("button").root;',
        "const dyn = (name) => parts(name);",
        "export const s = css`${buttonPartRefs.root} ${inlineRoot}`;",
        "export { dyn };",
      ].join("\n"),
    );
    await writeFile(
      b,
      [
        'import { css, parts as makeParts } from "meowcss/meowjsx";',
        'const btn = makeParts("button");',
        'const badge = makeParts("badge");',
        "export const s = css`${btn.root} ${badge.root}`;",
      ].join("\n"),
    );
    const result = await hoistSharedPartRefs(dir, [a, b]);
    expect(result.hoistedCount).toBe(2);
    expect(result.updatedFiles).toBe(2);
    const helper = await readFile(result.helperFile!, "utf8");
    expect(helper).toContain('import { parts as _p } from "meowcss/meowjsx";');
    expect(helper).toContain('export const p0 = /* @__PURE__ */ _p("button");');
    expect(helper).toContain('export const p1 = /* @__PURE__ */ _p("badge");');

    const outA = await readFile(a, "utf8");
    expect(outA).toContain('import { p0 as buttonPartRefs } from "./_part-refs.js";');
    expect(outA).not.toContain('const buttonPartRefs = parts("button");');
    expect(outA).toContain("const inlineRoot = buttonPartRefs.root;");
    // Nested dynamic parts(name) keeps the original parts import.
    expect(outA).toContain('import { css, parts } from "meowcss/meowjsx";');
    expect(outA).toContain("const dyn = (name) => parts(name);");

    const outB = await readFile(b, "utf8");
    expect(outB).toContain('import { css } from "meowcss/meowjsx";');
    expect(outB).not.toContain("makeParts");
    expect(outB).toContain('import { p0 as btn, p1 as badge } from "./_part-refs.js";');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("hoistSharedPartRefs skips nested shadowed parts bindings and avoids duplicate identifiers on same-name reuse", async () => {
  const dir = await mkdtemp(join(tmpdir(), "meow-theme-parts-boundary-"));
  try {
    const file = join(dir, "boundary.styles.js");
    await writeFile(
      file,
      [
        'import { css, parts } from "meowcss/meowjsx";',
        "const _p0 = 1;",
        'const inlineFirst = parts("button").root;',
        'const firstButton = parts("button");',
        'const secondButton = parts("button");',
        'const inlineSecond = parts("button").icon;',
        'export const shadowedParam = (parts) => parts("button");',
        "export const shadowedIife = (() => {",
        "  const parts = (name) => ({ root: name });",
        '  return parts("button");',
        "})();",
        "export const shadowedMethod = {",
        '  read(parts) { return parts("badge"); },',
        "};",
        "{",
        "  const parts = (name) => ({ root: name });",
        '  void parts("dialog");',
        "}",
        "export const s = css`${inlineFirst} ${firstButton.root} ${secondButton.root} ${inlineSecond}`;",
      ].join("\n"),
    );
    const result = await hoistSharedPartRefs(dir, [file]);
    expect(result.hoistedCount).toBe(1);
    expect(result.updatedFiles).toBe(1);
    const helper = await readFile(result.helperFile!, "utf8");
    expect(helper).toBe(
      'import { parts as _p } from "meowcss/meowjsx";\n' +
        'export const p0 = /* @__PURE__ */ _p("button");\n',
    );

    const out = await readFile(file, "utf8");
    // The local `_p0` binding stays untouched and no duplicate identifier is introduced.
    expect(out).toContain("const _p0 = 1;");
    const importMatch = out.match(/import \{([^}]+)\} from "\.\/_part-refs\.js";/);
    expect(importMatch).not.toBeNull();
    const localNames = importMatch![1]!.split(",").map((spec) =>
      spec
        .trim()
        .split(/\s+as\s+/)
        .at(-1)!,
    );
    expect(new Set(localNames).size).toBe(localNames.length);
    expect(localNames).not.toContain("_p0");
    expect(out).not.toContain('const firstButton = parts("button");');
    expect(out).not.toContain('const secondButton = parts("button");');
    // Inline static calls before and after const declarations are hoisted without creating syntax errors.
    expect(out).not.toContain('const inlineFirst = parts("button").root;');
    expect(out).not.toContain('const inlineSecond = parts("button").icon;');
    // Shadowed nested and block-scoped `parts` calls stay intact, keeping the original import.
    expect(out).toContain('import { css, parts } from "meowcss/meowjsx";');
    expect(out).toContain('export const shadowedParam = (parts) => parts("button");');
    expect(out).toContain('return parts("button");');
    expect(out).toContain('read(parts) { return parts("badge"); }');
    expect(out).toContain('void parts("dialog");');
    // Verify the emitted module parses cleanly with no duplicate identifier errors.
    const parsed = new Bun.Transpiler({ loader: "js" }).scan(out);
    expect(parsed.imports.map((entry) => entry.path)).toEqual([
      "meowcss/meowjsx",
      "./_part-refs.js",
    ]);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
