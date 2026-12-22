import { describe, expect, test } from "bun:test";
import type { StoryEntry } from "meowbook";
import {
  blockCategories,
  blocks as definitions,
  featuredBlocks,
  type BlockDefinition,
} from "../../../packages/meowtail/blocks/catalog";
import { buildBlockCatalog } from "meowbook/catalog";
import {
  blocksByCategory,
  blockSuites,
  availableBlockSuites,
  suiteHref,
  suitePath,
} from "../blocks";

const story = (id: string): StoryEntry => ({
  id,
  title: id,
  file: `/stories/${id}.stories.tsx`,
  exportName: "Story",
  line: 1,
});
const storiesFor = (list: readonly BlockDefinition[]) =>
  list.map((block) => story(`block-${block.name}`));

describe("the block catalog", () => {
  test("joins every block to its story and marks the shared files", async () => {
    const entries = await buildBlockCatalog(
      definitions,
      blockCategories,
      storiesFor(definitions),
      async (path) => `Source of ${path}`,
    );
    expect(entries).toHaveLength(definitions.length);
    const block = entries.find((entry) => entry.name === "list-detail-02")!;
    expect(block.story.id).toBe("block-list-detail-02");
    expect(block.files[0]).toMatchObject({ path: "blocks/list-detail-02.tsx", shared: false });
    expect(block.files.slice(1).every((file) => file.shared)).toBe(true);
    expect(block.files.map((file) => file.path)).toContain("blocks/task-workbench.tsx");
    expect(block.files[0]!.source).toBe("Source of blocks/list-detail-02.tsx");
  });

  test("lists the categories that have blocks in the catalog order", async () => {
    const entries = await buildBlockCatalog(
      definitions,
      blockCategories,
      storiesFor(definitions),
      async () => "",
    );
    const order = blockCategories.map((category) => category.id as string);
    const listed = blocksByCategory(entries).map((group) => group.category.id as string);
    expect(listed).toEqual(order.filter((id) => listed.includes(id)));
  });

  test("fails when a block has no story", async () => {
    await expect(
      buildBlockCatalog(definitions, blockCategories, [], async () => ""),
    ).rejects.toThrow("has no story");
  });

  test("fails when a block has no category", async () => {
    await expect(
      buildBlockCatalog(
        definitions,
        blockCategories.filter((category) => category.id !== "sidebar"),
        storiesFor(definitions),
        async () => "",
      ),
    ).rejects.toThrow("has no category");
  });

  test("fails when a block lists a file that does not exist", async () => {
    await expect(
      buildBlockCatalog(definitions, blockCategories, storiesFor(definitions), async (path) => {
        if (path.endsWith("navigation-data.tsx")) throw new Error("ENOENT");
        return "";
      }),
    ).rejects.toThrow("lists a file that does not exist: blocks/navigation-data.tsx");
  });

  test("fails for a block story the catalog does not list and a missing featured block", async () => {
    await expect(
      buildBlockCatalog(
        definitions,
        blockCategories,
        [...storiesFor(definitions), story("block-sidebar-99")],
        async () => "",
      ),
    ).rejects.toThrow('Story "block-sidebar-99" has no block');
    await expect(
      buildBlockCatalog(definitions, blockCategories, storiesFor(definitions), async () => "", [
        "sidebar-99",
      ]),
    ).rejects.toThrow('Featured block "sidebar-99"');
  });

  test("keeps names unique, numbered by category and featured blocks listed", () => {
    const names = definitions.map((block) => block.name);
    expect(new Set(names).size).toBe(names.length);
    for (const block of definitions)
      expect(block.name).toMatch(new RegExp(`^${block.category}-\\d\\d$`));
    for (const name of featuredBlocks) expect(names).toContain(name);
  });
});

test("resolves every Agent Console view and rejects missing entries", async () => {
  const entries = await buildBlockCatalog(
    definitions,
    blockCategories,
    storiesFor(definitions),
    async () => "source",
  );
  const suite = blockSuites(entries)[0]!;
  expect(suite.defaultView).toBe("list-detail-02");
  expect(suite.views.map((view) => view.name)).toEqual([
    "list-detail-02",
    "chat-01",
    "chat-04",
    "dashboard-03",
    "dashboard-04",
    "table-02",
    "chat-03",
    "list-detail-03",
    "dashboard-02",
    "sidebar-04",
  ]);
  expect(suitePath(suite.id)).toBe("blocks/suites/agent-console");
  expect(suiteHref(suite.id)).toBe("/blocks/suites/agent-console/");
  expect(() => blockSuites(entries.filter((entry) => entry.name !== "chat-01"))).toThrow("chat-01");
  expect(() => blockSuites(entries.filter((entry) => entry.name !== "list-detail-02"))).toThrow(
    "list-detail-02",
  );
});

test("resolves complete suites independently", async () => {
  const entries = await buildBlockCatalog(
    definitions,
    blockCategories,
    storiesFor(definitions),
    async () => "source",
  );
  expect(blockSuites(entries).map((suite) => suite.id)).toEqual([
    "agent-console",
    "proxy-gateway",
    "release-workspace",
  ]);
  const proxy = entries.filter((entry) =>
    ["list-detail-05", "dashboard-05", "table-03", "settings-03"].includes(entry.name),
  );
  expect(availableBlockSuites(proxy).map((suite) => suite.id)).toEqual(["proxy-gateway"]);
  expect(availableBlockSuites(proxy.slice(1))).toEqual([]);
});
