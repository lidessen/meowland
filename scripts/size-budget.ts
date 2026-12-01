import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import meowtail from "../packages/meowtail/package.json";
import budget from "../packages/meowtail/size-budget.json";

const root = resolve(import.meta.dir, "..");
const measure = process.argv.includes("--measure");
const publicEntries = Object.keys(meowtail.exports).map((entry) =>
  entry === "." ? "meowtail" : `meowtail${entry.slice(1)}`,
);
const entries = [
  ...publicEntries.map((entry) => [entry, undefined] as const),
  ["meowtail:Button", "Button"] as const,
];
const limits: Record<string, number> = budget.gzipBytes;

if (
  !measure &&
  (entries.some(([name]) => !Number.isSafeInteger(limits[name]) || limits[name]! <= 0) ||
    Object.keys(limits).length !== entries.length)
) {
  throw new Error("Size budget must cover each public entry and the Button consumer");
}

const directory = await mkdtemp(join(tmpdir(), "meowtail-size-"));
const input = join(directory, "consumer.ts");
const gzipBytes = (bytes: ArrayBuffer) => Bun.gzipSync(new Uint8Array(bytes)).byteLength;
try {
  for (const [name, component] of entries) {
    const file = Bun.resolveSync(component ? "meowtail" : name, root);
    let size: number;
    if (file.endsWith(".json")) size = gzipBytes(await Bun.file(file).arrayBuffer());
    else {
      const specifier = JSON.stringify(file);
      await writeFile(input, `export ${component ? `{ ${component} }` : "*"} from ${specifier};\n`);
      const result = await Bun.build({
        entrypoints: [input],
        target: "browser",
        format: "esm",
        minify: true,
      });
      if (!result.success) throw new Error(result.logs.map((log) => log.message).join("\n"));
      // Compress each output separately to account for individually served files.
      const sizes = await Promise.all(
        result.outputs.map(async (output) => gzipBytes(await output.arrayBuffer())),
      );
      size = sizes.reduce((total, bytes) => total + bytes, 0);
    }
    const limit = limits[name];
    console.log(measure ? `${name} ${size}` : `${name} ${size} / ${limit} gzip bytes`);
    if (!measure && size > limit!) process.exitCode = 1;
  }
} finally {
  await rm(directory, { recursive: true, force: true });
}
