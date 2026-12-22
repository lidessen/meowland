import { stageScript } from "meowbook/stage";
import {
  DOCS_CATALOG_FILTER_SCRIPT,
  DOCS_CODE_ACTIONS_SCRIPT,
  DOCS_FILTER_SHORTCUT_SCRIPT,
  DOCS_HYDRATION_SCRIPT,
  DOCS_NAVIGATION_DISCLOSURE_SCRIPT,
  DOCS_NAVIGATION_REVEAL_SCRIPT,
  DOCS_SEARCH_SCRIPT,
  createDocsAppearanceScripts,
  createDocsNavigationGroupsScript,
  createDocsSoftNavigationScript,
} from "meowpress/docs";
import { themeAttributes, type ThemeDefinition } from "meowcss";
import { h, type Child } from "meowjsx";
import { renderToHtml } from "./runtime";
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbCurrent,
  BreadcrumbSeparator,
  SidebarContent,
  SearchInput,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarMenuIcon,
  SidebarMenuLabel,
} from "meowtail";
import { Icon, IconSource, type IconSourceProps } from "meowtail/icons";
import { focusModalityScript } from "meowtail/web";
import {
  BookOpen,
  LayoutPanelLeft,
  Monitor,
  Moon,
  Palette,
  Pencil,
  PawPrint,
  Sun,
  TreePine,
  Waves,
} from "meowtail/icons/lucide";
import type { Catalog, NavigationGroup } from "meowbook/catalog";
import { groupIcon, packageIcon, PAGE_ICONS } from "./icons";
import type { DocsPackage } from "./packages";
import {
  DOCS_APPEARANCE_STORE,
  DOCS_THEME_ATTRIBUTE,
  DOCS_THEME_STORE,
  DOCS_THEMES,
  DOCS_THEME_LABELS,
} from "./theme";

/** The name the site gives itself. */
export const SITE_NAME = "Meowland";

/** The one-line description the site uses in its metadata. */
export const SITE_DESCRIPTION =
  "A small UI capability library: a JSX runtime, a style system, a component library, a presentation engine, a workbench and a site generator.";

/** The light and dark variants of the site mark. */
export const LIGHT_LOGO = "meowland-logo-a.svg";
export const DARK_LOGO = "meowland-logo-c.svg";

function logoHref(depth: number, asset: string): string {
  return depth <= 0 ? `./${asset}` : `${"../".repeat(depth)}${asset}`;
}
const FAVICON = "/favicon.ico?v=4";

function SiteMark({ depth }: { depth: number }): Child {
  return [
    <img
      className="docs-logo-light"
      src={logoHref(depth, LIGHT_LOGO)}
      alt=""
      width="28"
      height="28"
    />,
    <img
      className="docs-logo-dark"
      src={logoHref(depth, DARK_LOGO)}
      alt=""
      width="28"
      height="28"
    />,
  ];
}

/** A Blocks category page the sidebar links to. */
export interface BlockPageLink {
  /** Site path without slashes at the ends. */
  path: string;
  title: string;
}

/** One level of the trail that says where the reader is. */
export interface TrailItem {
  label: string;
  href?: string;
}

export interface DocumentOptions {
  /** The theme that paints the page. */
  theme: ThemeDefinition;
  /** The component reference, used by the sidebar. */
  catalog: Catalog;
  /** The workspace packages, used by the sidebar. */
  packages: DocsPackage[];
  /** The block category pages, used by the sidebar and the pager. */
  blockPages?: readonly BlockPageLink[];
  /** Site path of the current page, without a leading slash. */
  path: string;
  /** The page title, without the site name. */
  title: string;
  /** The page description, used in the metadata. */
  description?: string;
  /** The trail in the page header. */
  trail: readonly TrailItem[];
  /** The page body. */
  children: Child;
}

/** The name of the theme stylesheet the build writes. */
export const THEME_STYLESHEET = "docs-theme.css";

/** The stylesheet path for a page at a given depth. */
export function stylesheetHref(depth: number): string {
  return depth <= 0 ? `./${THEME_STYLESHEET}` : `${"../".repeat(depth)}${THEME_STYLESHEET}`;
}

/** Where the reader's folded and unfolded navigation groups persist. */
const NAVIGATION_STORE = "meowland-docs-navigation";
const APPEARANCE_SCRIPTS = createDocsAppearanceScripts({
  appearanceStore: DOCS_APPEARANCE_STORE,
  themeStore: DOCS_THEME_STORE,
  themeAttribute: DOCS_THEME_ATTRIBUTE,
  themes: DOCS_THEMES,
  themeLabels: DOCS_THEME_LABELS,
});
const STAGE_VIEW_NAVIGATE = `document.addEventListener("stage-navigate", (event) => {
  if (!event.target.closest("[data-stage-group]")) location.assign("/view/" + event.detail + "/?theme=" + event.target.dataset.themeChoice);
});`;
const NAVIGATION_GROUPS = createDocsNavigationGroupsScript(NAVIGATION_STORE);
const SOFT_NAVIGATION = createDocsSoftNavigationScript();

