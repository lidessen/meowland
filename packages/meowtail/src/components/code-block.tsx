import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import {
  composePartRef,
  createContext,
  h,
  useContext,
  type Child,
  type Props,
  type Context,
} from "meowjsx";
import { derived, signal, unwrap, type MaybeSignal, type ReadableSignal } from "meowjsx/signal";
import { createPartScope, type PartProps } from "../internal/part-scope";
import { Button } from "./button";
import { CheckIcon, CopyIcon, TextWrapIcon } from "../internal/chrome-icons";
import { copyTextToClipboard } from "../clipboard";
import { createAnnouncements } from "../internal/announcer";
import { ScrollArea, ScrollAreaContent, ScrollAreaViewport } from "./scroll-area";
import { codeBlockOptions } from "./code-block.options";
export { codeBlockOptions } from "./code-block.options";

// The highlighter stays in this module. Themes use type-only component imports,
// so unused code surfaces drop out of the bundle.
import { highlightCode } from "../syntax-highlight";

const languageNames: Record<string, string> = {
  typescript: "TypeScript",
  ts: "TypeScript",
  javascript: "JavaScript",
  js: "JavaScript",
  tsx: "TSX",
  jsx: "JSX",
  json: "JSON",
  shellscript: "Shell",
  shell: "Shell",
  sh: "Shell",
  bash: "Shell",
  zsh: "Shell",
  python: "Python",
  py: "Python",
  go: "Go",
  rust: "Rust",
  rs: "Rust",
  yaml: "YAML",
  yml: "YAML",
  html: "HTML",
  css: "CSS",
  sql: "SQL",
  markdown: "Markdown",
  md: "Markdown",
};

/** The reader-facing name of a language id: `ts` reads TypeScript; unknown ids stay as given. */
export function codeLanguageName(language: string | undefined): string {
  const id = language?.trim();
  if (!id) return "Code";
  return languageNames[id.toLowerCase()] ?? id;
}

/** 1-based line numbers marked as added or removed inside a code block. */
export interface CodeBlockDiffLines {
  added?: readonly number[];
  removed?: readonly number[];
}

/** One semantic row of a file diff: a removed, added or unchanged line. */
export interface CodeBlockDiffLine {
  kind: "added" | "removed" | "context";
  text: string;
}
/** The rows of one file in a semantic diff. */
export interface CodeBlockDiffFile {
  path: string;
  lines: readonly CodeBlockDiffLine[];
}
const diffMarker = { added: "+", removed: "-", context: " " } as const;
/** The copy payload of a semantic diff: each path, then its lines with their +, - or space sign. */
export function codeBlockDiffText(files: readonly CodeBlockDiffFile[]): string {
  return files
    .map((file) =>
      [file.path, ...file.lines.map((line) => diffMarker[line.kind] + line.text)].join("\n"),
    )
    .join("\n\n");
}
/** A display cap hides only the middle rows; copying always uses the complete payload. */
function codeWindow(length: number, maxLines: number | undefined) {
  const limit = Number.isFinite(maxLines ?? Infinity)
    ? Math.max(2, Math.floor(maxLines ?? length))
    : length;
  return {
    head: Math.ceil(limit / 2),
    tail: Math.floor(limit / 2),
    hidden: Math.max(0, length - limit),
  };
}

interface HighlightSpan {
  text: string;
  color?: string;
  fontStyle?: number;
}

function renderSpan(span: HighlightSpan): Child {
  return (
    <span
      style={{
        color: span.color,
        fontStyle: (span.fontStyle ?? 0) & 1 ? "italic" : undefined,
        fontWeight: (span.fontStyle ?? 0) & 2 ? "bold" : undefined,
        textDecoration: (span.fontStyle ?? 0) & 4 ? "underline" : undefined,
      }}
    >
      {span.text}
    </span>
  );
}

function splitSpansByLine(spans: readonly HighlightSpan[]): Child[][] {
  const lines: Child[][] = [[]];
  for (const span of spans) {
    const pieces = span.text.split("\n");
    for (let i = 0; i < pieces.length; i++) {
      if (i > 0) lines.push([]);
      const piece = pieces[i]!;
      if (piece.length > 0) {
        lines[lines.length - 1]!.push(renderSpan({ ...span, text: piece }));
      }
    }
  }
  return lines;
}

