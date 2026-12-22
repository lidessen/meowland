import { describe, expect, test } from "bun:test";
import { resolve } from "node:path";
import {
  BLOCK_SUITES,
  catalogStoryLabel,
  categorizeStories,
  discoverSource,
  extractThemeVariables,
  firstElementOf,
  parseFamilies,
  readCatalogManifest,
  readComponentProps,
  readFamilies,
} from "meowbook/catalog";
import { blockCategories, blocks, featuredBlocks } from "../../../meowtail/blocks/catalog";

const root = resolve(import.meta.dir, "../../../..");

describe("catalog", () => {
  test("discovers static stories without evaluating their modules", () => {
    const stories = discoverSource(
      "example.tsx",
      `
      import { defineStory as story } from "meowbook";
      throw new Error("Never execute this module");
      export const Example = story({ id: "example", component: "Button", render: () => <Button>Save</Button> });
    `,
    );
    expect(stories).toHaveLength(1);
    expect(stories[0]).toMatchObject({ id: "example", component: "Button", exportName: "Example" });
    expect(firstElementOf("<Button>Save</Button>", "Button")).toBe("<Button>Save</Button>");
  });

  test("reads declarations, data attributes and theme properties as source data", async () => {
    const props = await readComponentProps(resolve(root, "packages/meowtail/src"));
    expect(props.get("Button")?.props.length).toBeGreaterThan(0);
    expect(props.get("Button")?.summary).toBeTruthy();
    expect([...props.values()].some((entry) => entry.keyboard?.length)).toBe(true);
    expect([...props.values()].some((entry) => entry.renderState?.length)).toBe(true);
    expect([...props.values()].some((entry) => entry.dataAttributes?.length)).toBe(true);
    expect(
      extractThemeVariables(
        '[data-slot="button"] { --local: red; color: var(--ink); } [data-slot="card"] { color: var(--other); }',
        ["button"],
      ),
    ).toEqual(["--ink", "--local"]);
  });

  test("builds a portable manifest with canonical component and block categories", async () => {
    const families = await readFamilies(root);
    const manifest = await readCatalogManifest({
      root,
      stories: ["packages/meowtail/stories/*.stories.tsx"],
      families,
      registry: [{ name: "Button", meta: { name: "button", parts: ["root"] } }],
      componentDirectory: "packages/meowtail/src",
      theme: {
        cssText: '[data-slot="button"] { color: var(--ink); }',
        slots: (meta) => [meta.name],
      },
      blocks: {
        directory: "packages/meowtail",
        definitions: blocks,
        categories: blockCategories,
        featured: featuredBlocks,
        suites: BLOCK_SUITES,
      },
    });
    expect(manifest.blocks).toHaveLength(blocks.length);
    const multi = manifest.blocks.find((block) => block.files.length > 1)!;
    expect(multi.files[0]?.shared).toBe(false);
    expect(multi.files[1]?.shared).toBe(true);
    expect(multi.files[1]?.source.length).toBeGreaterThan(0);
    expect(manifest.sources[manifest.stories[0]!.id]?.code).toBeTruthy();
    expect(Object.keys(manifest.usage).length).toBeGreaterThan(0);
    expect(manifest.themeVariables.Button).toEqual(["--ink"]);
    expect(manifest.props.Button?.summary).toBeTruthy();
    const json = JSON.stringify(manifest);
    expect(JSON.parse(json)).toEqual(manifest);
    expect(manifest.blockSuites).toEqual(BLOCK_SUITES);
    expect(json).not.toContain(root);
    const canonical = categorizeStories(manifest.stories, { families, blocks, blockCategories });
    const button = canonical.find((story) => story.component === "Button")!;
    expect(button.group).toBe(
      families.find((category) => category.members.some((member) => member.name === "Button"))
        ?.label,
    );
    const blockStory = canonical.find((story) => story.id === multi.story.id)!;
    expect(blockStory.group).toBe(multi.categoryTitle);
    expect(catalogStoryLabel(blockStory)).toBe(multi.title);
  });

  test("keeps family parts and names in the owner taxonomy", () => {
    expect(
      parseFamilies(
        "## Current component families\n### Actions\n| [Button](#button) | `Button` | `ButtonIcon` |",
      ),
    ).toEqual([
      {
        label: "Actions",
        members: [
          { name: "Button", term: "Button", part: false },
          { name: "ButtonIcon", term: "Button", part: true },
        ],
      },
    ]);
  });

  test("bundles the catalog without UI or browser tooling imports", async () => {
    const result = await Bun.build({
      entrypoints: [resolve(import.meta.dir, "../../src/catalog/index.ts")],
      target: "bun",
      packages: "external",
    });
    expect(result.success).toBe(true);
    const source = await result.outputs[0]!.text();
    expect(source).not.toMatch(
      /from\s+["'](?:meowtail|meowjsx|meowcss|playwright|@playwright\/test)(?:[/"'])/,
    );
    expect(source).not.toMatch(
      /\b(?:document|window)\.(?:createElement|querySelector|addEventListener)\b/,
    );
  });
});
