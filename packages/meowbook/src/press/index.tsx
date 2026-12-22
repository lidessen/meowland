import { Fragment, h, type Child, type Props } from "meowjsx";
import type { SitePage, SitePageContext, SitePageProvider } from "meowpress/build";
import { canvas, createCanvasProtocol, type CanvasQuery } from "../canvas";
import type { BlockEntry } from "../catalog/blocks";
import type { CatalogManifest } from "../catalog/manifest";
import { Stage, StageSources, type StageFile } from "../stage";

export { fileTree, stageScript, stageStyles, StageSources } from "../stage";
export type { StageFile, StageProps } from "../stage";

/** Default canvas HTML route when a Meowbook gallery is served alongside a Meowpress site. */
export const DEFAULT_PRESS_CANVAS_PATH = "/playground/canvas.html";

/** Minimal block shape adapted by the Meowpress bridge (satisfied by catalog `BlockEntry`). */
export interface PressBlock {
  name: string;
  title: string;
  description: string;
  story: { id: string };
  files: readonly StageFile[];
  dependencies: readonly string[];
  host: string;
  height?: number;
  fitWidth?: number;
  theme?: string;
}

export interface PressFrameUrlOptions extends Omit<CanvasQuery, "story"> {
  /** Base URL of the built Meowbook canvas HTML page. Defaults to `"/playground/canvas.html"`. */
  canvasPath?: string;
}

/** Build a Meowbook canvas iframe URL for a story id. */
export function storyFrameUrl(storyId: string, options: PressFrameUrlOptions = {}): string {
  const { canvasPath = DEFAULT_PRESS_CANVAS_PATH, ...query } = options;
  return canvas.url(canvasPath, { story: storyId, ...query });
}

/** Build a full-view canvas iframe URL for a catalog block scenario. */
export function blockFrameUrl(
  block: Pick<PressBlock, "story">,
  options: PressFrameUrlOptions = {},
): string {
  const {
    canvasPath = DEFAULT_PRESS_CANVAS_PATH,
    view = true,
    theme = "standard",
    liveTheme = true,
    ...rest
  } = options;
  return canvas.url(canvasPath, { story: block.story.id, view, theme, liveTheme, ...rest });
}

export interface StoryCanvasOptions {
  /** Base URL of the built Meowbook canvas HTML page. Defaults to `"/playground/canvas.html"`. */
  canvasPath?: string;
  /** Default iframe height in CSS pixels. Defaults to `560`. */
  height?: number;
  /** Resize the iframe to fit its rendered story height. Defaults to `true`. */
  autoHeight?: boolean;
  /** Host document attribute observed for live theme changes. Defaults to `"data-docs-theme"`. */
  themeAttribute?: string;
  /** Defer loading the iframe until scrolled near the viewport. Defaults to `true`. */
  defer?: boolean;
  /** Optional list of `[value, label]` theme choices shown in the stage toolbar. */
  themes?: readonly (readonly [string, string])[];
  /** Message rendered when the MDX tag omits `story`. */
  missingStoryMessage?: string;
}

/**
 * Create a `StoryCanvas` MDX component bound to the host site's canvas route and theme attribute.
 */
export function createStoryCanvas(defaults: StoryCanvasOptions = {}) {
  const {
    canvasPath = DEFAULT_PRESS_CANVAS_PATH,
    height = 560,
    autoHeight = true,
    themeAttribute = "data-docs-theme",
    defer = true,
    themes,
    missingStoryMessage = "A story canvas needs a story id.",
  } = defaults;
  return function StoryCanvas(props: Props): Child {
    const story = typeof props.story === "string" ? props.story : "";
    const title = typeof props.title === "string" ? props.title : story;
    const theme = typeof props.theme === "string" ? props.theme : "standard";
    if (!story) {
      return h("p", { className: "docs-note" }, missingStoryMessage);
    }
    const source = storyFrameUrl(story, {
      canvasPath,
      embedded: true,
      theme,
      liveTheme: true,
      fit: true,
    });
    const standalone = storyFrameUrl(story, {
      canvasPath,
      embedded: false,
      theme: typeof props.theme === "string" ? theme : undefined,
    });
    return h(Stage, {
      id: story,
      title,
      source,
      standalone,
      themes,
      theme: typeof props.theme === "string" ? theme : "site",
      height,
      autoHeight,
      themeAttribute,
      defer,
    });
  };
}

/** Default MDX component that embeds a live Meowbook story inside a Meowpress document. */
export const StoryCanvas = createStoryCanvas();

export interface StoryPreviewProps {
  storyId: string;
  title: string;
  description?: string;
  source?: string;
  file?: string;
  line?: number;
  defer?: boolean;
  tall?: boolean;
  theme?: string;
  themes?: readonly (readonly [string, string])[];
  themeAttribute?: string;
  canvasPath?: string;
  height?: number;
  autoHeight?: boolean;
  autoHeightCap?: number;
  view?: boolean;
  embedded?: boolean;
  liveTheme?: boolean;
  fit?: boolean;
  standalone?: string;
}