function renderDecoratedLines(
  lines: readonly Child[],
  options: {
    showLineNumbers: boolean;
    highlightSet: ReadonlySet<number>;
    addedSet: ReadonlySet<number>;
    removedSet: ReadonlySet<number>;
    startLine: number;
  },
): Child[] {
  const { showLineNumbers, highlightSet, addedSet, removedSet, startLine } = options;
  return lines.map((lineContent, index) => {
    const lineNumber = startLine + index;
    const diff = addedSet.has(lineNumber)
      ? "added"
      : removedSet.has(lineNumber)
        ? "removed"
        : undefined;
    const highlighted = highlightSet.has(lineNumber) ? "true" : undefined;
    return (
      <span data-line={String(lineNumber)} data-highlighted={highlighted} data-diff={diff}>
        {showLineNumbers ? (
          <span aria-hidden="true" data-line-number={String(lineNumber)}>
            {String(lineNumber)}
          </span>
        ) : null}
        <span data-line-text="">
          {lineContent}
          {index < lines.length - 1 ? "\n" : ""}
        </span>
      </span>
    );
  });
}

export interface CodeBlockLabels {
  /** The wrap toggle's accessible name. Defaults to "Soft wrap". */
  softWrap?: string;
  /** The copy button's accessible name. Defaults to "Copy code". */
  copy?: string;
  /** The copy button's accessible name and announcement after a copy. Defaults to "Copied". */
  copied?: string;
  /** The inline failure and its announcement. Defaults to a manual-copy hint. */
  copyFailed?: string;
  /** The scrollable code region's accessible name. Defaults to "Code content". */
  content?: string;
  /** The window summary after the header when `totalLines` is given. Defaults to "Showing 3 / 40 lines". */
  showing?: (shown: number, total: number) => string;
  /** The header of a semantic `diff`. Defaults to "Changes · +3 −1". */
  changes?: (added: number, removed: number) => string;
  /** The disclosure text for the hidden middle lines. Defaults to "Show the 12 hidden middle lines". */
  showMiddle?: (hidden: number) => string;
  /** The disclosure text once the middle lines are open. Defaults to "Hide the middle lines". */
  hideMiddle?: string;
  /** The text shown for a `diff` with no files. Defaults to "No content". */
  empty?: string;
}

export interface CodeBlockProps extends Props, ThemedProps<typeof codeBlockOptions> {
  /** The source text. Optional when `diff` supplies semantic rows instead. */
  code?: MaybeSignal<string>;
  language?: MaybeSignal<string | undefined>;
  /**
   * Semantic diff rows from the host, one entry per file. The block shows each path with its
   * signed rows and does not infer changes or apply patches. Replaces `code`.
   */
  diff?: MaybeSignal<readonly CodeBlockDiffFile[]>;
  /** The number of the first line of `code`, for a window of a longer file. Defaults to 1. */
  startLine?: number;
  /** The size of the whole file when `code` is only a window of it; the header says so. */
  totalLines?: number;
  /**
   * A display cap: keeps the first and last lines and folds the middle. Copy keeps everything. A
   * file window (`totalLines`) and a `diff` default to 16; other code is not capped.
   */
  maxLines?: number;
  /**
   * When highlighting starts: at mount, or once the block first enters the viewport for long
   * lists of windows. Unknown languages stay plain text either way.
   */
  highlight?: "mount" | "visible";
  title?: never;
  caption?: never;
  actions?: never;
  defaultWrap?: boolean;
  /** Displays a non-selectable 1-based line number gutter alongside each line. */
  showLineNumbers?: MaybeSignal<boolean>;
  /** 1-based line numbers emphasized with an accent tint and start-edge marker. */
  highlightLines?: MaybeSignal<readonly number[] | undefined>;
  /** 1-based line numbers tinted as added or removed diff lines. */
  diffLines?: MaybeSignal<CodeBlockDiffLines | undefined>;
  /** Hosts may supply a clipboard implementation; the default uses the browser clipboard. */
  onCopy?: (code: string) => Promise<void>;
  /** Live accessible names, announcements and the copy failure text. */
  labels?: MaybeSignal<CodeBlockLabels>;
}

