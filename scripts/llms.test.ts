import { describe, expect, test } from "bun:test";
import { resolve } from "node:path";
import { blocks } from "../packages/meowtail/blocks/catalog";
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
    const catalog = await Bun.file(
      resolve(root, "packages/meowtail/registry/components-manifest.json"),
    ).json();
    for (const block of blocks) {
      expect(index).toContain(`- ${block.name} — ${block.title}:`);
      const line = index.split("\n").find((entry) => entry.startsWith(`- ${block.name} —`))!;
      for (const file of block.files) expect(line).toContain(file);
    }
    for (const item of catalog) expect(index).toContain(`- ${item.symbol} (${item.name}):`);
  });
});
