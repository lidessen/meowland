import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import meowtail from "../packages/meowtail/package.json";
import budget from "../packages/meowtail/size-budget.json";

/**
 * Checks the gzip size of each public Meowtail entry, two minimal consumers, and eight
 * representative consumer fixture files
 * (`packages/meowtail/tests/fixtures/size-budget/*.{ts,tsx}`).
 * The group fixtures assemble static style groups for their known form and dashboard pages; the
 * other fixtures use the full theme.
 *
 * Each target is bundled for the browser with code splitting, the way an app bundler serves it.
 * `initial` is what loads with the import: the entry chunk and every chunk it imports statically.
 * `lazy` is everything behind a dynamic `import()`, such as syntax grammars and the diagram
 * renderer, which loads only when a page uses it. A JSON entry has only an initial size.
 *
 * Pass `--attribute` to print an opt-in per-module breakdown from the Bun.build metafile,
 * separating `initial` and `lazy` chunks/modules. Per-module attribution figures are minified,
 * un-gzipped bytes (not gzipped), while the entry totals and budgets remain gzipped bytes.
 *
 * Pass `--scope package` or `--scope consumer` to check only one group. Normal check runs end with
 * a summary that counts passed and over-budget entries separately for package and consumer targets;
 * when `--scope` is set, the summary reports only the selected group.
 */

const USAGE = `Usage: bun scripts/size-budget.ts [options]

Options:
  --measure       Print measured gzipped entry sizes without enforcing budgets.
  --attribute     Print opt-in initial vs lazy per-module bundle attribution from the metafile.
                  Note: per-module breakdown values are minified, un-gzipped bytes (not gzipped).
                  Entry totals and budgets remain gzipped bytes.
  --scope <kind>  Check only one group: "package" (public Meowtail entries) or "consumer"
                  (entries named consumer:*). Accepts --scope=<kind> as well.
  --entry <name>  Filter attribution output to a specific entry (repeatable; requires --attribute;
                  must belong to --scope when --scope is given).
  --top <n>       Show the top N modules per initial/lazy section (default: 15; requires --attribute).
  -h, --help      Show this help message.
`;

export type Scope = "package" | "consumer";

export interface CliOptions {
  help: boolean;
  measure: boolean;
  attribute: boolean;
  entries: string[];
  top: number;
  scope: Scope | undefined;
}

