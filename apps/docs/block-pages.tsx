import { Fragment, h, type Child } from "meowjsx";
import {
  Button,
  Page,
  PageHeader,
  PageHeaderCopy,
  PageHeaderDescription,
  PageHeaderTitle,
  NativeSelect,
  NativeSelectOption,
  Stack,
  Tabs,
  TabsIndicator,
  TabsList,
  TabsPanel,
  TabsTab,
  Tree,
  type TreeItem,
} from "meowtail";
import { Icon, IconSource } from "meowtail/icons";
import { Maximize, Minimize } from "meowtail/icons/lucide";
import {
  availableBlockSuites,
  blockHref,
  blockLinks,
  blocksByCategory,
  featuredEntries,
  suiteHref,
  viewHref,
  type BlockEntry,
  type BlockSuite,
} from "./blocks";
import { galleryThemes, type GalleryTheme } from "../../packages/meowtail/stories/preview-themes";
import { CodeSample } from "./parts";
import { renderToHtml } from "./runtime";

/** The narrowest width the drag handle sets, in pixels. */
export const MIN_BLOCK_WIDTH = 320;

/** The preset widths of the viewport toggle; Desktop is the full content width. */
export const BLOCK_VIEWPORTS = [
  { value: "fit", label: "Fit", width: undefined },
  { value: "desktop", label: "Desktop", width: undefined },
  { value: "tablet", label: "Tablet", width: 768 },
  { value: "mobile", label: "Mobile", width: 390 },
] as const;

/** The address of the live canvas that draws a block, in the page's frames. */
export function frameSource(block: Pick<BlockEntry, "story">): string {
  return `/playground/canvas.html?story=${encodeURIComponent(block.story.id)}&view=1&theme=standard&liveTheme=1`;
}

export function sourceHref(blockName: string): string {
  return `/blocks/source/${encodeURIComponent(blockName)}.html`;
}

export function renderBlockSources(block: BlockEntry): string {
  const own = block.files[0]!;
  return renderToHtml(
    <Fragment>
      {block.files.map((file) => (
        <div className="docs-block-source" data-block-file={file.path} hidden={file !== own}>
          <CodeSample source={file.source} file={file.path} />
        </div>
      ))}
    </Fragment>,
  );
}

/** The categories as links: Featured first, then one page per category. */
function CategoryNav({ current, entries }: { current: string; entries: BlockEntry[] }): Child {
  const items = [
    { href: "/blocks/", label: "Featured", id: "", count: featuredEntries(entries).length },
    ...availableBlockSuites(entries).map((suite) => ({
      href: suiteHref(suite.id),
      label: suite.title,
      id: suite.id,
      count: suite.views.length,
    })),
    ...blocksByCategory(entries).map((group) => ({
      href: `/${group.path}/`,
      label: group.category.title,
      id: group.category.id as string,
      count: group.blocks.length,
    })),
  ];
  return (
    <nav className="docs-block-categories" aria-label="Block categories">
      {items.map((item) => (
        <a
          className="docs-block-category"
          href={item.href}
          aria-current={item.id === current ? "page" : undefined}
        >
          {item.label} <span className="docs-block-count">{item.count}</span>
        </a>
      ))}
    </nav>
  );
}

/** The Blocks index: the featured blocks, each in its viewer. */
export function BlocksIndex({ blocks }: { blocks: readonly BlockEntry[] }): Child {
  const suites = availableBlockSuites(blocks);
  return (
    <Page className="docs-reference-page docs-blocks-page" width="full">
      <PageHeader>
        <PageHeaderCopy>
          <PageHeaderTitle>Blocks</PageHeaderTitle>
          <PageHeaderDescription>
            Complete screens built from Meowtail components. Fit a desktop preview or inspect its
            responsive layout, then copy its source into your app.
          </PageHeaderDescription>
        </PageHeaderCopy>
      </PageHeader>
      <CategoryNav current="" entries={[...blocks]} />
      <div className="docs-suite-list">
        {suites.map((suite) => (
          <div className="docs-suite-banner">
            <div>
              <span className="docs-suite-eyebrow">{suite.sourceNote}</span>
              <h2>{suite.title}</h2>
              <p>{suite.description}</p>
              <div className="docs-suite-meta">
                {suite.theme ? (
                  <span className="docs-suite-pill">
                    {galleryThemes.find(([key]) => key === suite.theme)?.[1]} theme
                  </span>
                ) : null}
                <span className="docs-suite-pill">{suite.views.length} screens</span>
              </div>
            </div>
            <a className="docs-suite-banner-cta" href={suiteHref(suite.id)}>
              Explore suite
            </a>
          </div>
        ))}
      </div>
      <Stack gap="panel" className="docs-block-list">
        {featuredEntries(blocks).map((block, index) => (
          <BlockViewer block={block} defer={index > 0} />
        ))}
      </Stack>
      <script dangerouslySetInnerHTML={{ __html: BLOCK_VIEWER }} />
    </Page>
  );
}

