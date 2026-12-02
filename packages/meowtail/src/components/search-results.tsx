import { h, type Props, type Context } from "meowjsx";
import { derived, unwrap, type MaybeSignal } from "meowjsx/signal";
import {
  OutputBlock,
  OutputBlockTitle,
  outputWindow,
  type OutputBlockLabels,
} from "./output-block";

export interface SearchFileGroup {
  path: string;
  matches: readonly { lineNumber: number; line: string }[];
}
export interface SearchResultsLabels extends OutputBlockLabels {
  /** The text shown when nothing matched. Defaults to "No results". */
  empty?: string;
  /** The header summary. Defaults to "Search · showing 3 / 40 · results truncated". */
  summary?: (shown: number, total: number, truncated: boolean) => string;
  /** The disclosure for the hidden middle matches of a file. Defaults to "12 matches in the middle". */
  hiddenMatches?: (hidden: number) => string;
}
interface SearchResultsCommon extends Props {
  /** Live built-in copy: the empty text, header summary and middle-match disclosure. */
  labels?: MaybeSignal<SearchResultsLabels>;
  total: number;
  truncated?: boolean;
  maxLines?: number;
  onCopy?: (text: string) => Promise<void>;
}
export type SearchResultsProps = SearchResultsCommon &
  (
    | { kind: "paths"; paths: readonly string[] }
    | { kind: "matches"; files: readonly SearchFileGroup[] }
  );
export function searchResultsText(props: SearchResultsProps) {
  return props.kind === "paths"
    ? props.paths.join("\n")
    : props.files
        .map((file) =>
          [file.path, ...file.matches.map((match) => `${match.lineNumber}: ${match.line}`)].join(
            "\n",
          ),
        )
        .join("\n\n");
}
/** Search matches grouped by file, with line numbers. */
export function SearchResults(props: SearchResultsProps, context: Context<typeof SearchResults>) {
  const {
    kind,
    total,
    truncated = false,
    maxLines,
    onCopy,
    labels,
    paths: _paths,
    files: _files,
    ...rest
  } = props;
  const shown =
    kind === "paths"
      ? props.paths.length
      : props.files.reduce((sum, file) => sum + file.matches.length, 0);
  const renderMatch = (match: SearchFileGroup["matches"][number]) => (
    <div ref={[context.parts.match]}>
      {[<span ref={[context.parts.number]}>{`${match.lineNumber}: `}</span>, match.line]}
    </div>
  );
  const rows =
    kind === "paths"
      ? props.paths.map((path) => <div ref={[context.parts.path]}>{path}</div>)
      : props.files.map((file) => {
          const { head, tail, hidden } = outputWindow(file.matches.length, maxLines);
          return (
            <details open={true} ref={[context.parts.file]}>
              {[
                <summary
                  ref={[context.parts.path]}
                >{`${file.path} · ${file.matches.length}`}</summary>,
                ...(hidden ? file.matches.slice(0, head) : file.matches).map(renderMatch),
                hidden ? (
                  <details>
                    <summary>
                      {derived(
                        () =>
                          unwrap(labels)?.hiddenMatches?.(hidden) ??
                          `${hidden} matches in the middle`,
                      )}
                    </summary>
                    {file.matches.slice(head, file.matches.length - tail).map(renderMatch)}
                  </details>
                ) : null,
                ...(hidden ? file.matches.slice(file.matches.length - tail) : []).map(renderMatch),
              ]}
            </details>
          );
        });
  return (
    <div {...rest} ref={[context.parts.root, rest.ref]}>
      {
        <OutputBlock
          rows={rows}
          copyText={searchResultsText(props)}
          maxLines={maxLines}
          onCopy={onCopy}
          labels={derived(() => ({
            ...unwrap(labels),
            empty: unwrap(labels)?.empty ?? "No results",
          }))}
        >
          <OutputBlockTitle>
            {derived(
              () =>
                unwrap(labels)?.summary?.(shown, total, truncated) ??
                `Search · showing ${shown} / ${total}${truncated ? " · results truncated" : ""}`,
            )}
          </OutputBlockTitle>
        </OutputBlock>
      }
    </div>
  );
}
SearchResults.meta = {
  name: "search-results",
  parts: ["root", "file", "path", "match", "number"],
} as const;
