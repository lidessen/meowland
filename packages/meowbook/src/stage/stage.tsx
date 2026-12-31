import { attachStage } from "./controller";
import { Fragment, h, type Child } from "meowjsx";
import { Button, NativeSelect, NativeSelectOption, type TreeItem } from "meowtail";
import {
  CodeBlock,
  CodeBlockHeading,
  CodeBlockTitle,
  CodeBlockLanguage,
  CodeBlockCaption,
} from "meowtail/content";
import { Icon, IconSource } from "meowtail/icons";
import { Maximize, Minimize } from "meowtail/icons/lucide";
export const MIN_BLOCK_WIDTH = 320;
export const BLOCK_VIEWPORTS = [
  { value: "fit", label: "Fit", width: undefined },
  { value: "desktop", label: "Desktop", width: undefined },
  { value: "tablet", label: "Tablet", width: 768 },
  { value: "mobile", label: "Mobile", width: 390 },
] as const;
export function StageSources({ files }: { files: readonly StageFile[] }): Child {
  return files.map((file, index) => (
    <div className="docs-block-source" data-block-file={file.path} hidden={index !== 0}>
      <CodeBlock code={file.source ?? ""} language={file.path.split(".").pop()}>
        <CodeBlockHeading>
          <CodeBlockTitle>{file.path}</CodeBlockTitle>
          <CodeBlockCaption>
            {file.line === undefined ? undefined : `line ${file.line}`}
          </CodeBlockCaption>
          <CodeBlockLanguage />
        </CodeBlockHeading>
      </CodeBlock>
    </div>
  ));
}
/** The files of a block as a tree rooted at the directories they import from. */
export function fileTree(block: { files: readonly StageFile[] }): TreeItem[] {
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

function SourceTree({ items, selected }: { items: readonly TreeItem[]; selected?: string }): Child {
  return (
    <ul className="stage-file-list">
      {items.map((item) => (
        <li>
          {item.children ? (
            <details open>
              <summary>
                <Icon name="folder-open" size={14} />
                {item.label}
              </summary>
              <SourceTree items={item.children} selected={selected} />
            </details>
          ) : (
            <button
              type="button"
              data-tree-id={item.id}
              aria-pressed={String(item.id === selected)}
              data-selected={item.id === selected ? "" : undefined}
            >
              <Icon name="file" size={14} />
              {item.label}
              {item.description && <small>{item.description}</small>}
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

/**
 * One block: its toolbar, the live preview at the chosen width and the code behind it. The page
 * script binds the toolbar; without it the preview and the source stay readable.
 */
export interface StageFile {
  path: string;
  source?: string;
  line?: number;
  shared?: boolean;
}
export interface StageProps {
  id: string;
  title: string;
  description?: string;
  source: string;
  standalone: string;
  files?: readonly StageFile[];
  sourceUrl?: string;
  sourceFallbackUrl?: string;
  contract?: Child;
  themes?: readonly (readonly [string, string])[];
  theme?: string;
  defer?: boolean;
  height?: number;
  fitWidth?: number;
  viewport?: string;
  viewportWidth?: number;
  links?: Readonly<Record<string, string>>;
  frameId?: string;
  standaloneId?: string;
  standaloneThemeChoice?: boolean;
  autoHeight?: boolean;
  autoHeightCap?: number;
  themeAttribute?: string;
  desktopWidth?: number;
  onAttach?: (root: HTMLElement) => void | (() => void);
}
export function Stage(props: StageProps): Child {
  const { theme = "site", defer = false } = props;
  const block = { ...props, name: props.id, files: props.files ?? [] };
  const tree = fileTree(block);
  const own = block.files[0];
  return (
    <section
      className="docs-block"
      id={block.name}
      data-meowbook-stage=""
      data-docs-block=""
      data-auto-height={props.autoHeight ? "" : undefined}
      data-auto-height-cap={props.autoHeightCap}
      data-stage-theme-attribute={props.themeAttribute}
      data-standalone-theme-choice={props.standaloneThemeChoice ? "" : undefined}
      ref={
        props.onAttach
          ? (root: HTMLElement) => {
              let disposed = false;
              let cleanup: void | (() => void);
              queueMicrotask(() => {
                if (!disposed) cleanup = props.onAttach?.(root);
              });
              return () => {
                disposed = true;
                cleanup?.();
              };
            }
          : undefined
      }
      data-theme-choice={theme ?? "site"}
      data-view="preview"
      data-viewport={props.viewport ?? "fit"}
      data-fit-width={block.fitWidth}
      data-file={own?.path}
    >
      <div data-stage-tabs="" className="docs-block-tabs">
        <div className="docs-block-bar">
          <div className="docs-block-heading">
            <h2 className="docs-block-title">
              <a href={`#${block.name}`}>{block.title}</a>
            </h2>
            <p className="docs-block-description">{block.description}</p>
          </div>
          <div className="docs-block-tools">
            <div role="tablist" aria-label={`${block.title}: preview or code`}>
              <button
                type="button"
                role="tab"
                aria-selected="true"
                id={`${props.id}-preview-tab`}
                aria-controls={`${props.id}-preview-panel`}
                data-stage-tab="preview"
              >
                Preview
              </button>
              <button
                type="button"
                role="tab"
                aria-selected="false"
                id={`${props.id}-code-tab`}
                aria-controls={`${props.id}-code-panel`}
                tabindex={-1}
                data-stage-tab="code"
              >
                Code
              </button>
            </div>
            <NativeSelect
              className="docs-block-viewports"
              aria-label="Preview width"
              defaultValue={props.viewport ?? "fit"}
            >
              {BLOCK_VIEWPORTS.map((viewport) => (
                <NativeSelectOption
                  value={viewport.value}
                  data-stage-width={
                    viewport.width ??
                    (viewport.value === "desktop" ? props.desktopWidth : undefined)
                  }
                >
                  {viewport.label}
                  {viewport.width
                    ? ` ${viewport.width}`
                    : viewport.value === "desktop" && props.desktopWidth
                      ? ` ${props.desktopWidth}`
                      : " 100%"}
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
              {(props.themes ?? (theme === "site" ? [] : [[theme, theme]])).map(([key, label]) => (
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
                render={(bindings) => (
                  <a
                    {...bindings}
                    id={props.standaloneId}
                    href={props.standalone}
                    target="_blank"
                    rel="noopener"
                  />
                )}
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
        <div
          role="tabpanel"
          id={`${props.id}-preview-panel`}
          aria-labelledby={`${props.id}-preview-tab`}
          data-stage-panel="preview"
          className="docs-block-panel"
        >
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
            <div
              className="docs-block-window"
              data-block-window=""
              style={
                props.viewportWidth
                  ? { width: `${Math.max(MIN_BLOCK_WIDTH, Math.round(props.viewportWidth))}px` }
                  : undefined
              }
            >
              <div className="docs-block-surface">
                <iframe
                  className="docs-block-frame"
                  id={props.frameId}
                  data-block-links={JSON.stringify(props.links)}
                  src={defer ? undefined : props.source}
                  data-meowbook-src={defer ? props.source : undefined}
                  title={`${block.title} preview`}
                  style={{ height: `${block.height ?? 420}px` }}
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
        </div>
        <div
          role="tabpanel"
          id={`${props.id}-code-panel`}
          aria-labelledby={`${props.id}-code-tab`}
          data-stage-panel="code"
          className="docs-block-panel"
        >
          <div className="docs-block-code">
            {props.contract && <div className="docs-block-contract">{props.contract}</div>}
            <div className="docs-block-files">
              <nav className="docs-block-tree" aria-label={`${block.title} files`}>
                <SourceTree items={tree} selected={own?.path} />
              </nav>
              <div className="docs-block-sources" data-block-source-url={props.sourceUrl}>
                {props.sourceUrl ? (
                  <Fragment>
                    <p className="docs-block-source-status">Loading source files...</p>
                    <noscript>
                      <p>
                        <a href={props.sourceFallbackUrl ?? props.sourceUrl}>
                          {props.sourceFallbackUrl ? "View source in Markdown" : "View source"}
                        </a>
                      </p>
                    </noscript>
                  </Fragment>
                ) : block.files.length ? (
                  <StageSources files={block.files} />
                ) : (
                  <p className="docs-block-source-status">No source files available.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Mount the same stage with its browser controller. */
export function LiveStage(props: StageProps): Child {
  return (
    <Stage
      {...props}
      onAttach={(root) => {
        const dispose = attachStage(root);
        const cleanup = props.onAttach?.(root);
        return () => {
          cleanup?.();
          dispose();
        };
      }}
    />
  );
}