/** A sidebar row icon, sized to the SidebarContent icon slot. */
function navIcon(source: IconSourceProps["source"]): Child {
  return <IconSource source={source} size={16} />;
}

/**
 * A component group title: a disclosure button with the group's icon, its name and a chevron. Every
 * group renders open; the script folds the ones the reader folded, never the current page's group.
 */
function groupTitle(label: string, current: boolean): Child {
  return (
    <button
      type="button"
      className="docs-nav-toggle"
      aria-expanded="true"
      data-docs-group={label}
      data-docs-current={current ? "" : undefined}
    >
      <IconSource source={groupIcon(label)} size={14} className="docs-nav-group-icon" />
      <span>{label}</span>
      <Icon name="chevron-down" size={14} className="docs-nav-chevron" />
    </button>
  );
}

interface SidebarGroup {
  label: Child;
  items: readonly { id: string; href: string; label: Child; icon?: Child }[];
}

/** The sidebar groups, in the order the rail shows them. The home item id is the empty path. */
function sidebarGroups(
  catalog: Catalog,
  packages: DocsPackage[],
  path: string,
  blockPages: readonly BlockPageLink[],
): SidebarGroup[] {
  const groups: NavigationGroup[] = catalog.navigation;
  return [
    {
      label: "Start here",
      items: [
        { id: "", href: "/", label: "Home", icon: navIcon(PAGE_ICONS.home) },
        {
          id: "components",
          href: "/components/",
          label: "Components",
          icon: navIcon(PAGE_ICONS.components),
        },
        {
          id: "playground",
          href: "/playground/",
          label: "Playground",
          icon: navIcon(PAGE_ICONS.playground),
        },
      ],
    },
    {
      label: "Blocks",
      items: [
        {
          id: "blocks",
          href: "/blocks/",
          label: "Featured",
        },
        ...blockPages.map((page) => ({
          id: page.path,
          href: `/${page.path}/`,
          label: page.title,
        })),
      ],
    },
    {
      label: "Guides",
      items: [{ id: "guides/themes", href: "/guides/themes/", label: "Themes" }],
    },
    {
      label: "Packages",
      items: packages.map((entry) => ({
        id: entry.path,
        href: `/${entry.path}/`,
        label: entry.title,
        icon: navIcon(packageIcon(entry.title)),
      })),
    },
    ...groups.map((group) => ({
      label: groupTitle(
        group.label,
        group.entries.some((entry) => entry.path === path),
      ),
      items: group.entries.map((entry) => ({
        id: entry.path,
        href: entry.href,
        label: entry.terms ? <span data-docs-terms={entry.terms}>{entry.label}</span> : entry.label,
      })),
    })),
  ];
}

/** Every page in sidebar order with its plain name, for the pager. */
function sidebarPages(
  catalog: Catalog,
  packages: DocsPackage[],
  blockPages: readonly BlockPageLink[],
): { href: string; label: string }[] {
  return [
    { href: "/", label: "Home" },
    { href: "/components/", label: "Components" },
    { href: "/blocks/", label: "Blocks" },
    ...blockPages.map((page) => ({
      href: `/${page.path}/`,
      label: page.path.startsWith("blocks/suites/") ? page.title : `${page.title} blocks`,
    })),
    { href: "/guides/themes/", label: "Themes" },
    ...packages.map((entry) => ({ href: `/${entry.path}/`, label: entry.title })),
    ...catalog.navigation.flatMap((group) =>
      group.entries.map((entry) => ({ href: entry.href, label: entry.label })),
    ),
  ];
}

/**
 * The pages before and after this one in sidebar order, so a reader can keep going without
 * returning to the rail. The playground is a separate app, not a page in the sequence.
 */
function Pager({
  catalog,
  packages,
  path,
  blockPages,
}: {
  catalog: Catalog;
  packages: DocsPackage[];
  path: string;
  blockPages: readonly BlockPageLink[];
}): Child {
  const pages = sidebarPages(catalog, packages, blockPages);
  const index = pages.findIndex((page) => page.href === (path ? `/${path}/` : "/"));
  if (index < 0) return null;
  const previous = pages[index - 1];
  const next = pages[index + 1];
  if (!previous && !next) return null;
  return (
    <nav className="docs-pager" aria-label="Pages">
      {previous ? (
        <a className="docs-pager-link" href={previous.href} rel="prev">
          <span className="docs-pager-direction">
            <Icon name="arrow-left" size={14} />
            Previous
          </span>
          <span className="docs-pager-title">{previous.label}</span>
        </a>
      ) : (
        <span />
      )}
      {next ? (
        <a className="docs-pager-link docs-pager-next" href={next.href} rel="next">
          <span className="docs-pager-direction">
            Next
            <Icon name="arrow-right" size={14} />
          </span>
          <span className="docs-pager-title">{next.label}</span>
        </a>
      ) : null}
    </nav>
  );
}

