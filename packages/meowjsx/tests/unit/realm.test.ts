import { expect, test } from "bun:test";
import { cp, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createRuntime, h, type Child } from "../../src/index";
import { renderToHtmlWithRuntime } from "../../web/index";

const packageRoot = resolve(fileURLToPath(new URL("../..", import.meta.url)));
const srcDir = join(packageRoot, "src");
const entryUrl = pathToFileURL(join(srcDir, "index.ts")).href;

async function runModuleScript(source: string): Promise<{ exitCode: number; stdout: string }> {
  const dir = await mkdtemp(join(tmpdir(), "meowjsx-realm-"));
  try {
    const file = join(dir, "run.ts");
    await writeFile(file, source);
    const child = Bun.spawn([process.execPath, file], {
      cwd: packageRoot,
      stdout: "pipe",
      stderr: "pipe",
    });
    const [stdout] = await Promise.all([
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ]);
    return { exitCode: await child.exited, stdout };
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

function importFailureScript(firstUrl: string, secondUrl: string): string {
  return `
const first = await import(${JSON.stringify(firstUrl)});
if (typeof first.h !== "function") throw new Error("first copy did not load");
try {
  await import(${JSON.stringify(secondUrl)});
  console.log("NO_THROW");
} catch (error) {
  console.log("THREW:" + (error instanceof Error ? error.message : String(error)));
}
`;
}

test("the realm sentinel lives on globalThis under Symbol.for('meowjsx.realm')", () => {
  const sentinel = (globalThis as Record<symbol, unknown>)[Symbol.for("meowjsx.realm")];
  expect(sentinel).toBeDefined();
});

test("multiple createRuntime() calls stay isolated within one module copy", () => {
  const first = createRuntime();
  const second = createRuntime();
  expect(first).not.toBe(second);
  expect(first.h).not.toBe(second.h);
  expect(first.h).not.toBe(h);

  first.use({
    create(context, next) {
      return next({ ...context, props: { ...context.props, "data-first": "1" } });
    },
  });
  second.use({
    create(context, next) {
      return next({ ...context, props: { ...context.props, "data-second": "1" } });
    },
  });

  const firstNode = first.h("div", null, "first");
  const secondNode = second.h("div", null, "second");
  const plainNode = h("div", null, "plain");
  expect(firstNode.props["data-first"]).toBe("1");
  expect(firstNode.props["data-second"]).toBeUndefined();
  expect(secondNode.props["data-second"]).toBe("1");
  expect(secondNode.props["data-first"]).toBeUndefined();
  expect(plainNode.props["data-first"]).toBeUndefined();
  expect(plainNode.props["data-second"]).toBeUndefined();

  const render = (runtime: ReturnType<typeof createRuntime>, child: Child) =>
    renderToHtmlWithRuntime(runtime, child);
  expect(render(first, firstNode)).toBe('<div data-first="1">first</div>');
  expect(render(second, secondNode)).toBe('<div data-second="1">second</div>');
  expect(render(first, h("div", null, "default"))).toBe("<div>default</div>");
});

test("re-evaluating a core entry in the same realm throws with importmap and ?external guidance", async () => {
  const result = await runModuleScript(importFailureScript(entryUrl, `${entryUrl}?copy=2`));
  expect(result.exitCode).toBe(0);
  expect(result.stdout).toContain("THREW:");
  expect(result.stdout).not.toContain("NO_THROW");
  expect(result.stdout).toContain("importmap");
  expect(result.stdout).toContain("?external");
  expect(result.stdout).toContain("same JS realm");
});

test("evaluating a second physical copy of the core in the same realm throws", async () => {
  const dir = await mkdtemp(join(tmpdir(), "meowjsx-copy-"));
  try {
    const copiedSrc = join(dir, "src");
    await cp(srcDir, copiedSrc, { recursive: true });
    const copiedEntryUrl = pathToFileURL(join(copiedSrc, "index.ts")).href;
    const result = await runModuleScript(importFailureScript(entryUrl, copiedEntryUrl));
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain("THREW:");
    expect(result.stdout).not.toContain("NO_THROW");
    expect(result.stdout).toContain("importmap");
    expect(result.stdout).toContain("?external");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
