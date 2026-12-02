import { cp, mkdir, readdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { buildStories, discoverStories } from "meowbook/bun";
import { buildSite } from "meowpress/build";
import { buildCatalog } from "./catalog";
import { removeEmptyScriptChunks } from "./cleanup";
import { displayName, readFamilies } from "./families";
import { readStorySource, type StorySource } from "./code";
import { writeFavicon } from "./favicon";
import { highlightStaticCode } from "./highlight";
import { writeSearchIndex } from "./search";
import { readPackages } from "./packages";
import { readComponentProps, splitSummary } from "./props";
import { createSiteConfig } from "./site.config";
import { type DocsState } from "./pages";
import { blockHref, readBlockCatalog } from "./blocks";
import { renderViewPage } from "./block-pages";
import { writeComponentManifest } from "../../scripts/manifest";
import { DARK_LOGO, LIGHT_LOGO, SITE_NAME } from "./document";
import { DOCS_APPEARANCE_STORE, DOCS_THEME_STORE, DOCS_THEMES, DOCS_THEME_LABELS } from "./theme";
import type { GalleryConfig, StoryConfig } from "meowbook";
import meowbookConfig from "./meowbook.config";
import slidesConfig from "./slides.meowbook.config";

/** The repository root. */
export const root = resolve(import.meta.dir, "../..");

/** The skill for agents that build with the packages, published at the same path on the site. */
export const AGENT_SKILL = "skills/meowland/SKILL.md";

/** Where the site is written. */
export const outputDirectory = resolve(import.meta.dir, "dist");

/**
 * Build the documentation site.
 *
 * The order matters: the story manifest is read first, because the pages are
 * generated from it; the site is built next, because it clears its output
 * directory; the galleries are built last, because they live inside it.
 */
export async function buildDocs(): Promise<void> {
  const stories = await discoverStories(meowbookConfig);
  const packages = await readPackages(root);
  const sources = new Map<string, StorySource>();
  for (const story of stories) {
    const source = await readStorySource(root, story);
    if (source) sources.set(story.id, source);
  }
  const catalog = buildCatalog(
    stories,
    (story) => {
      const source = sources.get(story.id);
      return source?.render?.code ?? source?.code;
    },
    undefined,
    await readFamilies(root),
  );
  const blocks = await readBlockCatalog(root, stories);
  const blockStoryIds = new Set(blocks.map((block) => block.story.id));
  const blockExamplePaths = new Set(
    catalog.examples
      .filter((example) => blockStoryIds.has(example.story.id))
      .map((example) => example.path),
  );
  catalog.examples = catalog.examples.filter((example) => !blockStoryIds.has(example.story.id));
  catalog.navigation = catalog.navigation
    .map((group) => ({
      ...group,
      entries: group.entries.filter((entry) => !blockExamplePaths.has(entry.path)),
    }))
    .filter((group) => group.entries.length > 0);

  const props = await readComponentProps(resolve(root, "packages/meowtail/src"));
  // What a component is comes from the first sentence of its JSDoc; a story description says
  // what one example shows.
  for (const component of catalog.components) {
    const summary = props.get(component.title)?.summary;
    if (summary) component.summary = splitSummary(summary).summary.replace(/`/g, "");
  }
  const state: DocsState = { catalog, packages, sources, props, blocks };
  await buildSite(createSiteConfig(state, outputDirectory));
  await writeComponentManifest(root, resolve(outputDirectory, "components-manifest.json"));
  // Each block also has a page that shows it alone at page size. These are not site pages, so
  // they stay out of the agent indexes and the search.
  for (const block of blocks) {
    const directory = resolve(outputDirectory, "view", block.name);
    await mkdir(directory, { recursive: true });
    await writeFile(resolve(directory, "index.html"), renderViewPage(block));
  }
  await removeEmptyScriptChunks(outputDirectory);
  await highlightStaticCode(outputDirectory);
  await writeSearchIndex(outputDirectory);
  await writeFavicon(outputDirectory);
  // The consumer skill is published as written, so an agent without the Skills CLI can read it.
  await mkdir(dirname(resolve(outputDirectory, AGENT_SKILL)), { recursive: true });
  await cp(resolve(root, AGENT_SKILL), resolve(outputDirectory, AGENT_SKILL));

  // The site build fingerprints the marks again, so the playgrounds take the names it wrote.
  const written = await readdir(outputDirectory);
  const published = (asset: string) => {
    const stem = asset.replace(/\.[a-z]+$/, "");
    const name = written.find((entry) => entry.startsWith(stem));
    return name ? `/${name}` : `/${asset}`;
  };
  const brand = {
    name: SITE_NAME,
    tag: "Playground",
    logo: { light: published(LIGHT_LOGO), dark: published(DARK_LOGO) },
    href: "/",
  };
  // Each story's docs page is known only once the catalog is built, so the link joins here.
  const pages = new Map<string, string>();
  for (const example of catalog.examples) pages.set(example.story.id, `/${example.path}/`);
  for (const block of blocks) pages.set(block.story.id, blockHref(block));
  for (const component of catalog.components)
    for (const story of component.stories)
      if (!pages.has(story.id)) pages.set(story.id, `/${component.path}/`);
  // The playground names a row the way the docs sidebar does: "Card Header", or an example's topic.
  const exampleNames = new Map(catalog.examples.map((example) => [example.story.id, example.name]));
  await buildStories(
    withGallery(meowbookConfig, {
      brand,
      links: [{ label: "Presentations", href: "/playground/slides/" }],
      componentLabel: (story) =>
        story.component ? displayName(story.component) : exampleNames.get(story.id),
      docsLink: (story) => {
        const href = pages.get(story.id);
        return href ? { label: "Docs", href } : undefined;
      },
      appearance: {
        schemeStorageKey: DOCS_APPEARANCE_STORE,
        themeStorageKey: DOCS_THEME_STORE,
        // The values are the `theme` parameter the Meowtail stories' environment reads.
        themes: (["standard", ...DOCS_THEMES] as const).map((value) => ({
          value,
          label: DOCS_THEME_LABELS[value],
          chrome: value,
        })),
      },
    }),
    resolve(outputDirectory, "playground"),
  );
  await buildStories(
    withGallery(slidesConfig, {
      brand,
      links: [{ label: "Components", href: "/playground/" }],
      docsLink: () => ({ label: "Docs", href: "/packages/meowslides/" }),
      componentLabel: (story) => (story.component ? displayName(story.component) : undefined),
      appearance: { schemeStorageKey: DOCS_APPEARANCE_STORE },
    }),
    resolve(outputDirectory, "playground/slides"),
  );

  console.log(
    `Built ${catalog.components.length} component pages, ${catalog.examples.length} example pages and ${packages.length} package pages into ${outputDirectory}.`,
  );
}

/** A gallery that wears the site's brand and shares the reader's appearance with its pages. */
function withGallery(config: StoryConfig, gallery: GalleryConfig): StoryConfig {
  return { ...config, gallery };
}

if (import.meta.main) {
  await buildDocs();
}