const SUITE_SWITCHER = `(() => {
  const suite = document.currentScript.parentElement;
  const picker = suite.querySelector("[data-suite-picker]");
  picker.addEventListener("change", () => {
    suite.querySelector('[data-suite-view="' + picker.value + '"]')?.click();
  });
  for (const button of suite.querySelectorAll("[data-suite-view]:not([data-docs-suite-bound])")) {
    button.setAttribute("data-docs-suite-bound", "");
    button.addEventListener("click", () => {
      const previous = suite.querySelector("[data-suite-panel]:not([hidden]) [data-docs-block]");
      if (previous?.id === button.dataset.suiteView) return;
      picker.value = button.dataset.suiteView;
      for (const item of suite.querySelectorAll("[data-suite-view]")) item.setAttribute("aria-pressed", String(item === button));
      for (const panel of suite.querySelectorAll("[data-suite-panel]")) {
        panel.hidden = panel.dataset.suitePanel !== button.dataset.suiteView;
        if (!panel.hidden) panel.querySelector("[data-docs-block]").dispatchEvent(new CustomEvent("block-show", { detail: previous }));
        if (!panel.hidden) for (const frame of panel.querySelectorAll("iframe.docs-block-frame[data-src]")) {
          if (!frame.hasAttribute("src") && frame.dataset.src) {
            frame.src = frame.dataset.src;
            frame.removeAttribute("data-src");
            frame.removeAttribute("loading");
          }
        }
      }
    });
  }
})();`;

export function BlockSuitePage({
  suite,
}: {
  suite: BlockSuite;
  entries: readonly BlockEntry[];
}): Child {
  return (
    <Page className="docs-reference-page docs-blocks-page docs-block-suite" width="full">
      <PageHeader>
        <PageHeaderCopy>
          <PageHeaderTitle>{suite.title}</PageHeaderTitle>
          <PageHeaderDescription>{suite.description}</PageHeaderDescription>
        </PageHeaderCopy>
      </PageHeader>
      <NativeSelect data-suite-picker="" aria-label="Suite view" defaultValue={suite.defaultView}>
        {suite.views.map((view) => (
          <NativeSelectOption value={view.name}>{view.title}</NativeSelectOption>
        ))}
      </NativeSelect>
      <div className="docs-suite-switcher" role="group" aria-label="View switcher">
        {suite.views.map((view) => (
          <button
            type="button"
            data-suite-view={view.name}
            data-suite-title={view.title}
            data-suite-story={view.story.id}
            aria-pressed={String(view.name === suite.defaultView)}
          >
            {view.title}
          </button>
        ))}
      </div>
      {suite.views.map((view) => (
        <div data-suite-panel={view.name} hidden={view.name !== suite.defaultView}>
          <BlockViewer
            block={view}
            theme={suite.theme ?? view.theme}
            defer={view.name !== suite.defaultView}
          />
        </div>
      ))}
      <script dangerouslySetInnerHTML={{ __html: SUITE_SWITCHER }} />
      <script dangerouslySetInnerHTML={{ __html: BLOCK_VIEWER }} />
    </Page>
  );
}

/** One category: every block in it, one after another. */
export function BlockCategoryPage({
  category,
  blocks,
  entries,
}: {
  category: { id: string; title: string; description: string };
  blocks: readonly BlockEntry[];
  entries: readonly BlockEntry[];
}): Child {
  return (
    <Page className="docs-reference-page docs-blocks-page" width="full">
      <PageHeader>
        <PageHeaderCopy>
          <PageHeaderTitle>{category.title}</PageHeaderTitle>
          <PageHeaderDescription>{category.description}</PageHeaderDescription>
        </PageHeaderCopy>
      </PageHeader>
      <CategoryNav current={category.id} entries={[...entries]} />
      <Stack gap="panel" className="docs-block-list">
        {blocks.map((block, index) => (
          <BlockViewer block={block} defer={index > 0} />
        ))}
      </Stack>
      <script dangerouslySetInnerHTML={{ __html: BLOCK_VIEWER }} />
    </Page>
  );
}

