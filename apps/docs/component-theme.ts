import { partSlot } from "meowjsx/runtime";
import { standardThemeStyles } from "meowtail/theme";
import type { CatalogMeta } from "./catalog";

export function componentSlots(meta: CatalogMeta): { part: string; slot: string }[] {
  return meta.parts.map((part) => ({ part, slot: partSlot({ component: meta.name, part }) }));
}

const themeFragments = standardThemeStyles.map(({ text }) => ({
  slots: new Set(Array.from(text.matchAll(/\[data-slot="([\w-]+)"\]/g), ([, slot]) => slot!)),
  variables: Array.from(
    text.matchAll(/(?:var\(\s*)(--[\w-]+)|(?:^|[;{])\s*(--[\w-]+)\s*:/gm),
    ([, reference, declaration]) => (reference ?? declaration)!,
  ),
}));

/** Properties declared or read by the standard theme fragments that paint this component family. */
export function themeVariables(meta: CatalogMeta | undefined): string[] {
  if (!meta) return [];
  const slots = componentSlots(meta).map(({ slot }) => slot);
  return [
    ...new Set(
      themeFragments.flatMap((fragment) =>
        slots.some((slot) => fragment.slots.has(slot)) ? fragment.variables : [],
      ),
    ),
  ].sort();
}
