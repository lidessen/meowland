import { derived, isSignal, isVersionedSignal, readTracked, unwrap } from "./reactive";
import type {
  ClassValue,
  MaybeSignal,
  Props,
  ReadableSignal,
  RuntimePlugin,
  StyleObject,
  StyleValue,
  Theme,
  ThemeStyle,
} from "./types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readClasses(
  value: unknown,
  collectSources: boolean,
  trackForDerived = false,
): { text: string; sources?: Set<ReadableSignal<unknown>>; allVersioned: boolean } {
  const classes: string[] = [];
  let sources: Set<ReadableSignal<unknown>> | undefined;
  let active: Set<unknown> | undefined;
  let allVersioned = true;
  const visit = (entry: unknown): void => {
    if (entry === false || entry === null || entry === undefined) return;
    if (typeof entry === "string") {
      if (entry.trim()) classes.push(entry);
      return;
    }
    if (isSignal(entry) || Array.isArray(entry)) {
      active ??= new Set();
      if (active.has(entry)) throw new Error("Cyclic className value");
      active.add(entry);
      try {
        if (isSignal(entry)) {
          if (collectSources) (sources ??= new Set()).add(entry);
          if (!isVersionedSignal(entry)) allVersioned = false;
          visit(trackForDerived ? readTracked(entry) : entry.value);
        } else {
          for (const child of entry as readonly unknown[]) visit(child);
        }
      } finally {
        active.delete(entry);
      }
      return;
    }
    const text = String(entry);
    if (text.trim()) classes.push(text);
  };
  visit(value);
  return { text: classes.join(" "), sources, allVersioned };
}

/** Shared class-list serialization; static output only reads current Signal values. */
export function classText(value: unknown): string {
  if (value === null || value === undefined || value === false) return "";
  if (typeof value === "string") return value.trim() ? value : "";
  return readClasses(value, false).text;
}

function inspectClassMode(
  value: unknown,
  active?: Set<unknown>,
): "static" | "versioned" | "external" {
  if (value === null || value === undefined || value === false || typeof value === "string")
    return "static";
  if (isSignal(value)) return isVersionedSignal(value) ? "versioned" : "external";
  if (!Array.isArray(value)) return "static";
  active ??= new Set();
  if (active.has(value)) throw new Error("Cyclic className value");
  active.add(value);
  let mode: "static" | "versioned" | "external" = "static";
  try {
    for (const child of value as readonly unknown[]) {
      const childMode = inspectClassMode(child, active);
      if (childMode === "external") return "external";
      if (childMode === "versioned") mode = "versioned";
    }
  } finally {
    active.delete(value);
  }
  return mode;
}

/** Keep nested class Signals on the renderer's ordinary reactive property path. */
export function normalizeClassName(value: unknown): string | ReadableSignal<string> {
  if (value === null || value === undefined || value === false) return "";
  if (typeof value === "string") return value.trim() ? value : "";
  const mode = inspectClassMode(value);
  if (mode === "static") return classText(value);
  if (mode === "versioned") {
    return derived(() => readClasses(value, false, true).text);
  }
  const initial = readClasses(value, true);
  if (!initial.sources || initial.sources.size === 0) return initial.text;
  let cachedInitial: { text: string; sources: Set<ReadableSignal<unknown>> } | undefined = {
    text: initial.text,
    sources: initial.sources,
  };
  return {
    get value() {
      return cachedInitial ? cachedInitial.text : classText(value);
    },
    subscribe(listener) {
      const subscriptions = new Map<ReadableSignal<unknown>, () => void>();
      let current: string;
      let stopped = false;
      const sync = (
        next: { text: string; sources?: Set<ReadableSignal<unknown>> },
        notify: boolean,
      ): void => {
        const nextSources = next.sources;
        const acquired: ReadableSignal<unknown>[] = [];
        try {
          if (nextSources) {
            for (const source of nextSources) {
              if (subscriptions.has(source)) continue;
              subscriptions.set(source, source.subscribe(refresh));
              acquired.push(source);
            }
          }
        } catch (error) {
          for (const source of acquired) {
            subscriptions.get(source)!();
            subscriptions.delete(source);
          }
          throw error;
        }
        for (const [source, unsubscribe] of subscriptions) {
          if (nextSources?.has(source)) continue;
          unsubscribe();
          subscriptions.delete(source);
        }
        const changed = next.text !== current;
        current = next.text;
        if (notify && changed) listener(current);
      };
      const refresh = (): void => {
        if (stopped) return;
        cachedInitial = undefined;
        sync(readClasses(value, true), true);
      };
      const start = cachedInitial ?? readClasses(value, true);
      cachedInitial = undefined;
      current = start.text;
      sync(start, false);
      return () => {
        stopped = true;
        for (const unsubscribe of subscriptions.values()) unsubscribe();
        subscriptions.clear();
      };
    },
  };
}

/**
 * The canonical text form of a theme style value. `ThemeStyle.style` accepts a
 * string or a property map; themes compose those values, and a target lands the
 * result in its own way. This is the only style serializer core owns — it holds
 * no style API, only the theme contract's value shape.
 */
export function styleText(value: unknown): string {
  if (typeof value === "string") return value;
  if (!isRecord(value)) return value == null || value === false ? "" : String(value);
  return Object.entries(value)
    .map(([property, propertyValue]) => {
      const resolved = unwrap(propertyValue as MaybeSignal<unknown>);
      if (resolved === null || resolved === undefined || resolved === false) return "";
      const cssProperty = property.startsWith("--")
        ? property
        : property.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
      return `${cssProperty}:${String(resolved)}`;
    })
    .filter(Boolean)
    .join(";");
}

function combineStyles(
  left: StyleValue | null | undefined,
  right: StyleValue | null | undefined,
): StyleValue | undefined {
  if (!left) return right ?? undefined;
  if (!right) return left;
  if (isRecord(left) && isRecord(right)) return { ...left, ...right } as StyleObject;
  return [styleText(left), styleText(right)].filter(Boolean).join(";");
}

function mergeStyles(
  first: MaybeSignal<StyleValue | null | undefined>,
  second: MaybeSignal<StyleValue | null | undefined>,
): MaybeSignal<StyleValue | undefined> {
  if (!isSignal(first) && !isSignal(second)) {
    return combineStyles(first, second);
  }
  return derived(() =>
    combineStyles(
      isSignal(first) ? unwrap(first) : first,
      isSignal(second) ? unwrap(second) : second,
    ),
  );
}

function applyThemeStyle(props: Props, style: ThemeStyle): Props {
  const themed: Props = { ...props, ...style.props };
  if (style.className !== undefined) {
    themed.className = [props.className as ClassValue, style.className];
  }
  if (style.style !== undefined) {
    themed.style = mergeStyles(
      props.style as MaybeSignal<StyleValue | null | undefined>,
      style.style,
    );
  }
  return themed;
}

export function createThemePlugin(theme: Theme): RuntimePlugin {
  return {
    name: theme.name,
    render: (context, next) => {
      const { vnode, runtime } = context;
      if (!vnode.componentPart) return next(vnode);
      const identities = vnode.appearanceParts
        ? [...vnode.appearanceParts, vnode.componentPart]
        : [vnode.componentPart];
      let props = vnode.props;
      for (const component of identities) {
        const style = theme.resolve({ component, vnode, runtime });
        if (style) props = applyThemeStyle(props, style);
      }
      return next(props === vnode.props ? vnode : { ...vnode, props });
    },
  };
}