const codeBlockScope = createPartScope<Context<typeof CodeBlock>["parts"]>("CodeBlock");
const codeBlockState = createContext<{
  language: ReadableSignal<string>;
  controls: Child;
  /** The window summary the heading shows after its children. */
  summary: Child;
} | null>(null);

/**
 * A block of code with its language, an optional title, line annotations, soft wrap and copy.
 * @keyboard Enter, Space | Activate a focused wrap or copy button when present.
 */
export function CodeBlock(
  {
    code = "",
    language,
    diff,
    startLine = 1,
    totalLines,
    maxLines,
    highlight = "mount",
    defaultWrap = false,
    showLineNumbers = false,
    highlightLines,
    diffLines,
    onCopy,
    labels,
    density: _density,
    ref,
    children,
    ...props
  }: CodeBlockProps,
  context: Context<typeof CodeBlock>,
) {
  // These are enumerated attributes, not native boolean attributes such as disabled.
  const wrap = signal(defaultWrap ? "true" : "false");
  const copying = signal(false);
  const copied = signal(false);
  const failure = signal("");
  const announcements = createAnnouncements(context.runtime);
  const words = derived(() => ({
    softWrap: "Soft wrap",
    copy: "Copy code",
    copied: "Copied",
    copyFailed: "Copy failed; select the code and copy it manually.",
    content: "Code content",
    showing: (shown: number, total: number) => `Showing ${shown} / ${total} lines`,
    changes: (added: number, removed: number) => `Changes · +${added} −${removed}`,
    showMiddle: (hidden: number) => `Show the ${hidden} hidden middle lines`,
    hideMiddle: "Hide the middle lines",
    empty: "No content",
    ...unwrap(labels),
  }));
  const diffFiles = derived(() => unwrap(diff));
  const sourceText = () => {
    const files = diffFiles.value;
    return files ? codeBlockDiffText(files) : unwrap(code);
  };
  const shownLines = derived(() => unwrap(code).replace(/\n$/, "").split("\n").length);
  const diffCounts = derived(() => {
    const files = diffFiles.value ?? [];
    const count = (kind: "added" | "removed") =>
      files.reduce((sum, file) => sum + file.lines.filter((line) => line.kind === kind).length, 0);
    return { added: count("added"), removed: count("removed") };
  });
  const spansState = signal<{
    source: string;
    language: string | undefined;
    spans: HighlightSpan[];
  } | null>(null);
  const languageLabel = derived(() => codeLanguageName(unwrap(language)));
  const summary: Child =
    totalLines !== undefined ? (
      <CodeBlockCaption>
        {derived(() => words.value.showing(shownLines.value, totalLines))}
      </CodeBlockCaption>
    ) : null;
  // A file window and a diff are read in part, so they fold their middle unless told otherwise.
  const cap = maxLines ?? (diff !== undefined || totalLines !== undefined ? 16 : undefined);
  const hasLineDecoration = derived(() => {
    if (diffFiles.value || cap !== undefined) return true;
    const numbers = Boolean(unwrap(showLineNumbers));
    const highlights = unwrap(highlightLines);
    const diff = unwrap(diffLines);
    return (
      numbers ||
      Boolean(highlights && highlights.length > 0) ||
      Boolean(diff?.added && diff.added.length > 0) ||
      Boolean(diff?.removed && diff.removed.length > 0)
    );
  });
  let disposed = false;
  let copiedTimer: ReturnType<typeof setTimeout> | undefined;
  context.onCleanup(() => {
    disposed = true;
    clearTimeout(copiedTimer);
  });
  const visible = signal(highlight === "mount");
  context.effect(() => {
    if (diffFiles.value || !visible.value) return;
    const currentCode = unwrap(code);
    const currentLanguage = unwrap(language);
    let active = true;
    void highlightCode(currentCode, currentLanguage).then((spans) => {
      if (!active || disposed || !spans) return;
      spansState.value = { source: currentCode, language: currentLanguage, spans };
    });
    return () => {
      active = false;
    };
  });
  const foldRows = (rows: Child[]): Child[] => {
    const hidden = codeWindow(rows.length, cap);
    if (cap === undefined || hidden.hidden === 0) return rows;
    return [
      ...rows.slice(0, hidden.head),
      <details ref={context.parts.fold}>
        <summary ref={context.parts.toggle}>
          <span data-fold-closed>{derived(() => words.value.showMiddle(hidden.hidden))}</span>
          <span data-fold-open>{derived(() => words.value.hideMiddle)}</span>
        </summary>
        {rows.slice(hidden.head, rows.length - hidden.tail)}
      </details>,
      ...rows.slice(rows.length - hidden.tail),
    ];
  };
  const renderedCode = derived<Child>(() => {
    const files = diffFiles.value;
    if (files && files.length === 0) return words.value.empty;
    if (files) {
      const rows: Child[] = files.flatMap((file) => [
        <span data-line="">
          <span data-line-text="" data-diff-path="" ref={context.parts.path}>
            {file.path + "\n"}
          </span>
        </span>,
        ...file.lines.map((line) => (
          <span
            data-line=""
            data-diff={line.kind === "context" ? undefined : line.kind}
            data-diff-kind={line.kind}
          >
            <span data-line-text="">{diffMarker[line.kind] + line.text + "\n"}</span>
          </span>
        )),
      ]);
      return foldRows(rows);
    }
    const currentCode = unwrap(code);
    const currentLanguage = unwrap(language);
    const cached = spansState.value;
    const reusableSpans =
      cached && cached.language === currentLanguage && currentCode.startsWith(cached.source)
        ? currentCode.length > cached.source.length
          ? [...cached.spans, { text: currentCode.slice(cached.source.length) }]
          : cached.spans
        : null;

    if (!hasLineDecoration.value) {
      return reusableSpans ? reusableSpans.map(renderSpan) : currentCode;
    }

    const lines: Child[] = reusableSpans
      ? splitSpansByLine(reusableSpans)
      : currentCode.split("\n");
    const highlightSet = new Set(unwrap(highlightLines) ?? []);
    const diff = unwrap(diffLines);
    const addedSet = new Set(diff?.added ?? []);
    const removedSet = new Set(diff?.removed ?? []);
    return foldRows(
      renderDecoratedLines(lines, {
        showLineNumbers: Boolean(unwrap(showLineNumbers)),
        highlightSet,
        addedSet,
        removedSet,
        startLine,
      }),
    );
  });
  const copy = async () => {
    if (copying.value) return;
    copying.value = true;
    failure.value = "";
    const text = sourceText();
    try {
      if (onCopy) await onCopy(text);
      else await copyTextToClipboard(text);
      if (disposed) return;
      copied.value = true;
      announcements.announce(words.value.copied);
      clearTimeout(copiedTimer);
      copiedTimer = setTimeout(() => {
        if (!disposed) copied.value = false;
      }, 1600);
    } catch {
      if (!disposed) {
        failure.value = words.value.copyFailed;
        announcements.announce(failure.value, "assertive");
      }
    } finally {
      if (!disposed) copying.value = false;
    }
  };
  const controls: Child = [
    <Button
      variant="quiet"
      size="icon-small"
      aria-label={derived(() => words.value.softWrap)}
      aria-pressed={wrap}
      onClick={() => {
        wrap.value = wrap.value === "true" ? "false" : "true";
      }}
    >
      <TextWrapIcon />
    </Button>,
    <Button
      variant="quiet"
      size="icon-small"
      aria-label={derived(() => (copied.value ? words.value.copied : words.value.copy))}
      aria-busy={derived(() => (copying.value ? "true" : undefined))}
      data-pending={copying}
      data-error={derived(() => Boolean(failure.value))}
      data-copied={derived(() => String(copied.value))}
      onClick={copy}
    >
      <span ref={context.parts.copyIcon}>
        <CopyIcon />
      </span>
      <span ref={context.parts.copiedIcon}>
        <CheckIcon />
      </span>
    </Button>,
  ];
  return (
    <ScrollArea
      {...props}
      render={(bindings) => <figure {...bindings} />}
      ref={[
        composePartRef(context.parts.root),
        announcements.attach,
        (element: HTMLElement) => {
          if (highlight !== "visible") return;
          const Observer = element.ownerDocument.defaultView?.IntersectionObserver;
          if (!Observer) {
            visible.value = true;
            return;
          }
          const observer = new Observer((entries) => {
            if (entries.some((entry) => entry.isIntersecting)) {
              visible.value = true;
              observer.disconnect();
            }
          });
          observer.observe(element);
          return () => observer.disconnect();
        },
        ref,
      ]}
    >
      <codeBlockScope.Provider value={context.parts}>
        <codeBlockState.Provider value={{ language: languageLabel, controls, summary }}>
          <figcaption ref={context.parts.header}>
            {children ?? [
              <CodeBlockHeading>
                {diffFiles.value ? (
                  <CodeBlockTitle>
                    {derived(() =>
                      words.value.changes(diffCounts.value.added, diffCounts.value.removed),
                    )}
                  </CodeBlockTitle>
                ) : (
                  <CodeBlockLanguage />
                )}
              </CodeBlockHeading>,
              <CodeBlockActions />,
            ]}
          </figcaption>
        </codeBlockState.Provider>
      </codeBlockScope.Provider>
      <ScrollAreaViewport
        tabIndex={0}
        aria-label={derived(() => words.value.content)}
        data-wrap={wrap}
        data-line-numbers={derived(() => (unwrap(showLineNumbers) ? "true" : undefined))}
        data-decorated={derived(() => (hasLineDecoration.value ? "true" : undefined))}
        render={(bindings) => <pre {...bindings} />}
        ref={composePartRef(context.parts.content)}
      >
        <ScrollAreaContent
          render={(bindings) => <code {...bindings} />}
          ref={composePartRef(context.parts.code)}
        >
          {renderedCode}
        </ScrollAreaContent>
      </ScrollAreaViewport>
      {/* Success is announced and shown on the button; a failure stays visible until the next try. */}
      <span
        data-failed={derived(() => (failure.value ? "true" : undefined))}
        ref={context.parts.feedback}
      >
        {derived(() => failure.value || (copied.value ? words.value.copied : ""))}
      </span>
    </ScrollArea>
  );
}
CodeBlock.meta = {
  name: "code-block",
  parts: [
    "root",
    "header",
    "heading",
    "title",
    "caption",
    "language",
    "actions",
    "copyIcon",
    "copiedIcon",
    "content",
    "code",
    "fold",
    "toggle",
    "path",
    "feedback",
  ],
  style: defineStyleProps(codeBlockOptions, { defaults: { density: "default" } }),
} as const;

