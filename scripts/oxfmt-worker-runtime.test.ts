import { afterAll, describe, expect, test } from "bun:test";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dir, "..");
const patchPath = "patches/oxfmt@0.73.0.patch";
const oxfmtBin = join(root, "node_modules/oxfmt/bin/oxfmt");
const oxfmtCli = join(root, "node_modules/oxfmt/dist/cli.js");
const tempDir = mkdtempSync(join(tmpdir(), "meowland-oxfmt-worker-runtime-"));
const probeFile = join(tempDir, "probe.mjs");
const htmlFile = join(tempDir, "fixture.html");
const mdFile = join(tempDir, "fixture.md");

writeFileSync(
  probeFile,
  [
    'import { syncBuiltinESMExports } from "node:module";',
    'import childProcess from "node:child_process";',
    'import workerThreads from "node:worker_threads";',
    "let forkCount = 0;",
    "let workerCount = 0;",
    "const origFork = childProcess.fork;",
    "childProcess.fork = function (...args) {",
    "  forkCount++;",
    "  return origFork.apply(this, args);",
    "};",
    "const OrigWorker = workerThreads.Worker;",
    "workerThreads.Worker = class extends OrigWorker {",
    "  constructor(...args) {",
    "    workerCount++;",
    "    super(...args);",
    "  }",
    "};",
    "syncBuiltinESMExports();",
    'process.on("exit", () => {',
    "  process.stdout.write(`\\n__PROBE__:${JSON.stringify({ forkCount, workerCount })}\\n`);",
    "});",
    "",
  ].join("\n"),
);

afterAll(() => {
  rmSync(tempDir, { recursive: true, force: true });
});

async function runOxfmt(args: string[]) {
  const child = Bun.spawn([process.execPath, "--preload", probeFile, oxfmtBin, ...args], {
    stdout: "pipe",
    stderr: "pipe",
  });
  const timer = setTimeout(() => child.kill("SIGKILL"), 8_000);
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ]);
  clearTimeout(timer);
  const match = stdout.match(/__PROBE__:(\{"forkCount":\d+,"workerCount":\d+\})/);
  const probe = match ? (JSON.parse(match[1]) as { forkCount: number; workerCount: number }) : null;
  return { stdout, stderr, exitCode, probe };
}

describe("oxfmt@0.73.0 worker_threads runtime patch", () => {
  test("declares only the oxfmt patch in package.json and bun.lock", () => {
    const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as {
      patchedDependencies?: Record<string, string>;
    };
    const lock = readFileSync(join(root, "bun.lock"), "utf8");
    expect(pkg.patchedDependencies).toEqual({ "oxfmt@0.73.0": patchPath });
    expect(lock).toContain(`"oxfmt@0.73.0": "${patchPath}"`);
    expect(lock).not.toContain("tinypool@2.2.0.patch");
    expect(existsSync(join(root, patchPath))).toBe(true);
    expect(existsSync(join(root, "patches/tinypool@2.2.0.patch"))).toBe(false);
  });

  test("patches the installed oxfmt CLI to use worker_threads", () => {
    const cli = readFileSync(oxfmtCli, "utf8");
    expect(cli).toContain('runtime: "worker_threads"');
    expect(cli).not.toContain('runtime: "child_process"');
  });

  test("checks and formats html via worker_threads without spawning child_process workers", async () => {
    writeFileSync(htmlFile, "<div>  <p>hi</p>  </div>\n");

    const badCheck = await runOxfmt(["--threads=2", "--check", htmlFile]);
    expect(badCheck.exitCode).toBe(1);
    expect(badCheck.probe?.forkCount).toBe(0);
    expect(badCheck.probe?.workerCount).toBeGreaterThan(0);

    const write = await runOxfmt(["--threads=2", "--write", htmlFile]);
    expect(write.exitCode).toBe(0);
    expect(write.probe?.forkCount).toBe(0);
    expect(write.probe?.workerCount).toBeGreaterThan(0);

    const cleanCheck = await runOxfmt(["--threads=2", "--check", htmlFile]);
    expect(cleanCheck.exitCode).toBe(0);
    expect(cleanCheck.probe?.forkCount).toBe(0);
    expect(cleanCheck.probe?.workerCount).toBeGreaterThan(0);
  });

  test("preserves check and write exit codes for markdown", async () => {
    writeFileSync(mdFile, "#   Heading\n");

    const badCheck = await runOxfmt(["--check", mdFile]);
    expect(badCheck.exitCode).toBe(1);
    expect(badCheck.probe?.forkCount).toBe(0);

    const write = await runOxfmt(["--write", mdFile]);
    expect(write.exitCode).toBe(0);
    expect(write.probe?.forkCount).toBe(0);

    const cleanCheck = await runOxfmt(["--check", mdFile]);
    expect(cleanCheck.exitCode).toBe(0);
    expect(cleanCheck.probe?.forkCount).toBe(0);
  });
});
