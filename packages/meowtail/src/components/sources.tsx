import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import { h, type Child, type Context, type Props } from "meowjsx";
import { derived, unwrap, type MaybeSignal } from "meowjsx/signal";
import { ChevronRightIcon } from "../internal/chrome-icons";
import { partAttributes } from "../internal/part-attributes";
import { sourcesOptions } from "./sources.options";
export { sourcesOptions } from "./sources.options";

/** One cited page or fetched resource. */
export interface Source {
  url: string;
  title?: string;
  /** A short excerpt or note under the link. */
  description?: string;
  publishedAt?: string;
  /** The HTTP status of a fetched page; the source then shows a status line. */
  statusCode?: number;
  /** The fetched content was cut short. Read with `statusCode`. */
  contentTruncated?: boolean;
}

export interface SourcesLabels {
  /** The disclosure's text when there are no children. Defaults to "Sources". */
  title?: string;
  /** The text shown when a search found nothing. Defaults to "No results". */
  empty?: string;
  /** The text after a truncated source list. Defaults to "Source list truncated". */
  truncated?: string;
  /** The status of a fetched page. Defaults to "HTTP 200 · Content truncated". */
  status?: (statusCode: number, truncated: boolean) => string;
}

export interface SourcesProps extends Props, ThemedProps<typeof sourcesOptions> {
  items: readonly Source[];
  /** The answer the sources support, shown above the list. */
  answer?: Child;
  /** The source list was cut short. */
  truncated?: boolean;
  /** Live built-in copy. */
  labels?: MaybeSignal<SourcesLabels>;
  label?: never;
}

/** The http(s) form of a source URL, or undefined for any other scheme. */
export function sourceHref(url: string): string | undefined {
  try {
    return ["http:", "https:"].includes(new URL(url).protocol) ? url : undefined;
  } catch {
    return undefined;
  }
}

/**
 * The sources an answer cites or a fetch read: an optional answer and a list of links, open as
 * a list or folded into a "Sources · n" disclosure. Only http and https links are followed.
 */
export function Sources(
  { items, answer, truncated, labels, variant, children, ref, ...props }: SourcesProps,
  context: Context<typeof Sources>,
) {
  const parts = context.parts;
  const attributes = partAttributes([parts.root, ref], props);
  const disclosure = unwrap(variant) === "disclosure";
  const link = (source: Source) => {
    const href = sourceHref(source.url);
    let text = source.title || source.url;
    if (!source.title && href) text = new URL(href).hostname;
    return href ? (
      <a href={href} target="_blank" rel="noopener noreferrer" ref={parts.link}>
        {text}
      </a>
    ) : (
      <span ref={parts.link}>{text}</span>
    );
  };
  const row = (source: Source, index: number) => (
    <li value={index + 1} ref={parts.item}>
      {link(source)}
      {source.description ? <div ref={parts.description}>{source.description}</div> : null}
      {source.publishedAt ? <div ref={parts.meta}>{source.publishedAt}</div> : null}
      {source.statusCode !== undefined ? (
        <div ref={parts.meta}>
          {derived(
            () =>
              unwrap(labels)?.status?.(source.statusCode!, Boolean(source.contentTruncated)) ??
              `HTTP ${source.statusCode}${source.contentTruncated ? " · Content truncated" : ""}`,
          )}
        </div>
      ) : null}
    </li>
  );
  if (disclosure) {
    const links = items.filter(({ url }) => sourceHref(url));
    if (!links.length) return null;
    return (
      <details {...props} {...attributes} ref={[parts.root, ref]}>
        <summary ref={parts.summary}>
          <span aria-hidden="true" ref={parts.icon}>
            <ChevronRightIcon />
          </span>
          {children ?? derived(() => unwrap(labels)?.title ?? "Sources")}
          {` · ${links.length}`}
        </summary>
        <ul ref={parts.list}>{links.map(row)}</ul>
      </details>
    );
  }
  // One fetched page is a bare link with its status, not a numbered list of one.
  const fetched = items.length === 1 && items[0]!.statusCode !== undefined && !answer;
  if (fetched) {
    const source = items[0]!;
    return (
      <section {...props} {...attributes} ref={[parts.root, ref]}>
        {link(source)}
        <div ref={parts.meta}>
          {derived(
            () =>
              unwrap(labels)?.status?.(source.statusCode!, Boolean(source.contentTruncated)) ??
              `HTTP ${source.statusCode}${source.contentTruncated ? " · Content truncated" : ""}`,
          )}
        </div>
      </section>
    );
  }
  return (
    <section {...props} {...attributes} ref={[parts.root, ref]}>
      {answer ? <div ref={parts.answer}>{answer}</div> : null}
      {!answer && items.length === 0 ? (
        <div ref={parts.meta}>{derived(() => unwrap(labels)?.empty ?? "No results")}</div>
      ) : null}
      <ol ref={parts.list}>{items.map(row)}</ol>
      {truncated ? (
        <div ref={parts.meta}>
          {derived(() => unwrap(labels)?.truncated ?? "Source list truncated")}
        </div>
      ) : null}
    </section>
  );
}
Sources.meta = {
  name: "sources",
  parts: ["root", "answer", "summary", "icon", "list", "item", "link", "description", "meta"],
  style: defineStyleProps(sourcesOptions, { defaults: { variant: "list" } }),
} as const;
