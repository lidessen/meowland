import { h, type Child } from "meowjsx";
import {
  Button,
  Link,
  Page,
  PageEyebrow,
  PageHeader,
  PageHeaderCopy,
  PageHeaderDescription,
  PageHeaderTitle,
  PageHeading,
  Section,
  SectionContent,
  SectionDescription,
  SectionHeader,
  SectionTitle,
  Stack,
} from "meowtail";
import type { BlockEntry } from "./blocks";
import { CodeSample } from "./parts";

const GROUPS = [
  { title: "Workspaces", names: ["console-shell", "task-workbench"] },
  { title: "Agent work", names: ["agent-chat", "task-composer", "run-detail"] },
  { title: "Dashboards", names: ["coordination-board", "goal-tracker", "system-status"] },
  { title: "Lists and forms", names: ["resource-list", "definition-catalog", "form-card"] },
] as const;

/** The catalog's groups describe tasks while the registry owns each entry and its source. */
export function groupedBlocks(blocks: readonly BlockEntry[]) {
  const byName = new Map(blocks.map((block) => [block.name, block]));
  return GROUPS.map(({ title, names }) => ({
    title,
    blocks: names.flatMap((name) => {
      const block = byName.get(name);
      return block ? [block] : [];
    }),
  })).filter((group) => group.blocks.length > 0);
}

export function BlocksIndex({ blocks }: { blocks: readonly BlockEntry[] }): Child {
  const featured = blocks.find((block) => block.name === "task-workbench");
  return (
    <Page className="docs-reference-page docs-blocks-index" width="full">
      <PageHeader>
        <PageHeaderCopy>
          <PageHeaderTitle>Blocks</PageHeaderTitle>
          <PageHeaderDescription>
            Explore complete interfaces built from Meowtail components.
          </PageHeaderDescription>
        </PageHeaderCopy>
      </PageHeader>
      <Stack gap="panel">
        {featured ? (
          <Section titled>
            <SectionHeader>
              <SectionTitle>{featured.title}</SectionTitle>
              <SectionDescription>{featured.description}</SectionDescription>
            </SectionHeader>
            <SectionContent>
              <BlockPreview block={featured} />
              <Link href={`/${featured.path}/`}>View block and source</Link>
            </SectionContent>
          </Section>
        ) : null}
        {groupedBlocks(blocks).map((group) => (
          <Section titled id={group.title.toLowerCase().replaceAll(" ", "-")}>
            <SectionHeader>
              <SectionTitle>{group.title}</SectionTitle>
            </SectionHeader>
            <SectionContent>
              <div className="docs-block-grid">
                {group.blocks.map((block) => (
                  <div className="docs-block-card">
                    <h3 className="docs-block-card-title">
                      <Link className="docs-quiet-link" href={`/${block.path}/`}>
                        {block.title}
                      </Link>
                    </h3>
                    <p className="docs-block-card-description">{block.description}</p>
                  </div>
                ))}
              </div>
            </SectionContent>
          </Section>
        ))}
      </Stack>
    </Page>
  );
}

/**
 * The iframe retains a desktop viewport for the embedded mode. Its story root is constrained
 * after the canvas mounts, so components can distinguish container width from viewport width.
 */
export const BLOCK_PREVIEW_SCRIPT = `(() => {
  for (const preview of document.querySelectorAll("[data-block-preview]")) {
    const frame = preview.querySelector("iframe");
    const controls = preview.querySelectorAll("[data-block-preview-mode]");
    if (!frame) continue;
    let mode = "desktop";
    const apply = () => {
      preview.setAttribute("data-preview-mode", mode);
      for (const button of controls) {
        const active = button.dataset.blockPreviewMode === mode;
        button.setAttribute("aria-pressed", String(active));
        button.parentElement?.toggleAttribute("data-active", active);
      }
      try {
        const root = frame.contentDocument?.getElementById("story-root");
        if (!root) return;
        root.style.width = mode === "embedded" ? "390px" : "";
        root.style.maxWidth = mode === "embedded" ? "100%" : "";
        root.style.marginInline = mode === "embedded" ? "auto" : "";
      } catch {}
    };
    for (const button of controls) {
      button.addEventListener("click", () => {
        mode = button.dataset.blockPreviewMode;
        apply();
      });
    }
    frame.addEventListener("load", apply);
    apply();
  }
})();`;

