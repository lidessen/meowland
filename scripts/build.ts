import { chmod, cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, extname, join, resolve } from "node:path";
import { compactCssTemplates } from "./css-templates";
import { rewriteRelativeImports } from "./esm-specifiers";
import {
  hoistSharedPartRefs,
  hoistSharedUiTokenRefs,
  inlineStaticOptionsCalls,
} from "./theme-build";

const root = resolve(import.meta.dir, "..");
const allPackages = ["meowjsx", "meowcss", "meowtail", "meowslides", "meowpress", "meowbook"];
const selected = process.argv.indexOf("--package");
const packages = selected < 0 ? allPackages : [process.argv[selected + 1]!];
if (packages.some((name) => !allPackages.includes(name))) throw new Error("Unknown package");
const checking = process.argv.includes("--check");
const nativeCheck = process.argv.includes("--bun");

if (nativeCheck && !checking) throw new Error("--bun requires --check");
if (nativeCheck && !supportsNativeCheck()) throw new Error("bun check requires Bun 1.5.0 or newer");

function supportsNativeCheck(): boolean {
  const [major = 0, minor = 0] = Bun.version.split(".").map(Number);
  return major > 1 || (major === 1 && minor >= 5);
}

async function checkProject(config: string, message: string, noEmit = false): Promise<void> {
  const command = nativeCheck
    ? [process.execPath, "check", "--no-script", "-p", config]
    : [
        process.execPath,
        join(root, "node_modules/typescript/bin/tsc"),
        "-p",
        config,
        ...(noEmit ? ["--noEmit"] : []),
      ];
  const child = Bun.spawn(command, { cwd: root, stdout: "inherit", stderr: "inherit" });
  if ((await child.exited) !== 0) throw new Error(message);
}

async function files(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  return (
    await Promise.all(
      entries.map(async (entry) => {
        const file = join(directory, entry.name);
        return entry.isDirectory() ? files(file) : [file];
      }),
    )
  ).flat();
}

if (checking && selected < 0) {
  for (const config of [
    "meowjsx/tsconfig.core.json",
    "meowjsx/tsconfig.renderer.json",
    "meowjsx/tsconfig.web.json",
    "meowcss/tsconfig.core.json",
  ]) {
    await checkProject(join(root, "packages", config), config + " environment check failed");
  }
}

for (const name of packages) {
  const directory = join(root, "packages", name);
  if (!checking) await rm(join(directory, "dist"), { recursive: true, force: true });
  if (checking) {
    await checkProject(
      join(directory, "tsconfig.build.json"),
      name + " TypeScript compilation failed",
      true,
    );
    continue;
  }
  const child = Bun.spawn(
    [
      process.execPath,
      join(root, "node_modules/typescript/bin/tsc"),
      "-p",
      join(directory, "tsconfig.build.json"),
    ],
    { cwd: root, stdout: "inherit", stderr: "inherit" },
  );
  if ((await child.exited) !== 0) throw new Error(name + " TypeScript compilation failed");
  for (const source of await files(join(directory, "src"))) {
    if ([".ts", ".tsx"].includes(extname(source))) continue;
    const target = join(directory, "dist", source.slice(directory.length + 1));
    await mkdir(dirname(target), { recursive: true });
    await cp(source, target);
  }
  // Preserve one ESM module graph while making emitted relative imports usable in Node, and ship
  // css templates without the comments and indentation kept in source.
  const distFiles = await files(join(directory, "dist"));
  for (const file of distFiles) {
    if (!file.endsWith(".js") && !file.endsWith(".d.ts")) continue;
    const original = await readFile(file, "utf8");
    let updated = await rewriteRelativeImports(file, original);
    if (updated !== original) await writeFile(file, updated);
  }
  const themeDir = join(directory, "dist", "src", "theme");
  for (const file of distFiles) {
    if (!file.endsWith(".js")) continue;
    const original = await readFile(file, "utf8");
    let updated = original;
    if (name === "meowtail" && file.startsWith(themeDir)) {
      updated = await inlineStaticOptionsCalls(file, updated);
    }
    updated = compactCssTemplates(file, updated);
    if (updated !== original) await writeFile(file, updated);
  }
  if (name === "meowtail") {
    const themeJsFiles = distFiles.filter(
      (file) => file.startsWith(themeDir) && file.endsWith(".js"),
    );
    await hoistSharedUiTokenRefs(themeDir, themeJsFiles);
    await hoistSharedPartRefs(themeDir, themeJsFiles);
    const staticCssChild = Bun.spawn([process.execPath, join(root, "scripts/static-css.ts")], {
      cwd: root,
      stdout: "inherit",
      stderr: "inherit",
    });
    if ((await staticCssChild.exited) !== 0)
      throw new Error("meowtail static CSS generation failed");
    const cdnBuild = await Bun.build({
      entrypoints: [join(directory, "dist/src/cdn/index.js")],
      outdir: join(directory, "dist"),
      naming: "cdn.js",
      target: "browser",
      format: "esm",
      minify: true,
      splitting: false,
    });
    if (!cdnBuild.success) {
      throw new Error(
        `meowtail CDN bundle build failed:\n${cdnBuild.logs.map((log) => log.message).join("\n")}`,
      );
    }
  }
  const manifest = JSON.parse(await readFile(join(directory, "package.json"), "utf8")) as {
    bin?: Record<string, string>;
  };
  for (const executable of Object.values(manifest.bin ?? {})) {
    await chmod(resolve(directory, executable), 0o755);
  }
}

if (checking && selected < 0) {
  for (const name of ["meowcss", "meowtail", "meowslides"]) {
    await checkProject(
      join(root, "packages", name, "tsconfig.types.json"),
      name + " public type contracts failed",
    );
  }
}