/** The files of a block as a tree rooted at the directories they import from. */
export function fileTree(block: Pick<BlockEntry, "files">): TreeItem[] {
  const roots: TreeItem[] = [];
  for (const file of block.files) {
    const parts = file.path.split("/");
    let level = roots;
    parts.slice(0, -1).forEach((directory, index) => {
      const id = `dir:${parts.slice(0, index + 1).join("/")}`;
      let node = level.find((item) => item.id === id);
      if (!node) {
        node = { id, label: directory, icon: "folder-open", children: [] };
        level.push(node);
      }
      level = node.children as TreeItem[];
    });
    level.push({
      id: file.path,
      label: parts[parts.length - 1]!,
      icon: "file",
      description: file.shared ? "shared" : undefined,
    });
  }
  return roots;
}

function directoryIds(items: readonly TreeItem[]): string[] {
  return items.flatMap((item) => (item.children ? [item.id, ...directoryIds(item.children)] : []));
}

/**
 * One block: its toolbar, the live preview at the chosen width and the code behind it. The page
 * script binds the toolbar; without it the preview and the source stay readable.
 */
export function BlockViewer({
  block,
  theme = block.theme,
  defer = false,
}: {
  block: BlockEntry;
  theme?: GalleryTheme;
  defer?: boolean;
}): Child {
  const tree = fileTree(block);
  const own = block.files[0]!;
  return (
    <section
      className="docs-block"
      id={block.name}
      data-docs-block=""
      data-view="preview"
      data-viewport="fit"
      data-fit-width={block.fitWidth}
      data-file={own.path}
    >
      <Tabs data-docs-tabs="" className="docs-block-tabs">
        <div className="docs-block-bar">
          <div className="docs-block-heading">
            <h2 className="docs-block-title">
              <a href={`#${block.name}`}>{block.title}</a>
            </h2>
            <p className="docs-block-description">{block.description}</p>
          </div>
          <div className="docs-block-tools">
            <TabsList aria-label={`${block.title}: preview or code`}>
              <TabsIndicator />
              <TabsTab value="preview">Preview</TabsTab>
              <TabsTab value="code">Code</TabsTab>
            </TabsList>
            <NativeSelect
              className="docs-block-viewports"
              aria-label="Preview width"
              defaultValue="fit"
            >
              {BLOCK_VIEWPORTS.map((viewport) => (
                <NativeSelectOption value={viewport.value}>
                  {viewport.label}
                  {viewport.width ? ` ${viewport.width}` : " 100%"}
                </NativeSelectOption>
              ))}
              <NativeSelectOption value="custom" hidden disabled>
                Custom
              </NativeSelectOption>
            </NativeSelect>
            <NativeSelect
              className="docs-block-theme"
              aria-label="Preview theme"
              defaultValue={theme ?? "site"}
            >
              <NativeSelectOption value="site">Follow site</NativeSelectOption>
              {galleryThemes.map(([key, label]) => (
                <NativeSelectOption value={key}>{label}</NativeSelectOption>
              ))}
            </NativeSelect>
            <div className="docs-block-actions">
              <Button
                variant="quiet"
                size="icon-small"
                aria-label="Copy file"
                data-block-action="copy"
                hidden
              >
                <Icon name="copy" size={14} />
                <Icon name="check" size={14} />
              </Button>
              <Button
                variant="quiet"
                size="icon-small"
                aria-label="Full screen"
                title="Full screen"
                data-block-action="fullscreen"
                hidden
              >
                <IconSource source={Maximize} size={14} />
              </Button>
              <Button
                variant="quiet"
                size="icon-small"
                data-block-open=""
                aria-label="Open full screen"
                title="Open full screen"
                render={(props) => <a {...props} href={viewHref(block.name)} target="_blank" />}
              >
                <Icon name="arrow-up-right" size={14} />
              </Button>
              <Button
                variant="quiet"
                size="icon-small"
                aria-label="Reload preview"
                data-block-action="reload"
                hidden
              >
                <Icon name="refresh-cw" size={14} />
              </Button>
            </div>
          </div>
        </div>
        <TabsPanel value="preview" className="docs-block-panel">
          <div className="docs-block-stage" data-block-stage="">
            <div className="docs-block-fullscreen-bar" data-block-fullscreen-bar="" hidden>
              <span className="docs-block-fullscreen-title">{block.title}</span>
              <button
                className="docs-block-fullscreen-exit"
                type="button"
                data-block-action="exit-fullscreen"
                hidden
              >
                <IconSource source={Minimize} size={14} />
                <span>Exit full screen</span>
              </button>
            </div>
            <div className="docs-block-window" data-block-window="">
              <div className="docs-block-surface">
                <iframe
                  className="docs-block-frame"
                  data-block-theme={theme}
                  data-block-links={JSON.stringify(blockLinks(block.name))}
                  src={defer ? undefined : frameSource(block)}
                  data-src={defer ? frameSource(block) : undefined}
                  title={`${block.title} preview`}
                  style={{ height: `${block.height}px` }}
                />
              </div>
              <div
                className="docs-block-handle"
                role="separator"
                aria-orientation="vertical"
                aria-label="Resize preview"
                aria-valuemin={MIN_BLOCK_WIDTH}
                tabindex={0}
                data-block-handle=""
                hidden
              />
            </div>
          </div>
        </TabsPanel>
        <TabsPanel value="code" className="docs-block-panel">
          <div className="docs-block-code">
            <div className="docs-block-contract">
              <p>
                <strong>Packages</strong> <code>{block.dependencies.join(", ")}</code>
              </p>
              <p>
                <strong>Connect your app</strong> {block.host}
              </p>
            </div>
            <div className="docs-block-files">
              <Tree
                aria-label={`${block.title} files`}
                items={tree}
                defaultValue={own.path}
                defaultExpanded={directoryIds(tree)}
                className="docs-block-tree"
              />
              <div className="docs-block-sources" data-block-source-url={sourceHref(block.name)}>
                <p className="docs-block-source-status">Loading source files...</p>
                <noscript>
                  <p>
                    <a href={`/blocks/${block.category}.md#${block.name}`}>
                      View source in Markdown
                    </a>
                  </p>
                </noscript>
              </div>
            </div>
          </div>
        </TabsPanel>
      </Tabs>
    </section>
  );
}

