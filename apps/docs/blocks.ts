import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { GalleryTheme } from "../../packages/meowtail/stories/preview-themes";
import type { StoryEntry } from "meowbook";
import {
  blockCategories,
  blockStoryId,
  blocks as definitions,
  featuredBlocks,
  type BlockCategory,
  type BlockDefinition,
} from "../../packages/meowtail/blocks/catalog";

/** One file of a block, at the path a host imports it from. */
export interface BlockFile {
  path: string;
  source: string;
  /** Another block imports the same file; only the first file of a block is its own. */
  shared: boolean;
}

/** A catalog block joined to its story and its sources. */
export interface BlockEntry extends Omit<BlockDefinition, "files"> {
  story: StoryEntry;
  categoryTitle: string;
  files: BlockFile[];
}

export interface BlockSuite {
  id: string;
  path: string;
  title: string;
  description: string;
  sourceNote: string;
  theme?: GalleryTheme;
  defaultView: string;
  views: BlockEntry[];
  searchTerms: string[];
}

export const BLOCK_SUITES = [
  {
    id: "agent-console",
    title: "Agent Console",
    description: "A suite for multi-agent workspaces such as Workcells.",
    sourceNote: "Built for Workcells",
    theme: "iris",
    defaultView: "list-detail-02",
    views: [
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
    ],
    searchTerms: ["workcells", "agent console", "agent", "console", "workbench"],
  },
  {
    id: "proxy-gateway",
    title: "Proxy & Gateway",
    description: "A suite for local HTTP/MITM proxies and LLM gateways such as Crabbro.",
    sourceNote: "Built for Crabbro",
    theme: "iris",
    defaultView: "list-detail-05",
    links: {
      "#requests": "list-detail-05",
      "#gateway": "dashboard-05",
      "#rules": "table-03",
      "#daemon": "settings-03",
    },
    views: ["list-detail-05", "dashboard-05", "table-03", "settings-03"],
    searchTerms: ["crabbro", "proxy", "gateway", "mitm", "traffic", "rules", "quota"],
  },
  {
    id: "release-workspace",
    title: "Release Workspace",
    description: "Draft, check and review Atlas 2.4 release notes with an assistant.",
    sourceNote: "Atlas 2.4",
    defaultView: "chat-05",
    views: ["chat-05", "chat-06", "chat-07", "docs-02", "table-04", "docs-03"],
    searchTerms: ["agent", "assistant", "document", "database", "approval", "selection", "tool"],
  },
] as const;

/** Only known in-app destinations are connected to other block previews. */
export function blockLinks(name: string): Readonly<Record<string, string>> | undefined {
  for (const suite of BLOCK_SUITES) {
    if ("links" in suite && suite.views.some((view) => view === name)) return suite.links;
  }
  return undefined;
}

export function suitePath(id: string): string {
  return `blocks/suites/${id}`;
}

export function suiteHref(id: string): string {
  return `/${suitePath(id)}/`;
}

export function blockSuites(entries: readonly BlockEntry[]): BlockSuite[] {
  const byName = new Map(entries.map((entry) => [entry.name, entry]));
  return BLOCK_SUITES.map((suite) => {
    if (!byName.has(suite.defaultView))
      throw new Error(`Suite "${suite.id}" has no default view "${suite.defaultView}".`);
    const views = suite.views.map((name) => {
      const view = byName.get(name);
      if (!view) throw new Error(`Suite "${suite.id}" has no view "${name}".`);
      return view;
    });
    return { ...suite, path: suitePath(suite.id), views, searchTerms: [...suite.searchTerms] };
  });
}

/** Resolve suites only when their complete catalog is available. */
export function availableBlockSuites(entries: readonly BlockEntry[]): BlockSuite[] {
  const names = new Set(entries.map((entry) => entry.name));
  const resolved = new Map(entries.map((entry) => [entry.name, entry]));
  return BLOCK_SUITES.filter((suite) => suite.views.every((name) => names.has(name))).map(
    (suite) => ({
      ...suite,
      path: suitePath(suite.id),
      views: suite.views.map((name) => resolved.get(name)!),
      searchTerms: [...suite.searchTerms],
    }),
  );
}