function Sidebar({
  catalog,
  packages,
  path,
  blockPages,
}: {
  catalog: Catalog;
  packages: DocsPackage[];
  path: string;
  blockPages: readonly BlockPageLink[];
}): Child {
  return (
    <aside className="docs-sidebar" id="docs-navigation" aria-label="Documentation navigation">
      <a className="docs-brand" href="/">
        <SiteMark depth={path ? path.split("/").length : 0} />
        <strong>Meowland</strong>
        <span>docs</span>
      </a>
      <div className="docs-search-wrap">
        <SearchInput
          className="docs-search"
          aria-label="Filter navigation"
          placeholder="Filter navigation…"
        />
        <kbd className="docs-search-key" aria-hidden="true">
          /
        </kbd>
      </div>
      <div className="docs-catalog" id="docs-catalog">
        <SidebarContent aria-label="Documentation">
          {sidebarGroups(catalog, packages, path, blockPages).map((group) => (
            <SidebarGroup>
              <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
              <SidebarMenu>
                {group.items.map((item) => (
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      current={path === item.id}
                      render={(bindings) => <a {...bindings} href={item.href} />}
                    >
                      {item.icon ? <SidebarMenuIcon>{item.icon}</SidebarMenuIcon> : null}
                      <SidebarMenuLabel>{item.label}</SidebarMenuLabel>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroup>
          ))}
        </SidebarContent>
        <p className="docs-catalog-empty" id="docs-catalog-empty" hidden>
          No navigation entries match that filter.
        </p>
      </div>
    </aside>
  );
}

/** One choice in the appearance menu: a radio row with its icon and name. */
function AppearanceChoice({
  group,
  value,
  icon,
  children,
}: {
  group: string;
  value: string;
  icon: IconSourceProps["source"];
  children: Child;
}): Child {
  return (
    <label>
      <input type="radio" name={group} value={value} />
      <IconSource source={icon} size={14} />
      <span>{children}</span>
    </label>
  );
}

function Document({
  theme,
  catalog,
  packages,
  blockPages = [],
  path,
  title,
  description,
  trail,
  children,
}: DocumentOptions): Child {
  const depth = path ? path.split("/").length : 0;
  const documentTitle = title === SITE_NAME ? title : `${title} · ${SITE_NAME}`;
  return (
    <html lang="en" {...themeAttributes(theme)}>
      <head>
        <meta charSet="UTF-8" />
        <script dangerouslySetInnerHTML={{ __html: APPEARANCE_SCRIPTS.early }} />
        {/* Focus rings follow the keyboard, not the browser's guess after a tap. */}
        <script dangerouslySetInnerHTML={{ __html: focusModalityScript }} />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="description" content={description ?? SITE_DESCRIPTION} />
        {/* Keep the versioned root URL out of Bun's page-relative icon bundling. */}
        <link rel="shortcut icon" href={FAVICON} />
        <link rel="stylesheet" href={stylesheetHref(depth)} />
        <title>{documentTitle}</title>
      </head>
      <body>
        <div className="docs-shell">
          <div className="docs-mobile-bar">
            <a className="docs-mobile-brand" href="/">
              <SiteMark depth={depth} />
              Meowland <span>docs</span>
            </a>
            <button
              className="docs-navigation-toggle"
              id="docs-navigation-toggle"
              type="button"
              aria-controls="docs-navigation"
              aria-expanded="false"
              hidden
            >
              <Icon name="menu" size={16} />
              Navigation
            </button>
          </div>
          <Sidebar catalog={catalog} packages={packages} path={path} blockPages={blockPages} />
          <div className="docs-main">
            <header className="docs-header">
              <Breadcrumb aria-label="Breadcrumb">
                <BreadcrumbList>
                  {trail.map((item, index) => (
                    <BreadcrumbItem>
                      {index > 0 ? <BreadcrumbSeparator /> : null}
                      {item.href ? (
                        <BreadcrumbLink
                          current={index === trail.length - 1}
                          render={(props) => <a {...props} href={item.href} />}
                        >
                          {item.label}
                        </BreadcrumbLink>
                      ) : index === trail.length - 1 ? (
                        <BreadcrumbCurrent>{item.label}</BreadcrumbCurrent>
                      ) : (
                        <span>{item.label}</span>
                      )}
                    </BreadcrumbItem>
                  ))}
                </BreadcrumbList>
              </Breadcrumb>
              <button className="docs-search-open" id="docs-search-open" type="button" hidden>
                <Icon name="search" size={14} />
                <span>Search</span>
                <kbd aria-hidden="true">⌘K</kbd>
              </button>
              <div className="docs-appearance-menu">
                <button
                  className="docs-appearance"
                  id="docs-appearance"
                  type="button"
                  aria-label="Appearance"
                  aria-expanded="false"
                  aria-controls="docs-appearance-panel"
                  hidden
                >
                  <IconSource source={Monitor} size={16} className="docs-appearance-auto" />
                  <IconSource source={Sun} size={16} className="docs-appearance-light" />
                  <IconSource source={Moon} size={16} className="docs-appearance-dark" />
                </button>
                <div className="docs-appearance-panel" id="docs-appearance-panel" hidden>
                  <fieldset>
                    <legend>Theme</legend>
                    <AppearanceChoice group="docs-theme" value="standard" icon={Palette}>
                      {DOCS_THEME_LABELS.standard}
                    </AppearanceChoice>
                    <AppearanceChoice group="docs-theme" value="journal" icon={BookOpen}>
                      {DOCS_THEME_LABELS.journal}
                    </AppearanceChoice>
                    <AppearanceChoice group="docs-theme" value="meow" icon={PawPrint}>
                      {DOCS_THEME_LABELS.meow}
                    </AppearanceChoice>
                    <AppearanceChoice group="docs-theme" value="ottr" icon={Waves}>
                      {DOCS_THEME_LABELS.ottr}
                    </AppearanceChoice>
                    <AppearanceChoice group="docs-theme" value="doodle" icon={Pencil}>
                      {DOCS_THEME_LABELS.doodle}
                    </AppearanceChoice>
                    <AppearanceChoice group="docs-theme" value="pine" icon={TreePine}>
                      {DOCS_THEME_LABELS.pine}
                    </AppearanceChoice>
                  </fieldset>
                  <fieldset>
                    <legend>Appearance</legend>
                    <AppearanceChoice group="docs-scheme" value="auto" icon={Monitor}>
                      System
                    </AppearanceChoice>
                    <AppearanceChoice group="docs-scheme" value="light" icon={Sun}>
                      Light
                    </AppearanceChoice>
                    <AppearanceChoice group="docs-scheme" value="dark" icon={Moon}>
                      Dark
                    </AppearanceChoice>
                  </fieldset>
                </div>
              </div>
              <a className="docs-header-link" href="/playground/">
                <IconSource source={LayoutPanelLeft} size={14} />
                <span>Playground</span>
              </a>
            </header>
            <main className={path === "" ? "docs-content docs-content-home" : "docs-content"}>
              <article className="docs-article">{children}</article>
              <Pager catalog={catalog} packages={packages} path={path} blockPages={blockPages} />
              <footer className="docs-footer">
                <span>Meowland documentation</span>
                <span>
                  <a href="/llms.txt">llms.txt</a> · <a href="/agents.md">agents.md</a>
                </span>
              </footer>
            </main>
          </div>
        </div>
        <dialog
          className="docs-search-dialog"
          id="docs-search-dialog"
          aria-label="Search the documentation"
        >
          <div className="docs-search-field">
            <Icon name="search" size={16} />
            {/* A text input, so Escape closes the dialog instead of clearing a search field. */}
            <input
              type="text"
              enterKeyHint="search"
              placeholder="Search components, packages and guides…"
              aria-label="Search the documentation"
              role="combobox"
              aria-expanded="true"
              aria-controls="docs-search-results"
              autoComplete="off"
              spellCheck={false}
            />
            <kbd aria-hidden="true">Esc</kbd>
          </div>
          <ul className="docs-search-results" id="docs-search-results" role="listbox" />
          <p className="docs-search-empty" hidden>
            No pages match. Try a component name or a word from its description.
          </p>
        </dialog>
        <script dangerouslySetInnerHTML={{ __html: DOCS_HYDRATION_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: DOCS_CATALOG_FILTER_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: DOCS_NAVIGATION_DISCLOSURE_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: SOFT_NAVIGATION }} />
        <script dangerouslySetInnerHTML={{ __html: NAVIGATION_GROUPS }} />
        <script dangerouslySetInnerHTML={{ __html: DOCS_NAVIGATION_REVEAL_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: STAGE_VIEW_NAVIGATE }} />
        <script dangerouslySetInnerHTML={{ __html: APPEARANCE_SCRIPTS.menu }} />
        <script dangerouslySetInnerHTML={{ __html: DOCS_FILTER_SHORTCUT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: stageScript }} />
        <script dangerouslySetInnerHTML={{ __html: DOCS_CODE_ACTIONS_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: DOCS_SEARCH_SCRIPT }} />
      </body>
    </html>
  );
}

/** Render one page document. */
export function renderDocument(options: DocumentOptions): string {
  return `<!doctype html>\n${renderToHtml(<Document {...options} />)}`;
}
