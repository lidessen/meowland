import { resolve } from "node:path";
import { createPressMdxComponents, createPressPageProvider } from "meowbook/press";
import { meowSite, type SiteConfig } from "meowpress/build";
import { buildPages, type DocsState } from "./pages";
import { AGENT_GUIDE } from "./agent-guide";
import { withMarkdown } from "./markdown";
import { doodleFonts, journalFonts } from "meowtail/theme";
import { docsTheme, DOCS_THEME_ATTRIBUTE } from "./theme";
import { SITE_DESCRIPTION, SITE_NAME, THEME_STYLESHEET } from "./document";

/** The site identity the agent-facing indexes describe. */
export const SITE_IDENTITY = {
  name: SITE_NAME,
  id: "meowland",
  description: SITE_DESCRIPTION,
  contentDirectory: "apps/docs/content",
} as const;

/**
 * The site configuration. The pages provider owns the whole site map, so the
 * package's own blog routes are not published alongside the documentation.
 */
export function createSiteConfig(state: DocsState, outputDirectory: string): SiteConfig {
  return meowSite({
    content: resolve(import.meta.dir, "content"),
    skillsDirectory: resolve(import.meta.dir, "content"),
    outputDirectory,
    theme: docsTheme,
    site: SITE_IDENTITY,
    themeStylesheet: THEME_STYLESHEET,
    // Optional theme fonts are served as local files and fetched only when used.
    fonts: [...journalFonts, ...doodleFonts],
    // The provider paints the pages with the theme the configuration resolved,
    // so there is one theme and one way to reach it.
    pages: createPressPageProvider({
      catalog: state.catalog,
      renderPages: ({ posts, theme }) =>
        withMarkdown(buildPages(state, posts, theme), state, posts),
    }),
    // Every page also has a Markdown copy; llms.txt opens with what an agent needs first.
    agentGuide: AGENT_GUIDE,
    mdxComponents: createPressMdxComponents({ themeAttribute: DOCS_THEME_ATTRIBUTE }),
  });
}
