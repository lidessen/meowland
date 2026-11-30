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
  test("searches registry categories and component behaviors", async () => {
    const block = await run("search", "forms");
    expect(block.exitCode).toBe(0);
    expect(block.stdout).toContain("[block] form-card");
    const component = await run("search", "createListbox");
    expect(component.exitCode).toBe(0);
    expect(component.stdout).toContain("[component] choice-select");
    expect((await run("search", "workbench", "frame")).stdout).toContain("[block] workbench-shell");
    expect((await run("search", "theme")).stdout).toContain("[theme] ottr");
  });

  test("views a registry block and a component by symbol", async () => {
    const block = await run("view", "task-workbench");
    expect(block.exitCode).toBe(0);
    expect(block.stdout).toContain("Title: Task Workbench");
    expect(block.stdout).toContain("Categories: workbench, tasks");
    expect(block.stdout).toContain("Registry dependencies: console-parts");
    expect(block.stdout).toContain("blocks/task-workbench.tsx");
    const component = await run("view", "ChoiceSelect");
    expect(component.exitCode).toBe(0);
    expect(component.stdout).toContain("Symbol: ChoiceSelect");
    expect(component.stdout).toContain("Parts:");
    expect(component.stdout).toContain("Options:");
    expect(component.stdout).toContain("Props:");
    expect(component.stdout).toContain("Example: choice-select");
    expect((await run("view", "choice-select")).stdout).toContain("Symbol: ChoiceSelect");
    expect((await run("view", "missing")).exitCode).toBe(1);
  });
});
