import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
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
