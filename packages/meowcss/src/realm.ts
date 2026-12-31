/**
 * Dual-copy guard shared by every MeowCSS entry point. `Symbol.for` gives separate module copies
 * the same key, so the second copy throws before its token maps and option definitions can drift
 * apart from the first copy's identities.
 */
export const meowcssRealmSymbol = Symbol.for("meowcss.realm");

const duplicateMessage =
  "MeowCSS was loaded twice in the same JavaScript realm: the Symbol.for('meowcss.realm') sentinel is already set. " +
  "Load exactly one copy of meowcss and share it across entry points. " +
  "For CDN or ESM consumers, map `meowcss` and its subpaths to one module URL in your importmap. " +
  'When a tool inlines packages, import meowcss with `?external` (for example `import { defineTheme } from "meowcss?external"`) ' +
  "so the same module instance is used instead of evaluating a second copy.";

/** Claim this realm for one MeowCSS copy. A fresh object is accepted for isolated tests. */
export function claimMeowcssRealm(target: object = globalThis): void {
  if (Object.hasOwn(target, meowcssRealmSymbol)) throw new Error(duplicateMessage);
  Object.defineProperty(target, meowcssRealmSymbol, {
    value: true,
    enumerable: false,
    configurable: true,
    writable: false,
  });
}

claimMeowcssRealm();
