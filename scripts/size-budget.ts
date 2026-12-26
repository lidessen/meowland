import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import meowtail from "../packages/meowtail/package.json";
import budget from "../packages/meowtail/size-budget.json";

/**
 * Checks the gzip size of each public Meowtail entry, two minimal consumers, and four
 * representative consumer fixture files (`packages/meowtail/tests/fixtures/size-budget/*.tsx`).
 *
 * Each target is bundled for the browser with code splitting, the way an app bundler serves it.
 * `initial` is what loads with the import: the entry chunk and every chunk it imports statically.
 * `lazy` is everything behind a dynamic `import()`, such as syntax grammars and the diagram
 * renderer, which loads only when a page uses it. A JSON entry has only an initial size.
 *
 * Pass `--attribute` to print an opt-in per-module breakdown from the Bun.build metafile,
 * separating `initial` and `lazy` chunks/modules. Per-module attribution figures are minified,
 * un-gzipped bytes (not gzipped), while the entry totals and budgets remain gzipped bytes.
 */

const USAGE = `Usage: bun scripts/size-budget.ts [options]

Options:
  --measure       Print measured gzipped entry sizes without enforcing budgets.
  --attribute     Print opt-in initial vs lazy per-module bundle attribution from the metafile.
                  Note: per-module breakdown values are minified, un-gzipped bytes (not gzipped).
                  Entry totals and budgets remain gzipped bytes.
  --entry <name>  Filter attribution output to a specific entry (repeatable; requires --attribute).
  --top <n>       Show the top N modules per initial/lazy section (default: 15; requires --attribute).
  -h, --help      Show this help message.
`;

interface CliOptions {
  help: boolean;
  measure: boolean;
  attribute: boolean;
  entries: string[];
  top: number;
}

function parseArgs(args: string[]): CliOptions {
  const options: CliOptions = {
    help: false,
    measure: false,
    attribute: false,
    entries: [],
    top: 15,
  };
  let hasTop = false;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]!;
    if (arg === "-h" || arg === "--help") {
      options.help = true;
    } else if (arg === "--measure") {
      options.measure = true;
    } else if (arg === "--attribute") {
      options.attribute = true;
    } else if (arg === "--entry") {
      const value = args[++i];
      if (!value || value.startsWith("-")) throw new Error("Missing value for --entry");
      options.entries.push(value);
    } else if (arg === "--top") {
      const value = args[++i];
      const parsed = value === undefined ? Number.NaN : Number(value);
      if (!Number.isSafeInteger(parsed) || parsed <= 0)
        throw new Error(`--top must be a positive integer (received: ${value ?? "none"})`);
      options.top = parsed;
      hasTop = true;
    } else {
      throw new Error(`Unknown argument: ${arg}\n\n${USAGE}`);
    }
  }
  if (!options.attribute && (options.entries.length > 0 || hasTop)) {
    throw new Error("--entry and --top require --attribute");
  }
  return options;
}

const root = resolve(import.meta.dir, "..");
const options = parseArgs(process.argv.slice(2));
if (options.help) {
  console.log(USAGE);
  process.exit(0);
}
const { measure, attribute } = options;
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
/** Type-checked, runtime-tested consumer fixture files using public package imports. */
const consumerFixtures: Record<string, string> = {
  "consumer:form-groups": resolve(
    root,
    "packages/meowtail/tests/fixtures/size-budget/form-groups.tsx",
  ),
  "consumer:dashboard-groups": resolve(
    root,
    "packages/meowtail/tests/fixtures/size-budget/dashboard-groups.tsx",
  ),
  "consumer:form": resolve(root, "packages/meowtail/tests/fixtures/size-budget/form.tsx"),
  "consumer:dashboard": resolve(root, "packages/meowtail/tests/fixtures/size-budget/dashboard.tsx"),
  "consumer:agent-session": resolve(
    root,
    "packages/meowtail/tests/fixtures/size-budget/agent-session.tsx",
  ),
  "consumer:desktop": resolve(root, "packages/meowtail/tests/fixtures/size-budget/desktop.tsx"),
  "consumer:json-full": resolve(root, "packages/meowtail/tests/fixtures/size-budget/json-full.ts"),
  "consumer:json-controls": resolve(
    root,
    "packages/meowtail/tests/fixtures/size-budget/json-controls.ts",
  ),
};
type TargetInput =
  | { kind: "json" }
  | { kind: "inline"; source: string }
  | { kind: "file"; path: string };
