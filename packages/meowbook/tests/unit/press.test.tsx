import { describe, expect, test } from "bun:test";
import { readFile, readdir } from "node:fs/promises";
import { resolve } from "node:path";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { createMeowtail } from "meowtail/registry";
import {
  BlockViewer,
  StoryCanvas,
  StoryPreview,
  blockFrameUrl,
  createPressMdxComponents,
  createPressPageProvider,
  createStoryCanvas,
  renderBlockSourcesHtml,
  renderCanvasViewPage,
  storyFrameUrl,
  type CatalogManifest,
  type PressBlock,
} from "meowbook/press";
import type { SitePageContext } from "meowpress/build";

const renderer = () => createWebRenderer(createRuntime({ plugins: [createMeowtail()] }));

const sampleBlock: PressBlock = {
  name: "list-detail-02",
  title: "Task workbench",
  description: "Grouped records beside a document.",
  story: { id: "block-list-detail-02" },
  files: [
    { path: "blocks/task.tsx", source: "export const task = 1;" },
    { path: "blocks/shared.tsx", shared: true, source: "export const shared = 2;" },
  ],
  dependencies: ["meowjsx", "meowtail"],
  host: "Supply records and selection handling.",
  height: 700,
  fitWidth: 960,
  theme: "iris",
};