/** Resolve the demo's hash destinations without giving the copied app a docs dependency. */
const FRAME_LINKS = `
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

/**
 * The viewer's behavior. It binds the view toggle, the width presets and the drag handle,
 * reloads and fits the frame, copies the shown file and picks the file in the tree.
 */
export const BLOCK_VIEWER = `(() => {
  ${FRAME_LINKS}
  const MIN = ${MIN_BLOCK_WIDTH};
  const PRESETS = ${JSON.stringify(Object.fromEntries(BLOCK_VIEWPORTS.map((v) => [v.value, v.width ?? null])))};
  const scheme = () => document.documentElement.getAttribute("data-meowcss-color-scheme");
  const paint = (frame) => {
    try {
      const root = frame.contentDocument && frame.contentDocument.documentElement;
      if (!root) return;
      if (frame.closest("[data-docs-block]")) {
        const name = frame.dataset.blockTheme || document.documentElement.dataset.docsTheme;
        if (!name || name === "standard") root.removeAttribute("data-docs-theme");
        else root.setAttribute("data-docs-theme", name);
      }
      const choice = scheme();
      if (choice) root.setAttribute("data-meowcss-color-scheme", choice);
      else root.removeAttribute("data-meowcss-color-scheme");
    } catch {}
  };
  const sourceCache = (window.__meowDocsBlockSourceCache = window.__meowDocsBlockSourceCache || new Map());
  const hydrate = (root) => {
  const frames = Array.from((root || document).querySelectorAll(".docs-block-frame:not([data-docs-block-frame-bound])"));
  frames.forEach((frame) => frame.setAttribute("data-docs-block-frame-bound", ""));
  const activateFrame = (frame) => {
    const panel = frame.closest("[data-suite-panel]");
    if (panel && panel.hidden) return false;
    if (!frame.hasAttribute("src") && frame.dataset.src) {
      frame.src = frame.dataset.src;
      frame.removeAttribute("data-src");
      frame.removeAttribute("loading");
    }
    return true;
  };
  const deferred = frames.filter((frame) => frame.hasAttribute("data-src"));
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) if (entry.isIntersecting && activateFrame(entry.target)) observer.unobserve(entry.target);
    }, { rootMargin: "600px" });
    deferred.forEach((frame) => observer.observe(frame));
  } else deferred.forEach(activateFrame);
  for (const frame of frames) {
    let timer;
    let statusObserver;
    const active = () => frame.getAttribute("src") && frame.getAttribute("src") !== "about:blank";
    const ready = () => {
      if (!active()) return;
      window.clearTimeout(timer);
      statusObserver?.disconnect();
      paint(frame);
      frame.setAttribute("data-frame-ready", "");
    };
    const begin = () => {
      window.clearTimeout(timer);
      statusObserver?.disconnect();
      frame.removeAttribute("data-frame-ready");
      if (active()) timer = window.setTimeout(ready, 2500);
    };
    const watch = () => {
      if (!active()) return;
      paint(frame);
      try {
        const doc = frame.contentDocument;
        if (!doc || doc.URL === "about:blank") return;
        connect(frame, frame.dataset.blockLinks && JSON.parse(frame.dataset.blockLinks), (name) => {
          const target = frame.closest(".docs-block-suite")?.querySelector('[data-suite-view="' + name + '"]');
          if (target) {
            target.click();
            const destination = document.getElementById(name);
            if (destination?.dataset.view === "code") destination.querySelector('[role="tab"]')?.click();
          } else location.assign("/view/" + name + "/?theme=" + (frame.dataset.blockTheme || "site"));
        });
        const status = doc.getElementById("story-state");
        const check = () => {
          if (status && status.getAttribute("data-status") === "error") ready();
          else if (!status || status.getAttribute("data-status") === "ready")
            requestAnimationFrame(() => requestAnimationFrame(ready));
        };
        if (status) {
          statusObserver = new MutationObserver(check);
          statusObserver.observe(status, { attributes: true, attributeFilter: ["data-status"] });
        }
        check();
      } catch { ready(); }
    };
    new MutationObserver(begin).observe(frame, { attributes: true, attributeFilter: ["src"] });
    frame.addEventListener("load", watch);
    begin();
    try { if (frame.contentDocument?.readyState === "complete") watch(); } catch { ready(); }
  }
  if (!window.__meowDocsBlockObserver) {
    window.__meowDocsBlockObserver = new MutationObserver(() => document.querySelectorAll(".docs-block-frame").forEach(paint));
    window.__meowDocsBlockObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-meowcss-color-scheme", "data-docs-theme"],
    });
  }
  frames.forEach(paint);
  for (const block of (root || document).querySelectorAll("[data-docs-block]:not([data-docs-block-bound])")) {
    block.setAttribute("data-docs-block-bound", "");
    const stage = block.querySelector("[data-block-stage]");
    const win = block.querySelector("[data-block-window]");
    const frame = block.querySelector(".docs-block-frame");
    const handle = block.querySelector("[data-block-handle]");
    const fullscreen = block.querySelector('[data-block-action="fullscreen"]');
    const fullscreenBar = block.querySelector("[data-block-fullscreen-bar]");
    const exitFullscreen = block.querySelector('[data-block-action="exit-fullscreen"]');
    const suite = block.closest(".docs-block-suite");
    const siblings = suite ? suite.querySelectorAll("[data-docs-block]") : [block];
    const theme = block.querySelector(".docs-block-theme");
    const updateTheme = (target, value) => {
      const canvas = target.querySelector(".docs-block-frame");
      const link = target.querySelector("[data-block-open]");
      target.querySelector(".docs-block-theme").value = value;
      canvas.dataset.blockTheme = value === "site" ? "" : value;
      link.search = "?theme=" + value;
      paint(canvas);
    };
    updateTheme(block, frame.dataset.blockTheme || "site");
    theme.addEventListener("change", () => {
      for (const target of siblings) updateTheme(target, theme.value);
    });
    const setFullscreen = (next) => {
      if (next) {
        const tabs = block.querySelectorAll('[role="tab"]');
        if (tabs[0]?.getAttribute("aria-selected") !== "true") tabs[0]?.click();
        activateFrame(frame);
        block.setAttribute("data-fullscreen", "true");
        document.body.setAttribute("data-docs-block-fullscreen", "true");
        fullscreenBar.insertBefore(theme, exitFullscreen);
        fullscreenBar.hidden = false;
        if (exitFullscreen) { exitFullscreen.hidden = false; exitFullscreen.focus(); }
      } else {
        const restoreFocus = block.contains(document.activeElement);
        block.removeAttribute("data-fullscreen");
        document.body.removeAttribute("data-docs-block-fullscreen");
        widthPicker.after(theme);
        fullscreenBar.hidden = true;
        if (exitFullscreen) exitFullscreen.hidden = true;
        if (restoreFocus) fullscreen?.focus();
      }
      layout();
    };
    if (fullscreen) {
      fullscreen.hidden = false;
      fullscreen.addEventListener("click", () => setFullscreen(true));
    }
    exitFullscreen?.addEventListener("click", () => setFullscreen(false));
    const widthPicker = block.querySelector(".docs-block-viewports");
    const surface = frame.parentElement;
    const fitWidth = Number(block.dataset.fitWidth) || 1120;
    const fitLabel = widthPicker.querySelector('[value="fit"]');
    const customLabel = widthPicker.querySelector('[value="custom"]');
    const layout = () => {
      const width = surface.clientWidth;
      if (!width) return;
      const fit = block.dataset.viewport === "fit" && !block.hasAttribute("data-fullscreen");
      const scale = fit && width >= 768 ? Math.min(1, Math.max(0.8, width / fitWidth)) : 1;
      const logical = Math.round(width / scale);
      frame.style.width = scale < 1 ? logical + "px" : "";
      frame.style.transform = scale < 1 ? "scale(" + scale + ")" : "";
      surface.style.height = scale < 1 ? Math.round(frame.offsetHeight * scale) + "px" : "";
      fitLabel.textContent = fit ? "Fit " + Math.round(scale * 100) + "%" : "Fit";
      customLabel.textContent = width + " px";
      widthPicker.title = logical + " px at " + Math.round(scale * 100) + "%";
      handle.setAttribute("aria-valuenow", String(width));
      handle.setAttribute("aria-valuemax", String(limit()));
    };
    const limit = () => stage.clientWidth - parseFloat(getComputedStyle(stage).paddingLeft) - parseFloat(getComputedStyle(stage).paddingRight);
    const setViewport = (value, width = PRESETS[value]) => {
      block.dataset.viewport = value;
      widthPicker.value = value;
      win.style.width = width == null ? "" : Math.max(MIN, Math.round(width)) + "px";
      layout();
    };
    const resize = new ResizeObserver(() => requestAnimationFrame(layout));
    resize.observe(stage);
    resize.observe(win);
    layout();
    // The view follows the selected tab: the first tab is the preview.
    const syncView = () => {
      const tabs = Array.from(block.querySelectorAll('[role="tab"]'));
      const index = tabs.findIndex((tab) => tab.getAttribute("aria-selected") === "true");
      block.setAttribute("data-view", index === 1 ? "code" : "preview");
      if (index === 1) void ensureSources();
    };
    for (const tab of block.querySelectorAll('[role="tab"]')) {
      tab.addEventListener("click", () => setTimeout(syncView, 0));
      tab.addEventListener("keydown", () => setTimeout(syncView, 0));
    }
    widthPicker.addEventListener("change", () => setViewport(widthPicker.value));
    if (handle) {
      handle.hidden = false;
      handle.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        handle.setPointerCapture(event.pointerId);
        block.setAttribute("data-resizing", "");
        const start = event.clientX;
        const from = win.getBoundingClientRect().width;
        const move = (next) => {
          setViewport("custom", Math.min(limit(), from + 2 * (next.clientX - start)));
        };
        const stop = () => {
          block.removeAttribute("data-resizing");
          handle.removeEventListener("pointermove", move);
          handle.removeEventListener("pointerup", stop);
          handle.removeEventListener("pointercancel", stop);
        };
        handle.addEventListener("pointermove", move);
        handle.addEventListener("pointerup", stop);
        handle.addEventListener("pointercancel", stop);
      });
      handle.addEventListener("keydown", (event) => {
        const step = event.shiftKey ? 64 : 16;
        const delta = event.key === "ArrowRight" ? step : event.key === "ArrowLeft" ? -step : 0;
        if (!delta) return;
        event.preventDefault();
        setViewport("custom", Math.min(limit(), win.getBoundingClientRect().width + delta));
      });
    }
    const reload = block.querySelector('[data-block-action="reload"]');
    if (reload) {
      reload.hidden = false;
      reload.addEventListener("click", () => {
        frame.removeAttribute("data-frame-ready");
        frame.src = frame.src;
      });
    }
    // The tree picks the file the code view shows and the copy button copies.
    const tree = block.querySelector('[role="tree"]');
    const select = (id) => {
      block.setAttribute("data-file", id);
      for (const source of block.querySelectorAll("[data-block-file]"))
        source.hidden = source.getAttribute("data-block-file") !== id;
      for (const item of tree ? tree.querySelectorAll('[role="treeitem"][data-tree-id]') : []) {
        const on = item.getAttribute("data-tree-id") === id;
        item.setAttribute("aria-selected", String(on));
        if (on) item.setAttribute("data-selected", ""); else item.removeAttribute("data-selected");
        item.tabIndex = on ? 0 : -1;
      }
    };
    const sourcesContainer = block.querySelector(".docs-block-sources");
    const sourceUrl = sourcesContainer?.getAttribute("data-block-source-url");
    const ensureSources = () => {
      if (!sourcesContainer || !sourceUrl || sourcesContainer.getAttribute("data-block-source-loaded") === "true") return Promise.resolve(true);
      if (block.__sourcesPromise) return block.__sourcesPromise;
      let request = sourceCache.get(sourceUrl);
      if (!request) {
        request = fetch(sourceUrl, { credentials: "same-origin" })
          .then((r) => r.ok ? r.text() : Promise.reject(new Error("HTTP " + r.status)))
          .catch((error) => { sourceCache.delete(sourceUrl); throw error; });
        sourceCache.set(sourceUrl, request);
      }
      block.__sourcesPromise = request.then((html) => {
        sourcesContainer.innerHTML = html;
        sourcesContainer.setAttribute("data-block-source-loaded", "true");
        select(block.getAttribute("data-file"));
        window.__meowDocsHydrate?.(sourcesContainer);
        return true;
      }).catch(() => {
        const status = document.createElement("p");
        status.className = "docs-block-source-status";
        status.textContent = "Could not load source files.";
        sourcesContainer.replaceChildren(status);
        return false;
      }).finally(() => { block.__sourcesPromise = null; });
      return block.__sourcesPromise;
    };
    if (tree) {
      const files = () => Array.from(tree.querySelectorAll('[role="treeitem"]')).filter((item) => !item.hasAttribute("aria-expanded"));
      tree.addEventListener("click", (event) => {
        const item = event.target.closest('[role="treeitem"]');
        if (item && !item.hasAttribute("aria-expanded")) { select(item.getAttribute("data-tree-id")); void ensureSources(); }
      });
      tree.addEventListener("keydown", (event) => {
        const list = files();
        const at = list.findIndex((item) => item === document.activeElement);
        const move = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
        if (move && at >= 0) {
          event.preventDefault();
          const next = list[Math.max(0, Math.min(list.length - 1, at + move))];
          next.focus();
        } else if ((event.key === "Enter" || event.key === " ") && at >= 0) {
          event.preventDefault();
          select(list[at].getAttribute("data-tree-id"));
          void ensureSources();
        }
      });
    }
    const copy = block.querySelector('[data-block-action="copy"]');
    if (copy) {
      copy.hidden = false;
      const label = copy.getAttribute("aria-label");
      copy.addEventListener("click", async () => {
        if (!(await ensureSources())) return;
        const panel = block.querySelector('[data-block-file="' + CSS.escape(block.getAttribute("data-file")) + '"]');
        const code = panel && panel.querySelector('[data-slot="code-block-code"]');
        try {
          const lines = code ? [...code.querySelectorAll("[data-line-text]")] : [];
          const source = lines.length ? lines.map((line) => line.textContent || "").join("") : (code && code.textContent) || "";
          await navigator.clipboard.writeText(source);
          copy.setAttribute("data-copied", "");
          copy.setAttribute("aria-label", "Copied");
        } catch {
          copy.setAttribute("aria-label", "Copy failed");
        }
        setTimeout(() => {
          copy.removeAttribute("data-copied");
          copy.setAttribute("aria-label", label || "Copy file");
        }, 1600);
      });
    }
    block.addEventListener("block-show", (event) => {
      const previous = event.detail;
      setViewport(previous.dataset.viewport, parseFloat(previous.querySelector("[data-block-window]").style.width) || null);
      if (previous.hasAttribute("data-fullscreen")) {
        previous.querySelector('[data-block-action="exit-fullscreen"]').click();
        setFullscreen(true);
      }
    });
    block.setAttribute("data-block-ready", "");
  }
  };
  window.__meowDocsHydrators = window.__meowDocsHydrators || [];
  if (!window.__meowDocsBlockHydratorBound) {
    window.__meowDocsBlockHydratorBound = true;
    window.__meowDocsHydrators.push(hydrate);
  }
  hydrate();
  if (!window.__meowDocsBlockEscBound) {
    window.__meowDocsBlockEscBound = true;
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") document.querySelector('[data-docs-block][data-fullscreen="true"] [data-block-action="exit-fullscreen"]')?.click();
    });
  }
  // A block address opens with the block in view; the browser scrolls once the frames reserve their height.
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
})();`;

/** The page that shows a block alone, at page size, in the reader's appearance. */
export function renderViewPage(block: BlockEntry): string {
  const source = frameSource(block);
  const script = `(() => {
    ${FRAME_LINKS}
    const root = document.documentElement;
    const frame = document.querySelector("iframe");
    const themes = ${JSON.stringify(galleryThemes.map(([value]) => value))};
    const requested = new URLSearchParams(location.search).get("theme");
    const selected = requested === "site" || themes.includes(requested) ? requested : ${JSON.stringify(block.theme ?? "site")};
    const paint = () => {
      let name = selected;
      let scheme = "auto";
      try {
        const preference = localStorage.getItem("meowland-docs-appearance");
        if (preference === "light" || preference === "dark") scheme = preference;
        if (name === "site") name = localStorage.getItem("meowland-docs-theme");
      } catch {}
      for (const element of [root, frame.contentDocument?.documentElement]) {
        if (!element) continue;
        element.setAttribute("data-meowcss-color-scheme", scheme);
        if (themes.includes(name) && name !== "standard") element.setAttribute("data-docs-theme", name);
        else element.removeAttribute("data-docs-theme");
      }
      connect(frame, ${JSON.stringify(blockLinks(block.name) ?? null)}, (target) => {
        location.assign("/view/" + target + "/?theme=" + selected);
      });
    };
    paint();
    frame.addEventListener("load", paint);
    addEventListener("storage", paint);
  })();`;
  const title = `${block.title} · Meowland`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex">
<title>${escapeHtml(title)}</title>
<style>html{color-scheme:light dark;background:transparent}html,body{margin:0;height:100dvh;overflow:hidden}iframe{display:block;width:100%;height:100dvh;border:0}</style>
</head>
<body>
<iframe src="${escapeHtml(source)}" title="${escapeHtml(block.title)}"></iframe>
<script>${script}</script>
</body>
</html>
`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function codeFence(source: string, language = "tsx") {
  const lengths = [...source.matchAll(/`+/g)].map((match) => match[0].length);
  const marker = "`".repeat(Math.max(3, ...lengths.map((length) => length + 1)));
  return `${marker}${language}\n${source}\n${marker}`;
}

/** The Markdown index of the Blocks: the categories, each with its blocks and their pages. */
export function blocksIndexMarkdown(blocks: readonly BlockEntry[]): string {
  return [
    "# Blocks",
    "",
    "Complete screens built from Meowtail components. Each block is host code: copy its files into your app and connect your own data and actions. Each category has one Markdown page with the source of every block in it.",
    "",
    "## App Suites",
    "",
    ...availableBlockSuites(blocks).map(
      (suite) => `- [${suite.title}](/${suite.path}.md): ${suite.description}`,
    ),
    "",
    ...blocksByCategory(blocks).flatMap((group) => [
      `## [${group.category.title}](/${group.path}.md)`,
      "",
      group.category.description,
      "",
      ...group.blocks.map(
        (block) =>
          `- [${block.name}](/${group.path}.md#${block.name}): ${block.title}. ${block.description}`,
      ),
      "",
    ]),
  ].join("\n");
}

export function blockSuiteMarkdown(suite: BlockSuite): string {
  return [
    `# ${suite.title}`,
    "",
    suite.description,
    "",
    suite.sourceNote,
    "",
    `Theme: ${suite.theme ?? "Follow site"}.`,
    "",
    "## Views",
    "",
    ...suite.views.map(
      (view) => `- [${view.title}](/blocks/${view.category}.md#${view.name}): ${view.description}`,
    ),
    "",
  ].join("\n");
}

/** The Markdown page of one category: every block with its host contract, files and source. */
export function blockCategoryMarkdown(
  category: { title: string; description: string },
  blocks: readonly BlockEntry[],
): string {
  return [
    `# ${category.title} blocks`,
    "",
    category.description,
    "",
    ...blocks.flatMap((block) => [
      `## ${block.name}`,
      "",
      `**${block.title}.** ${block.description}`,
      "",
      `[Open the live block](${viewHref(block.name)}) · [Preview in the gallery](${blockHref(block)})`,
      "",
      "### Connect your app",
      "",
      block.host,
      "",
      `Packages: ${block.dependencies.map((name) => `\`${name}\``).join(", ")}.`,
      "",
      "### Files",
      "",
      ...block.files.map(
        (file) => `- \`${file.path}\`${file.shared ? " (shared with other blocks)" : ""}`,
      ),
      "",
      ...block.files.flatMap((file) => [`#### ${file.path}`, "", codeFence(file.source), ""]),
    ]),
  ].join("\n");
}
