import { describe, expect, test } from "bun:test";
import { resolve } from "node:path";
import { generate } from "./llms";

const root = resolve(import.meta.dir, "..");

describe("llms index", () => {
  test("generated files match the current sources", async () => {
    const expected = await generate();
    for (const path of ["packages/meowtail/llms.txt", "llms.txt"]) {
      expect(await Bun.file(resolve(root, path)).text()).toBe(expected);
    }
    const check = Bun.spawnSync(["bun", "scripts/llms.ts", "--check"], { cwd: root });
    expect(check.exitCode).toBe(0);
  });

  test("indexes every block and every catalog component", async () => {
    const index = await generate();
    const registry = await Bun.file(
      resolve(root, "packages/meowtail/registry/registry.json"),
    ).json();
    const catalog = await Bun.file(
      resolve(root, "packages/meowtail/registry/components-manifest.json"),
    ).json();
    for (const item of registry.items.filter(
      (item: { type: string }) => item.type === "registry:block",
    )) {
      expect(index).toContain(`- ${item.name} — ${item.title}:`);
      expect(index).toContain(`bun run meowland add ${item.name}`);
      for (const dependency of [
        ...(item.dependencies ?? []),
        ...(item.registryDependencies ?? []),
      ]) {
        expect(index.split("\n").find((line) => line.startsWith(`- ${item.name} —`))).toContain(
          dependency,
        );
      }
    }
    for (const item of catalog) expect(index).toContain(`- ${item.symbol} (${item.name}):`);
  });
});
