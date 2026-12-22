import { resolve } from "node:path";
import type { GalleryTheme } from "../../packages/meowtail/stories/preview-themes";
import type { StoryEntry } from "meowbook";
import {
  blockCategories,
  blocks as definitions,
  featuredBlocks,
  type BlockCategory,
  type BlockDefinition,
} from "../../packages/meowtail/blocks/catalog";

import {
  buildBlockCatalog as build,
  readBlockCatalog as read,
  type BlockEntry as Entry,
} from "meowbook/catalog";
export type { BlockFile } from "meowbook/catalog";
export type BlockEntry = Entry<BlockDefinition>;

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

import { BLOCK_SUITES } from "meowbook/catalog";
export { BLOCK_SUITES } from "meowbook/catalog";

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

export function buildBlockCatalog(
  list: readonly BlockDefinition[],
  categories: readonly BlockCategory[],
  stories: readonly StoryEntry[],
  readSource: (path: string) => Promise<string>,
  featured: readonly string[] = featuredBlocks,
) {
  return build(list, categories, stories, readSource, featured);
}

export async function readBlockCatalog(root: string, stories: readonly StoryEntry[]) {
  return read(
    resolve(root, "packages/meowtail"),
    definitions,
    blockCategories,
    stories,
    featuredBlocks,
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
