import { resolve } from "node:path";
import { themeAttributes } from "meowcss";
import { createRuntime, h, Fragment } from "meowjsx";
import { renderToHtmlWithRuntime } from "meowjsx/web";
import { Button, Prose } from "meowtail";
import { CodeBlock, highlightCode } from "meowtail/content";
import { createMeowtail } from "meowtail/registry";
import { GithubIcon } from "meowtail/icons";
import { meowSite, type ResolvedSiteConfig, type SiteConfig } from "./build";
import { DEFAULT_DOCS_STYLESHEET, docsTheme } from "./docs-theme";
import { sitePageUrl, type SitePage, type SitePageProvider } from "./pages";

export interface DocsAction {
  label: string;
  href: string;
  variant?: "primary" | "secondary" | "link";
}
export interface DocsHero {
  logo?: { src: string; alt?: string };
  title?: string;
  subtitle: string;
  install?: string;
  actions?: readonly DocsAction[];
}
export interface DocsFeature {
  title: string;
  description: string;
}
export interface DocsNavLink {
  label: string;
  href: string;
  external?: boolean;
  icon?: "github";
}
export interface DocsFooter {
  text?: string;
  links?: readonly DocsNavLink[];
}
export interface DocsUiLabels {
  navAriaLabel?: string;
  sidebarTitle?: string;
  rawMarkdown?: string;
  previous?: string;
  next?: string;
  paginationAriaLabel?: string;
  languagesAriaLabel?: string;
  agentIndexes?: readonly { label: string; href: string }[];
}
export interface DocsItem {
  slug: string;
  title: string;
  group: string;
  markdown: string;
  html?: string;
  description?: string;
  order?: number;
}
export interface DocsHomeConfig {
  hero: DocsHero;
  featuresTitle?: string;
  features?: readonly DocsFeature[];
  directoryTitle?: string;
  markdown?: string;
}
export interface DocsLocaleConfig {
  tag: string;
  label: string;
  segment: string;
  title?: string;
  description?: string;
  basePath?: string;
  nav?: readonly DocsNavLink[];
  home: DocsHomeConfig;
  groups?: Record<string, string>;
  items: readonly DocsItem[];
  footer?: DocsFooter;
  labels?: DocsUiLabels;
}
export interface DocsSiteOptions {
  favicon?: string;
  logo?: string;
  utilityLinks?: readonly DocsNavLink[];
  home?: DocsHomeConfig;
  nav?: readonly DocsNavLink[];
  footer?: DocsFooter;
  labels?: DocsUiLabels;
  items?: readonly DocsItem[];
  locales?: readonly DocsLocaleConfig[];
  docsBasePath?: string;
}
export type DocsSiteConfig = Omit<SiteConfig, "pages" | "locales"> & {
  docs: DocsSiteOptions | (() => DocsSiteOptions | Promise<DocsSiteOptions>);
};

