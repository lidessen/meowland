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
function collect(
  value: unknown,
  onName: (name: string) => void,
  signals?: ReadableSignal<unknown>[],
): void {
  if (value === false || value === null || value === undefined) return;
  if (typeof value === "string") {
    for (const name of value.split(/\s+/)) if (name) onName(name);
    return;
  }
  if (isSignal(value)) {
    if (signals && !signals.includes(value)) signals.push(value);
    collect(value.value, onName, signals);
    return;
  }
  if (Array.isArray(value)) {
    for (const entry of value) collect(entry, onName, signals);
    return;
  }
  for (const name of String(value).split(/\s+/)) if (name) onName(name);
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
  let pending: string[] = [];
  let flushScheduled = false;
  const write = () => {
    for (const { sheet, owner } of active) {
      owner.text = text;
      // Owners that share one engine hold the same text; write it once.
      const next = [...new Set([...sheet.owners.values()].map((item) => item.text))]
        .filter(Boolean)
        .join("\n");
      if (sheet.element.textContent !== next) sheet.element.textContent = next;
    }
  };
  const flush = () => {
    flushScheduled = false;
    if (!pending.length) return;
    const batch = pending;
    pending = [];
    const next = engine.build(batch);
    if (next !== text) {
      text = next;
      write();
    }
  };
  const enqueue = (name: string) => {
    if (candidates.has(name)) return;
    candidates.add(name);
    pending.push(name);
    if (!flushScheduled) {
      flushScheduled = true;
      queueMicrotask(flush);
    }
  };
  const ready = engine.ready.then(() => {
    // Names seen before the engine loaded are built now in one batch.
    pending = [];
    flushScheduled = false;
    text = engine.build([...candidates]);
    write();
  });
  const scan = (value: unknown) => {
    collect(value, enqueue);
  };
  return {
    name: "meowcss-class-scanner",
    ready,
    cssText: () => {
      flush();
      return engine.build([...candidates]);
    },
    render({ vnode }, next) {
      const result = next(vnode);
      if (typeof result.type !== "string") return result;
      const className = result.props.className;
      const classAttr = result.props.class;
      if (
        (className === undefined || className === null || className === false) &&
        (classAttr === undefined || classAttr === null || classAttr === false)
      ) {
        return result;
      }
      if (
        typeof className === "string" &&
        (classAttr === undefined || typeof classAttr === "string")
      ) {
        collect(className, enqueue);
        if (classAttr) collect(classAttr, enqueue);
        return result;
      }
      const signals: ReadableSignal<unknown>[] = [];
      collect(className, enqueue, signals);
      collect(classAttr, enqueue, signals);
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
