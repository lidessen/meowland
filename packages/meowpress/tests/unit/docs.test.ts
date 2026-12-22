import { expect, test } from "bun:test";
import { mkdir, mkdtemp, readdir, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildSite, meowDocs, type DocsItem } from "meowpress/build";
import {
  DOCS_CATALOG_FILTER_SCRIPT,
  DOCS_CODE_ACTIONS_SCRIPT,
  createDocsAppearanceScripts,
  createDocsNavigationGroupsScript,
  createDocsSearchScript,
  createDocsSoftNavigationScript,
  extractDocsSearchEntry,
  highlightCodeMarkup,
  highlightStaticCode,
  writeDocsSearchIndex,
} from "meowpress/docs";

const items: DocsItem[] = [
  {
    slug: "intro",
    title: "Introduction",
    group: "Start",
    description: "Get started",
    markdown:
      "# Introduction\n\n## Install\n\n### Options\n\n| Name | Value |\n| --- | --- |\n| One | Two |\n\n```ts\nconst ready = a < b && b > 0;\n```",
  },
  {
    slug: "guide",
    title: "Guide",
    group: "Start",
    markdown: "# Guide",
    html: '<table id="raw"><tr><td>Raw</td></tr></table><pre><code><table><tr><td>Example</td></tr></table></code></pre><pre><code class="language-sh">echo &quot;ok&quot; &amp;&amp; true</code></pre><pre><code class="language-unknown">raw text</code></pre><div class="other docs-table-wrap"><table><tr><td>Existing</td></tr></table></div>',
  },
];
const home = {
  hero: {
    subtitle: "Documentation",
    install: "bun add example",
    actions: [{ label: "Start", href: "/docs/intro/", variant: "primary" as const }],
  },
};

