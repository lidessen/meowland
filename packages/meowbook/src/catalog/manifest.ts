import { isAbsolute, relative, resolve } from "node:path";
import {
  FOUNDATION_PAGES,
  FOUNDATIONS_GROUP,
  buildCatalog,
  type Catalog,
  type CatalogRegistryEntry,
} from "./components";
import { discoverStories } from "./discover";
import { displayName, type FamilyCategory } from "./families";
import { firstElementOf, readStorySource, exampleSource, type StorySource } from "./code";
import { readComponentProps, splitSummary, type ComponentProps } from "./props";
import {
  readBlockCatalog,
  type BlockCategory,
  type BlockDefinition,
  type BlockEntry,
} from "./blocks";
import { indexThemeVariables, variablesForSlots } from "./theme";
import type { BlockSuiteDefinition } from "./suites";
import type { DiscoveryConfig, StoryEntry } from "./story";

/** Portable reference data for a gallery, documentation build or other renderer. */
export interface CatalogManifest<D extends BlockDefinition = BlockDefinition> extends Catalog {
  version: 1;
  stories: StoryEntry[];
  sources: Record<string, StorySource>;
  props: Record<string, ComponentProps>;
  componentFiles?: Record<string, string>;
  usage: Record<string, string>;
  themeVariables: Record<string, string[]>;
  families: readonly FamilyCategory[];
  blockCategories: readonly BlockCategory[];
  blocks: BlockEntry<D>[];
  featuredBlocks: readonly string[];
  blockSuites: readonly BlockSuiteDefinition[];
}

export interface CatalogInput<D extends BlockDefinition> extends DiscoveryConfig {
  registry?: readonly CatalogRegistryEntry[];
  families?: readonly FamilyCategory[];
  componentDirectory?: string;
  theme?: { cssText: string; slots: (meta: CatalogRegistryEntry["meta"]) => readonly string[] };
  blocks?: {
    directory: string;
    definitions: readonly D[];
    categories: readonly BlockCategory[];
    featured?: readonly string[];
    suites?: readonly BlockSuiteDefinition[];
  };
}

/** The shared taxonomy inputs supplied by the owner of the source catalog. */
export interface CatalogTaxonomy {
  families: readonly FamilyCategory[];
  blockCategories?: readonly BlockCategory[];
  blocks?: readonly (Pick<BlockDefinition, "name" | "title" | "category"> &
    Partial<Pick<BlockDefinition, "files">>)[];
  blockDirectory?: string;
  componentDirectory?: string;
}

/** Use the reference's categories and order for gallery stories, preserving story ids. */
export function categorizeStories(
  stories: readonly StoryEntry[],
  taxonomy: CatalogTaxonomy,
): StoryEntry[] {
  const { families, blockCategories = [], blocks = [] } = taxonomy;
  const groups = new Map(
    families.flatMap((family, order) =>
      family.members.map(
        (member) => [member.name, { group: family.label, groupOrder: order }] as const,
      ),
    ),
  );
  const blockGroups = new Map(blocks.map((block) => [`block-${block.name}`, block]));
  return stories.map((story) => {
    const block = blockGroups.get(story.id);
    const categoryIndex = blockCategories.findIndex((category) => category.id === block?.category);
    if (block && categoryIndex >= 0)
      return {
        ...story,
        group: blockCategories[categoryIndex]!.title,
        groupOrder: families.length + 1 + categoryIndex,
        component: block.title,
      };
    if (story.component && FOUNDATION_PAGES.has(story.component))
      return { ...story, group: FOUNDATIONS_GROUP, groupOrder: families.length };
    return { ...story, ...groups.get(story.component ?? "") };
  });
}

/** Parse trusted local source and finite metadata once, without loading story modules. */
export async function readCatalogManifest<D extends BlockDefinition>(
  input: CatalogInput<D>,
  discovered?: readonly StoryEntry[],
): Promise<CatalogManifest<D>> {
  discovered ??= await discoverStories(input);
  const families = input.families ?? [];
  const sources: Record<string, StorySource> = Object.fromEntries(
    (
      await Promise.all(
        discovered.map(
          async (story) => [story.id, await readStorySource(input.root, story)] as const,
        ),
      )
    ).filter((entry): entry is readonly [string, StorySource] => entry[1] !== undefined),
  );
  const rawStories = discovered.map((story) => ({
    id: story.id,
    title: story.title,
    exportName: story.exportName,
    line: story.line,
    group: story.group,
    groupOrder: story.groupOrder,
    component: story.component,
    variant: story.variant,
    description: story.description,
    covers: story.covers,
    file: (isAbsolute(story.file) ? relative(input.root, story.file) : story.file).replaceAll(
      "\\",
      "/",
    ),
  }));
  const stories = categorizeStories(rawStories, {
    families,
    blockCategories: input.blocks?.categories,
    blocks: input.blocks?.definitions,
  });
  // Block scenarios contribute examples to components while retaining their own gallery labels.
  const componentStories = rawStories.map((story, index) => ({
    ...stories[index]!,
    component: story.component,
  }));
  const catalog = buildCatalog(
    componentStories,
    (story) => sources[story.id]?.render?.code ?? sources[story.id]?.code,
    input.registry,
    families,
  );
  const componentFiles = new Map<string, string>();
  const props = input.componentDirectory
    ? Object.fromEntries(
        await readComponentProps(resolve(input.root, input.componentDirectory), componentFiles),
      )
    : {};
  const blocks = input.blocks
    ? await readBlockCatalog(
        resolve(input.root, input.blocks.directory),
        input.blocks.definitions,
        input.blocks.categories,
        stories,
        input.blocks.featured,
      )
    : [];
  const variableIndex = input.theme && indexThemeVariables(input.theme.cssText);
  const usage: Record<string, string> = {};
  const themeVariables: Record<string, string[]> = {};
  for (const component of catalog.components) {
    const summary = props[component.title]?.summary;
    if (summary) component.summary = splitSummary(summary).summary.replace(/\x60/g, "");
    if (component.meta && input.theme && variableIndex) {
      themeVariables[component.title] = variablesForSlots(
        variableIndex,
        input.theme.slots(component.meta),
      );
    }
    for (const story of component.stories.length ? component.stories : component.usedIn) {
      const source = sources[story.id];
      const code = source && exampleSource(source).source;
      const snippet = code && firstElementOf(code, component.title);
      if (snippet) {
        usage[component.title] = snippet;
        break;
      }
    }
  }
  return {
    version: 1,
    ...catalog,
    stories,
    sources,
    props,
    componentFiles: Object.fromEntries(
      [...componentFiles].map(([name, file]) => [
        name,
        relative(input.root, file).replaceAll("\\", "/"),
      ]),
    ),
    usage,
    themeVariables,
    families,
    blocks,
    blockCategories: input.blocks?.categories ?? [],
    featuredBlocks: input.blocks?.featured ?? [],
    blockSuites: input.blocks?.suites ?? [],
  };
}

export function catalogStoryLabel(story: StoryEntry): string {
  return story.id.startsWith("block-") && story.component
    ? story.component
    : displayName(story.component ?? story.title.split("·")[0]!.trim());
}
