import { expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const repository = resolve(import.meta.dir, "../../../..");
// Literals that only appear when the default runtime, a style-props binding, the core theme rules
// or the chat family rules stay in.
const runtimeMarker = "meowjsx renderer received an invalid child";
const stylePropsMarker = "Invalid style option";
const themeRulesMarker = '"page-frame"';
const chatRulesMarker = '"assistant-view"';

const markedModuleInput = /(?:^|\/)node_modules\/marked\//;
const markdownComponentInput =
  /(?:^|\/)(?:dist\/)?src\/(?:components\/markdown(?:-blocks)?|chat\/assistant-markdown)\.(?:[cm]?js|tsx?)$/;

interface BuildMetafile {
  inputs: Record<string, unknown>;
}

/** Module paths recorded by Bun.build's metafile for a bundled entrypoint. */
async function buildModuleInputs(entrypoint: string): Promise<string[]> {
  const result = (await Bun.build({
    entrypoints: [entrypoint],
    format: "esm",
    target: "browser",
    metafile: true,
  } as Bun.BuildConfig & { metafile: true })) as Bun.BuildOutput & { metafile?: BuildMetafile };
  if (!result.success) throw new Error(result.logs.map((log) => log.message).join("\n"));
  if (!result.metafile) throw new Error("Bun.build did not return a metafile");
  return Object.keys(result.metafile.inputs).map((input) => input.replaceAll("\\", "/"));
}

async function bundleInputs(specifier: string, names: readonly string[]): Promise<string[]> {
  const directory = await mkdtemp(join(tmpdir(), "meowland-shake-"));
  const entry = join(directory, "entry.ts");
  const path = Bun.resolveSync(specifier, repository);
  await Bun.write(
    entry,
    `import { ${names.join(", ")} } from ${JSON.stringify(path)};\nconsole.log(${names.join(", ")});\n`,
  );
  try {
    return await buildModuleInputs(entry);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

function markdownHits(inputs: readonly string[]): string[] {
  return inputs.filter(
    (input) => markedModuleInput.test(input) || markdownComponentInput.test(input),
  );
}

/** The markers a bundle contains, so a failure names them instead of printing the bundle. */
function found(text: string, markers: readonly string[]): string[] {
  return markers.filter((marker) => text.includes(marker));
}

async function bundle(specifier: string, names: readonly string[]): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), "meowland-shake-"));
  const entry = join(directory, "entry.ts");
  const path = Bun.resolveSync(specifier, repository);
  await Bun.write(
    entry,
    `import { ${names.join(", ")} } from ${JSON.stringify(path)};\nconsole.log(${names.join(", ")});\n`,
  );
  try {
    const result = await Bun.build({ entrypoints: [entry], format: "esm", target: "browser" });
    if (!result.success) throw new Error(result.logs.map((log) => log.message).join("\n"));
    return (await Promise.all(result.outputs.map((output) => output.text()))).join("\n");
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

test("a Signal-only import leaves the default runtime and renderer out", async () => {
  for (const entry of ["meowjsx", "meowjsx/signal"])
    expect(found(await bundle(entry, ["signal"]), [runtimeMarker])).toEqual([]);
});

test("token and class-value imports leave components, the runtime and theme rules out", async () => {
  for (const names of [["uiTokens"], ["ui"]]) {
    const text = await bundle("meowtail/theme", names);
    expect(
      found(text, [runtimeMarker, stylePropsMarker, themeRulesMarker, chatRulesMarker]),
    ).toEqual([]);
  }
});

test("RegionLayout mounts without retaining the standard theme token definitions", async () => {
  for (const entry of ["meowtail", "meowtail/components"]) {
    const text = await bundle(entry, ["mountRegionLayout"]);
    expect(text).toContain('"gridNormal"');
    expect(text).not.toContain("Density needs a single value at ui.");
  }
});

test("presentation options leave the assembled presentation theme out", async () => {
  const text = await bundle("meowslides/theme", ["presentationOptions"]);
  expect(found(text, [runtimeMarker, themeRulesMarker, chatRulesMarker])).toEqual([]);
});

test("the theme assembler carries the core rules and leaves the chat family to its import", async () => {
  const core = await bundle("meowtail/theme", ["defineMeowtailTheme"]);
  expect(found(core, [themeRulesMarker, chatRulesMarker])).toEqual([themeRulesMarker]);
  const chat = await bundle("meowtail/theme", ["defineMeowtailTheme", "chatStyles"]);
  expect(found(chat, [themeRulesMarker, chatRulesMarker])).toEqual([
    themeRulesMarker,
    chatRulesMarker,
  ]);
});

test("a Dialog import leaves the other dialog pieces out", async () => {
  const text = await bundle("meowtail", ["Dialog"]);
  expect(found(text, ['"dialog"', '"dialog-panel"', '"dialog-header"', '"dialog-footer"'])).toEqual(
    ['"dialog"'],
  );
});

test("root and content component imports leave marked and Markdown components out", async () => {
  for (const name of ["Button", "Table"]) {
    const inputs = await bundleInputs("meowtail", [name]);
    expect(inputs.length).toBeGreaterThan(0);
    expect(markdownHits(inputs)).toEqual([]);
  }
  for (const name of ["Chart", "CodeBlock"]) {
    const inputs = await bundleInputs("meowtail/content", [name]);
    expect(inputs.length).toBeGreaterThan(0);
    expect(markdownHits(inputs)).toEqual([]);
  }
  const combined = await bundleInputs("meowtail/components", ["Button", "Table"]);
  expect(combined.length).toBeGreaterThan(0);
  expect(markdownHits(combined)).toEqual([]);

  // Positive control: confirm the metafile check catches marked and Markdown components when used.
  const control = markdownHits(await bundleInputs("meowtail/content", ["Markdown"]));
  expect(control.some((input) => markedModuleInput.test(input))).toBe(true);
  expect(control.some((input) => markdownComponentInput.test(input))).toBe(true);
});

test("non-Markdown form and report entries leave marked and Markdown components out", async () => {
  for (const fixture of ["form.tsx", "dashboard.tsx"]) {
    const entry = resolve(repository, "packages/meowtail/tests/fixtures/size-budget", fixture);
    const inputs = await buildModuleInputs(entry);
    expect(inputs.length).toBeGreaterThan(0);
    expect(markdownHits(inputs)).toEqual([]);
  }
});
