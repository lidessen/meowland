import type { ReadableSignal, RuntimePlugin } from "meowjsx";
import { isSignal } from "meowjsx/signal";

export type ScannedRule = { declarations: string; bucket: number; order: string };
export type UtilityResolver = (baseClass: string) => ScannedRule | null;
export type MeowCssScannerOptions = {
  resolve: UtilityResolver;
  onUnknownClass?: "ignore" | "warn" | "throw";
  attribute?: string;
};

type Sheet = { element: HTMLStyleElement; owners: Map<object, { count: number; text: string }> };
const sheets = new WeakMap<Document, Map<string, Sheet>>();
const ranks: Record<string, number> = {
  sm: 1,
  md: 2,
  lg: 3,
  dark: 4,
  hover: 5,
  "focus-visible": 6,
  disabled: 7,
};
const widths: Record<string, number> = { sm: 640, md: 768, lg: 1024 };

// CSSOM's identifier serialization, including leading digits and control characters.
function escapeIdentifier(value: string): string {
  return Array.from(value, (char, index) => {
    const code = char.codePointAt(0)!;
    if (code === 0) return "\uFFFD";
    if (
      code < 32 ||
      code === 127 ||
      (index === 0 && code >= 48 && code <= 57) ||
      (index === 1 && code >= 48 && code <= 57 && value[0] === "-")
    )
      return `\\${code.toString(16)} `;
    if (index === 0 && char === "-" && value.length === 1) return "\\-";
    if (code >= 128 || char === "-" || char === "_" || /[a-zA-Z0-9]/.test(char)) return char;
    return `\\${char}`;
  }).join("");
}

export function createMeowCssScanner(
  options: MeowCssScannerOptions,
): RuntimePlugin & { cssText(): string } {
  const seen = new Set<string>();
  const rules: { token: string; rank: number; rule: ScannedRule; css: string }[] = [];
  const active = new Set<{ sheet: Sheet; owner: { count: number; text: string } }>();
  const key = {};
  const attribute = options.attribute ?? "data-meowcss-runtime";
  const cssText = () =>
    [...rules]
      .sort(
        (a, b) =>
          a.rank - b.rank ||
          a.rule.bucket - b.rule.bucket ||
          (a.rule.order < b.rule.order ? -1 : a.rule.order > b.rule.order ? 1 : 0) ||
          (a.token < b.token ? -1 : a.token > b.token ? 1 : 0),
      )
      .map((entry) => entry.css)
      .join("\n");
  const update = () => {
    const text = cssText();
    for (const { sheet, owner } of active) {
      owner.text = text;
      sheet.element.textContent = [...sheet.owners.values()]
        .map((item) => item.text)
        .filter(Boolean)
        .join("\n");
    }
  };
  const scan = (value: unknown) => {
    if (typeof value !== "string") return;
    let changed = false;
    for (const token of value.split(/\s+/).filter(Boolean)) {
      if (seen.has(token)) continue;
      const parts = token.split(":");
      const base = parts.pop()!;
      const valid = base.length > 0 && parts.every((part) => Object.hasOwn(ranks, part));
      const rule = valid ? options.resolve(base) : null;
      if (!rule) {
        const message = `Unknown MeowCSS class: ${token}`;
        if (options.onUnknownClass === "throw") {
          if (changed) update();
          throw new Error(message);
        }
        seen.add(token);
        if (options.onUnknownClass === "warn") console.warn(message);
        continue;
      }
      seen.add(token);
      let selector = `.${escapeIdentifier(token)}`;
      for (const modifier of parts) {
        if (modifier === "dark") selector = `[data-meowui-color-scheme="dark"] ${selector}`;
        else if (!(modifier in widths)) selector += `:${modifier}`;
      }
      let css = `${selector} { ${rule.declarations} }`;
      for (const modifier of [...parts].reverse()) {
        if (modifier in widths) css = `@media (min-width: ${widths[modifier]}px) { ${css} }`;
      }
      const rank = parts.reduce((sum, modifier) => sum + 2 ** ranks[modifier]!, 0);
      rules.push({ token, rank, rule, css });
      changed = true;
    }
    if (changed) update();
  };
  return {
    name: "meowcss-scanner",
    cssText,
    render({ vnode }, next) {
      const result = next(vnode);
      if (typeof result.type !== "string") return result;
      const signals: ReadableSignal<unknown>[] = [];
      for (const value of [result.props.className, result.props.class]) {
        if (isSignal(value)) {
          scan(value.value);
          if (!signals.includes(value)) signals.push(value);
        } else scan(value);
      }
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
        document.head.append(element);
        byAttribute.set(attribute, (sheet = { element, owners: new Map() }));
      }
      let owner = sheet.owners.get(key);
      if (!owner) sheet.owners.set(key, (owner = { count: 0, text: cssText() }));
      owner.count++;
      const holder = { sheet, owner };
      active.add(holder);
      update();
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
          sheet.element.textContent = [...sheet.owners.values()]
            .map((item) => item.text)
            .filter(Boolean)
            .join("\n");
      };
    },
  };
}
