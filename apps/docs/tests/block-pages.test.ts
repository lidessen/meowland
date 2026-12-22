import { describe, expect, test } from "bun:test";
import { Window, type HTMLElement, type HTMLSelectElement } from "happy-dom";
import { h } from "meowjsx";
import { renderToHtml } from "../runtime";
import {
  BLOCK_VIEWER,
  BlockCategoryPage,
  BlockSuitePage,
  BlockViewer,
  BlocksIndex,
  blockCategoryMarkdown,
  blocksIndexMarkdown,
  fileTree,
  renderViewPage,
  renderBlockSources,
  sourceHref,
} from "../block-pages";
import { BLOCK_SUITES } from "meowbook/catalog";
import { StoryCanvas } from "meowbook/press";
import { blockSuites, type BlockEntry } from "../blocks";
import { extractDocsSearchEntry as searchEntryFor } from "meowpress/docs";
import { buildCatalog } from "../catalog";
import { withMarkdown } from "../markdown";
import { buildPages, type DocsState } from "../pages";
import { docsTheme } from "../theme";

const block: BlockEntry = {
  name: "list-detail-02",
  title: "Task workbench",
  description: "Grouped records beside a document and its properties.",
  category: "list-detail",
  categoryTitle: "List-detail",
  height: 700,
  story: {
    id: "block-list-detail-02",
    title: "Task Workbench",
    file: "/stories/task-workbench.stories.tsx",
    exportName: "TaskStory",
    line: 1,
  },
  host: "Supply records and selection handling.",
  files: [
    { path: "blocks/task-workbench.tsx", shared: false, source: "export const task = 1;" },
    { path: "blocks/console-parts.tsx", shared: true, source: "export const shared = 1;" },
  ],
  dependencies: ["meowjsx", "meowtail"],
};
const category = { id: "list-detail", title: "List-detail", description: "Records beside detail." };

