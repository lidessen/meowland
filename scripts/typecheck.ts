import { join, resolve } from "node:path";

const root = resolve(import.meta.dir, "..");
const flags = process.argv.slice(2);
const unknown = flags.filter((flag) => flag !== "--tsc" && flag !== "--bun");
if (unknown.length) throw new Error("Unknown option: " + unknown.join(", "));
if (flags.includes("--tsc") && flags.includes("--bun"))
  throw new Error("Choose either --tsc or --bun");

const mode = flags.includes("--tsc")
  ? "tsc"
  : flags.includes("--bun")
    ? "bun"
    : supportsNativeCheck()
      ? "bun"
      : "tsc";
if (mode === "bun" && !supportsNativeCheck())
  throw new Error("bun check requires Bun 1.5.0 or newer");

function supportsNativeCheck(): boolean {
  const [major = 0, minor = 0] = Bun.version.split(".").map(Number);
  return major > 1 || (major === 1 && minor >= 5);
}

async function run(command: string[], message: string): Promise<void> {
  const child = Bun.spawn(command, { cwd: root, stdout: "inherit", stderr: "inherit" });
  if ((await child.exited) !== 0) throw new Error(message);
}

await run(
  [
    process.execPath,
    join(root, "scripts/build.ts"),
    "--check",
    ...(mode === "bun" ? ["--bun"] : []),
  ],
  "Build project typecheck failed",
);

for (const project of [
  "packages/meowtail/tsconfig.json",
  "packages/meowbook/tsconfig.json",
  "tsconfig.scripts.json",
  "examples/browser/tsconfig.json",
  "examples/presentation/tsconfig.json",
  "examples/image-loading/tsconfig.json",
  "examples/sunshine-welcome/tsconfig.json",
  "examples/protecting-pandas/tsconfig.json",
  "apps/showcase/tsconfig.json",
  "apps/docs/tsconfig.json",
]) {
  await run(
    mode === "bun"
      ? [process.execPath, "check", "--no-script", "-p", project]
      : [process.execPath, join(root, "node_modules/typescript/bin/tsc"), "-p", project],
    project + (mode === "bun" ? " bun check failed" : " TypeScript compilation failed"),
  );
}
