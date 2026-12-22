import { canvas } from "meowbook/canvas";
import { describe, expect, test } from "bun:test";
import { resolve } from "node:path";
import { h } from "meowjsx";
import type { StoryEntry } from "meowbook";
import { blockStyles } from "../block-styles";
import { buildCatalog } from "../catalog";
import { renderDocument } from "../document";
import { componentMarkdown } from "../markdown";
import { renderPageBody, type DocsState } from "../pages";
import type { DocsPackage } from "../packages";
import { readComponentProps } from "../props";
import { docsTheme } from "../theme";

const stories: StoryEntry[] = [
  {
    id: "button",
    title: "Button · Actions",
    file: "/stories/button.stories.tsx",
    exportName: "ButtonStory",
    line: 1,
    component: "Button",
    group: "Basic controls",
    description: "Buttons trigger one action.",
  },
];

const catalog = buildCatalog(stories);

const packages: DocsPackage[] = [
  {
    name: "meowtail",
    title: "meowtail",
    version: "0.2.0",
    summary: "The component library.",
    path: "packages/meowtail",
    install: "bun add meowtail@dev meowjsx@dev meowcss@dev",
  },
];

const state: DocsState = {
  catalog,
  packages,
  sources: new Map([
    [
      "button",
      {
        code: 'export const ButtonStory = defineStory({\n  render: () => <Button variant="quiet">Save</Button>,\n});',
        file: "packages/meowtail/stories/button.stories.tsx",
        line: 1,
      },
    ],
    [
      "workspace",
      {
        code: "const story = 1;",
        file: "packages/meowtail/stories/workspace.stories.tsx",
        line: 2,
      },
    ],
  ]),
};

const noContent = new Map();
const realProps = await readComponentProps(
  resolve(import.meta.dir, "../../../packages/meowtail/src"),
);

function document(path: string): string {
  return renderDocument({
    theme: docsTheme,
    catalog,
    packages,
    path,
    title: "Button",
    trail: [{ label: "Basic controls" }, { label: "Button" }],
    children: h("p", null, "Body"),
  });
}

function page(path: string): string {
  return renderDocument({
    theme: docsTheme,
    catalog,
    packages,
    path,
    title: "Page",
    trail: [{ label: "Overview" }],
    children: renderPageBody(path, state, noContent),
  });
}

