import { expect, test } from "bun:test";
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import "meowcss";

test("the realm sentinel is registered once by the public entry", () => {
  expect(Object.hasOwn(globalThis, Symbol.for("meowcss.realm"))).toBe(true);
});

test("loading a second meowcss module copy throws with importmap and ?external guidance", async () => {
  const duplicate = new URL("../../dist/src/realm.js?copy=2", import.meta.url).href;
  let failure: unknown;
  try {
    await import(duplicate);
  } catch (error) {
    failure = error;
  }
  expect(failure).toBeInstanceOf(Error);
  const message = (failure as Error).message;
  expect(message).toContain("Symbol.for('meowcss.realm')");
  expect(message).toMatch(/importmap/i);
  expect(message).toContain("?external");
  expect(message).toMatch(/same JavaScript realm/i);
});

test("bundlers keep the realm sentinel when splitting runtime entrypoints", async () => {
  const repoRoot = fileURLToPath(new URL("../../../..", import.meta.url));
  const cache = join(repoRoot, "node_modules", ".cache");
  await mkdir(cache, { recursive: true });
  const directory = await mkdtemp(join(cache, "meowcss-realm-"));
  try {
    await writeFile(join(directory, "root.ts"), 'export * from "meowcss";\n');
    await writeFile(join(directory, "jsx.ts"), 'export * from "meowcss/meowjsx";\n');
    await writeFile(join(directory, "web.ts"), 'export * from "meowcss/web";\n');
    const build = Bun.spawn(
      [
        process.execPath,
        "build",
        "root.ts",
        "jsx.ts",
        "web.ts",
        "--splitting",
        "--outdir",
        "out",
        "--target",
        "browser",
      ],
      { cwd: directory, stdout: "pipe", stderr: "pipe" },
    );
    const [stdout, stderr, exitCode] = await Promise.all([
      new Response(build.stdout).text(),
      new Response(build.stderr).text(),
      build.exited,
    ]);
    expect(exitCode).toBe(0);
    expect(stdout + stderr).not.toMatch(/Ignoring this import|no side effects/i);

    const out = join(directory, "out");
    const chunks = (await readdir(out, { recursive: true })).filter((file) => file.endsWith(".js"));
    const texts = await Promise.all(chunks.map((file) => readFile(join(out, file), "utf8")));
    expect(texts.some((text) => text.includes("meowcss.realm"))).toBe(true);

    const run = Bun.spawn(
      [
        process.execPath,
        "-e",
        [
          'const modules = await Promise.all(["./out/root.js", "./out/jsx.js", "./out/web.js"].map((path) => import(path)));',
          'if (!Object.hasOwn(globalThis, Symbol.for("meowcss.realm"))) throw new Error("missing realm sentinel");',
          'if (typeof modules[0].defineTheme !== "function") throw new Error("missing root defineTheme");',
          'if (typeof modules[1].defineTheme !== "function") throw new Error("missing JSX defineTheme");',
          'if (typeof modules[2].applyTheme !== "function") throw new Error("missing web applyTheme");',
        ].join(" "),
      ],
      { cwd: directory, stdout: "pipe", stderr: "pipe" },
    );
    const [runStdout, runStderr, runExit] = await Promise.all([
      new Response(run.stdout).text(),
      new Response(run.stderr).text(),
      run.exited,
    ]);
    expect(runStdout).toBe("");
    expect(runStderr).toBe("");
    expect(runExit).toBe(0);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
