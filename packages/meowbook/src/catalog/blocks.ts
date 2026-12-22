import { readFile } from "node:fs/promises";
import { sourcePath } from "./discover";
import type { StoryEntry } from "./story";

export interface BlockCategory {
  id: string;
  title: string;
  description: string;
}
export interface BlockDefinition {
  name: string;
  title: string;
  description: string;
  category: string;
  height: number;
  fitWidth?: number;
  theme?: string;
  host: string;
  files: readonly string[];
  dependencies: readonly string[];
}

export function blockStoryId(name: string): string {
  return `block-${name}`;
}

/** One file of a block, at the path a host imports it from. */
export interface BlockFile {
  path: string;
  source: string;
  /** Another block imports the same file; only the first file of a block is its own. */
  shared: boolean;
}

/** A catalog block joined to its story and its sources. */
export type BlockEntry<D extends BlockDefinition = BlockDefinition> = Omit<D, "files"> & {
  story: StoryEntry;
  categoryTitle: string;
  files: BlockFile[];
};

type ReadSource = (path: string) => Promise<string>;

/**
 * Join the catalog to the stories and the files it names. A block without a story, without a
 * category or with a file that does not exist fails the build, so a page cannot promise a block
 * the package does not have. A story named `block-*` without a catalog entry fails too.
 */
export async function buildBlockCatalog<D extends BlockDefinition>(
  list: readonly D[],
  categories: readonly BlockCategory[],
  stories: readonly StoryEntry[],
  readSource: ReadSource,
  featured: readonly string[] = [],
): Promise<BlockEntry<D>[]> {
  const storiesById = new Map(stories.map((story) => [story.id, story]));
  const categoryById = new Map(categories.map((category) => [category.id as string, category]));
  const names = new Set<string>();
  const entries: BlockEntry<D>[] = [];

  for (const definition of list) {
    const { name } = definition;
    if (names.has(name)) throw new Error(`Block "${name}" is listed twice.`);
    names.add(name);
    const category = categoryById.get(definition.category);
    if (!category) {
      throw new Error(`Block "${name}" has no category: "${String(definition.category)}".`);
    }
    if (
      !name.startsWith(`${definition.category}-`) ||
      !/^\d{2}$/.test(name.slice(definition.category.length + 1))
    ) {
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

/** Discover the declared block files within their owning directory. */
export async function readBlockCatalog<D extends BlockDefinition>(
  directory: string,
  list: readonly D[],
  categories: readonly BlockCategory[],
  stories: readonly StoryEntry[],
  featured: readonly string[] = [],
): Promise<BlockEntry<D>[]> {
  return buildBlockCatalog(
    list,
    categories,
    stories,
    async (path) => readFile(await sourcePath(directory, path), "utf8"),
    featured,
  );
}