/**
 * Groups the name and the language on the header's start edge. Children of a `CodeBlock` replace
 * its default header, so compose `CodeBlockHeading` and `CodeBlockActions` together.
 */
export function CodeBlockHeading({ children, ...props }: PartProps) {
  const state = useContext(codeBlockState);
  return codeBlockScope.part("heading", "span", { ...props, children: [children, state?.summary] });
}
/** The code surface's name, such as a file name or an example title. */
export function CodeBlockTitle(props: PartProps) {
  return codeBlockScope.part("title", "span", props);
}
/** A quiet supporting line for the name, such as a path or a short note. */
export function CodeBlockCaption(props: PartProps) {
  return codeBlockScope.part("caption", "span", props);
}
/** The language name; with no children it shows the block's `language`. */
export function CodeBlockLanguage({ children, ...props }: PartProps) {
  const state = useContext(codeBlockState);
  if (!state) throw new Error("CodeBlock parts require CodeBlock");
  return codeBlockScope.part("language", "span", {
    ...props,
    children: children ?? state.language,
  });
}
/**
 * Host buttons or links, followed by the built-in wrap and copy controls: children extend those
 * controls and never replace them.
 */
export function CodeBlockActions({ children, ...props }: PartProps) {
  const state = useContext(codeBlockState);
  if (!state) throw new Error("CodeBlock parts require CodeBlock");
  return codeBlockScope.part("actions", "div", { ...props, children: [children, state.controls] });
}