describe("block pages", () => {
  test("a viewer carries the toolbar, an eager frame of the declared height and the code view", () => {
    const html = renderToHtml(h(BlockViewer, { block }));
    expect(html).toContain('id="list-detail-02"');
    expect(html).toContain('href="#list-detail-02"');
    expect(html).toContain("story=block-list-detail-02");
    expect(html).not.toContain('loading="lazy"');
    const deferred = renderToHtml(h(BlockViewer, { block, defer: true }));
    const frame = deferred.match(/<iframe[^>]*>/)?.[0] ?? "";
    expect(frame).toContain("data-meowbook-src=");
    expect(frame).not.toMatch(/\ssrc=/);
    expect(frame).not.toContain('loading="lazy"');
    expect(BLOCK_VIEWER).toContain('rootMargin: "600px"');
    expect(BLOCK_VIEWER).toContain("data-meowbook-stage");
    expect(BLOCK_VIEWER).toContain('data.type === "ready" || data.type === "error"');
    expect(html).toContain("height:700px");
    for (const label of ["Preview", "Code", "Desktop", "Tablet", "Mobile", " 768", " 390", " 100%"])
      expect(html).toContain(label);
    expect(html).toContain('href="/view/list-detail-02/"');
    expect(html).toContain('data-block-action="fullscreen"');
    expect(html).toContain('data-block-action="exit-fullscreen"');
    expect(BLOCK_VIEWER).toContain("data-fullscreen");
    expect(BLOCK_VIEWER).toContain("data-docs-block-fullscreen");
    expect(html).toContain("Open full screen");
    expect(html).toContain("Reload preview");
    expect(html).toContain("Copy file");
    expect(html).toContain('role="separator"');
    expect(html).toContain("Supply records and selection handling.");
    expect(html).toContain("blocks/console-parts.tsx");
    expect(html).toContain("shared");
    expect(html).toContain('data-block-source-url="/blocks/source/list-detail-02.html"');
    expect(html).toContain(
      '<noscript><p><a href="/blocks/list-detail.md#list-detail-02">View source in Markdown</a></p></noscript>',
    );
    expect(html).not.toContain("export const task = 1;");
    const sources = renderBlockSources(block);
    expect(sources).toContain('data-block-file="blocks/task-workbench.tsx"');
    expect(sources).toContain("export const task = 1;");
    expect(sources).toContain('data-block-file="blocks/console-parts.tsx"');
  });

  test("each viewer fits independently and switches themes without replacing its canvas", async () => {
    const dom = new Window({
      url: "https://example.test/blocks/",
      settings: { disableIframePageLoading: true },
    });
    try {
      const doc = dom.document;
      doc.documentElement.dataset.docsTheme = "pine";
      doc.body.innerHTML =
        renderToHtml(h(BlockViewer, { block: { ...block, fitWidth: 960 } })) +
        renderToHtml(
          h(BlockViewer, { block: { ...block, name: "list-detail-05", theme: "iris" } }),
        );
      const viewers = [...doc.querySelectorAll("[data-docs-block]")];
      const frames = viewers.map((viewer) => viewer.querySelector("iframe")!);
      const roots = frames.map((frame) => {
        const root = doc.createElement("div");
        Object.defineProperty(frame, "contentDocument", {
          value: { documentElement: root, URL: "about:blank" },
        });
        Object.defineProperty(frame.parentElement, "clientWidth", { value: 896 });
        return root;
      });
      const run = new Function(
        "window",
        "document",
        "location",
        "MutationObserver",
        "ResizeObserver",
        "getComputedStyle",
        "IntersectionObserver",
        BLOCK_VIEWER,
      );
      run(
        dom,
        doc,
        dom.location,
        dom.MutationObserver,
        dom.ResizeObserver,
        dom.getComputedStyle.bind(dom),
        dom.IntersectionObserver,
      );
      const preset = frames[1]!;
      const original = preset.src;
      const choose = (selector: string, value: string) => {
        const select = viewers[1]!.querySelector<HTMLSelectElement>(selector)!;
        select.value = value;
        select.dispatchEvent(new dom.Event("change"));
      };
      expect(roots.map((root) => root.dataset.meowbookTheme)).toEqual(["pine", "iris"]);
      expect(frames[0]!.style.width).toBe("960px");
      expect(preset.style.width).toBe("1120px");
      choose(".docs-block-viewports", "tablet");
      expect(preset.style.transform).toBe("");
      expect(viewers[1]!.querySelector<HTMLElement>("[data-block-window]")!.style.width).toBe(
        "768px",
      );
      choose(".docs-block-theme", "standard");
      expect(roots[1]!.getAttribute("data-meowbook-theme")).toBe("standard");
      expect(doc.documentElement.dataset.docsTheme).toBe("pine");
      doc.documentElement.dataset.docsTheme = "ottr";
      await new Promise<void>((resolve) => dom.setTimeout(resolve, 0));
      expect(roots[0]!.dataset.meowbookTheme).toBe("ottr");
      expect(roots[1]!.getAttribute("data-meowbook-theme")).toBe("standard");
      choose(".docs-block-theme", "site");
      expect(roots[1]!.dataset.meowbookTheme).toBe("ottr");
      expect(preset.src).toBe(original);
      expect(viewers[1]!.querySelector("[data-block-open]")!.getAttribute("href")).toContain(
        "?theme=site",
      );
    } finally {
      await dom.happyDOM.close();
    }
  });

  test("source links use the block name", () => {
    expect(sourceHref("agent-console")).toBe("/blocks/source/agent-console.html");
  });

  test("MDX StoryCanvas standalone link opens the non-embedded canvas URL", () => {
    const html = renderToHtml(h(StoryCanvas, { story: "button", title: "Button", theme: "iris" }));
    const standalone = html.match(/<a[^>]*data-block-open=""[^>]*href="([^"]+)"/)?.[1] ?? "";
    expect(standalone).toContain("/playground/canvas.html?story=button");
    expect(standalone).toContain("theme=iris");
    expect(standalone).not.toContain("embedded=1");
    expect(standalone).not.toContain("liveTheme=1");
    expect(standalone).not.toContain("fit=1");
  });

  test("the file tree lists the files at their import paths and marks shared ones", () => {
    const tree = fileTree(block);
    expect(tree).toHaveLength(1);
    expect(tree[0]!.label).toBe("blocks");
    expect(tree[0]!.children!.map((item) => [item.id, item.description])).toEqual([
      ["blocks/task-workbench.tsx", undefined],
      ["blocks/console-parts.tsx", "shared"],
    ]);
  });

  test("category and index pages stream their blocks", () => {
    const page = renderToHtml(
      h(BlockCategoryPage, { category, blocks: [block], entries: [block] }),
    );
    expect(page).toContain("List-detail");
    expect(page).toContain('href="/blocks/list-detail/"');
    expect(renderToHtml(h(BlocksIndex, { blocks: [block] }))).toContain("Featured");
  });

  test("the full-screen page shows the block alone and follows the appearance", () => {
    const html = renderViewPage(block);
    expect(html).toContain("story=block-list-detail-02&amp;view=1");
    expect(html).toContain("data-meowcss-color-scheme");
    expect(html).toContain("100dvh");
    expect(html).toContain("color-scheme:light dark");
    expect(html).not.toContain("docs-sidebar");
    // The script reads the frame, so it comes after it.
    expect(html.indexOf("<iframe")).toBeLessThan(html.indexOf("<script>"));
  });

  test("Markdown carries the host contract, the files and their source per category", () => {
    const markdown = blockCategoryMarkdown(category, [block]);
    expect(markdown).toContain("## list-detail-02");
    expect(markdown).toContain("Supply records and selection handling.");
    expect(markdown).toContain("blocks/console-parts.tsx");
    expect(markdown).toContain("export const task = 1;");
    expect(markdown).toContain("(shared with other blocks)");
    expect(blocksIndexMarkdown([block])).toContain("(/blocks/list-detail.md#list-detail-02)");
  });

  test("keeps source containing code fences intact in Markdown", () => {
    const source = "const example = ````sample````;";
    const output = blockCategoryMarkdown(category, [
      { ...block, files: [{ ...block.files[0]!, source }] },
    ]);
    expect(output).toContain(`\`\`\`\`\`tsx\n${source}\n\`\`\`\`\``);
  });

  test("publishes the index, the category page and its Markdown", () => {
    const state: DocsState = {
      catalog: buildCatalog([]),
      packages: [],
      sources: new Map(),
      blocks: [block],
    };
    const pages = withMarkdown(buildPages(state, [], docsTheme), state, []);
    expect(pages.find((entry) => entry.path === "blocks")?.markdown).toContain(
      "/blocks/list-detail.md",
    );
    const page = pages.find((entry) => entry.path === "blocks/list-detail");
    expect(page?.markdown).toContain("export const task = 1;");
    expect(page?.html).toContain("Task workbench");
    expect(pages.some((entry) => entry.path.startsWith("view/"))).toBe(false);
  });
});

