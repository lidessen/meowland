import { describe, expect, test } from "bun:test";
import { resolve } from "node:path";

const cli = resolve(import.meta.dir, "meowland.ts");

async function run(...args: string[]) {
  const child = Bun.spawn([process.execPath, cli, ...args], { stdout: "pipe", stderr: "pipe" });
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ]);
  return { stdout, stderr, exitCode };
}

describe("meowland discovery", () => {
  test("searches component behaviors", async () => {
    const component = await run("search", "createListbox");
    expect(component.exitCode).toBe(0);
    expect(component.stdout).toContain("[component] select");
  });

  test("views a component by symbol or name and rejects an unknown one", async () => {
    const component = await run("view", "Select");
    expect(component.exitCode).toBe(0);
    expect(component.stdout).toContain("Symbol: Select");
    expect(component.stdout).toContain("Parts:");
    expect(component.stdout).toContain("Options:");
    expect(component.stdout).toContain("Props:");
    expect(component.stdout).toContain("Example: choice-select");
    expect((await run("view", "select")).stdout).toContain("Symbol: Select");
    expect((await run("view", "missing")).exitCode).toBe(1);
  });

  test("no longer installs blocks", async () => {
    expect((await run("add", "form-card")).exitCode).toBe(1);
  });
});