export function parseArgs(args: string[]): CliOptions {
  const options: CliOptions = {
    help: false,
    measure: false,
    attribute: false,
    entries: [],
    top: 15,
    scope: undefined,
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
    } else if (arg === "--scope" || arg.startsWith("--scope=")) {
      const value = arg === "--scope" ? args[++i] : arg.slice("--scope=".length);
      if (!value || value.startsWith("-"))
        throw new Error("Missing value for --scope (expected: package or consumer)");
      if (value !== "package" && value !== "consumer")
        throw new Error(`Invalid --scope value: ${value} (expected: package or consumer)`);
      options.scope = value;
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

export function scopeOfEntry(name: string): Scope {
  return name.startsWith("consumer:") ? "consumer" : "package";
}

export function selectTargets<T extends readonly [string, ...unknown[]]>(
  targets: readonly T[],
  options: Pick<CliOptions, "scope" | "entries">,
): T[] {
  const known = new Set(targets.map(([name]) => name));
  const unknown = options.entries.filter((name) => !known.has(name));
  if (unknown.length)
    throw new Error(
      `Unknown entry for --entry: ${unknown.join(", ")} (available: ${[...known].join(", ")})`,
    );
  if (options.scope) {
    const mismatched = options.entries.filter((name) => scopeOfEntry(name) !== options.scope);
    if (mismatched.length)
      throw new Error(
        `--entry ${mismatched.map((name) => `"${name}"`).join(", ")} is outside --scope ${options.scope}`,
      );
  }
  const requested = new Set(options.entries);
  const selected = targets.filter(
    ([name]) =>
      (!options.scope || scopeOfEntry(name) === options.scope) &&
      (requested.size === 0 || requested.has(name)),
  );
  if (selected.length === 0) {
    const filters = [
      options.scope ? `--scope ${options.scope}` : "",
      options.entries.length > 0 ? `--entry ${options.entries.join(", ")}` : "",
    ].filter(Boolean);
    throw new Error(`Empty selection${filters.length ? ` for ${filters.join(" ")}` : ""}`);
  }
  return selected;
}

export type Limit = { initial: number; lazy?: number };

export interface EntrySizes {
  initial: number;
  lazy: number;
}

export function isOverBudget(sizes: EntrySizes, limit: Limit): boolean {
  return sizes.initial > limit.initial || sizes.lazy > (limit.lazy ?? 0);
}

export function formatMeasureLine(name: string, sizes: EntrySizes): string {
  return `${name} initial ${sizes.initial} lazy ${sizes.lazy}`;
}

export function formatCheckLine(name: string, sizes: EntrySizes, limit: Limit): string {
  return (
    `${name} initial ${sizes.initial} / ${limit.initial}` +
    (limit.lazy === undefined && sizes.lazy === 0
      ? ""
      : `, lazy ${sizes.lazy} / ${limit.lazy ?? 0}`) +
    ` gzip bytes${isOverBudget(sizes, limit) ? "  OVER BUDGET" : ""}`
  );
}

export type ScopeCounts = Record<Scope, { passed: number; failed: number }>;

export interface CheckOutcome {
  name: string;
  overBudget: boolean;
}

export function summarizeOutcomes(outcomes: readonly CheckOutcome[]): ScopeCounts {
  const counts: ScopeCounts = {
    package: { passed: 0, failed: 0 },
    consumer: { passed: 0, failed: 0 },
  };
  for (const outcome of outcomes) {
    const bucket = counts[scopeOfEntry(outcome.name)];
    if (outcome.overBudget) bucket.failed++;
    else bucket.passed++;
  }
  return counts;
}

export function formatSummary(counts: ScopeCounts, scope?: Scope): string {
  const scopes: readonly Scope[] = scope ? [scope] : ["package", "consumer"];
  return [
    "summary:",
    ...scopes.map(
      (kind) => `  ${kind}: ${counts[kind].passed} passed, ${counts[kind].failed} over budget`,
    ),
  ].join("\n");
}

const root = resolve(import.meta.dir, "..");
const resolveFrom = (specifier: string) => JSON.stringify(Bun.resolveSync(specifier, root));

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
  | { kind: "asset" }
  | { kind: "inline"; source: string }
  | { kind: "file"; path: string };
export type SizeTarget = [name: string, input: TargetInput];

function buildTargets(): SizeTarget[] {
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
  return [
    ...Object.keys(meowtail.exports).map((entry): SizeTarget => {
      const name = entry === "." ? "meowtail" : `meowtail${entry.slice(1)}`;
      return [
        name,
        name.endsWith(".json") || name.endsWith(".css")
          ? { kind: "asset" }
          : { kind: "inline", source: `export * from ${resolveFrom(name)};` },
      ];
    }),
    ...Object.entries(consumers).map(([name, source]): SizeTarget => [
      name,
      { kind: "inline", source },
    ]),
    ...Object.entries(consumerFixtures).map(([name, path]): SizeTarget => [
      name,
      { kind: "file", path },
    ]),
  ];
}

function validateBudgets(targets: readonly SizeTarget[], limits: Record<string, Limit>): void {
  const names = targets.map(([name]) => name);
  const missing = names.filter((name) => !Number.isSafeInteger(limits[name]?.initial));
  const stale = Object.keys(limits).filter((name) => !names.includes(name));
  if (missing.length || stale.length)
    throw new Error(
      `Size budget must list exactly the public entries and consumers (missing: ${missing.join(", ") || "none"}; stale: ${stale.join(", ") || "none"})`,
    );
}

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

async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    console.log(USAGE);
    return;
  }
  const { measure, attribute } = options;
  const targets = buildTargets();
  const limits: Record<string, Limit> = budget.gzipBytes;
  if (!measure) validateBudgets(targets, limits);
  const selectedTargets = selectTargets(targets, options);
  const outcomes: CheckOutcome[] = [];
  for (const [name, input] of selectedTargets) {
    let rawAssetBytes: number | undefined;
    const sizes: { initial: number; lazy: number; attribution?: BundleAttribution } =
      input.kind === "asset"
        ? await (async () => {
            const bytes = await Bun.file(Bun.resolveSync(name, root)).arrayBuffer();
            rawAssetBytes = bytes.byteLength;
            return { initial: gzip(bytes), lazy: 0 };
          })()
        : await bundleSizes(input, attribute);
    if (measure) {
      console.log(formatMeasureLine(name, sizes));
    } else {
      const limit = limits[name]!;
      const overBudget = isOverBudget(sizes, limit);
      console.log(formatCheckLine(name, sizes, limit));
      outcomes.push({ name, overBudget });
      if (overBudget) process.exitCode = 1;
    }
    if (attribute) {
      if (sizes.attribution) {
        console.log(
          "  attribution (minified, un-gzipped bytes; entry totals above are gzipped bytes):",
        );
        printBucket("initial", sizes.attribution.initial, options.top);
        printBucket("lazy", sizes.attribution.lazy, options.top);
      } else if (rawAssetBytes !== undefined) {
        console.log(
          `  attribution: single static asset (${rawAssetBytes} raw un-gzipped bytes; no module graph; entry total above is gzipped bytes)`,
        );
      }
    }
  }
  if (!measure) console.log(formatSummary(summarizeOutcomes(outcomes), options.scope));
}

if (import.meta.main) await main();