/** The site path of a category page, without slashes at the ends. */
export function categoryPath(category: string): string {
  return `blocks/${category}`;
}

/** The page address of one block: its category page, scrolled to the block. */
export function blockHref(block: Pick<BlockDefinition, "name" | "category">): string {
  return `/${categoryPath(block.category)}/#${block.name}`;
}

/** The full-screen address of a block: only the block, at page size. */
export function viewHref(name: string): string {
  return `/view/${name}/`;
}

type ReadSource = (path: string) => Promise<string>;

/**
 * Join the catalog to the stories and the files it names. A block without a story, without a
 * category or with a file that does not exist fails the build, so a page cannot promise a block
 * the package does not have. A story named `block-*` without a catalog entry fails too.
 */
export async function buildBlockCatalog(
  list: readonly BlockDefinition[],
  categories: readonly BlockCategory[],
  stories: readonly StoryEntry[],
  readSource: ReadSource,
  featured: readonly string[] = featuredBlocks,
): Promise<BlockEntry[]> {
  const storiesById = new Map(stories.map((story) => [story.id, story]));
  const categoryById = new Map(categories.map((category) => [category.id as string, category]));
  const names = new Set<string>();
  const entries: BlockEntry[] = [];

  for (const definition of list) {
    const { name } = definition;
    if (names.has(name)) throw new Error(`Block "${name}" is listed twice.`);
    names.add(name);
    const category = categoryById.get(definition.category);
    if (!category) {
      throw new Error(`Block "${name}" has no category: "${String(definition.category)}".`);
    }
    if (!name.startsWith(`${definition.category}-`)) {
      throw new Error(`Block "${name}" is not named <category>-<nn> for "${definition.category}".`);
    }
    const story = storiesById.get(blockStoryId(name));
    if (!story) throw new Error(`Block "${name}" has no story "${blockStoryId(name)}".`);

    const files: BlockFile[] = [];
    for (const [index, path] of definition.files.entries()) {
      let source: string;
      try {
        source = await readSource(path);
      } catch {
        throw new Error(`Block "${name}" lists a file that does not exist: ${path}.`);
      }
      files.push({ path, source, shared: index > 0 });
    }
    entries.push({
      ...definition,
      files,
      story,
      categoryTitle: category.title,
    });
  }

  for (const story of stories) {
    if (story.id.startsWith("block-") && !names.has(story.id.slice("block-".length))) {
      throw new Error(`Story "${story.id}" has no block in the catalog.`);
    }
  }
  for (const name of featured) {
    if (!names.has(name)) throw new Error(`Featured block "${name}" is not in the catalog.`);
  }
  return entries;
}

/** Read the catalog's sources from the Meowtail package. */
export async function readBlockCatalog(root: string, stories: readonly StoryEntry[]) {
  const directory = resolve(root, "packages/meowtail");
  return buildBlockCatalog(definitions, blockCategories, stories, (path) =>
    readFile(resolve(directory, path), "utf8"),
  );
}

/** The categories that have blocks, in the catalog's order, each with its blocks. */
export function blocksByCategory(
  entries: readonly BlockEntry[],
  categories: readonly BlockCategory[] = blockCategories,
): { category: BlockCategory; path: string; blocks: BlockEntry[] }[] {
  return categories
    .map((category) => ({
      category,
      path: categoryPath(category.id),
      blocks: entries.filter((entry) => entry.category === category.id),
    }))
    .filter((group) => group.blocks.length > 0);
}

/** The featured blocks that exist, in the catalog's order. */
export function featuredEntries(
  entries: readonly BlockEntry[],
  featured: readonly string[] = featuredBlocks,
): BlockEntry[] {
  return featured.flatMap((name) => entries.filter((entry) => entry.name === name));
}