export function BlockPage({ block }: { block: BlockEntry }): Child {
  const ownFiles = block.files.filter((file) => file.item === block.name);
  const sharedFiles = block.files.filter((file) => file.item !== block.name);
  return (
    <Page className="docs-reference-page docs-block-page" width="full">
      <PageHeading>
        <PageEyebrow>Block</PageEyebrow>
        <PageHeader>
          <PageHeaderCopy>
            <PageHeaderTitle>{block.title}</PageHeaderTitle>
            <PageHeaderDescription>{block.description}</PageHeaderDescription>
          </PageHeaderCopy>
        </PageHeader>
      </PageHeading>
      <Stack gap="panel">
        <Section titled id="preview">
          <SectionHeader>
            <SectionTitle>{"Preview"}</SectionTitle>
          </SectionHeader>
          <SectionContent>
            <BlockPreview block={block} />
          </SectionContent>
        </Section>
        <Section titled id="connect-your-app">
          <SectionHeader>
            <SectionTitle>{"Connect your app"}</SectionTitle>
          </SectionHeader>
          <SectionContent>
            <p>{block.host}</p>
            <p>
              Packages: <code>{block.dependencies.join(", ")}</code>
            </p>
            <p>
              <Link href={`/registry/${block.name}.json`}>View registry item</Link>
            </p>
          </SectionContent>
        </Section>
        <Section titled id="source">
          <SectionHeader>
            <SectionTitle>{"Source"}</SectionTitle>
          </SectionHeader>
          <SectionContent>
            <Stack gap="section">
              {ownFiles.map((file) => (
                <CodeSample source={file.source} file={file.path} />
              ))}
              {sharedFiles.map((file) => (
                <details className="docs-block-dependency">
                  <summary className="docs-block-dependency-title">
                    {file.path} · {file.item}
                  </summary>
                  <CodeSample source={file.source} file={file.path} />
                </details>
              ))}
            </Stack>
          </SectionContent>
        </Section>
      </Stack>
    </Page>
  );
}

function BlockPreview({ block }: { block: BlockEntry }): Child {
  const previewUrl = `/playground/canvas.html?story=${encodeURIComponent(block.story.id)}&embedded=1&theme=standard&liveTheme=1`;
  const fullUrl = `/playground/canvas.html?story=${encodeURIComponent(block.story.id)}&theme=standard`;
  return (
    <div className="docs-block-preview" data-block-preview="" data-preview-mode="desktop">
      <div className="docs-block-preview-bar">
        <div className="docs-block-preview-modes" aria-label="Preview width" role="group">
          <span className="docs-block-preview-choice" data-active="">
            <Button
              size="small"
              variant="quiet"
              data-block-preview-mode="desktop"
              aria-pressed="true"
            >
              Desktop
            </Button>
          </span>
          <span className="docs-block-preview-choice">
            <Button
              size="small"
              variant="quiet"
              data-block-preview-mode="phone"
              aria-pressed="false"
            >
              Phone
            </Button>
          </span>
          <span className="docs-block-preview-choice">
            <Button
              size="small"
              variant="quiet"
              data-block-preview-mode="embedded"
              aria-pressed="false"
            >
              Narrow container
            </Button>
          </span>
        </div>
        <Link className="docs-quiet-link" href={fullUrl} target="_blank">
          Open full screen
        </Link>
      </div>
      <div className="docs-block-preview-window">
        <iframe
          className="docs-block-preview-frame docs-preview-frame"
          src={previewUrl}
          title={`${block.title} preview`}
          loading="lazy"
        />
      </div>
      <script dangerouslySetInnerHTML={{ __html: BLOCK_PREVIEW_SCRIPT }} />
    </div>
  );
}

function codeFence(source: string, language = "tsx") {
  const lengths = [...source.matchAll(/`+/g)].map((match) => match[0].length);
  const marker = "`".repeat(Math.max(3, ...lengths.map((length) => length + 1)));
  return `${marker}${language}\n${source}\n${marker}`;
}

export function blocksIndexMarkdown(blocks: readonly BlockEntry[]): string {
  return [
    "# Blocks",
    "",
    "Complete interfaces built from Meowtail components.",
    "",
    ...groupedBlocks(blocks).flatMap((group) => [
      `## ${group.title}`,
      "",
      ...group.blocks.map((block) => `- [${block.title}](/${block.path}.md): ${block.description}`),
      "",
    ]),
  ].join("\n");
}

export function blockMarkdown(block: BlockEntry): string {
  return [
    `# ${block.title}`,
    "",
    block.description,
    "",
    `[Open the live preview](/playground/canvas.html?story=${encodeURIComponent(block.story.id)}&theme=standard)`,
    "",
    "## Connect your app",
    "",
    block.host,
    "",
    `Packages: ${block.dependencies.map((name) => `\`${name}\``).join(", ")}.`,
    "",
    `[Registry item](/registry/${block.name}.json)`,
    "",
    "## Source",
    "",
    ...block.files.flatMap((file) => [`### ${file.path}`, "", codeFence(file.source), ""]),
  ].join("\n");
}
