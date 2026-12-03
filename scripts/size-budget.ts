import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import meowtail from "../packages/meowtail/package.json";
import budget from "../packages/meowtail/size-budget.json";

/**
 * Checks the gzip size of each public Meowtail entry and of a few small consumers.
 *
 * Each target is bundled for the browser with code splitting, the way an app bundler serves it.
 * `initial` is what loads with the import: the entry chunk and every chunk it imports statically.
 * `lazy` is everything behind a dynamic `import()`, such as syntax grammars and the diagram
 * renderer, which loads only when a page uses it. A JSON entry has only an initial size.
 */

const root = resolve(import.meta.dir, "..");
const measure = process.argv.includes("--measure");
const resolveFrom = (specifier: string) => JSON.stringify(Bun.resolveSync(specifier, root));

/** Small apps whose cost a reader can compare with their own. */
const consumers: Record<string, string> = {
  "consumer:Button": `export { Button } from ${resolveFrom("meowtail")};`,
  "consumer:Button+core theme": [
    `export { Button } from ${resolveFrom("meowtail")};`,
    `export { render } from ${resolveFrom("meowjsx/web")};`,
    `import { defineMeowtailTheme } from ${resolveFrom("meowtail/theme")};`,
    `export const theme = defineMeowtailTheme();`,
    `export { applyTheme, mountStyles } from ${resolveFrom("meowcss/web")};`,
  ].join("\n"),
};
const targets: [name: string, source: string | null][] = [
  ...Object.keys(meowtail.exports).map((entry): [string, string | null] => {
    const name = entry === "." ? "meowtail" : `meowtail${entry.slice(1)}`;
    return [name, name.endsWith(".json") ? null : `export * from ${resolveFrom(name)};`];
  }),
  ...Object.entries(consumers),
];

type Limit = { initial: number; lazy?: number };
const limits: Record<string, Limit> = budget.gzipBytes;
if (!measure) {
  const names = targets.map(([name]) => name);
  const missing = names.filter((name) => !Number.isSafeInteger(limits[name]?.initial));
  const stale = Object.keys(limits).filter((name) => !names.includes(name));
  if (missing.length || stale.length)
    throw new Error(
      `Size budget must list exactly the public entries and consumers (missing: ${missing.join(", ") || "none"}; stale: ${stale.join(", ") || "none"})`,
    );
}

const gzip = (bytes: ArrayBuffer) => Bun.gzipSync(new Uint8Array(bytes)).byteLength;

async function bundleSizes(source: string): Promise<{ initial: number; lazy: number }> {
  const directory = await mkdtemp(join(tmpdir(), "meowtail-size-"));
  try {
    await writeFile(join(directory, "consumer.ts"), source + "\n");
    const result = await Bun.build({
      entrypoints: [join(directory, "consumer.ts")],
      outdir: join(directory, "out"),
      target: "browser",
      format: "esm",
      minify: true,
      splitting: true,
      metafile: true,
    });
    if (!result.success) throw new Error(result.logs.map((log) => log.message).join("\n"));
    const outputs = result.metafile!.outputs;
    const key = (path: string) => resolve(directory, "out", path);
    const graph = new Map(Object.entries(outputs).map(([path, output]) => [key(path), output]));
    const entry = [...graph].find(([, output]) => output.entryPoint)![0];
    const initial = new Set<string>();
    const pending = [entry];
    while (pending.length) {
      const path = pending.pop()!;
      if (initial.has(path)) continue;
      initial.add(path);
      for (const imported of graph.get(path)?.imports ?? [])
        if (imported.kind !== "dynamic-import") pending.push(key(imported.path));
    }
    const sizes = { initial: 0, lazy: 0 };
    for (const output of result.outputs) {
      // Compress each chunk separately: each one is served as its own file.
      sizes[initial.has(resolve(output.path)) ? "initial" : "lazy"] += gzip(
        await output.arrayBuffer(),
      );
    }
    return sizes;
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

for (const [name, source] of targets) {
  const sizes =
    source === null
      ? { initial: gzip(await Bun.file(Bun.resolveSync(name, root)).arrayBuffer()), lazy: 0 }
      : await bundleSizes(source);
  if (measure) {
    console.log(`${name} initial ${sizes.initial} lazy ${sizes.lazy}`);
    continue;
  }
  const limit = limits[name]!;
  const over =
    sizes.initial > limit.initial || sizes.lazy > (limit.lazy ?? 0) ? "  OVER BUDGET" : "";
  console.log(
    `${name} initial ${sizes.initial} / ${limit.initial}` +
      (limit.lazy === undefined && sizes.lazy === 0
        ? ""
        : `, lazy ${sizes.lazy} / ${limit.lazy ?? 0}`) +
      ` gzip bytes${over}`,
  );
  if (over) process.exitCode = 1;
}