/** Adapt a single Meowbook story and its source excerpt into a Meowpress-ready `Stage`. */
export function StoryPreview({
  storyId,
  title,
  description,
  source,
  file,
  line,
  defer = false,
  tall = false,
  theme = "standard",
  themes,
  themeAttribute = "data-docs-theme",
  canvasPath = DEFAULT_PRESS_CANVAS_PATH,
  height,
  autoHeight = true,
  autoHeightCap,
  view,
  embedded = true,
  liveTheme = true,
  fit = true,
  standalone,
}: StoryPreviewProps): Child {
  const frameUrl = storyFrameUrl(storyId, {
    canvasPath,
    ...(view ? { view: true } : { embedded }),
    theme,
    liveTheme,
    fit,
  });
  return (
    <Stage
      id={`example-${storyId}`}
      title={title}
      themes={themes}
      themeAttribute={themeAttribute}
      description={description}
      source={frameUrl}
      standalone={standalone ?? `${canvasPath}?story=${encodeURIComponent(storyId)}`}
      files={source ? [{ path: file ?? "example.tsx", source, line }] : []}
      defer={defer}
      height={height ?? (tall ? 680 : 440)}
      autoHeightCap={autoHeightCap ?? (tall ? 960 : 720)}
      autoHeight={autoHeight}
    />
  );
}

export interface BlockViewerProps {
  block: PressBlock;
  /** Optional override for the initial theme selection. */
  theme?: string;
  /** Defer iframe loading until scrolled near the viewport or activated. */
  defer?: boolean;
  /** Base URL of the built Meowbook canvas HTML page. Defaults to `"/playground/canvas.html"`. */
  canvasPath?: string;
  /** Standalone full-screen URL for the block. */
  standalone: string;
  /** Optional URL serving the deferred HTML source fragment rendered by `StageSources`. */
  sourceUrl?: string;
  /** Optional Markdown source link for readers without JavaScript. */
  sourceFallbackUrl?: string;
  /** Available `[value, label]` themes shown in the toolbar selector. */
  themes?: readonly (readonly [string, string])[];
  /** Host document attribute observed for live theme changes. Defaults to `"data-docs-theme"`. */
  themeAttribute?: string;
  /** Preserve the selected theme in the standalone link query string. */
  standaloneThemeChoice?: boolean;
  /** Known in-app hash navigation links mapped to target block names. */
  links?: Readonly<Record<string, string>>;
  /** Optional custom host contract node; defaults to packages and host instructions from the block. */
  contract?: Child;
}

/** Adapt a catalog block entry into a live `Stage` with source files and host contract. */
export function BlockViewer({
  block,
  theme = block.theme,
  defer = false,
  canvasPath = DEFAULT_PRESS_CANVAS_PATH,
  standalone,
  sourceUrl,
  sourceFallbackUrl,
  themes,
  themeAttribute = "data-docs-theme",
  standaloneThemeChoice = true,
  links,
  contract,
}: BlockViewerProps): Child {
  return (
    <Stage
      id={block.name}
      title={block.title}
      description={block.description}
      source={blockFrameUrl(block, { canvasPath })}
      standalone={standalone}
      files={block.files}
      sourceUrl={sourceUrl}
      sourceFallbackUrl={sourceFallbackUrl}
      themes={themes}
      theme={theme}
      themeAttribute={themeAttribute}
      standaloneThemeChoice={standaloneThemeChoice}
      defer={defer}
      height={block.height}
      fitWidth={block.fitWidth}
      links={links}
      contract={
        contract ?? (
          <Fragment>
            <p>
              <strong>Packages</strong> <code>{block.dependencies.join(", ")}</code>
            </p>
            <p>
              <strong>Connect your app</strong> {block.host}
            </p>
          </Fragment>
        )
      }
    />
  );
}

/** Render a block's deferred HTML source fragment using the caller's MeowJSX renderer. */
export function renderBlockSourcesHtml(
  block: Pick<PressBlock, "files">,
  renderToHtml: (node: Child) => string,
): string {
  return renderToHtml(<StageSources files={block.files} />);
}

export interface CanvasViewPageOptions {
  /** Base URL of the built Meowbook canvas HTML page. Defaults to `"/playground/canvas.html"`. */
  canvasPath?: string;
  /** Available theme identifiers permitted via `?theme=` query parameter. */
  themes?: readonly string[];
  /** `localStorage` key holding the reader's color scheme preference. */
  appearanceStore?: string;
  /** `localStorage` key holding the reader's theme preference. */
  themeStore?: string;
  /** Default theme when `?theme=` is absent or unrecognized. */
  defaultTheme?: string;
  /** Optional site name appended to `<title>`. */
  siteName?: string;
  /** Optional known hash links mapped to destination block names. */
  links?: Readonly<Record<string, string>>;
  /** Base path used when navigating to linked block view pages. Defaults to `"/view/"`. */
  viewBasePath?: string;
  /** Emit `<meta name="robots" content="noindex">`. Defaults to `true`. */
  noIndex?: boolean;
}

