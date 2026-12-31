import { expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const repository = resolve(import.meta.dir, "../../../..");
const engine = /(?:^|[\s"'/:])(?:shiki|@shikijs\/[^\s"']*|pele)(?:[\s"'/:]|$)/;

async function bundleSource(contents: string) {
  const directory = await mkdtemp(join(tmpdir(), "meowtail-bundle-"));
  const entry = join(directory, "entry.ts");
  await Bun.write(entry, contents);
  try {
    const result = await Bun.build({
      entrypoints: [entry],
      outdir: join(directory, "out"),
      splitting: true,
      format: "esm",
      target: "browser",
    });
    if (!result.success) throw new Error(result.logs.map((log) => log.message).join("\n"));
    return await Promise.all(
      result.outputs.map(async (output) => ({ path: output.path, text: await output.text() })),
    );
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

test("Button-only public registry bundle excludes optional engines from every output", async () => {
  const entryPath = Bun.resolveSync("meowtail", repository);
  const registryPath = Bun.resolveSync("meowtail/registry", repository);
  const outputs = await bundleSource(`
    import { Button } from ${JSON.stringify(entryPath)};
    import { createMeowtail } from ${JSON.stringify(registryPath)};
    export const plugin = createMeowtail();
    export const component = Button;
  `);

  expect(outputs.length).toBeGreaterThan(0);
  for (const output of outputs) expect(output.text).not.toMatch(engine);
});

test("registration alone leaves theme delivery and the focus tracker out", async () => {
  const entryPath = Bun.resolveSync("meowtail", repository);
  const registryPath = Bun.resolveSync("meowtail/registry", repository);
  const outputs = await bundleSource(`
    import { Button } from ${JSON.stringify(entryPath)};
    import { createMeowtail } from ${JSON.stringify(registryPath)};
    export const plugin = createMeowtail();
    export const component = Button;
  `);
  for (const output of outputs) {
    expect(output.text).not.toContain("data-meowtail-focus-modality");
    expect(output.text).not.toContain("meowtail-theme");
  }
});

test("a theme bundle with the chat family excludes optional engines from every output", async () => {
  const themePath = Bun.resolveSync("meowtail/theme", repository);
  const outputs = await bundleSource(`
    import { chatStyles, defineMeowtailTheme } from ${JSON.stringify(themePath)};
    export const cssText = defineMeowtailTheme({ families: [chatStyles] }).cssText;
  `);

  expect(outputs.length).toBeGreaterThan(0);
  for (const output of outputs) expect(output.text).not.toMatch(engine);
});