for (const bilingual of [false, true]) {
  test(`builds ${bilingual ? "bilingual" : "single-locale"} documentation`, async () => {
    const root = await mkdtemp(join(tmpdir(), "meowpress-docs-"));
    try {
      const content = join(root, "content");
      const output = join(root, "dist");
      await mkdir(join(content, "assets"), { recursive: true });
      await writeFile(join(content, "assets/logo.png"), "PNGDATA");
      await writeFile(join(content, "assets/favicon.png"), "ICONDATA");
      await buildSite(
        meowDocs({
          content,
          skillsDirectory: root,
          outputDirectory: output,
          site: { name: "Example", url: "https://example.com" },
          docs: bilingual
            ? {
                favicon: "favicon.png",
                logo: "logo.png",
                locales: [
                  { tag: "en", label: "English", segment: "", home, items },
                  { tag: "zh-CN", label: "Chinese", segment: "zh", home, items },
                ],
              }
            : { favicon: "favicon.png", logo: "logo.png", home, items },
        }),
      );
      const read = (file: string) => Bun.file(join(output, file)).text();
      for (const file of [
        "index.html",
        "docs/intro/index.html",
        "docs/intro.md",
        "docs/guide/index.html",
        "llms.txt",
        "agents.md",
      ])
        expect(await Bun.file(join(output, file)).exists()).toBe(true);
      const homeHtml = await read("index.html");
      const cssHref = homeHtml.match(/<link rel="stylesheet"[^>]*href="([^"]+)"/)?.[1];
      expect(cssHref).toBeDefined();
      const css = await read(cssHref!);
      for (const value of [
        "scroll-margin-top:80px",
        ".docs-sidebar-mobile",
        ".docs-code-copy",
        ".docs-toc",
        ".docs-directory-list",
        "--ui-line-edge",
        "--ui-surface-raised",
        "--ui-surface-fill",
        ".docs-table-wrap",
        "overflow-x:auto",
        "overflow-wrap:normal",
        "min-width:9rem",
        "--meowtail-code-token-keyword:var(--code-highlight-keyword)",
      ])
        expect(css).toContain(value);
      const intro = await read("docs/intro/index.html");
      for (const value of [
        'property="og:title" content="Introduction · Example"',
        'property="og:description" content="Get started"',
        'property="og:url" content="https://example.com/docs/intro/"',
        'name="twitter:card" content="summary"',
        '<details class="docs-sidebar-mobile"',
        'class="docs-sidebar-desktop"',
        'class="docs-code-block"',
        'class="docs-code-lang"',
        'class="docs-code-copy"',
        "navigator.clipboard",
        '<aside class="docs-toc"',
        'href="#install"',
        'href="#options"',
      ])
        expect(intro).toContain(value);
      expect(homeHtml).toContain('class="docs-code-copy"');
      expect(homeHtml).not.toContain('class="docs-toc"');
      const sitemap = await read("sitemap.xml");
      expect(sitemap).toContain("https://example.com/docs/intro/");
      expect(sitemap).toContain("https://example.com/docs/guide/");
      expect(await read("robots.txt")).toContain("https://example.com/sitemap.xml");
      const files = await readdir(output, { recursive: true });
      for (const file of files.filter((name) => name.endsWith(".js"))) {
        expect((await stat(join(output, file))).size).toBeGreaterThan(0);
      }
      expect(intro).not.toMatch(/<script type="module"/);
      expect(intro).toContain('<div class="docs-table-wrap"><table>');
      expect(intro).toContain('<span style="color:var(--meowtail-code-token-');
      expect(intro).toContain("&lt;");
      expect(intro).toContain("&amp;&amp;");
      const guide = await read("docs/guide/index.html");
      expect(guide).not.toContain('class="docs-toc"');
      expect(guide).toContain(
        '<code class="language-sh"><span style="color:var(--meowtail-code-token-',
      );
      expect(guide).toContain("&amp;&amp;");
      expect(guide).toContain('<pre><code class="language-unknown">raw text</code></pre>');
      expect(guide).toContain('<div class="docs-table-wrap"><table id="raw">');
      expect(guide).toContain("<pre><code><table><tr><td>Example</td></tr></table></code></pre>");
      expect(guide).toContain(
        '<div class="other docs-table-wrap"><table><tr><td>Existing</td></tr></table></div>',
      );
      expect(intro.match(/<h1/g)).toHaveLength(1);
      expect(intro).toContain('aria-current="page"');
      expect(intro).toContain('href="/docs/guide/"');
      expect(homeHtml).toContain('data-slot="button"');
      if (bilingual) {
        const translated = await read("zh/docs/intro/index.html");
        expect(await Bun.file(join(output, "zh/index.html")).exists()).toBe(true);
        for (const value of [
          'class="docs-header-left"',
          'class="docs-header-right"',
          'class="docs-locale-switch"',
          'href="/zh/docs/intro/"',
          'rel="canonical"',
          'hreflang="en"',
          'hreflang="zh-CN"',
          'hreflang="x-default"',
          'class="docs-pager"',
        ])
          expect(intro).toContain(value);
        expect(translated).toContain('href="/docs/intro/"');
        expect(await read("docs/guide/index.html")).toContain('href="/docs/intro/"');
      }
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
}

test("meowpress/docs exports converged highlighting, search indexing and shell script helpers", async () => {
  const highlighted = await highlightCodeMarkup("const ready = a &lt; b;", "ts");
  expect(highlighted).toContain('style="color:var(--meowtail-code-');
  expect(highlighted?.replace(/<[^>]+>/g, "")).toBe("const ready = a &lt; b;");
  expect(await highlightCodeMarkup("<span>already</span>", "ts")).toBeUndefined();
  expect(await highlightCodeMarkup("plain", "not-a-language")).toBeUndefined();

  const root = await mkdtemp(join(tmpdir(), "meowpress-docs-converge-"));
  try {
    await mkdir(join(root, "playground"), { recursive: true });
    await writeFile(
      join(root, "index.html"),
      '<html><head><meta name="description" content="Docs home"><title>Home</title></head><body><article class="docs-article"><p data-slot="page-eyebrow">Guide</p><h1 data-slot="page-header-title">Start</h1><section id="install"><header><h2>Install</h2></header><pre><code class="language-ts">const x = 1;</code></pre></section></article></body></html>',
    );
    await writeFile(
      join(root, "playground/index.html"),
      '<article class="docs-article"><pre><code class="language-ts">const skip = 2;</code></pre></article>',
    );
    expect(await highlightStaticCode(root, { excludePrefixes: ["playground/"] })).toBe(1);
    const home = await Bun.file(join(root, "index.html")).text();
    expect(home).toContain('data-slot="code-block"');
    expect(home).toContain('style="color:var(--meowtail-code-');
    expect(await Bun.file(join(root, "playground/index.html")).text()).not.toContain(
      'data-slot="code-block"',
    );

    expect(extractDocsSearchEntry("/", home)).toMatchObject({
      url: "/",
      title: "Start",
      group: "Guide",
      description: "Docs home",
      sections: [{ id: "install", title: "Install" }],
    });
    expect(await writeDocsSearchIndex(root, { excludePrefixes: ["playground/"] })).toBe(1);
    const index = JSON.parse(await Bun.file(join(root, "search-index.json")).text()) as {
      url: string;
    }[];
    expect(index.map((entry) => entry.url)).toEqual(["/"]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }

  expect(DOCS_CODE_ACTIONS_SCRIPT).toContain("data-docs-code-actions");
  expect(DOCS_CODE_ACTIONS_SCRIPT).toContain(".docs-code-copy");
  expect(DOCS_CATALOG_FILTER_SCRIPT).toContain("data-docs-filtering");
  const appearance = createDocsAppearanceScripts({
    appearanceStore: "site-appearance",
    themeStore: "site-theme",
    themeAttribute: "data-site-theme",
    themes: ["iris"],
    themeLabels: { standard: "Standard", iris: "Iris" },
  });
  expect(appearance.early).toContain("site-appearance");
  expect(appearance.menu).toContain("data-site-theme");
  expect(createDocsNavigationGroupsScript("site-nav")).toContain("site-nav");
  expect(createDocsSearchScript("/custom-search.json")).toContain("/custom-search.json");
  expect(createDocsSoftNavigationScript({ excludePrefixes: ["/app/"] })).toContain('"/app/"');
});
