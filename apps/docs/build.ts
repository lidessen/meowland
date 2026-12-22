import { cp, mkdir, readdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { buildStories } from "meowbook/bun";
import { buildSite } from "meowpress/build";
import { registeredComponents } from "./catalog";
import { readCatalogManifest, catalogStoryLabel, BLOCK_SUITES } from "meowbook/catalog";
import {
  blocks as definitions,
  blockCategories,
  featuredBlocks,
} from "../../packages/meowtail/blocks/catalog";
import { componentSlots, catalogThemeCss } from "./component-theme";
import { removeEmptyScriptChunks } from "./cleanup";
import { displayName } from "./families";
import { writeFavicon } from "./favicon";
import { highlightStaticCode } from "./highlight";
import { writeSearchIndex } from "./search";
import { readPackages } from "./packages";
import { createSiteConfig } from "./site.config";
import { type DocsState } from "./pages";
import { blockHref } from "./blocks";
import { renderBlockSources, renderViewPage } from "./block-pages";
import { THEMES_PATH, THEME_SCENES } from "./themes-page";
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
  const manifest = await readCatalogManifest({
    ...meowbookConfig,
    registry: registeredComponents(),
    families: meowbookConfig.taxonomy.families,
    componentDirectory: "packages/meowtail/src",
    theme: {
      cssText: catalogThemeCss,
      slots: (meta) => componentSlots(meta).map(({ slot }) => slot),
    },
    blocks: {
      directory: "packages/meowtail",
      definitions,
      categories: blockCategories,
      featured: featuredBlocks,
      suites: BLOCK_SUITES,
    },
  });
  const catalog = manifest;
  const { blocks } = manifest;
  const sources = new Map(Object.entries(manifest.sources));
  const props = new Map(Object.entries(manifest.props));
  const packages = await readPackages(root);
  const state: DocsState = {
    catalog,
    packages,
    sources,
    props,
    blocks,
    usage: manifest.usage,
    themeVariables: manifest.themeVariables,
  };
  await buildSite(createSiteConfig(state, outputDirectory));
  await writeComponentManifest(root, resolve(outputDirectory, "components-manifest.json"));
  // Each block also has a page that shows it alone at page size. These are not site pages, so
  // they stay out of the agent indexes and the search.
  for (const block of blocks) {
    const directory = resolve(outputDirectory, "view", block.name);
    await mkdir(directory, { recursive: true });
    await writeFile(resolve(directory, "index.html"), renderViewPage(block));
  }
  const sourceDirectory = resolve(outputDirectory, "blocks/source");
  await mkdir(sourceDirectory, { recursive: true });
  for (const block of blocks) {
    await writeFile(resolve(sourceDirectory, `${block.name}.html`), renderBlockSources(block));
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
  for (const block of blocks) pages.set(block.story.id, blockHref(block));
  // The theme and blog scenes are shown in the guides that explain them.
  for (const [id] of THEME_SCENES) pages.set(id, `/${THEMES_PATH}/`);
  for (const id of ["blog-index", "blog-article"]) pages.set(id, "/packages/meowpress/");
  for (const component of catalog.components)
    for (const story of component.stories)
      if (!pages.has(story.id)) pages.set(story.id, `/${component.path}/`);
  await buildStories(
    withGallery(meowbookConfig, {
      brand,
      links: [{ label: "Presentations", href: "/playground/slides/" }],
      componentLabel: catalogStoryLabel,
      docsLink: (story) => {
        const href = pages.get(story.id);
        return href ? { label: "Docs", href } : undefined;
      },
      appearance: {
        schemeStorageKey: DOCS_APPEARANCE_STORE,
        themeStorageKey: DOCS_THEME_STORE,
        liveTheme: true,
        // The values are the `theme` parameter the Meowtail stories' environment reads.
        themes: (["standard", ...DOCS_THEMES] as const).map((value) => ({
          value,
          label: DOCS_THEME_LABELS[value],
          chrome: value,
        })),
      },
    }),
    resolve(outputDirectory, "playground"),
    undefined,
    { catalog: manifest },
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
    `Built ${catalog.components.length} component pages, ${packages.length} package pages into ${outputDirectory}.`,
  );
}

/** A gallery that wears the site's brand and shares the reader's appearance with its pages. */
function withGallery(config: StoryConfig, gallery: GalleryConfig): StoryConfig {
  return { ...config, gallery };
}

if (import.meta.main) {
  await buildDocs();
}