function escapeHtmlAttr(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Resolve in-frame hash destinations without giving copied blocks a docs dependency. */
const FRAME_LINKS_SCRIPT = `
  const connect = (frame, links, navigate) => {
    const doc = frame.contentDocument;
    if (!doc || doc.URL === "about:blank" || doc.documentElement.hasAttribute("data-block-connected")) return;
    doc.documentElement.setAttribute("data-block-connected", "");
    doc.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !event.defaultPrevented)
        frame.closest("[data-fullscreen]")?.querySelector('[data-block-action="exit-fullscreen"]')?.click();
    });
    if (!links) return;
    doc.addEventListener("click", (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const href = event.target.closest?.('a[href^="#"]')?.getAttribute("href");
      if (!href || !Object.hasOwn(links, href)) return;
      event.preventDefault();
      navigate(links[href]);
    });
  };`;

/** Render a standalone full-viewport HTML page that hosts a single block canvas. */
export function renderCanvasViewPage(
  block: Pick<PressBlock, "title" | "story" | "theme">,
  options: CanvasViewPageOptions = {},
): string {
  const {
    canvasPath = DEFAULT_PRESS_CANVAS_PATH,
    themes = ["standard"],
    appearanceStore = "meowland-docs-appearance",
    themeStore = "meowland-docs-theme",
    defaultTheme = block.theme ?? "site",
    siteName,
    links,
    viewBasePath = "/view/",
    noIndex = true,
  } = options;
  const source = blockFrameUrl(block, { canvasPath });
  const script = `(() => {
    ${FRAME_LINKS_SCRIPT}
    const root = document.documentElement;
    const frame = document.querySelector("iframe");
    const themes = ${JSON.stringify(themes)};
    const requested = new URLSearchParams(location.search).get("theme");
    const selected = requested === "site" || themes.includes(requested) ? requested : ${JSON.stringify(defaultTheme)};
    const paint = () => {
      let name = selected;
      let scheme = "auto";
      try {
        const preference = localStorage.getItem(${JSON.stringify(appearanceStore)});
        if (preference === "light" || preference === "dark") scheme = preference;
        if (name === "site") name = localStorage.getItem(${JSON.stringify(themeStore)});
      } catch {}
      root.setAttribute("data-meowcss-color-scheme", scheme);
      const protocol = (${createCanvasProtocol.toString()})();
      protocol.sync(frame, { theme: themes.includes(name) ? name : "standard", scheme });
      connect(frame, ${JSON.stringify(links ?? null)}, (target) => {
        location.assign(${JSON.stringify(viewBasePath)} + target + "/?theme=" + selected);
      });
    };
    paint();
    frame.addEventListener("load", paint);
    addEventListener("storage", paint);
  })();`;
  const title = siteName ? `${block.title} · ${siteName}` : block.title;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
${noIndex ? '<meta name="robots" content="noindex">\n' : ""}<title>${escapeHtmlAttr(title)}</title>
<style>html{color-scheme:light dark;background:transparent}html,body{margin:0;height:100dvh;overflow:hidden}iframe{display:block;width:100%;height:100dvh;border:0}</style>
</head>
<body>
<iframe src="${escapeHtmlAttr(source)}" title="${escapeHtmlAttr(block.title)}"></iframe>
<script>${script}</script>
</body>
</html>
`;
}

/** Return the MDX component map for embedding Meowbook previews in Meowpress MDX content. */
export function createPressMdxComponents(options: StoryCanvasOptions = {}) {
  return {
    StoryCanvas: createStoryCanvas(options),
  };
}

export interface PressPageContext<TCatalog = CatalogManifest> extends SitePageContext {
  catalog: TCatalog;
}

export interface PressPageProviderOptions<TCatalog = CatalogManifest> {
  /** Parsed `meowbook/catalog` data, or a loader called once when Meowpress builds pages. */
  catalog: TCatalog | (() => TCatalog | Promise<TCatalog>);
  /** Render the complete site map using both Meowpress site context and Meowbook catalog data. */
  renderPages: (
    context: PressPageContext<TCatalog>,
  ) => readonly SitePage[] | Promise<readonly SitePage[]>;
}

/**
 * Adapt a `meowbook/catalog` manifest and page renderer into a `meowpress` `SitePageProvider`
 * without introducing any reverse dependency from `meowpress` to `meowbook`.
 */
export function createPressPageProvider<TCatalog = CatalogManifest>(
  options: PressPageProviderOptions<TCatalog>,
): SitePageProvider {
  let cached: Promise<TCatalog> | undefined;
  const loadCatalog = () =>
    (cached ??= Promise.resolve(
      typeof options.catalog === "function"
        ? (options.catalog as () => TCatalog | Promise<TCatalog>)()
        : options.catalog,
    ));
  return async (context) => {
    const catalog = await loadCatalog();
    return options.renderPages({ ...context, catalog });
  };
}

export type { BlockEntry, CatalogManifest };
