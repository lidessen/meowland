import { h, type Child, type Props, type Context } from "meowjsx";
import { derived, signal, unwrap, type MaybeSignal } from "meowjsx/signal";
import { OutputBlock, OutputBlockTitle } from "./output-block";

import { highlightCode, type HighlightSpan } from "../syntax-highlight";
export interface ReadBlockLine {
  number: number;
  text: string;
  highlighted?: boolean;
}
export interface ReadBlockLabels {
  /** The header text when the block has no children. Defaults to "File content". */
  title?: string;
  /** The window summary after the header when `totalLines` is given. Defaults to "Showing 3 / 40 lines". */
  showing?: (shown: number, total: number) => string;
}
export interface ReadBlockProps extends Props {
  label?: never;
  /** Live built-in copy: the default header and the window summary. */
  labels?: MaybeSignal<ReadBlockLabels>;
  lines: readonly ReadBlockLine[];
  totalLines?: number;
  /** Grammar hint for the entire supplied window; unknown grammars retain plain text. */
  lang?: string;
  maxLines?: number;
  onCopy?: (text: string) => Promise<void>;
}
/** Split an already highlighted window without restarting its grammar per row. */
export function readHighlightLines(spans: readonly HighlightSpan[]): HighlightSpan[][] {
  const rows: HighlightSpan[][] = [[]];
  for (const span of spans) {
    span.text.split("\n").forEach((text, index) => {
      if (index) rows.push([]);
      if (text) rows[rows.length - 1]!.push({ ...span, text });
    });
  }
  return rows;
}
/** Displays a supplied file window; never opens the named path. */
export function ReadBlock(
  { children, labels, lines, totalLines, lang, maxLines, onCopy, ...props }: ReadBlockProps,
  context: Context<typeof ReadBlock>,
) {
  const raw = lines.map((line) => line.text).join("\n");
  const content = lines.map((line) => signal<Child>(line.text || "\u200b"));
  let disposed = false;
  context.onCleanup(() => {
    disposed = true;
  });
  return (
    <div
      {...props}
      ref={[
        context.parts.root,
        props.ref,
        (element: HTMLElement) => {
          let active = true;
          let started = false;
          let observer: IntersectionObserver | undefined;
          const start = () => {
            if (started || !active || disposed || !lang) return;
            started = true;
            observer?.disconnect();
            void highlightCode(raw, lang).then((spans) => {
              if (!active || disposed || !spans) return;
              const rows = readHighlightLines(spans);
              if (
                rows.length !== lines.length ||
                rows.some(
                  (row, index) => row.map((span) => span.text).join("") !== lines[index]!.text,
                )
              )
                return;
              rows.forEach((row, index) => {
                content[index]!.value = row.length
                  ? row.map((span) => (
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
                    ))
                  : "\u200b";
              });
            });
          };
          const Observer = element.ownerDocument.defaultView?.IntersectionObserver;
          if (lang && Observer) {
            observer = new Observer((entries) => {
              if (entries.some((entry) => entry.isIntersecting)) start();
            });
            observer.observe(element);
          } else start();
          return () => {
            active = false;
            observer?.disconnect();
          };
        },
      ]}
    >
      <OutputBlock
        maxLines={maxLines}
        onCopy={onCopy}
        copyText={raw}
        rows={lines.map((line, index) => (
          <div data-read-highlight={line.highlighted ? "true" : undefined}>
            {
              <span aria-hidden={"true"} ref={[context.parts.number]}>
                {String(line.number)}
              </span>
            }
            {<span ref={[context.parts.text]}>{content[index]!}</span>}
          </div>
        ))}
      >
        <OutputBlockTitle>
          {
            <span>
              {children ?? derived(() => unwrap(labels)?.title ?? "File content")}
              {totalLines !== undefined
                ? derived(
                    () =>
                      ` · ${
                        unwrap(labels)?.showing?.(lines.length, totalLines) ??
                        `Showing ${lines.length} / ${totalLines} lines`
                      }`,
                  )
                : ""}
            </span>
          }
        </OutputBlockTitle>
      </OutputBlock>
    </div>
  );
}
ReadBlock.meta = { name: "read-block", parts: ["root", "number", "text"] } as const;