const targets: [name: string, input: TargetInput][] = [
  ...Object.keys(meowtail.exports).map((entry): [string, TargetInput] => {
    const name = entry === "." ? "meowtail" : `meowtail${entry.slice(1)}`;
    return [
      name,
      name.endsWith(".json")
        ? { kind: "json" }
        : { kind: "inline", source: `export * from ${resolveFrom(name)};` },
    ];
  }),
  ...Object.entries(consumers).map(([name, source]): [string, TargetInput] => [
    name,
    { kind: "inline", source },
  ]),
  ...Object.entries(consumerFixtures).map(([name, path]): [string, TargetInput] => [
    name,
    { kind: "file", path },
  ]),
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

const selectedTargets =
  options.entries.length === 0
    ? targets
    : (() => {
        const known = new Set(targets.map(([name]) => name));
        const unknown = options.entries.filter((name) => !known.has(name));
        if (unknown.length)
          throw new Error(
            `Unknown entry for --entry: ${unknown.join(", ")} (available: ${[...known].join(", ")})`,
          );
        const requested = new Set(options.entries);
        return targets.filter(([name]) => requested.has(name));
      })();

interface BucketAttribution {
  chunks: number;
  chunkBytes: number;
  moduleBytes: number;
  modules: { path: string; bytes: number }[];
}

interface BundleAttribution {
  initial: BucketAttribution;
  lazy: BucketAttribution;
}

const gzip = (bytes: ArrayBuffer) => Bun.gzipSync(new Uint8Array(bytes)).byteLength;

function buildBucket(
  chunks: number,
  chunkBytes: number,
  totals: Map<string, number>,
): BucketAttribution {
  const modules = [...totals.entries()]
    .map(([path, bytes]) => ({ path, bytes }))
    .sort((a, b) => b.bytes - a.bytes || a.path.localeCompare(b.path, "en"));
  const moduleBytes = modules.reduce((sum, item) => sum + item.bytes, 0);
  return { chunks, chunkBytes, moduleBytes, modules };
}

async function bundleSizes(
  input: { kind: "inline"; source: string } | { kind: "file"; path: string },
  includeAttribution: boolean,
): Promise<{ initial: number; lazy: number; attribution?: BundleAttribution }> {
  const directory = await mkdtemp(join(tmpdir(), "meowtail-size-"));
  try {
    const entrypoint =
      input.kind === "file"
        ? input.path
        : await (async () => {
            const path = join(directory, "consumer.ts");
            await writeFile(path, input.source + "\n");
            return path;
          })();
    const result = await Bun.build({
      entrypoints: [entrypoint],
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
    if (!includeAttribution) return sizes;
    const initialModules = new Map<string, number>();
    const lazyModules = new Map<string, number>();
    let initialChunks = 0;
    let lazyChunks = 0;
    let initialChunkBytes = 0;
    let lazyChunkBytes = 0;
    for (const [path, output] of graph) {
      const isInitial = initial.has(path);
      const target = isInitial ? initialModules : lazyModules;
      if (isInitial) {
        initialChunks++;
        initialChunkBytes += output.bytes;
      } else {
        lazyChunks++;
        lazyChunkBytes += output.bytes;
      }
      for (const [modulePath, info] of Object.entries(output.inputs)) {
        target.set(modulePath, (target.get(modulePath) ?? 0) + info.bytesInOutput);
      }
    }
    return {
      ...sizes,
      attribution: {
        initial: buildBucket(initialChunks, initialChunkBytes, initialModules),
        lazy: buildBucket(lazyChunks, lazyChunkBytes, lazyModules),
      },
    };
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

function printBucket(label: "initial" | "lazy", bucket: BucketAttribution, top: number): void {
  const count = bucket.modules.length;
  const shown = Math.min(count, top);
  const overhead = bucket.chunkBytes - bucket.moduleBytes;
  const overheadNote = overhead === 0 ? "" : `, ${overhead} chunk overhead`;
  const showingNote = count === 0 ? "" : ` (showing top ${shown} of ${count})`;
  console.log(
    `    ${label}: ${bucket.chunks} chunk${bucket.chunks === 1 ? "" : "s"}, ` +
      `${bucket.chunkBytes} minified un-gzipped bytes (${bucket.moduleBytes} in modules${overheadNote}), ` +
      `${count} module${count === 1 ? "" : "s"}${showingNote}`,
  );
  for (const item of bucket.modules.slice(0, shown)) {
    console.log(`      ${String(item.bytes).padStart(7)}  ${item.path}`);
  }
  if (count > shown) {
    const rest = bucket.modules.slice(shown).reduce((sum, item) => sum + item.bytes, 0);
    const remaining = count - shown;
    console.log(
      `      ... ${remaining} more module${remaining === 1 ? "" : "s"} (${rest} minified un-gzipped bytes)`,
    );
  }
}

for (const [name, input] of selectedTargets) {
  let rawJsonBytes: number | undefined;
  const sizes: { initial: number; lazy: number; attribution?: BundleAttribution } =
    input.kind === "json"
      ? await (async () => {
          const bytes = await Bun.file(Bun.resolveSync(name, root)).arrayBuffer();
          rawJsonBytes = bytes.byteLength;
          return { initial: gzip(bytes), lazy: 0 };
        })()
      : await bundleSizes(input, attribute);
  if (measure) {
    console.log(`${name} initial ${sizes.initial} lazy ${sizes.lazy}`);
  } else {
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
  if (attribute) {
    if (sizes.attribution) {
      console.log(
        "  attribution (minified, un-gzipped bytes; entry totals above are gzipped bytes):",
      );
      printBucket("initial", sizes.attribution.initial, options.top);
      printBucket("lazy", sizes.attribution.lazy, options.top);
    } else if (rawJsonBytes !== undefined) {
      console.log(
        `  attribution: single JSON asset (${rawJsonBytes} raw un-gzipped bytes; no module graph; entry total above is gzipped bytes)`,
      );
    }
  }
}
