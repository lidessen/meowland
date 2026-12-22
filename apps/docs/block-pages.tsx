import { canvas as canvasProtocol, createCanvasProtocol } from "meowbook/canvas";
import { Fragment, h, type Child } from "meowjsx";
import {
  Page,
  PageHeader,
  PageHeaderCopy,
  PageHeaderDescription,
  PageHeaderTitle,
  NativeSelect,
  NativeSelectOption,
  Stack,
} from "meowtail";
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
import { Stage, StageSources, stageScript } from "meowbook/stage";
import { renderToHtml } from "./runtime";

/** The address of the live canvas that draws a block, in the page's frames. */
export function frameSource(block: Pick<BlockEntry, "story">): string {
  return canvasProtocol.url("/playground/canvas.html", {
    story: block.story.id,
    view: true,
    theme: "standard",
    liveTheme: true,
  });
}

export function sourceHref(blockName: string): string {
  return `/blocks/source/${encodeURIComponent(blockName)}.html`;
}

export function renderBlockSources(block: BlockEntry): string {
  return renderToHtml(<StageSources files={block.files} />);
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
    </Page>
  );
}

const SUITE_SWITCHER = `(() => {
  const protocol = (${createCanvasProtocol.toString()})();
  const suite = document.currentScript.parentElement;
  suite.addEventListener("stage-navigate", (event) => {
    const name = event.detail;
    const target = suite.querySelector('[data-suite-view="' + name + '"]');
    if (target) target.click();
    else location.assign("/view/" + name + "/?theme=" + event.target.dataset.themeChoice);
  });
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
        if (!panel.hidden) panel.querySelector("[data-docs-block]").dispatchEvent(new CustomEvent("stage-show", { detail: previous }));
        if (!panel.hidden) for (const frame of panel.querySelectorAll("iframe.docs-block-frame[data-meowbook-src]")) {
          protocol.activate(frame);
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
    <Page
      className="docs-reference-page docs-blocks-page docs-block-suite"
      data-stage-group=""
      width="full"
    >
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
        <div
          data-suite-panel={view.name}
          data-stage-defer=""
          hidden={view.name !== suite.defaultView}
        >
          <BlockViewer
            block={view}
            theme={suite.theme ?? view.theme}
            defer={view.name !== suite.defaultView}
          />
        </div>
      ))}
      <script dangerouslySetInnerHTML={{ __html: SUITE_SWITCHER }} />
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
    </Page>
  );
}

export { fileTree } from "meowbook/stage";
export function BlockViewer({
  block,
  theme = block.theme,
  defer = false,
}: {
  block: BlockEntry;
  theme?: GalleryTheme;
  defer?: boolean;
}): Child {
  return (
    <Stage
      id={block.name}
      title={block.title}
      description={block.description}
      source={frameSource(block)}
      standalone={viewHref(block.name)}
      files={block.files}
      sourceUrl={sourceHref(block.name)}
      sourceFallbackUrl={`/blocks/${block.category}.md#${block.name}`}
      themes={galleryThemes}
      theme={theme}
      themeAttribute="data-docs-theme"
      standaloneThemeChoice
      defer={defer}
      height={block.height}
      fitWidth={block.fitWidth}
      links={blockLinks(block.name)}
      contract={
        <Fragment>
          <p>
            <strong>Packages</strong> <code>{block.dependencies.join(", ")}</code>
          </p>
          <p>
            <strong>Connect your app</strong> {block.host}
          </p>
        </Fragment>
      }
    />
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

export const BLOCK_VIEWER = stageScript;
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
      root.setAttribute("data-meowcss-color-scheme", scheme);
      const protocol = (${createCanvasProtocol.toString()})();
      protocol.sync(frame, { theme: themes.includes(name) ? name : "standard", scheme });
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
