import { expect, test } from "bun:test";
import { mkdir, mkdtemp, readdir, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildSite, meowDocs, type DocsItem } from "meowpress/build";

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
