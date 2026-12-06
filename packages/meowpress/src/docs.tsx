import { themeAttributes } from "meowcss";
import { createRuntime, h, Fragment } from "meowjsx";
import { renderToHtmlWithRuntime } from "meowjsx/web";
import { Button, Prose, createMeowtail, highlightCode } from "meowtail";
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

function escapeHtml(text: string): string {
  return text.replace(
    /[&<>"']/g,
    (character) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]!,
  );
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
    const decoded = match[3]!.replace(
      /&(?:lt|gt|amp|quot|#39|#x27|#34|#\d+|#x[0-9a-f]+);/gi,
      (entity) => {
        const named: Record<string, string> = {
          "&lt;": "<",
          "&gt;": ">",
          "&amp;": "&",
          "&quot;": '"',
        };
        const lower = entity.toLowerCase();
        if (named[lower]) return named[lower];
        const value = lower.startsWith("&#x")
          ? Number.parseInt(lower.slice(3, -1), 16)
          : Number.parseInt(lower.slice(2, -1), 10);
        return value <= 0x10ffff ? String.fromCodePoint(value) : entity;
      },
    );
    const spans = await highlightCode(decoded, language[1]);
    if (!spans) {
      result += wrap(match[0]);
      continue;
    }
    const content = spans
      .map((span) => {
        const text = escapeHtml(span.text);
        if (!span.color && !span.fontStyle) return text;
        const styles = [
          span.color && `color:${span.color}`,
          (span.fontStyle ?? 0) & 1 ? "font-style:italic" : "",
          (span.fontStyle ?? 0) & 2 ? "font-weight:bold" : "",
          (span.fontStyle ?? 0) & 4 ? "text-decoration:underline" : "",
        ].filter(Boolean);
        return `<span style="${styles.join(";")}">${text}</span>`;
      })
      .join("");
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
        const copyScript = `<script>document.addEventListener("click",async(event)=>{const button=event.target.closest(".docs-code-copy");if(!button)return;const pre=button.closest(".docs-code-block")?.querySelector("pre");if(!pre||!navigator.clipboard?.writeText)return;await navigator.clipboard.writeText(pre.textContent??"");button.textContent="Copied";setTimeout(()=>{button.textContent="Copy"},1500)});</script>`;
        return `<!doctype html>\n${rendered.includes('class="docs-code-copy"') ? rendered.replace("</body>", `${copyScript}</body>`) : rendered}`;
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
