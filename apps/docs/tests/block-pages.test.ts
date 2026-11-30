import { describe, expect, test } from "bun:test";
import { h } from "meowjsx";
import { renderToHtml } from "meowjsx/web";
import { BlockPage, BlocksIndex, blockMarkdown, blocksIndexMarkdown } from "../block-pages";
import type { BlockEntry } from "../blocks";
import { buildCatalog } from "../catalog";
import { withMarkdown } from "../markdown";
import { buildPages, type DocsState } from "../pages";
import { searchEntryFor } from "../search";
import { docsTheme } from "../theme";

const block: BlockEntry = {
  name: "task-workbench",
  path: "blocks/task-workbench",
  title: "Task Workbench",
  description: "A task list and detail.",
  categories: ["tasks"],
  story: {
    id: "console-block-tasks",
    title: "Task Workbench",
    file: "/stories/task-workbench.stories.tsx",
    exportName: "TaskStory",
    line: 1,
  },
  host: "Supply records and selection handling.",
  files: [
    { path: "blocks/console-parts.tsx", item: "console-parts", source: "export const shared = 1;" },
    { path: "blocks/task-workbench.tsx", item: "task-workbench", source: "export const task = 1;" },
  ],
  dependencies: ["meowjsx", "meowtail"],
  registryDependencies: ["console-parts"],
};

describe("block pages", () => {
  test("provides the same registry source and preview in the page and Markdown", () => {
    const html = renderToHtml(h(BlockPage, { block }));
    const markdown = blockMarkdown(block);
    expect(html).toContain("console-block-tasks");
    expect(html).toContain("Supply records and selection handling.");
    expect(html).toContain('data-block-preview-mode="phone"');
    expect(html).toContain('data-block-preview-mode="embedded"');
    expect(html).toContain("blocks/task-workbench.tsx");
    expect(html).toContain("blocks/console-parts.tsx");
    expect(markdown).toContain("export const task = 1;");
    expect(markdown).toContain("export const shared = 1;");
    expect(markdown).toContain("console-block-tasks");
  });

  test("lists registry blocks by task in the index and agent Markdown", () => {
    const html = renderToHtml(h(BlocksIndex, { blocks: [block] }));
    expect(html).toContain('href="/blocks/task-workbench/"');
    expect(html).toContain("Workspaces");
    expect(blocksIndexMarkdown([block])).toContain("[Task Workbench](/blocks/task-workbench.md)");
  });

  test("keeps source containing code fences intact in Markdown", () => {
    const source = "const example = ````sample````;";
    const output = blockMarkdown({ ...block, files: [{ ...block.files[0]!, source }] });
    expect(output).toContain(`\`\`\`\`tsx\n${source}\n\`\`\`\``);
  });

  test("publishes the block page, Markdown, and searchable reading text from one entry", () => {
    const state: DocsState = {
      catalog: buildCatalog([]),
      packages: [],
      sources: new Map(),
      blocks: [block],
    };
    const pages = withMarkdown(buildPages(state, [], docsTheme), state, []);
    const index = pages.find((entry) => entry.path === "blocks");
    const page = pages.find((entry) => entry.path === block.path);
    expect(index?.markdown).toContain("/blocks/task-workbench.md");
    expect(page?.markdown).toContain("export const task = 1;");
    const entry = searchEntryFor("/blocks/task-workbench/", page!.html);
    expect(entry?.title).toBe("Task Workbench");
    expect(entry?.text).toContain("Supply records and selection handling.");
    expect(entry?.sections.map((section) => section.title)).toEqual([
      "Preview",
      "Connect your app",
      "Source",
    ]);
  });
});
