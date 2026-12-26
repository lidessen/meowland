export interface Typeahead {
  (key: string, labels: readonly string[], currentIndex: number): number;
  reset(): void;
  active(): boolean;
}

/** Returns true when typing or Space belongs to text editing rather than typeahead or activation. */
export function isEditableTarget(target: EventTarget | null): boolean {
  if (!target || typeof target !== "object" || !("nodeType" in target)) return false;
  const element =
    (target as Node).nodeType === 1 ? (target as Element) : (target as Node).parentElement;
  if (!element) return false;
  if (element.matches("input, textarea, select")) return true;
  if ((element as HTMLElement).isContentEditable) return true;
  const editable = element.closest("[contenteditable]");
  if (!editable) return false;
  const value = editable.getAttribute("contenteditable")?.toLowerCase();
  return value === "" || value === "true" || value === "plaintext-only";
}

export function isTypeaheadKey(event: KeyboardEvent): boolean {
  return (
    Array.from(event.key).length === 1 &&
    event.key.charCodeAt(0) >= 32 &&
    event.key.charCodeAt(0) !== 127 &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.altKey &&
    !event.isComposing &&
    event.keyCode !== 229 &&
    !isEditableTarget(event.target)
  );
}

const fold = (value: string) => value.toLowerCase().replace(/\s+/g, " ").trimStart();

export function createTypeahead(timeout = 700): Typeahead {
  let prefix = "";
  let last = 0;
  const active = () => prefix !== "" && Date.now() - last < timeout;
  const reset = () => {
    prefix = "";
    last = 0;
  };
  const search: Typeahead = (key, labels, currentIndex) => {
    if (!active()) prefix = "";
    const next = fold(prefix + key);
    last = Date.now();
    const repeated = next.length > 1 && [...next].every((char) => char === next[0]);
    const normalized = labels.map(fold);
    const cycle = repeated && !normalized.some((label) => label.startsWith(next));
    prefix = cycle ? next[0]! : next;
    const start = prefix.length === 1 ? currentIndex + 1 : Math.max(0, currentIndex);
    for (let offset = 0; offset < labels.length; offset++) {
      const index = (start + offset + labels.length) % labels.length;
      if (normalized[index]!.startsWith(prefix)) return index;
    }
    return -1;
  };
  search.reset = reset;
  search.active = active;
  return search;
}
