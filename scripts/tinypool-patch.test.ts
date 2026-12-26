import { afterAll, describe, expect, test } from "bun:test";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

interface ChildProcessLike {
  connected: boolean;
  exitCode: number | null;
  signalCode: NodeJS.Signals | null;
  emit(event: string, ...args: unknown[]): boolean;
  kill(signal?: NodeJS.Signals | number): boolean;
}

interface ProcessWorkerLike {
  process: ChildProcessLike;
  terminate(): Promise<void>;
}

interface TinypoolLike {
  threads: ProcessWorkerLike[];
  on(event: "error", listener: (error: unknown) => void): void;
  run<T>(task: unknown, options: { name: string }): Promise<T>;
  recycleWorkers(): Promise<void>;
  destroy(): Promise<void>;
}

type TinypoolConstructor = new (options: {
  filename: string;
  minThreads: number;
  maxThreads: number;
  runtime: "child_process";
  env: NodeJS.ProcessEnv;
}) => TinypoolLike;

const root = resolve(import.meta.dir, "..");
const patchPath = "patches/tinypool@2.2.0.patch";
const tempDir = mkdtempSync(join(tmpdir(), "meowland-tinypool-patch-"));
const workerFile = join(tempDir, "worker.mjs");
writeFileSync(
  workerFile,
  "export function ping(value) {\n  return value;\n}\nexport function die() {\n  process.exit(1);\n}\n",
);
const workerUrl = pathToFileURL(workerFile).href;

afterAll(() => {
  rmSync(tempDir, { recursive: true, force: true });
});

async function loadTinypool(): Promise<TinypoolConstructor> {
  const entry = pathToFileURL(resolve(root, "node_modules/tinypool/dist/index.js")).href;
  const mod = (await import(entry)) as { default: TinypoolConstructor };
  return mod.default;
}

function createPool(Tinypool: TinypoolConstructor, size: number): TinypoolLike {
  return new Tinypool({
    filename: workerUrl,
    minThreads: size,
    maxThreads: size,
    runtime: "child_process",
    env: process.env,
  });
}

describe("tinypool@2.2.0 ProcessWorker teardown patch", () => {
  test("declares the patch in package.json and bun.lock", () => {
    const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as {
      patchedDependencies?: Record<string, string>;
    };
    const lock = readFileSync(join(root, "bun.lock"), "utf8");
    expect(pkg.patchedDependencies?.["tinypool@2.2.0"]).toBe(patchPath);
    expect(lock).toContain(`"tinypool@2.2.0": "${patchPath}"`);
    expect(existsSync(join(root, patchPath))).toBe(true);
  });

  test("does not recurse or respawn when kill() emits EPERM during destroy()", async () => {
    const Tinypool = await loadTinypool();
    const pool = createPool(Tinypool, 4);
    expect(await pool.run<number>(7, { name: "ping" })).toBe(7);

    const workers = pool.threads;
    const killCalls = workers.map(() => 0);
    let poolErrors = 0;
    pool.on("error", () => {
      poolErrors++;
    });
    workers.forEach((worker, index) => {
      worker.process.kill = () => {
        killCalls[index]++;
        worker.process.emit("error", Object.assign(new Error("kill EPERM"), { code: "EPERM" }));
        return false;
      };
    });

    await pool.destroy();

    expect(killCalls).toEqual([1, 1, 1, 1]);
    expect(poolErrors).toBe(0);
    expect(pool.threads.length).toBe(0);
    for (const worker of workers) {
      expect(worker.process.exitCode !== null || worker.process.signalCode !== null).toBe(true);
    }
  });

  test("does not recurse when kill() emits EPERM during recycleWorkers()", async () => {
    const Tinypool = await loadTinypool();
    const pool = createPool(Tinypool, 2);
    expect(await pool.run<number>(1, { name: "ping" })).toBe(1);

    const killCalls = pool.threads.map(() => 0);
    pool.threads.forEach((worker, index) => {
      worker.process.kill = () => {
        killCalls[index]++;
        worker.process.emit("error", Object.assign(new Error("kill EPERM"), { code: "EPERM" }));
        return false;
      };
    });

    await pool.recycleWorkers();
    expect(killCalls).toEqual([1, 1]);
    expect(await pool.run<number>(99, { name: "ping" })).toBe(99);
    await pool.destroy();
  });

  test("handles synchronous kill() throws and keeps destroy/terminate idempotent", async () => {
    const Tinypool = await loadTinypool();
    const pool = createPool(Tinypool, 2);
    expect(await pool.run<number>(2, { name: "ping" })).toBe(2);

    const [first] = pool.threads;
    for (const worker of pool.threads) {
      worker.process.kill = () => {
        throw Object.assign(new Error("kill EINVAL"), { code: "EINVAL" });
      };
    }

    await Promise.all([first.terminate(), first.terminate(), pool.destroy(), pool.destroy()]);
    expect(pool.threads.length).toBe(0);
  });

  test("still rejects running tasks when a worker exits unexpectedly before teardown", async () => {
    const Tinypool = await loadTinypool();
    const pool = createPool(Tinypool, 2);
    pool.on("error", () => {});

    await expect(pool.run(null, { name: "die" })).rejects.toThrow("Worker exited unexpectedly");
    await new Promise((resolveDone) => setTimeout(resolveDone, 50));
    await pool.destroy();
  });
});