const defaultLabels = {
  navAriaLabel: "Primary navigation",
  sidebarTitle: "Documentation",
  rawMarkdown: "Raw Markdown",
  previous: "Previous",
  next: "Next",
  paginationAriaLabel: "Document pagination",
  languagesAriaLabel: "Languages",
};
const trim = (s: string) => s.replace(/^\/+|\/+$/g, "");
const href = (s: string) => (/^(?:[a-z][a-z\d+.-]*:|\/\/|#|\/)/i.test(s) ? s : `/${s}`);
const assetHref = (value: string, depth: number) => {
  if (/^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(value)) return value;
  const clean = value.replace(/^\/+/, "");
  return `${depth === 0 ? "./" : "../".repeat(depth)}${clean}`;
};
export function renderDocsMarkdown(markdown: string): string {
  const used = new Set<string>();
  return Bun.markdown
    .html(markdown, { tagFilter: true })
    .replace(
      /<pre\b[^>]*>[\s\S]*?<\/pre>|<h([1-6])>([\s\S]*?)<\/h\1>/gi,
      (whole, level: string | undefined, content: string | undefined) => {
        if (!level || !content) return whole;
        const base =
          content
            .replace(/<[^>]*>/g, "")
            .toLowerCase()
            .replace(/&[^;]+;/g, "")
            .replace(/[^\p{L}\p{N}\s-]/gu, "")
            .trim()
            .replace(/\s+/g, "-") || "section";
        let id = base;
        for (let suffix = 1; used.has(id); suffix++) id = `${base}-${suffix}`;
        used.add(id);
        return `<h${level} id="${id}">${content}</h${level}>`;
      },
    );
}

const HTML_ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&#x27;": "'",
};

function decodeHtmlEntities(html: string): string {
  return html.replace(/&(?:lt|gt|amp|quot|#39|#x27|#34|#\d+|#x[0-9a-f]+);/gi, (entity) => {
    const lower = entity.toLowerCase();
    if (HTML_ENTITIES[lower]) return HTML_ENTITIES[lower];
    const value = lower.startsWith("&#x")
      ? Number.parseInt(lower.slice(3, -1), 16)
      : Number.parseInt(lower.slice(2, -1), 10);
    return value <= 0x10ffff ? String.fromCodePoint(value) : entity;
  });
}

function escapeHtmlText(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** One code element's highlighted HTML markup using Meowtail's highlighter, or undefined to keep plain text. */
export async function highlightCodeMarkup(
  escaped: string,
  language: string | undefined,
): Promise<string | undefined> {
  if (escaped.includes("<")) return undefined;
  const spans = await highlightCode(decodeHtmlEntities(escaped), language);
  if (!spans) return undefined;
  return spans
    .map((span) => {
      const text = escapeHtmlText(span.text);
      if (!span.color && !span.fontStyle) return text;
      const styles = [
        span.color ? `color:${span.color}` : "",
        (span.fontStyle ?? 0) & 1 ? "font-style:italic" : "",
        (span.fontStyle ?? 0) & 2 ? "font-weight:bold" : "",
        (span.fontStyle ?? 0) & 4 ? "text-decoration:underline" : "",
      ].filter(Boolean);
      return styles.length ? `<span style="${styles.join(";")}">${text}</span>` : text;
    })
    .join("");
}

export interface HighlightStaticCodeOptions {
  /** Relative path prefixes inside the output directory to skip (e.g. `["playground/"]`). */
  excludePrefixes?: readonly string[];
}

async function replaceAsync(
  html: string,
  pattern: RegExp,
  replace: (match: RegExpMatchArray) => Promise<string>,
): Promise<string> {
  const matches = [...html.matchAll(pattern)];
  if (!matches.length) return html;
  const parts: string[] = [];
  let last = 0;
  for (const match of matches) {
    parts.push(html.slice(last, match.index), await replace(match));
    last = match.index! + match[0].length;
  }
  parts.push(html.slice(last));
  return parts.join("");
}

/**
 * Highlight every static code surface in the built HTML directory using Meowtail's highlighter.
 * Markdown fences become Meowtail `CodeBlock` elements first so every code surface shares one
 * frame, header and theme token palette without shipping a client runtime.
 */
export async function highlightStaticCode(
  directory: string,
  options: HighlightStaticCodeOptions = {},
): Promise<number> {
  const excludePrefixes = options.excludePrefixes ?? [];
  const runtime = createRuntime({ plugins: [createMeowtail()] });
  const codeBlockPattern =
    /(<figure data-slot="code-block"[^>]*>[\s\S]*?<span data-slot="code-block-language">([^<]*)<\/span>[\s\S]*?<code data-slot="code-block-code"[^>]*>)([\s\S]*?)(<\/code>)/g;
  const fencePattern = /(<pre><code class="language-([a-z0-9-]+)">)([\s\S]*?)(<\/code><\/pre>)/g;
  let touched = 0;
  for await (const entry of new Bun.Glob("**/*.html").scan({ cwd: directory })) {
    if (excludePrefixes.some((prefix) => entry.startsWith(prefix))) continue;
    const file = resolve(directory, entry);
    const html = await Bun.file(file).text();
    let updated = html.replace(fencePattern, (_whole, _open, language: string, body: string) =>
      renderToHtmlWithRuntime(runtime, h(CodeBlock, { code: decodeHtmlEntities(body), language })),
    );
    updated = await replaceAsync(updated, codeBlockPattern, async (match) => {
      const [, open, language, body, close] = match;
      return open + ((await highlightCodeMarkup(body!, language)) ?? body) + close;
    });
    if (updated === html) continue;
    await Bun.write(file, updated);
    touched += 1;
  }
  return touched;
}

export interface DocsSearchEntry {
  /** Site path, ending in a slash. */
  url: string;
  title: string;
  /** Where the page sits: its eyebrow, such as "Component reference". */
  group: string;
  description: string;
  /** Sections a result can jump to. */
  sections: { id: string; title: string }[];
  /** The page's reading text, without code, collapsed and capped. */
  text: string;
}

export interface WriteDocsSearchIndexOptions {
  /** Output file name inside the built directory. Defaults to `"search-index.json"`. */
  fileName?: string;
  /** Relative path prefixes inside the output directory to skip (e.g. `["playground/"]`). */
  excludePrefixes?: readonly string[];
}

function plainText(html: string): string {
  return decodeHtmlEntities(html.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

/** Read one built docs page into a search index entry, or undefined when it has no article. */
export function extractDocsSearchEntry(url: string, html: string): DocsSearchEntry | undefined {
  const start = html.indexOf('<article class="docs-article">');
  if (start < 0) return undefined;
  const article = html.slice(start, html.indexOf("</article>", start));
  const title =
    /data-slot="page-header-title">([\s\S]*?)<\/h1>/.exec(article)?.[1] ??
    /<title>([^<]*)<\/title>/.exec(html)?.[1] ??
    url;
  const group = /data-slot="page-eyebrow">([\s\S]*?)<\/p>/.exec(article)?.[1] ?? "";
  const description = /<meta name="description" content="([^"]*)"/.exec(html)?.[1] ?? "";
  const sections = [
    ...article.matchAll(/<section id="([^"]+)"[^>]*>\s*<header[^>]*>\s*<h2[^>]*>([\s\S]*?)<\/h2>/g),
  ].map((match) => ({ id: match[1]!, title: plainText(match[2]!) }));
  const text = plainText(
    article
      .replace(/<figure data-slot="code-block"[\s\S]*?<\/figure>/g, " ")
      .replace(/<aside class="docs-toc">[\s\S]*?<\/aside>/g, " "),
  ).slice(0, 1600);
  return {
    url,
    title: plainText(title),
    group: plainText(group),
    description: decodeHtmlEntities(description),
    sections,
    text,
  };
}

/** Write a static JSON search index from every built docs page in a directory. */
export async function writeDocsSearchIndex(
  directory: string,
  options: WriteDocsSearchIndexOptions = {},
): Promise<number> {
  const excludePrefixes = options.excludePrefixes ?? [];
  const fileName = options.fileName ?? "search-index.json";
  const entries: DocsSearchEntry[] = [];
  for await (const entry of new Bun.Glob("**/index.html").scan({ cwd: directory })) {
    if (excludePrefixes.some((prefix) => entry.startsWith(prefix))) continue;
    const url = "/" + entry.replace(/index\.html$/, "");
    const page = extractDocsSearchEntry(url, await Bun.file(resolve(directory, entry)).text());
    if (page) entries.push(page);
  }
  entries.sort((a, b) => a.url.localeCompare(b.url));
  await Bun.write(resolve(directory, fileName), JSON.stringify(entries));
  return entries.length;
}

/** Initializes the hydration callback registry used by static docs scripts and soft navigation. */
export const DOCS_HYDRATION_SCRIPT = `(() => {
  window.__meowDocsHydrators = window.__meowDocsHydrators || [];
  window.__meowDocsHydrate = (root) => { for (const fn of window.__meowDocsHydrators || []) fn(root); };
})();`;

/** Filters static `SidebarContent` entries in the docs rail, ignoring spaces and case. */
export const DOCS_CATALOG_FILTER_SCRIPT = `(() => {
  const input = document.querySelector('[data-slot="search-input-control"]');
  const catalog = document.getElementById("docs-catalog");
  if (!input || !catalog) return;
  const groups = Array.from(
    catalog.querySelectorAll('[data-slot="sidebar-content-group"]'),
  );
  const empty = document.getElementById("docs-catalog-empty");
  const plain = (text) => text.toLowerCase().replace(/\\s+/g, "");
  input.addEventListener("input", () => {
    const query = plain(input.value);
    let visible = 0;
    for (const group of groups) {
      let shown = 0;
      const title = group.querySelector('[data-slot="sidebar-content-group-label"]');
      const named = !!query && !!title && plain(title.textContent || "").includes(query);
      const items = Array.from(
        group.querySelectorAll('[data-slot="sidebar-content-menu-button"]'),
      );
      for (const item of items) {
        const terms = item.querySelector("[data-docs-terms]");
        const text = (item.textContent || "") + " " + (terms ? terms.getAttribute("data-docs-terms") : "");
        const match = !query || named || plain(text).includes(query);
        const row = item.closest("li") ?? item;
        row.hidden = !match;
        if (match) shown++;
      }
      group.hidden = shown === 0;
      visible += shown;
    }
    if (empty) empty.hidden = visible > 0 || !query;
    catalog.toggleAttribute("data-docs-filtering", !!query);
  });
})();`;

/** Binds "/" outside editable fields to focus the sidebar navigation filter. */
export const DOCS_FILTER_SHORTCUT_SCRIPT = `(() => {
  const input = document.querySelector('[data-slot="search-input-control"]');
  if (!input) return;
  document.addEventListener("keydown", (event) => {
    if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
    const target = event.target;
    if (target instanceof HTMLElement && target.closest("input, textarea, select, [contenteditable]")) return;
    event.preventDefault();
    input.focus();
  });
})();`;

/** Reveals the active row inside a scrollable `#docs-catalog` sidebar rail. */
export const DOCS_NAVIGATION_REVEAL_SCRIPT = `(() => {
  const catalog = document.getElementById("docs-catalog");
  const current = catalog && catalog.querySelector('[aria-current="page"]');
  if (!current || !catalog.clientHeight) return;
  const box = catalog.getBoundingClientRect();
  const row = current.getBoundingClientRect();
  if (row.top < box.top || row.bottom > box.bottom) catalog.scrollTop += row.top - box.top - box.height / 3;
})();`;

/** Enhances `#docs-navigation` into an inline disclosure on narrow viewports. */
export const DOCS_NAVIGATION_DISCLOSURE_SCRIPT = `(() => {
  const button = document.getElementById("docs-navigation-toggle");
  const navigation = document.getElementById("docs-navigation");
  if (!button || !navigation || !window.matchMedia) return;
  const narrow = window.matchMedia("(max-width: 900px)");
  let open = false;
  const update = () => {
    navigation.hidden = narrow.matches && !open;
    button.setAttribute("aria-expanded", String(!narrow.matches || open));
    document.body.setAttribute("data-docs-navigation-open", String(open));
  };
  button.addEventListener("click", () => {
    open = !open;
    update();
  });
  navigation.addEventListener("click", (event) => {
    if (narrow.matches && open && event.target.closest("a[href]")) { open = false; update(); }
  });
  const escape = (event) => {
    if (event.key !== "Escape" || !narrow.matches || !open) return;
    event.preventDefault();
    open = false;
    update();
    button.focus();
  };
  navigation.addEventListener("keydown", escape);
  button.addEventListener("keydown", escape);
  narrow.addEventListener("change", () => {
    open = narrow.matches && navigation.contains(document.activeElement);
    update();
  });
  update();
  document.body.setAttribute("data-docs-navigation-enhanced", "true");
  button.hidden = false;
})();`;

/**
 * Wires static code surfaces: Meowtail `CodeBlock` wrap/copy actions, `.docs-install-copy`
 * buttons, and classic `.docs-code-copy` buttons rendered by `meowDocs`.
 */
export const DOCS_CODE_ACTIONS_SCRIPT = `(() => {
  const hydrate = (root = document) => {
    const scope = root || document;
    const blocks = scope.querySelectorAll('.docs-article [data-slot="code-block"]:not([data-docs-code-bound])');
    for (const block of blocks) {
      const content = block.querySelector('[data-slot="code-block-content"]');
      const code = block.querySelector('[data-slot="code-block-code"]');
      const buttons = block.querySelectorAll('[data-slot="code-block-actions"] button');
      const [wrap, copy] = buttons;
      if (!content || !code || !wrap || !copy) continue;
      block.setAttribute("data-docs-code-bound", "");
      wrap.addEventListener("click", () => {
        const next = content.getAttribute("data-wrap") === "true" ? "false" : "true";
        content.setAttribute("data-wrap", next);
        wrap.setAttribute("aria-pressed", next);
      });
      const label = copy.getAttribute("aria-label");
      copy.addEventListener("click", async () => {
        try {
          const lines = [...code.querySelectorAll("[data-line-text]")];
          const source = lines.length ? lines.map((line) => line.textContent || "").join("") : code.textContent || "";
          await navigator.clipboard.writeText(source);
          copy.setAttribute("data-copied", "true");
          copy.setAttribute("aria-label", "Copied");
        } catch {
          copy.setAttribute("aria-label", "Copy failed");
        }
        setTimeout(() => {
          copy.setAttribute("data-copied", "false");
          copy.setAttribute("aria-label", label || "Copy code");
        }, 1600);
      });
    }
    for (const button of scope.querySelectorAll(".docs-install-copy:not([data-docs-code-bound])")) {
      const text = button.parentElement?.querySelector("[data-docs-install-command]");
      if (!text) continue;
      button.setAttribute("data-docs-code-bound", "");
      button.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(text.textContent || "");
          button.setAttribute("data-copied", "");
          button.setAttribute("aria-label", "Copied");
        } catch {
          button.setAttribute("aria-label", "Copy failed");
        }
        setTimeout(() => {
          button.removeAttribute("data-copied");
          button.setAttribute("aria-label", "Copy install command");
        }, 1600);
      });
      button.hidden = false;
    }
    for (const button of scope.querySelectorAll(".docs-code-copy:not([data-docs-code-bound])")) {
      const pre = button.closest(".docs-code-block")?.querySelector("pre");
      if (!pre) continue;
      button.setAttribute("data-docs-code-bound", "");
      button.addEventListener("click", async () => {
        if (!navigator.clipboard?.writeText) return;
        await navigator.clipboard.writeText(pre.textContent ?? "");
        button.textContent = "Copied";
        setTimeout(() => { button.textContent = "Copy"; }, 1500);
      });
    }
    document.documentElement.setAttribute("data-docs-code-actions", "");
  };
  window.__meowDocsHydrators = window.__meowDocsHydrators || [];
  window.__meowDocsHydrators.push(hydrate);
  hydrate();
})();`;

/** Builds the inline script that persists folded/unfolded sidebar groups in localStorage. */
export function createDocsNavigationGroupsScript(storageKey: string): string {
  return `(() => {
  const toggles = document.querySelectorAll("#docs-catalog .docs-nav-toggle");
  let stored = {};
  try { stored = JSON.parse(localStorage.getItem(${JSON.stringify(storageKey)}) || "{}") || {}; } catch {}
  for (const toggle of toggles) {
    const name = toggle.getAttribute("data-docs-group");
    if (stored[name] === false && !toggle.hasAttribute("data-docs-current"))
      toggle.setAttribute("aria-expanded", "false");
    toggle.addEventListener("click", () => {
      const open = toggle.getAttribute("aria-expanded") !== "true";
      toggle.setAttribute("aria-expanded", String(open));
      stored[name] = open;
      try { localStorage.setItem(${JSON.stringify(storageKey)}, JSON.stringify(stored)); } catch {}
    });
  }
})();`;
}

export interface DocsAppearanceScriptOptions {
  appearanceStore: string;
  themeStore: string;
  themeAttribute: string;
  themes: readonly string[];
  themeLabels: Readonly<Record<string, string>>;
  defaultTheme?: string;
}

/** Builds the early anti-flash script and appearance menu controller script for a docs shell. */
export function createDocsAppearanceScripts(options: DocsAppearanceScriptOptions): {
  early: string;
  menu: string;
} {
  const defaultTheme = options.defaultTheme ?? "standard";
  const early = `(() => {
  document.documentElement.setAttribute("data-docs-navigation-folds", "");
  try {
    const choice = localStorage.getItem(${JSON.stringify(options.appearanceStore)});
    if (choice === "light" || choice === "dark")
      document.documentElement.setAttribute("data-meowcss-color-scheme", choice);
    const theme = localStorage.getItem(${JSON.stringify(options.themeStore)});
    if (${JSON.stringify(options.themes)}.includes(theme))
      document.documentElement.setAttribute(${JSON.stringify(options.themeAttribute)}, theme);
  } catch {}
})();`;
  const menu = `(() => {
  const button = document.getElementById("docs-appearance");
  const panel = document.getElementById("docs-appearance-panel");
  if (!button || !panel) return;
  const names = { auto: "System", light: "Light", dark: "Dark" };
  const root = document.documentElement;
  const scheme = () => root.getAttribute("data-meowcss-color-scheme") || "auto";
  const themes = ${JSON.stringify(options.themeLabels)};
  const theme = () => {
    const choice = root.getAttribute(${JSON.stringify(options.themeAttribute)});
    return choice in themes ? choice : ${JSON.stringify(defaultTheme)};
  };
  const show = () => {
    const choice = scheme();
    button.setAttribute("data-appearance", choice);
    button.title = "Appearance: " + themes[theme()] + ", " + names[choice];
    for (const input of panel.querySelectorAll("input")) {
      input.checked = input.value === (input.name === "docs-theme" ? theme() : choice);
    }
  };
  const open = (next) => {
    panel.hidden = !next;
    button.setAttribute("aria-expanded", String(next));
  };
  button.addEventListener("click", () => {
    open(panel.hidden);
    if (!panel.hidden) (panel.querySelector("input:checked") || panel.querySelector("input")).focus();
  });
  panel.addEventListener("change", (event) => {
    const input = event.target;
    if (input.name === "docs-theme") {
      if (input.value === ${JSON.stringify(defaultTheme)}) root.removeAttribute(${JSON.stringify(options.themeAttribute)});
      else root.setAttribute(${JSON.stringify(options.themeAttribute)}, input.value);
      try {
        if (input.value === ${JSON.stringify(defaultTheme)}) localStorage.removeItem(${JSON.stringify(options.themeStore)});
        else localStorage.setItem(${JSON.stringify(options.themeStore)}, input.value);
      } catch {}
    } else {
      root.setAttribute("data-meowcss-color-scheme", input.value);
      try {
        if (input.value === "auto") localStorage.removeItem(${JSON.stringify(options.appearanceStore)});
        else localStorage.setItem(${JSON.stringify(options.appearanceStore)}, input.value);
      } catch {}
    }
    show();
  });
  panel.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    open(false);
    button.focus();
  });
  const closeOutside = (event) => {
    if (!panel.hidden && !button.parentElement.contains(event.target)) open(false);
  };
  document.addEventListener("pointerdown", closeOutside);
  document.addEventListener("focusin", closeOutside);
  show();
  button.hidden = false;
})();`;
  return { early, menu };
}

/** Builds the Cmd/Ctrl+K search dialog script backed by a static JSON search index. */
export function createDocsSearchScript(indexUrl = "/search-index.json"): string {
  return `(() => {
  const open = document.getElementById("docs-search-open");
  const dialog = document.getElementById("docs-search-dialog");
  if (!open || !dialog || !dialog.showModal) return;
  const input = dialog.querySelector("input");
  const list = dialog.querySelector("ul");
  const empty = dialog.querySelector(".docs-search-empty");
  let index, active = 0, results = [];
  const load = () => (index ??= fetch(${JSON.stringify(indexUrl)}).then((r) => r.json()).catch(() => []));
  const snippet = (entry, term) => {
    const source = entry.description || entry.text;
    const at = source.toLowerCase().indexOf(term);
    if (at < 0) return source.slice(0, 110);
    const from = Math.max(0, at - 40);
    return (from > 0 ? "…" : "") + source.slice(from, from + 110);
  };
  const score = (entry, terms) => {
    let total = 0, section;
    const title = entry.title.toLowerCase();
    const flat = title.replace(/\\s+/g, "");
    for (const term of terms) {
      let best = 0;
      if (title === term || flat === term) best = 40;
      else if (title.startsWith(term) || flat.startsWith(term)) best = 24;
      else if (title.includes(term) || flat.includes(term)) best = 16;
      const hit = entry.sections.find((s) => s.title.toLowerCase().includes(term));
      if (hit && best < 8) { best = 8; section = hit; }
      if (!best && (entry.description + " " + entry.group).toLowerCase().includes(term)) best = 4;
      if (!best && entry.text.toLowerCase().includes(term)) best = 1;
      if (!best) return undefined;
      total += best;
    }
    return { entry, total, section };
  };
  const paint = () => {
    list.replaceChildren(...results.map((result, i) => {
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.href = result.entry.url + (result.section ? "#" + result.section.id : "");
      link.id = "docs-search-result-" + i;
      link.setAttribute("role", "option");
      link.setAttribute("aria-selected", String(i === active));
      const head = document.createElement("span");
      head.className = "docs-search-title";
      head.textContent = result.entry.title + (result.section ? " › " + result.section.title : "");
      const meta = document.createElement("span");
      meta.className = "docs-search-meta";
      meta.textContent = [result.entry.group, result.snippet].filter(Boolean).join(" · ");
      link.append(head, meta);
      link.addEventListener("mousemove", () => { if (active !== i) { active = i; mark(); } });
      item.append(link);
      return item;
    }));
    empty.hidden = results.length > 0 || !input.value.trim();
    mark();
  };
  const mark = () => {
    list.querySelectorAll("a").forEach((link, i) => link.setAttribute("aria-selected", String(i === active)));
    const current = list.querySelector('[aria-selected="true"]');
    if (current) { input.setAttribute("aria-activedescendant", current.id); current.scrollIntoView({ block: "nearest" }); }
    else input.removeAttribute("aria-activedescendant");
  };
  const search = async () => {
    const entries = await load();
    const terms = input.value.toLowerCase().split(/\\s+/).filter(Boolean);
    results = terms.length
      ? entries.map((entry) => score(entry, terms)).filter(Boolean)
          .sort((a, b) => b.total - a.total).slice(0, 12)
          .map((r) => ({ ...r, snippet: snippet(r.entry, terms[0]) }))
      : [];
    active = 0;
    paint();
  };
  const show = () => {
    if (dialog.open) return;
    dialog.showModal();
    input.select();
    load();
  };
  open.addEventListener("click", show);
  document.addEventListener("keydown", (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      dialog.open ? dialog.close() : show();
    }
  });
  input.addEventListener("input", search);
  input.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!results.length) return;
      active = (active + (event.key === "ArrowDown" ? 1 : results.length - 1)) % results.length;
      mark();
    } else if (event.key === "Enter" && results[active]) {
      event.preventDefault();
      list.querySelectorAll("a")[active].click();
    }
  });
  dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
  open.hidden = false;
})();`;
}

export const DOCS_SEARCH_SCRIPT = createDocsSearchScript();

export interface DocsSoftNavigationOptions {
  /** URL pathname prefixes handled by full navigation (e.g. `["/playground/", "/view/"]`). */
  excludePrefixes?: readonly string[];
  /** Selector for embedded preview frames released before replacing page content. */
  frameSelector?: string;
  /** Selector for navigation links eligible for soft navigation. */
  linkSelector?: string;
  /** Selector for navigation links whose cross-page clicks still release preview frames. */
  fallbackLinkSelector?: string;
  /** Maximum number of prefetched pages retained in memory. */
  cacheSize?: number;
  /** Hover prefetch delay in milliseconds. */
  hoverDelayMs?: number;
}

/** Builds the progressive soft-navigation script with hover prefetch and iframe cleanup. */
export function createDocsSoftNavigationScript(options: DocsSoftNavigationOptions = {}): string {
  const excludePrefixes = options.excludePrefixes ?? ["/playground/", "/view/"];
  const frameSelector = options.frameSelector ?? "iframe.docs-block-frame[src]";
  const linkSelector =
    options.linkSelector ??
    ".docs-sidebar a[href], .docs-header a[href], .docs-pager a[href], .docs-block-categories a[href], .docs-suite-banner a[href], .docs-article a[href]";
  const fallbackLinkSelector =
    options.fallbackLinkSelector ??
    ".docs-sidebar a[href], .docs-header a[href], .docs-pager a[href], .docs-block-categories a[href]";
  const cacheSize = options.cacheSize ?? 24;
  const hoverDelayMs = options.hoverDelayMs ?? 65;
  return `(() => {
  const cache = new Map();
  let activeController = null;
  let hoverTimer = 0;
  let prefetchController = null;
  let sequence = 0;
  const root = document.documentElement;
  const selector = ${JSON.stringify(linkSelector)};
  const excluded = ${JSON.stringify(excludePrefixes)};
  const isEligibleLink = (link) => {
    if (!link || !link.matches(selector) || link.target === "_blank" || link.hasAttribute("download")) return false;
    const url = new URL(link.href, location.href);
    return url.origin === location.origin && !(url.pathname + url.search === location.pathname + location.search && url.hash)
      && !excluded.some((prefix) => url.pathname.startsWith(prefix))
      && !/[.](md|txt|json|xml|png|ico|css|js)$/i.test(url.pathname);
  };
  const store = (key, promise) => {
    if (!cache.has(key) && cache.size >= ${cacheSize}) cache.delete(cache.keys().next().value);
    cache.set(key, promise);
    promise.then((html) => { if (!html && cache.get(key) === promise) cache.delete(key); });
    return promise;
  };
  const read = (response) => response.ok && (response.headers.get("content-type") || "").includes("text/html") ? response.text() : null;
  const prefetch = (url) => {
    const key = url.pathname + url.search;
    if (cache.has(key)) return cache.get(key);
    prefetchController?.abort();
    prefetchController = typeof AbortController === "function" ? new AbortController() : null;
    return store(key, fetch(url.href, { credentials: "same-origin", signal: prefetchController?.signal }).then(read).catch(() => null));
  };
  document.addEventListener("pointerover", (event) => {
    if (event.pointerType === "touch") return;
    const link = event.target.closest?.("a[href]");
    if (!isEligibleLink(link)) return;
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => {
      if (isEligibleLink(link)) void prefetch(new URL(link.href, location.href));
    }, ${hoverDelayMs});
  });
  document.addEventListener("pointerout", (event) => {
    const link = event.target.closest?.("a[href]");
    if (link && !link.contains(event.relatedTarget)) clearTimeout(hoverTimer);
  });
  document.addEventListener("focusin", (event) => {
    const link = event.target.closest?.("a[href]");
    if (isEligibleLink(link)) void prefetch(new URL(link.href, location.href));
  });
  const navigate = async (url, push) => {
    clearTimeout(hoverTimer);
    const key = url.pathname + url.search;
    if (cache.has(key)) prefetchController = null;
    else prefetchController?.abort();
    activeController?.abort();
    const controller = typeof AbortController === "function" ? new AbortController() : null;
    activeController = controller;
    const currentSequence = ++sequence;
    const stale = () => currentSequence !== sequence || activeController !== controller || controller?.signal.aborted;
    root.setAttribute("data-docs-navigating", "");
    try {
      let html = cache.has(key) ? await cache.get(key) : null;
      if (!html && !stale()) {
        html = await store(key, fetch(url.href, { credentials: "same-origin", signal: controller?.signal }).then(read).catch(() => null));
      }
      if (stale()) return;
      if (!html) { location.href = url.href; return; }
      const nextDoc = new DOMParser().parseFromString(html, "text/html");
      const nextMain = nextDoc.querySelector("main.docs-content");
      const currentMain = document.querySelector("main.docs-content");
      if (!nextMain || !currentMain) { location.href = url.href; return; }
      document.title = nextDoc.title;
      const breadcrumb = document.querySelector('.docs-header nav[aria-label="Breadcrumb"]');
      const nextBreadcrumb = nextDoc.querySelector('.docs-header nav[aria-label="Breadcrumb"]');
      if (breadcrumb && nextBreadcrumb) breadcrumb.innerHTML = nextBreadcrumb.innerHTML;
      for (const frame of currentMain.querySelectorAll('${frameSelector}')) frame.setAttribute("src", "about:blank");
      currentMain.className = nextMain.className;
      currentMain.innerHTML = nextMain.innerHTML;
      const catalog = document.getElementById("docs-catalog");
      if (catalog) {
        catalog.querySelectorAll('[aria-current="page"]').forEach((node) => node.removeAttribute("aria-current"));
        catalog.querySelectorAll(".docs-nav-toggle[data-docs-current]").forEach((node) => node.removeAttribute("data-docs-current"));
        const link = Array.from(catalog.querySelectorAll("a[href]")).find((item) => new URL(item.href, location.href).pathname === url.pathname);
        if (link) {
          link.setAttribute("aria-current", "page");
          const toggle = link.closest('[data-slot="sidebar-content-group"]')?.querySelector(".docs-nav-toggle");
          if (toggle) { toggle.setAttribute("aria-expanded", "true"); toggle.setAttribute("data-docs-current", ""); }
        }
      }
      for (const script of currentMain.querySelectorAll("script:not([src])")) {
        const clone = document.createElement("script");
        for (const attribute of script.attributes) clone.setAttribute(attribute.name, attribute.value);
        clone.textContent = script.textContent;
        script.replaceWith(clone);
      }
      window.__meowDocsHydrate?.(currentMain);
      if (push) history.pushState({ docsSoftNav: true }, "", url.pathname + url.search + url.hash);
      let target = null;
      try { if (url.hash) target = document.getElementById(decodeURIComponent(url.hash.slice(1))); } catch {}
      if (target) target.scrollIntoView(); else window.scrollTo(0, 0);
    } catch {
      if (!stale()) location.href = url.href;
    } finally {
      if (!stale()) { activeController = null; root.removeAttribute("data-docs-navigating"); }
    }
  };
  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest?.("a[href]");
    if (!isEligibleLink(link)) {
      if (link && link.matches(${JSON.stringify(fallbackLinkSelector)}) && link.target !== "_blank" && !link.hasAttribute("download")) {
        const url = new URL(link.href, location.href);
        if (url.origin === location.origin && url.pathname !== location.pathname)
          for (const frame of document.querySelectorAll('${frameSelector}')) frame.setAttribute("src", "about:blank");
      }
      return;
    }
    event.preventDefault();
    void navigate(new URL(link.href, location.href), true);
  });
  window.addEventListener("popstate", () => void navigate(new URL(location.href), false));
})();`;
}

async function highlightDocsCodeBlocks(html: string): Promise<string> {
  const blocks = /<pre([^>]*)><code([^>]*)>([\s\S]*?)<\/code><\/pre>/gi;
  let result = "";
  let end = 0;
  for (const match of html.matchAll(blocks)) {
    result += html.slice(end, match.index);
    end = match.index + match[0].length;
    const language = /\bclass\s*=\s*"[^"]*?\blanguage-([a-z0-9_+-]+)(?=\s|"|$)/i.exec(match[2]!);
    const wrap = (block: string) =>
      `<div class="docs-code-block"><div class="docs-code-bar"><span class="docs-code-lang">${language?.[1]?.toLowerCase() ?? "text"}</span><button type="button" class="docs-code-copy" aria-label="Copy code">Copy</button></div>${block}</div>`;
    if (!language) {
      result += wrap(match[0]);
      continue;
    }
    const content = await highlightCodeMarkup(match[3]!, language[1]);
    if (!content) {
      result += wrap(match[0]);
      continue;
    }
    result += wrap(`<pre${match[1]}><code${match[2]}>${content}</code></pre>`);
  }
  return result + html.slice(end);
}

function extractDocsToc(html: string): { level: number; id: string; text: string }[] {
  const entities: Record<string, string> = {
    "&amp;": "&",
    "&lt;": "<",
    "&gt;": ">",
    "&quot;": '"',
    "&#39;": "'",
  };
  return [...html.matchAll(/<h([23])[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/h\1>/gi)].map(
    (match) => ({
      level: Number(match[1]),
      id: match[2]!,
      text: match[3]!
        .replace(/<[^>]*>/g, "")
        .replace(/&(?:amp|lt|gt|quot|#39);/g, (entity) => entities[entity]!),
    }),
  );
}

function wrapDocsTables(html: string): string {
  const stack: { tag: string; wrapper: boolean; added: boolean }[] = [];
  const voidTags = new Set([
    "area",
    "base",
    "br",
    "col",
    "embed",
    "hr",
    "img",
    "input",
    "link",
    "meta",
    "param",
    "source",
    "track",
    "wbr",
  ]);
  return html.replace(
    /<!--[\s\S]*?-->|<pre\b[^>]*>[\s\S]*?<\/pre\s*>|<\/?[a-z][\w:-]*(?:\s+(?:[^>"']|"[^"]*"|'[^']*')*)?\s*\/?\s*>/gi,
    (token) => {
      if (/^<!--|^<pre\b/i.test(token)) return token;
      const match = /^<(\/)?([\w:-]+)/.exec(token);
      if (!match) return token;
      const tag = match[2]!.toLowerCase();
      if (match[1]) {
        let index = stack.length - 1;
        while (index >= 0 && stack[index]?.tag !== tag) index--;
        if (index < 0) return token;
        const [entry] = stack.splice(index);
        return entry?.added ? `${token}</div>` : token;
      }
      const parent = stack.at(-1);
      const added = tag === "table" && !parent?.wrapper;
      const classes = /\bclass\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(token);
      const wrapper =
        tag === "div" &&
        (classes?.[1] ?? classes?.[2] ?? classes?.[3] ?? "")
          .split(/\s+/)
          .includes("docs-table-wrap");
      if (!voidTags.has(tag) && !/\/\s*>$/.test(token)) stack.push({ tag, wrapper, added });
      return added ? `<div class="docs-table-wrap">${token}` : token;
    },
  );
}

export function createDocsPages(
  input: DocsSiteOptions | (() => DocsSiteOptions | Promise<DocsSiteOptions>),
  stylesheet = DEFAULT_DOCS_STYLESHEET,
): SitePageProvider {
  return async ({ site, theme }) => {
    const options = typeof input === "function" ? await input() : input;
    if (!options.locales && !options.home) throw new Error("Documentation home is required");
    const locales: readonly DocsLocaleConfig[] = options.locales ?? [
      { tag: "en", label: "English", segment: "", home: options.home!, items: options.items ?? [] },
    ];
    const pathFor = (loc: DocsLocaleConfig, slug?: string) =>
      [
        trim(loc.segment),
        ...(slug === undefined
          ? []
          : [trim(loc.basePath ?? options.docsBasePath ?? "docs"), trim(slug)]),
      ]
        .filter(Boolean)
        .join("/");
    const urlFor = (loc: DocsLocaleConfig, slug?: string) => sitePageUrl(pathFor(loc, slug));
    const pages: SitePage[] = [];
    for (const [index, loc] of locales.entries()) {
      const labels = { ...defaultLabels, ...options.labels, ...loc.labels };
      const items = [...loc.items].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      const groups = [...new Set(items.map((item) => item.group))];
      const title = loc.title ?? site.name;
      const nav = loc.nav ?? options.nav ?? [];
      const footer = loc.footer ?? options.footer;
      const render = async (item?: DocsItem) => {
        const path = pathFor(loc, item?.slug);
        const depth = path ? path.split("/").length : 0;
        const url = sitePageUrl(path);
        const versions = locales.filter(
          (candidate) => !item || candidate.items.some((entry) => entry.slug === item.slug),
        );
        const link = (entry: DocsNavLink, current = false) => (
          <a
            href={href(entry.href)}
            className="docs-utility-link"
            aria-current={current ? "page" : undefined}
            target={entry.external ? "_blank" : undefined}
            rel={entry.external ? "noopener noreferrer" : undefined}
          >
            {entry.icon === "github" ? <GithubIcon /> : null}
            {entry.label}
          </a>
        );
        const itemIndex = item ? items.indexOf(item) : -1;
        const pager = (neighbor: DocsItem | undefined, next: boolean) =>
          neighbor ? (
            <a
              className={`docs-pager-link${next ? " docs-pager-next" : ""}`}
              href={urlFor(loc, neighbor.slug)}
            >
              <span className="docs-pager-label">{next ? labels.next : labels.previous}</span>
              <span className="docs-pager-title">{neighbor.title}</span>
            </a>
          ) : null;
        const bodyHtml = item
          ? await highlightDocsCodeBlocks(
              wrapDocsTables(
                item.html ?? renderDocsMarkdown(item.markdown.replace(/^\s*#\s+[^\n]+\r?\n+/, "")),
              ),
            )
          : "";
        const toc = extractDocsToc(bodyHtml);
        const sidebarGroups = groups.map((group) => (
          <section className="docs-sidebar-group">
            <h2 className="docs-sidebar-heading">{loc.groups?.[group] ?? group}</h2>
            <ul className="docs-sidebar-list">
              {items
                .filter((entry) => entry.group === group)
                .map((entry) => (
                  <li>
                    <a
                      href={urlFor(loc, entry.slug)}
                      aria-current={entry === item ? "page" : undefined}
                    >
                      {entry.title}
                    </a>
                  </li>
                ))}
            </ul>
          </section>
        ));
        const document = (
          <html lang={loc.tag} data-meowtail-page="" {...themeAttributes(theme)}>
            <head>
              <meta charSet="UTF-8" />
              <meta name="viewport" content="width=device-width, initial-scale=1" />
              <meta
                name="description"
                content={item?.description ?? loc.description ?? site.description}
              />
              <meta property="og:type" content={item ? "article" : "website"} />
              <meta property="og:site_name" content={title} />
              <meta property="og:title" content={item ? `${item.title} · ${title}` : title} />
              <meta
                property="og:description"
                content={item?.description ?? loc.description ?? site.description}
              />
              {site.url ? <meta property="og:url" content={`${site.url}${url}`} /> : null}
              <meta name="twitter:card" content="summary" />
              <meta name="twitter:title" content={item ? `${item.title} · ${title}` : title} />
              <meta
                name="twitter:description"
                content={item?.description ?? loc.description ?? site.description}
              />
              <link rel="stylesheet" href={`${"../".repeat(depth)}${stylesheet}`} />
              {options.favicon ? (
                <link rel="icon" href={assetHref(options.favicon, depth)} />
              ) : null}
              {site.url ? <link rel="canonical" href={`${site.url}${url}`} /> : null}
              {site.url && locales.length > 1 ? (
                <Fragment>
                  {versions.map((version) => (
                    <link
                      rel="alternate"
                      hreflang={version.tag}
                      href={`${site.url}${urlFor(version, item?.slug)}`}
                    />
                  ))}
                  {versions[0] ? (
                    <link
                      rel="alternate"
                      hreflang="x-default"
                      href={`${site.url}${urlFor(versions[0], item?.slug)}`}
                    />
                  ) : null}
                </Fragment>
              ) : null}
              <title>{item ? `${item.title} · ${title}` : title}</title>
            </head>
            <body>
              <header className="docs-header">
                <div className="docs-header-inner">
                  <div className="docs-header-left">
                    <a className="docs-brand" href={urlFor(loc)}>
                      {options.logo ? <img src={assetHref(options.logo, depth)} alt="" /> : null}
                      {title}
                    </a>
                    <nav className="docs-nav" aria-label={labels.navAriaLabel}>
                      {nav.map((entry) => link(entry, href(entry.href) === url))}
                    </nav>
                  </div>
                  <div className="docs-header-right">
                    {options.utilityLinks?.map((entry) => link(entry))}
                    {locales.length > 1 ? (
                      <nav className="docs-locale-switch" aria-label={labels.languagesAriaLabel}>
                        {versions.map((version) => (
                          <a
                            href={urlFor(version, item?.slug)}
                            aria-current={version === loc ? "true" : undefined}
                          >
                            {version.label}
                          </a>
                        ))}
                      </nav>
                    ) : null}
                  </div>
                </div>
              </header>
              {item ? (
                <main className="docs-layout" data-has-toc={toc.length >= 2 ? "true" : undefined}>
                  <aside className="docs-sidebar" aria-label={labels.sidebarTitle}>
                    <details className="docs-sidebar-mobile">
                      <summary className="docs-sidebar-toggle">{labels.sidebarTitle}</summary>
                      <div className="docs-sidebar-body">{sidebarGroups}</div>
                    </details>
                    <div className="docs-sidebar-desktop">{sidebarGroups}</div>
                  </aside>
                  <article className="docs-article">
                    <header className="docs-article-header">
                      <h1>{item.title}</h1>
                      <a className="docs-raw-link" href={`/${path}.md`}>
                        {labels.rawMarkdown}
                      </a>
                    </header>
                    <Prose
                      measure="fill"
                      render={(part) => <div {...part} />}
                      dangerouslySetInnerHTML={{ __html: bodyHtml }}
                    />
                    <nav className="docs-pager" aria-label={labels.paginationAriaLabel}>
                      {pager(items[itemIndex - 1], false)}
                      {pager(items[itemIndex + 1], true)}
                    </nav>
                  </article>
                  {toc.length >= 2 ? (
                    <aside className="docs-toc" aria-label="On this page">
                      <h2 className="docs-toc-heading">On this page</h2>
                      <ul className="docs-toc-list">
                        {toc.map((entry) => (
                          <li data-level={String(entry.level)}>
                            <a href={`#${entry.id}`}>{entry.text}</a>
                          </li>
                        ))}
                      </ul>
                    </aside>
                  ) : null}
                </main>
              ) : (
                <main className="docs-home">
                  <section className="docs-hero">
                    {loc.home.hero.logo ? (
                      <img
                        className="docs-hero-logo"
                        src={assetHref(loc.home.hero.logo.src, depth)}
                        alt={loc.home.hero.logo.alt ?? ""}
                      />
                    ) : null}
                    <h1>{loc.home.hero.title ?? title}</h1>
                    <p className="docs-hero-lead">{loc.home.hero.subtitle}</p>
                    {loc.home.hero.install ? (
                      <div className="docs-code-block">
                        <div className="docs-code-bar">
                          <span className="docs-code-lang">sh</span>
                          <button type="button" className="docs-code-copy" aria-label="Copy code">
                            Copy
                          </button>
                        </div>
                        <pre className="docs-install">{loc.home.hero.install}</pre>
                      </div>
                    ) : null}
                    <div className="docs-hero-actions">
                      {loc.home.hero.actions?.map((action) =>
                        action.variant === "link" ? (
                          <a className="docs-hero-link" href={href(action.href)}>
                            {action.label}
                          </a>
                        ) : (
                          <Button
                            variant={action.variant === "secondary" ? "outline" : "solid"}
                            render={(part) => <a {...part} href={href(action.href)} />}
                          >
                            {action.label}
                          </Button>
                        ),
                      )}
                    </div>
                  </section>
                  {loc.home.features?.length ? (
                    <section className="docs-section">
                      <h2>{loc.home.featuresTitle ?? "Features"}</h2>
                      <div className="docs-features">
                        {loc.home.features.map((feature) => (
                          <div className="docs-feature-card">
                            <h3>{feature.title}</h3>
                            <p>{feature.description}</p>
                          </div>
                        ))}
                      </div>
                    </section>
                  ) : null}
                  <section className="docs-section">
                    <h2>{loc.home.directoryTitle ?? labels.sidebarTitle}</h2>
                    <div className="docs-directory">
                      {groups.map((group) => (
                        <div className="docs-directory-group">
                          <h3>{loc.groups?.[group] ?? group}</h3>
                          <ul className="docs-directory-list">
                            {items
                              .filter((entry) => entry.group === group)
                              .map((entry) => (
                                <li>
                                  <a href={urlFor(loc, entry.slug)}>{entry.title}</a>
                                </li>
                              ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                    {labels.agentIndexes?.length ? (
                      <div className="docs-agent-links">
                        {labels.agentIndexes.map((entry) => (
                          <a href={href(entry.href)}>{entry.label}</a>
                        ))}
                      </div>
                    ) : null}
                  </section>
                </main>
              )}
              <footer className="docs-footer">
                <div className="docs-footer-inner">
                  <span>{footer?.text}</span>
                  <div>{footer?.links?.map((entry) => link(entry))}</div>
                </div>
              </footer>
            </body>
          </html>
        );
        const rendered = renderToHtmlWithRuntime(
          createRuntime({ plugins: [createMeowtail()] }),
          document,
        );
        const needsCodeActions =
          rendered.includes('class="docs-code-copy"') ||
          rendered.includes('data-slot="code-block"') ||
          rendered.includes("docs-install-copy");
        const codeScript = `<script>${DOCS_CODE_ACTIONS_SCRIPT}</script>`;
        return `<!doctype html>\n${needsCodeActions ? rendered.replace("</body>", `${codeScript}</body>`) : rendered}`;
      };
      pages.push({
        path: pathFor(loc),
        title,
        html: await render(),
        markdown:
          loc.home.markdown ?? `# ${loc.home.hero.title ?? title}\n\n${loc.home.hero.subtitle}\n`,
        description: loc.description,
        ...(index > 0 ? { locale: loc.tag, original: urlFor(locales[0]!) } : {}),
      });
      for (const item of items)
        pages.push({
          path: pathFor(loc, item.slug),
          title: item.title,
          html: await render(item),
          markdown: item.markdown,
          description: item.description,
          group: item.group,
          order: item.order,
          ...(index > 0 ? { locale: loc.tag, original: urlFor(locales[0]!, item.slug) } : {}),
        });
    }
    return pages;
  };
}
export function meowDocs({ docs, ...config }: DocsSiteConfig): ResolvedSiteConfig {
  const themeStylesheet = config.themeStylesheet ?? DEFAULT_DOCS_STYLESHEET;
  return meowSite({
    ...config,
    theme: config.theme ?? docsTheme,
    themeStylesheet,
    fonts: config.fonts ?? [],
    pages: createDocsPages(docs, themeStylesheet),
  });
}
