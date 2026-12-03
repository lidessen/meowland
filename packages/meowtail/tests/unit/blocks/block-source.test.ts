import { expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const blocks = resolve(import.meta.dir, "../../../blocks");
const sources = readdirSync(blocks)
  .filter((file) => file.endsWith(".tsx"))
  .map((file) => ({ file, text: readFileSync(resolve(blocks, file), "utf8") }));

/**
 * Blocks that still decide their shell layout from the viewport, each waiting for a design.
 * - `sidebar-03.tsx`: the wide presentation is a NavigationRail, which is an icon rail and not a
 *   collapsed Sidebar. It moves onto SidebarProvider with the `collapsible="icon"` and rail design.
 */
const waitingForTheRail: ReadonlySet<string> = new Set(["sidebar-03.tsx"]);

test("no block watches the viewport for its sidebar shell", () => {
  const offenders = sources
    .filter(({ text }) => /\bmatchMedia\s*\(/.test(text))
    .map(({ file }) => file)
    .filter((file) => !waitingForTheRail.has(file));
  expect(offenders).toEqual([]);
});

test("the one exception still needs its exception", () => {
  for (const file of waitingForTheRail) {
    const text = sources.find((source) => source.file === file)?.text ?? "";
    expect(text).toMatch(/\bmatchMedia\s*\(/);
  }
});

test("a block with a sidebar shell composes the provider, not a hand-built flex wrapper", () => {
  for (const file of ["sidebar-02.tsx", "chat-02.tsx", "console-shell.tsx"]) {
    const text = sources.find((source) => source.file === file)?.text ?? "";
    expect(text).toContain("<SidebarProvider");
    expect(text).toContain("<SidebarInset");
    expect(text).not.toMatch(/\bDrawer(?:Content|Trigger)?\b/);
  }
});
