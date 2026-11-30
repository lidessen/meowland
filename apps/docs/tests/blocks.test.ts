import { describe, expect, test } from "bun:test";
import type { StoryEntry } from "meowbook";
import type { RegistryManifest } from "../../../scripts/registry";
import { BLOCK_PREVIEWS, buildBlockCatalog } from "../blocks";

function fixture() {
  const stories: StoryEntry[] = Object.values(BLOCK_PREVIEWS).map(({ story }) => ({
    id: story,
    title: story,
    file: `/stories/${story}.stories.tsx`,
    exportName: "Story",
    line: 1,
  }));
  const items: RegistryManifest["items"] = Object.keys(BLOCK_PREVIEWS).map((name) => ({
    name,
    type: "registry:block",
    title: name,
    description: `The ${name} block.`,
    files: [{ path: `blocks/${name}.tsx`, type: "registry:block" }],
    dependencies: ["meowtail"],
  }));
  items.push({
    name: "shared",
    type: "registry:block",
    files: [{ path: "blocks/shared.tsx", target: "ui/shared.tsx", type: "registry:block" }],
    dependencies: ["meowjsx"],
  });
  items.find((item) => item.name === "task-workbench")!.registryDependencies = ["shared"];
  const registry: RegistryManifest = { name: "test", homepage: "https://example.org", items };
  return { stories, registry };
}

describe("the block catalog", () => {
  test("joins each preview to its registry entry and includes installed dependency files", async () => {
    const { registry, stories } = fixture();
    const entries = await buildBlockCatalog(registry, stories, async (path) => `Source ${path}`);
    const block = entries.find((entry) => entry.name === "task-workbench")!;
    expect(block.path).toBe("blocks/task-workbench");
    expect(block.story.id).toBe("console-block-tasks");
    expect(block.registryDependencies).toEqual(["shared"]);
    expect(block.dependencies).toEqual(["meowjsx", "meowtail"]);
    expect(block.files).toEqual([
      { path: "ui/shared.tsx", source: "Source blocks/shared.tsx", item: "shared" },
      {
        path: "blocks/task-workbench.tsx",
        source: "Source blocks/task-workbench.tsx",
        item: "task-workbench",
      },
    ]);
    expect(entries.some((entry) => entry.name === "shared")).toBe(false);
  });

  test("fails if a preview disappears", async () => {
    const { registry, stories } = fixture();
    await expect(buildBlockCatalog(registry, [], async () => "")).rejects.toThrow("has no story");
    registry.items = registry.items.filter((item) => item.name !== "console-shell");
    await expect(buildBlockCatalog(registry, stories, async () => "")).rejects.toThrow(
      "has no registry block",
    );
  });

  test("fails if registry dependencies cannot produce an unambiguous installed file set", async () => {
    const { registry, stories } = fixture();
    registry.items.find((item) => item.name === "shared")!.registryDependencies = [
      "task-workbench",
    ];
    await expect(buildBlockCatalog(registry, stories, async () => "")).rejects.toThrow(
      "Circular registry dependency",
    );
    registry.items.find((item) => item.name === "shared")!.registryDependencies = [];
    registry.items.find((item) => item.name === "task-workbench")!.files[0]!.target =
      "ui/shared.tsx";
    await expect(buildBlockCatalog(registry, stories, async () => "")).rejects.toThrow(
      "Duplicate block file target",
    );
  });
});
