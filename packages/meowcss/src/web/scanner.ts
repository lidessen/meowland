import type { ReadableSignal, RuntimePlugin } from "meowjsx";
import { isSignal } from "meowjsx/signal";

/**
 * Turns class names into CSS. MeowCSS only collects names and owns the stylesheet; the engine
 * (Meowtail uses Tailwind's compiler) decides what a name means.
 */
export interface ClassEngine {
  /** Settles when the engine can build. It never rejects: a failed engine builds nothing. */
  readonly ready: Promise<void>;
  /**
   * Adds candidates and returns the stylesheet for every candidate the engine has seen, or `""`
   * before it is ready. Unknown names produce no CSS.
   */
  build(candidates: readonly string[]): string;
}

export type ClassScannerOptions = {
  engine: ClassEngine;
  /** Marks the injected `<style>`; scanners with one attribute share it per document. */
  attribute?: string;
};

export type ClassScanner = RuntimePlugin & {
  /** The stylesheet for every class this scanner has seen, for static output after `ready`. */
  cssText(): string;
  /** Settles once the scanned classes have their CSS in the page. */
  readonly ready: Promise<void>;
};

type Sheet = { element: HTMLStyleElement; owners: Map<object, { count: number; text: string }> };
const sheets = new WeakMap<Document, Map<string, Sheet>>();

/**
 * Reads class names the way MeowJSX renders className: strings, arrays, Signals, and anything
 * else by its string form (theme class values stringify to their class name).
 */
function collect(value: unknown, names: Set<string>, signals: ReadableSignal<unknown>[]): void {
  if (value === false || value === null || value === undefined) return;
  if (isSignal(value)) {
    if (!signals.includes(value)) signals.push(value);
    collect(value.value, names, signals);
    return;
  }
  if (Array.isArray(value)) {
    for (const entry of value) collect(entry, names, signals);
    return;
  }
  for (const name of String(value).split(/\s+/)) if (name) names.add(name);
}

/**
 * A runtime plugin that collects the class names host elements render with and keeps one
 * `<style>` per document filled with the engine's CSS for them. Class Signals stay subscribed
 * for the element's lifetime; the stylesheet leaves the document with its last holder.
 */
export function createClassScanner(options: ClassScannerOptions): ClassScanner {
  const { engine } = options;
  const attribute = options.attribute ?? "data-meowcss-runtime";
  const candidates = new Set<string>();
  const active = new Set<{ sheet: Sheet; owner: { count: number; text: string } }>();
  const key = {};
  let text = "";
  const write = () => {
    for (const { sheet, owner } of active) {
      owner.text = text;
      // Owners that share one engine hold the same text; write it once.
      sheet.element.textContent = [...new Set([...sheet.owners.values()].map((item) => item.text))]
        .filter(Boolean)
        .join("\n");
    }
  };
  const add = (names: Iterable<string>) => {
    const fresh = [...names].filter((name) => !candidates.has(name));
    if (!fresh.length) return;
    for (const name of fresh) candidates.add(name);
    const next = engine.build(fresh);
    if (next !== text) {
      text = next;
      write();
    }
  };
  const ready = engine.ready.then(() => {
    // Names seen before the engine loaded are built now.
    text = engine.build([...candidates]);
    write();
  });
  const scan = (value: unknown) => {
    const names = new Set<string>();
    collect(value, names, []);
    add(names);
  };
  return {
    name: "meowcss-class-scanner",
    ready,
    cssText: () => engine.build([...candidates]),
    render({ vnode }, next) {
      const result = next(vnode);
      if (typeof result.type !== "string") return result;
      const names = new Set<string>();
      const signals: ReadableSignal<unknown>[] = [];
      collect(result.props.className, names, signals);
      collect(result.props.class, names, signals);
      add(names);
      if (!signals.length) return result;
      const subscribe = () => {
        const cleanups = signals.map((signal) => signal.subscribe(scan));
        return () => cleanups.forEach((cleanup) => cleanup());
      };
      const ref = result.props.ref;
      // Host refs are normalized before render hooks; retain their private identity and callbacks.
      const composed =
        ref && typeof ref === "object" && "callbacks" in ref && Array.isArray(ref.callbacks)
          ? { ...ref, callbacks: [...ref.callbacks, subscribe] }
          : [ref, subscribe];
      return { ...result, props: { ...result.props, ref: composed as typeof ref } };
    },
    prepareContainer({ container, target }) {
      if (target !== "web") return;
      const document = (container as Element).ownerDocument;
      let byAttribute = sheets.get(document);
      if (!byAttribute) sheets.set(document, (byAttribute = new Map()));
      let sheet = byAttribute.get(attribute);
      if (!sheet) {
        const element = document.createElement("style");
        element.setAttribute(attribute, "");
        // Appended after the theme's sheet: utilities and part rules tie on specificity, so the
        // later sheet lets a utility on a component win.
        document.head.append(element);
        byAttribute.set(attribute, (sheet = { element, owners: new Map() }));
      }
      let owner = sheet.owners.get(key);
      if (!owner) sheet.owners.set(key, (owner = { count: 0, text }));
      owner.count++;
      const holder = { sheet, owner };
      active.add(holder);
      write();
      let released = false;
      return () => {
        if (released) return;
        released = true;
        active.delete(holder);
        if (--owner.count === 0) sheet.owners.delete(key);
        if (!sheet.owners.size) {
          sheet.element.remove();
          byAttribute.delete(attribute);
        } else
          sheet.element.textContent = [
            ...new Set([...sheet.owners.values()].map((item) => item.text)),
          ]
            .filter(Boolean)
            .join("\n");
      };
    },
  };
}