describe("meowbook/press bridge", () => {
  test("builds story and block frame URLs via the shared canvas protocol", () => {
    expect(storyFrameUrl("button-primary", { embedded: true, theme: "standard", fit: true })).toBe(
      "/playground/canvas.html?story=button-primary&embedded=1&theme=standard&fit=1",
    );
    expect(blockFrameUrl(sampleBlock)).toBe(
      "/playground/canvas.html?story=block-list-detail-02&view=1&theme=standard&liveTheme=1",
    );
    expect(blockFrameUrl(sampleBlock, { canvasPath: "/custom/canvas.html", theme: "pine" })).toBe(
      "/custom/canvas.html?story=block-list-detail-02&view=1&theme=pine&liveTheme=1",
    );
  });

  test("StoryCanvas and createPressMdxComponents embed stories and guard missing ids", () => {
    const html = renderer().renderToHtml(
      h(StoryCanvas, { story: "button-primary", title: "Primary button" }),
    );
    expect(html).toContain('id="button-primary"');
    expect(html).toContain('data-meowbook-stage=""');
    expect(html).toContain('data-theme-choice="site"');
    expect(html).toContain(
      'data-meowbook-src="/playground/canvas.html?story=button-primary&amp;embedded=1&amp;theme=standard&amp;liveTheme=1&amp;fit=1"',
    );
    expect(html).toContain('data-stage-theme-attribute="data-docs-theme"');

    const missing = renderer().renderToHtml(h(StoryCanvas, {}));
    expect(missing).toContain("A story canvas needs a story id.");

    const CustomCanvas = createStoryCanvas({
      canvasPath: "/wb/canvas.html",
      themeAttribute: "data-site-theme",
      defer: false,
      height: 400,
    });
    const customHtml = renderer().renderToHtml(
      h(CustomCanvas, { story: "card", title: "Card", theme: "journal" }),
    );
    expect(customHtml).toContain('src="/wb/canvas.html?story=card&amp;embedded=1');
    expect(customHtml).toContain('data-theme-choice="journal"');
    expect(customHtml).toContain('data-stage-theme-attribute="data-site-theme"');
    expect(customHtml).toContain("height:400px");

    const mdx = createPressMdxComponents({ themeAttribute: "data-docs-theme" });
    expect(typeof mdx.StoryCanvas).toBe("function");
  });

  test("StoryPreview configures source excerpts and tall framing", () => {
    const html = renderer().renderToHtml(
      <StoryPreview
        storyId="button"
        title="Actions"
        source="export const A = 1;"
        file="button.stories.tsx"
        line={12}
        tall
        defer
      />,
    );
    expect(html).toContain('id="example-button"');
    expect(html).toContain("height:680px");
    expect(html).toContain("export const A = 1;");
    expect(html).toContain("button.stories.tsx");
    expect(html).toContain("line 12");
    expect(html).toContain('data-meowbook-src="/playground/canvas.html?story=button');
    expect(html).toContain('href="/playground/canvas.html?story=button"');
  });

  test("BlockViewer, renderBlockSourcesHtml and renderCanvasViewPage adapt catalog blocks", () => {
    const render = renderer().renderToHtml;
    const html = render(
      <BlockViewer
        block={sampleBlock}
        standalone="/view/list-detail-02/"
        sourceUrl="/blocks/source/list-detail-02.html"
        themes={[
          ["standard", "Standard"],
          ["iris", "Iris"],
        ]}
        links={{ "#home": "dashboard-01" }}
      />,
    );
    expect(html).toContain('id="list-detail-02"');
    expect(html).toContain('href="/view/list-detail-02/"');
    expect(html).toContain('data-block-source-url="/blocks/source/list-detail-02.html"');
    expect(html).toContain("meowjsx, meowtail");
    expect(html).toContain("Supply records and selection handling.");
    expect(html).toContain('data-fit-width="960"');
    expect(html).toContain("height:700px");

    const sources = renderBlockSourcesHtml(sampleBlock, render);
    expect(sources).toContain('data-block-file="blocks/task.tsx"');
    expect(sources).toContain("export const task = 1;");
    expect(sources).toContain('data-block-file="blocks/shared.tsx" hidden');

    const viewHtml = renderCanvasViewPage(sampleBlock, {
      themes: ["standard", "iris"],
      siteName: "Meowland",
      links: { "#home": "dashboard-01" },
    });
    expect(viewHtml).toContain("<title>Task workbench · Meowland</title>");
    expect(viewHtml).toContain(
      'src="/playground/canvas.html?story=block-list-detail-02&amp;view=1',
    );
    expect(viewHtml).toContain("data-meowcss-color-scheme");
    expect(viewHtml).toContain("dashboard-01");
  });

  test("createPressPageProvider loads the catalog once and adapts SitePageProvider", async () => {
    let loads = 0;
    const manifest = {
      version: 1,
      components: [],
      groups: [],
      navigation: [],
      stories: [],
      sources: {},
      props: {},
      usage: {},
      themeVariables: {},
      families: [],
      blockCategories: [],
      blocks: [],
      featuredBlocks: [],
      blockSuites: [],
    } satisfies CatalogManifest;
    const provider = createPressPageProvider({
      catalog: async () => {
        loads += 1;
        return manifest;
      },
      renderPages: ({ site, catalog }) => [
        {
          path: "catalog",
          title: `${site.name} (${catalog.version})`,
          html: "<!doctype html><html><body>ok</body></html>",
        },
      ],
    });
    const context = {
      posts: [],
      thoughts: [],
      site: { name: "Demo", description: "", timeZone: "UTC", links: [] },
      theme: { name: "demo", cssText: "", attributes: {} },
      pageLocale: () => {
        throw new Error("unused");
      },
    } as unknown as SitePageContext;
    const first = await provider(context);
    const second = await provider(context);
    expect(loads).toBe(1);
    expect(first).toEqual([
      {
        path: "catalog",
        title: "Demo (1)",
        html: "<!doctype html><html><body>ok</body></html>",
      },
    ]);
    expect(second).toEqual(first);
  });

  test("enforces unidirectional acyclic dependency: meowpress has zero dependency on meowbook", async () => {
    const repoRoot = resolve(import.meta.dir, "../../../..");
    const meowpressPkg = JSON.parse(
      await readFile(resolve(repoRoot, "packages/meowpress/package.json"), "utf8"),
    ) as Record<string, Record<string, string> | undefined>;
    for (const field of [
      "dependencies",
      "devDependencies",
      "peerDependencies",
      "optionalDependencies",
    ]) {
      expect(meowpressPkg[field]?.meowbook).toBeUndefined();
    }
    const meowpressSrc = resolve(repoRoot, "packages/meowpress/src");
    for (const entry of await readdir(meowpressSrc, { recursive: true })) {
      if (!entry.endsWith(".ts") && !entry.endsWith(".tsx")) continue;
      const content = await readFile(resolve(meowpressSrc, entry), "utf8");
      expect(content).not.toMatch(/from\s+["']meowbook(?:\/[^"']*)?["']/);
    }
  });

  test("bundles meowbook/press without node, bun or runtime meowpress imports", async () => {
    const result = await Bun.build({
      entrypoints: [resolve(import.meta.dir, "../../src/press/index.tsx")],
      target: "browser",
      packages: "external",
    });
    expect(result.success).toBe(true);
    const source = await result.outputs[0]!.text();
    expect(source).not.toMatch(/from\s+["'](?:node:|bun|meowpress)(?:\/[^"']*)?["']/);
  });
});