describe("the page document", () => {
  test("both navigation bars and the browser icon use the site mark", () => {
    const html = document("components/button");
    expect(html.match(/src="\.\.\/\.\.\/meowland-logo-a.svg"/g)).toHaveLength(2);
    expect(html.match(/src="\.\.\/\.\.\/meowland-logo-c.svg"/g)).toHaveLength(2);
    expect(html).toContain('href="/favicon.ico?v=4"');
  });

  test("the catalog rail labels the full documentation navigation", () => {
    const html = document("components/button");
    expect(html).toContain('data-slot="search-input"');
    expect(html).toContain("Filter navigation");
    expect(html).not.toContain("docs-catalog-label");
  });

  test("the rail leads entry pages and packages with icons and marks component groups", () => {
    const html = document("components/button");
    expect(html.match(/data-slot="sidebar-content-menu-icon"/g)).toHaveLength(3 + packages.length);
    expect(html).toContain('class="meow-icon docs-nav-group-icon"');
    expect(html).toMatch(
      /sidebar-content-group-label"><button[^>]*aria-expanded="true"[^>]*><svg[^>]*docs-nav-group-icon[\s\S]*?<span>Basic controls<\/span>/,
    );
  });

  test("every group renders open and marks the one holding the current page", () => {
    const html = document("components/button");
    expect(html).not.toContain('aria-expanded="false" data-docs-group');
    expect(html).toMatch(/aria-expanded="true" data-docs-group="Basic controls" data-docs-current/);
    expect(html).not.toContain("Composition examples");
  });

  test("the navigation filter drops whitespace, not the letter s", () => {
    const html = document("components/button");
    expect(html).toContain('.replace(/\\s+/g, "")');
  });

  test("the rail is one SidebarContent landmark with labelled groups", () => {
    const html = document("components/button");
    expect(html).toContain('data-slot="sidebar-content"');
    expect(html).toContain('aria-label="Documentation"');
    expect(html).toContain('data-slot="sidebar-content-group-label"');
    expect(html).toContain("Start here");
    expect(html).toContain("Packages");
    expect(html).toContain("Basic controls");
    expect(html).toContain('data-slot="sidebar-content-menu-button"');
  });

  test("the current page is marked in the rail", () => {
    const html = document("components/button");
    expect(html).toMatch(/<a(?=[^>]*href="\/components\/button\/")(?=[^>]*aria-current="page")/);
    const navStart = html.indexOf('data-slot="sidebar-content"');
    const nav = html.slice(navStart, html.indexOf("</nav>", navStart));
    expect([...nav.matchAll(/aria-current="page"/g)]).toHaveLength(1);
  });

  test("the header carries the trail of the page", () => {
    const html = document("components/button");
    expect(html).toContain('data-slot="breadcrumb"');
    expect(html).toContain("Basic controls");
  });

  test("the catalog filter runs against the SidebarContent DOM in the page", () => {
    const html = document("components/button");
    expect(html).toContain("docs-catalog-empty");
    expect(html).toMatch(/<script>[\s\S]*search-input-control[\s\S]*<\/script>/);
    expect(html).toMatch(/<script>[\s\S]*sidebar-content-menu-button[\s\S]*<\/script>/);
    expect(html).toMatch(/<script>[\s\S]*sidebar-content-group[\s\S]*<\/script>/);
  });

  test("soft navigation hydrates content and shows progress", () => {
    const html = document("components/button");
    for (const marker of [
      "__meowDocsHydrate",
      "history.pushState",
      "DOMParser",
      "data-docs-navigating",
      "about:blank",
    ]) {
      expect(html).toContain(marker);
    }
    expect(docsTheme.cssText).toContain("data-docs-navigating");
  });

  test("navigation debounces hover and releases frames only at the swap", () => {
    const html = document("components/button");
    const script = html.slice(html.indexOf("let hoverTimer = 0"));
    expect(script).toContain('addEventListener("pointerout"');
    expect(script).toContain("clearTimeout(hoverTimer)");
    expect(script).toContain("}, 65)");
    const parser = script.indexOf("new DOMParser()");
    const release = script.indexOf("currentMain.querySelectorAll('iframe.docs-block-frame[src]");
    const swap = script.indexOf("currentMain.className = nextMain.className");
    expect(parser).toBeGreaterThan(-1);
    expect(release).toBeGreaterThan(parser);
    expect(swap).toBeGreaterThan(release);
    expect(script).toContain("document.querySelectorAll('iframe.docs-block-frame[src]");
  });

  test("frame loading styles include ready transitions and shimmer", () => {
    expect(docsTheme.cssText).toContain("docs-frame-shimmer");
    expect(docsTheme.cssText).toContain("data-meowbook-ready");
    expect(String(blockStyles)).toContain("docs-block-source-status");
  });

  test("navigation closes the drawer and releases active preview frames", () => {
    const html = document("components/button");
    expect(html).toContain('navigation.addEventListener("click"');
    expect(html).toContain('narrow.matches && open && event.target.closest("a[href]")');
    expect(html).toContain('frame.setAttribute("src", "about:blank")');
  });

  test("navigation stays reachable without JavaScript and has one disclosure control", () => {
    const html = document("components/button");
    expect(html).toMatch(/<aside[^>]*id="docs-navigation"[^>]*>/);
    expect(html).not.toMatch(/<aside[^>]*\shidden/);
    expect(html).toMatch(/<button[^>]*aria-controls="docs-navigation"[^>]*hidden/);
    expect([...html.matchAll(/data-slot="sidebar-content"/g)]).toHaveLength(1);
  });
});