test("publishes and indexes the Agent Console suite", () => {
  const entries = BLOCK_SUITES.flatMap((suite) => suite.views).map((name) => ({
    ...block,
    name,
    story: { ...block.story, id: `block-${name}` },
  }));
  const suite = blockSuites(entries)[0]!;
  const html = renderToHtml(h(BlockSuitePage, { suite, entries }));
  expect(html).toContain('class="docs-suite-switcher"');
  expect(html).toMatch(/data-suite-view="list-detail-02"[^>]*aria-pressed="true"/);
  expect(html).toContain('data-suite-story="block-chat-01"');
  const frames = [...html.matchAll(/<iframe\b[^>]*class="docs-block-frame"[^>]*>/g)].map(
    (match) => match[0],
  );
  expect(frames).toHaveLength(10);
  expect(frames[0]).toMatch(/\ssrc="[^"]*block-list-detail-02/);
  for (const frame of frames.slice(1)) {
    expect(frame).toContain("data-meowbook-src=");
    expect(frame).not.toMatch(/\ssrc=/);
  }
  const index = renderToHtml(
    h(BlocksIndex, { blocks: [...entries, { ...block, name: "dashboard-01" }] }),
  );
  expect(index).toContain('class="docs-suite-banner"');
  expect(index).toContain('href="/blocks/suites/agent-console/"');
  const indexFrames = [...index.matchAll(/<iframe\b[^>]*class="docs-block-frame"[^>]*>/g)].map(
    (match) => match[0],
  );
  expect(indexFrames.length).toBeGreaterThan(1);
  expect(indexFrames[0]).toMatch(/\ssrc=/);
  for (const frame of indexFrames.slice(1)) {
    expect(frame).toContain("data-meowbook-src=");
    expect(frame).not.toMatch(/\ssrc=/);
  }
  const categoryPage = renderToHtml(h(BlockCategoryPage, { category, blocks: [block], entries }));
  for (const page of [index, categoryPage])
    expect(page).toContain('href="/blocks/suites/agent-console/"');
  expect(blocksIndexMarkdown(entries)).toContain("/blocks/suites/agent-console.md");
  for (const page of [index, categoryPage])
    expect(page).toContain('href="/blocks/suites/proxy-gateway/"');
  expect(index).toContain("Proxy &amp; Gateway");
  expect(blocksIndexMarkdown(entries)).toContain("/blocks/suites/proxy-gateway.md");
  const state: DocsState = {
    catalog: buildCatalog([]),
    packages: [],
    sources: new Map(),
    blocks: entries,
  };
  const pages = withMarkdown(buildPages(state, [], docsTheme), state, []);
  const page = pages.find((entry) => entry.path === suite.path)!;
  expect(page.title).toBe("Agent Console");
  expect(page.markdown).toContain("Built for Workcells");
  expect(page.html).toContain('href="/blocks/suites/agent-console/"');
  const proxyPage = pages.find((entry) => entry.path === "blocks/suites/proxy-gateway")!;
  expect(proxyPage.markdown).toContain("Built for Crabbro");
  expect(
    searchEntryFor("/blocks/suites/proxy-gateway/", proxyPage.html)?.description.toLowerCase(),
  ).toContain("crabbro");
  const search = searchEntryFor("/blocks/suites/agent-console/", page.html)!;
  expect(search.title).toBe("Agent Console");
  expect(search.description.toLowerCase()).toContain("workcells");
  expect(search.description.toLowerCase()).toContain("agent console");
});
