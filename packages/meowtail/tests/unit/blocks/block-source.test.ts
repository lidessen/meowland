import { expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const blocks = resolve(import.meta.dir, "../../../blocks");
const sources = readdirSync(blocks)
  .filter((file) => file.endsWith(".tsx"))
  .map((file) => ({ file, text: readFileSync(resolve(blocks, file), "utf8") }));

test("no block watches the viewport for its sidebar shell", () => {
  const offenders = sources
    .filter(({ text }) => /\bmatchMedia\s*\(/.test(text))
    .map(({ file }) => file);
  expect(offenders).toEqual([]);
});

test("a block with a sidebar shell composes the provider, not a hand-built flex wrapper", () => {
  for (const file of [
    "sidebar-02.tsx",
    "sidebar-03.tsx",
    "chat-02.tsx",
    "console-shell.tsx",
    "workbench-shell.tsx",
    "docs-shell.tsx",
  ]) {
    const text = sources.find((source) => source.file === file)?.text ?? "";
    expect(text).toContain("<SidebarProvider");
    expect(text).toContain("<SidebarInset");
    expect(text).not.toMatch(/\bDrawer(?:Content|Trigger)?\b/);
  }
});

test("a block with a sidebar puts the trigger at the start of the page header, before the title", () => {
  for (const file of [
    "sidebar-02.tsx",
    "sidebar-03.tsx",
    "chat-02.tsx",
    "workbench-shell.tsx",
    "docs-shell.tsx",
  ]) {
    const text = sources.find((source) => source.file === file)?.text ?? "";
    const trigger = text.indexOf("<SidebarTrigger");
    expect(trigger).toBeGreaterThan(-1);
    expect(text.indexOf("<AppBar>")).toBeLessThan(trigger);
    expect(trigger).toBeLessThan(text.indexOf("<AppBarIdentity>"));
  }
});