describe("the docs pages", () => {
  test("the home page is built from the library page and section parts", () => {
    const html = page("");
    expect(html).toContain('data-slot="page"');
    expect(html).toContain('data-slot="page-heading"');
    expect(html).toContain('data-slot="page-header-title"');
    expect(html).toContain("Build interfaces with Meowland");
    expect(html).toContain('data-slot="section"');
    expect(html).toContain('data-slot="section-title"');
    expect(html).not.toContain("docs-eyebrow");
    expect(html).not.toContain("docs-section");
  });

  test("a component page is one page with section parts", () => {
    const html = page("components/button");
    expect(html).toContain('data-slot="page"');
    expect(html).toContain('data-slot="page-header-title"');
    expect(html).toContain("<h1");
    expect(html).toContain("Button");
    expect(html).toContain('data-slot="section"');
    expect(html).toContain('data-slot="section-title"');
    expect(html).toContain(">API</");
    expect(html).toMatch(/<div(?=[^>]*class="docs-preview")(?=[^>]*data-slot="card")/);
    expect(html).toContain("docs-preview-frame");
    expect(html).toContain("liveTheme=1");
    expect(html).toContain("Component reference");
  });

  test("only the first component example starts loading eagerly", () => {
    const twoStories = [
      ...stories,
      { ...stories[0]!, id: "button-secondary", title: "Button · Secondary" },
    ];
    const twoCatalog = buildCatalog(twoStories);
    const html = renderDocument({
      theme: docsTheme,
      catalog: twoCatalog,
      packages,
      path: "components/button",
      title: "Button",
      trail: [],
      children: renderPageBody("components/button", { ...state, catalog: twoCatalog }, noContent),
    });
    const frames = [...html.matchAll(/<iframe[^>]*class="docs-preview-frame[^>]*>/g)].map(
      (match) => match[0],
    );
    expect(frames).toHaveLength(2);
    expect(frames.every((frame) => !frame.includes('loading="lazy"'))).toBe(true);
    expect(frames[0]).toMatch(/\ssrc="/);
    expect(frames[0]).not.toContain("data-meowbook-src=");
    expect(frames[1]).toContain("data-meowbook-src=");
    expect(frames[1]).not.toMatch(/\ssrc="/);
  });

  test("theme painting preserves deferred preview URLs", () => {
    const html = document("components/button");
    const start = html.indexOf("  const paintTheme = ");
    const end = html.indexOf("  const show = ", start);
    expect(start).toBeGreaterThan(-1);
    expect(end).toBeGreaterThan(start);
    const attributes = new Map([["data-meowbook-src", "/preview/?story=button"]]);
    const frame = {
      hasAttribute: (name: string) => attributes.has(name),
      getAttribute: (name: string) => attributes.get(name) ?? null,
      setAttribute: (name: string, value: string) => attributes.set(name, value),
    };
    const paint = new Function(
      "frames",
      "protocol",
      `${html.slice(start, end)}; return paintTheme;`,
    )(() => [frame], canvas);
    paint("standard", {});
    expect(attributes.get("data-meowbook-src")).toBe("/preview/?story=button");
    expect(attributes.get("data-meowbook-theme")).toBe("standard");
    expect(attributes.has("src")).toBe(false);
  });

  test("preview readiness, navigation retry and banner contrast are present", () => {
    const html = page("components/button");
    expect(html).toContain('rootMargin: "600px"');
    expect(html).toContain('data.type === "ready" || data.type === "error"');
    expect(html).toContain('event.pointerType === "touch"');
    expect(html).toContain("let html = cache.has(key) ? await cache.get(key) : null");
    expect(html).toContain("if (!html && !stale())");
    expect(docsTheme.cssText).toContain(".docs-shell .docs-suite-banner-cta");
  });

  test("the themes guide previews one block in every theme and keeps each theme fixed", () => {
    const html = page("guides/themes");
    for (const theme of ["standard", "journal", "meow", "ottr", "doodle", "pine", "iris"])
      expect(html).toContain(`story=block-settings-01&amp;view=1&amp;theme=${theme}"`);
    expect(html).toContain('data-slot="code-block"');
    expect(html).toContain("/playground/?story=theme-workbench");
    // The reader's own theme choice repaints only previews that follow it.
    expect(html).not.toContain('class="docs-preview-frame');
  });

  test("the home page offers a starting route before its package directory", () => {
    const html = page("");
    expect(html).toMatch(
      /<a(?=[^>]*href="\/packages\/meowtail\/")(?=[^>]*data-slot="button")[^>]*>Start with Meowtail<\/a>/,
    );
    expect(html).toContain("Browse components");
    expect(html).toContain("bun add meowtail");
    expect(html).toMatch(
      /<button(?=[^>]*aria-label="Copy install command")(?=[^>]*data-option-button-size="icon-small")/,
    );
    expect(html.indexOf("Start building")).toBeLessThan(html.indexOf("Six packages"));
    expect(html).not.toContain("Six published packages");
  });

  test("every component page and its table of contents follow the contract order", () => {
    const ids = [
      "overview",
      "anatomy",
      "usage",
      "examples",
      "keyboard",
      "accessibility",
      "theming",
      "api",
      "agent-notes",
    ];
    for (const component of catalog.components) {
      const html = page(component.path);
      const sectionIds = [...html.matchAll(/<section[^>]*id="([^"]+)"/g)].map((match) => match[1]);
      const toc = html.match(/<nav aria-label="On this page">([\s\S]*?)<\/nav>/)?.[1] ?? "";
      const links = [...toc.matchAll(/href="#([^"]+)"/g)].map((match) => match[1]);
      expect(sectionIds).toEqual(ids);
      expect(links).toEqual(ids);
      expect(html).toMatch(new RegExp(`data-slot="badge"[^>]*>${component.status}</span>`));
    }
  });

  test("home and component index report status only", () => {
    for (const path of ["", "components"]) {
      const html = page(path);
      for (const status of ["Beta", "Stable", "Experimental"]) {
        const count = catalog.components.filter((entry) => entry.status === status).length;
        expect(html).toContain(`${count} ${status}`);
      }
      // The internal story coverage figures stay out of the public pages.
      expect(html).not.toContain("story appearances");
    }
    const index = page("components");
    expect(index).not.toContain("borrowed");
    expect(index).not.toMatch(/\d+ own/);
  });

  test("the HTML and Markdown references include the same source-derived interaction API", async () => {
    const props = await readComponentProps(
      resolve(import.meta.dir, "../../../packages/meowtail/src"),
    );
    const documented = { ...state, props };
    const button = catalog.components.find(({ slug }) => slug === "button")!;
    const html = renderDocument({
      theme: docsTheme,
      catalog,
      packages,
      path: button.path,
      title: button.title,
      trail: [],
      children: renderPageBody(button.path, documented, noContent),
    });
    const markdown = componentMarkdown(button, documented);
    expect(html).toContain('aria-label="Keyboard actions"');
    expect(html).toContain("<kbd>Enter</kbd>, <kbd>Space</kbd>");
    expect(markdown).toContain(
      "| `Enter`, `Space` | Activate the default button when it is available. |",
    );
    expect(html).toContain("Activate the default button when it is available.");
    expect(html).not.toContain("@keyboard");
    expect(markdown).not.toContain("@keyboard");
    expect(Array.from(markdown.matchAll(/^## (.+)$/gm), ([, title]) => title)).toEqual([
      "Overview",
      "Anatomy",
      "Usage",
      "Examples",
      "Keyboard",
      "Accessibility",
      "Theming",
      "API",
      "Agent notes",
    ]);
    for (const output of [html, markdown]) {
      expect(output).toContain("ButtonController");
      expect(output).toContain("isPending");
      expect(output).toContain("action-press");
      expect(output).toContain("Render state");
      expect(output).toContain("Data attributes");
      expect(output).toContain("data-pending");
      expect(output).toContain("--ui-button-press-offset");
    }
  });

  test("examples ship a preview and code tab pair, and usage shows a real first use", () => {
    const html = page("components/button");
    expect(html).toContain('data-slot="tabs-list"');
    expect(html).toContain('data-slot="tabs-panel"');
    expect(html).toMatch(
      /<button(?=[^>]*data-slot="tabs-tab")(?=[^>]*aria-selected="true")[^>]*>Preview<\/button>/,
    );
    expect(html).toContain(`example.setAttribute("data-docs-tabs", "ready")`);
    const usage = html.match(/<section[^>]*id="usage"[\s\S]*?<\/section>/)?.[0] ?? "";
    expect(usage).toContain("usage.tsx");
    expect(usage).toContain("Button");
  });

  test("the desktop and disclosure contents share links with unique section targets", () => {
    const html = page("components/button");
    const contents = [...html.matchAll(/<nav aria-label="On this page">([\s\S]*?)<\/nav>/g)];
    expect(contents).toHaveLength(2);
    expect(contents[0]?.[1]).toBe(contents[1]?.[1]);
    expect(html).toMatch(/<div class="docs-toc-desktop">[\s\S]*?<nav aria-label="On this page">/);
    for (const [, id] of contents[0]?.[1]?.matchAll(/href="#([^"]+)"/g) ?? []) {
      expect([...html.matchAll(new RegExp(`<section[^>]*id="${id}"`, "g"))]).toHaveLength(1);
    }
  });

  test("a package without authored content omits the overview from its table of contents", () => {
    const html = page("packages/meowtail");
    const toc = html.match(/<nav aria-label="On this page">([\s\S]*?)<\/nav>/)?.[1] ?? "";
    expect(toc).toContain('href="#installation"');
    expect(toc).toContain('href="#components"');
    expect(toc).not.toContain('href="#overview"');
    expect(html).toContain("Package guide");
  });
});

describe("the page sequence", () => {
  test("a page links the pages before and after it in sidebar order", () => {
    const html = document("packages/meowtail");
    const pager = html.slice(html.indexOf('class="docs-pager"'));
    expect(pager).toContain('href="/guides/themes/" rel="prev"');
    expect(pager).toContain("Themes");
    expect(pager).toContain('rel="next"');
    expect(pager).not.toContain("/playground/");
  });

  test("the home page has only a next link", () => {
    const html = document("");
    const pager = html.slice(html.indexOf('class="docs-pager"'));
    expect(pager).not.toContain('rel="prev"');
    expect(pager).toContain('href="/components/" rel="next"');
  });
});

describe("the reader's controls", () => {
  test("the appearance choice applies before the stylesheet and the switch waits for script", () => {
    const html = document("packages/meowtail");
    const head = html.slice(0, html.indexOf("</head>"));
    expect(head.indexOf("meowland-docs-appearance")).toBeGreaterThan(-1);
    expect(head.indexOf("meowland-docs-appearance")).toBeLessThan(head.indexOf('rel="stylesheet"'));
    expect(html).toMatch(/<button class="docs-appearance" id="docs-appearance"[^>]*hidden/);
  });

  test("the theme choice applies before the stylesheet and previews name their theme", () => {
    const html = document("packages/meowtail");
    const head = html.slice(0, html.indexOf("</head>"));
    expect(head.indexOf("meowland-docs-theme")).toBeGreaterThan(-1);
    expect(head.indexOf("meowland-docs-theme")).toBeLessThan(head.indexOf('rel="stylesheet"'));
    expect(html).not.toMatch(/<html[^>]*data-docs-theme/);
  });

  test("one appearance menu holds the theme and scheme choices", () => {
    const html = document("packages/meowtail");
    expect(html).toMatch(/<button class="docs-appearance" id="docs-appearance"[^>]*hidden/);
    const panel = html.slice(html.indexOf('id="docs-appearance-panel"'));
    expect(panel).toMatch(/^id="docs-appearance-panel" hidden/);
    for (const value of ["standard", "journal", "meow", "ottr", "doodle", "pine"])
      expect(panel).toContain(`name="docs-theme" value="${value}"`);
    for (const value of ["auto", "light", "dark"])
      expect(panel).toContain(`name="docs-scheme" value="${value}"`);
  });

  test("code actions stay hidden until the page wires them", () => {
    const html = document("packages/meowtail");
    expect(html).toContain('setAttribute("data-docs-code-actions"');
    expect(html).not.toMatch(/<html[^>]*data-docs-code-actions/);
  });

  test("search waits for script, and its dialog precedes the script that wires it", () => {
    const html = document("packages/meowtail");
    expect(html).toMatch(/<button class="docs-search-open" id="docs-search-open"[^>]*hidden/);
    expect(html.indexOf('id="docs-search-dialog"')).toBeGreaterThan(-1);
    expect(html.indexOf('id="docs-search-dialog"')).toBeLessThan(html.indexOf("search-index.json"));
    // The query splits on whitespace: the regex escape survives into the page.
    expect(html).toContain("split(/\\s+/)");
  });

  test("the navigation filter shows its keyboard shortcut", () => {
    expect(document("packages/meowtail")).toContain(
      '<kbd class="docs-search-key" aria-hidden="true">/</kbd>',
    );
  });

  test("a component page shows its status beside the title and links the package guide", () => {
    const html = page("components/button");
    const header = html.slice(html.indexOf("<header"), html.indexOf('id="overview"'));
    expect(header).toContain("docs-status");
    expect(header).toMatch(/Button[\s\S]*docs-status[\s\S]*(Beta|Stable|Experimental)/);
    const overview = html.slice(html.indexOf('id="overview"'), html.indexOf('id="anatomy"'));
    expect(overview).not.toContain("data-docs-install-command");
    expect(overview).not.toContain("Buttons trigger one action.");
    expect(overview).toContain('href="/packages/meowtail/#installation"');
  });

  test("the data attributes name their part and the agent notes list the declared actions", () => {
    const withProps = { ...state, props: realProps };
    const html = renderDocument({
      theme: docsTheme,
      catalog,
      packages,
      path: "components/button",
      title: "Button",
      trail: [{ label: "Button" }],
      children: renderPageBody("components/button", withProps, noContent),
    });
    expect(html).toMatch(/aria-label="Data attributes"[\s\S]*Meaning/);
    expect(html).toContain("Present while the part is disabled.");
    expect(html).toContain('aria-label="Agent actions"');
    expect(html).toContain("bridge.act({ targetRef, type: &quot;press&quot; })");
    expect(html).not.toContain("Use <code>data-slot</code>");
  });
});
