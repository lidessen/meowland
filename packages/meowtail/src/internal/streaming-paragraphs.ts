import { keyed, type Child, type Key } from "meowjsx";
import { derived, isSignal, unwrap, type MaybeSignal } from "meowjsx/signal";

type Snapshot<T> = {
  source: string;
  streaming: boolean;
  entries: readonly T[];
  prefix?: string;
  last?: T;
};

const paragraph = /^\p{L}[^\r\n]*$/u;
const simpleDocument = (value: string) =>
  /^(?:(?:#{1,6} |\p{L})[^\r\n]*\n\n)*\p{L}[^\r\n]*$/u.test(value);
const changedTail = (source: string, prefix: string) => {
  if (source.slice(0, prefix.length) !== prefix) return;
  const tail = source.slice(prefix.length);
  return paragraph.test(tail) ? tail : undefined;
};

/** Keeps simple streaming paragraphs intact and parses only a changed tail paragraph. */
export function streamingParagraphs<T extends object>(
  text: MaybeSignal<string>,
  streaming: MaybeSignal<boolean>,
  parse: (source: string, streaming: boolean) => readonly T[],
  key: (entry: T) => Key,
  render: (read: () => T) => Child,
  canIsolateTail = simpleDocument,
): Child {
  if (!isSignal(text) && !isSignal(streaming)) {
    return keyed(parse(unwrap(text), unwrap(streaming)), key, (entry) => render(() => entry.value));
  }
  let previous: Snapshot<T> | undefined;
  const snapshot = derived((): Snapshot<T> => {
    const source = unwrap(text);
    const active = unwrap(streaming);
    if (previous && Object.is(previous.source, source) && previous.streaming === active)
      return previous;
    if (previous?.prefix !== undefined && previous.streaming && active) {
      const tail = changedTail(source, previous.prefix);
      const parsed = tail === undefined ? undefined : parse(tail, true);
      if (parsed?.length === 1) {
        return (previous = {
          source,
          streaming: active,
          entries: previous.entries,
          prefix: previous.prefix,
          last: parsed[0],
        });
      }
    }
    const entries = parse(source, active);
    const separator = source.lastIndexOf("\n\n");
    const prefix =
      active && entries.length > 0 && canIsolateTail(source)
        ? separator < 0
          ? ""
          : source.slice(0, separator + 2)
        : undefined;
    return (previous = {
      source,
      streaming: active,
      entries,
      prefix,
      last: prefix === undefined ? undefined : entries[entries.length - 1],
    });
  });
  // Project the last value separately so appending a paragraph never replays its old text.
  const last = derived(() => snapshot.value.last);
  return keyed(
    derived(() => snapshot.value.entries),
    key,
    (entry) =>
      render(() => {
        const current = entry.value;
        return previous?.prefix !== undefined && previous.entries.at(-1) === current
          ? (last.value ?? current)
          : current;
      }),
  );
}
