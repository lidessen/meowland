import { partSlot } from "meowjsx/runtime";
import { chatStyles, defineMeowtailTheme } from "meowtail/theme";
import type { CatalogMeta } from "./catalog";

export function componentSlots(meta: CatalogMeta): { part: string; slot: string }[] {
  return meta.parts.map((part) => ({ part, slot: partSlot({ component: meta.name, part }) }));
}

/**
 * The rule blocks of a theme that carries every family, each with the slots its prelude names and
 * the custom properties it declares or reads, nested blocks included.
 */
function ruleBlocks(cssText: string): { slots: Set<string>; variables: string[] }[] {
  const text = cssText.replace(/\/\*[\s\S]*?\*\//g, "");
  const blocks: { slots: Set<string>; variables: string[] }[] = [];
  const open: { prelude: string; start: number }[] = [];
  let boundary = 0;
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (char === "{") {
      open.push({ prelude: text.slice(boundary, index), start: index + 1 });
      boundary = index + 1;
    } else if (char === "}") {
      const block = open.pop();
      boundary = index + 1;
      if (!block) continue;
      const slots = new Set(
        Array.from(block.prelude.matchAll(/\[data-slot="([\w-]+)"\]/g), ([, slot]) => slot!),
      );
      if (!slots.size) continue;
      const body = text.slice(block.start, index);
      blocks.push({
        slots,
        variables: Array.from(
          body.matchAll(/(?:var\(\s*)(--[\w-]+)|(?:^|[;{])\s*(--[\w-]+)\s*:/gm),
          ([, reference, declaration]) => (reference ?? declaration)!,
        ),
      });
    } else if (char === ";") boundary = index + 1;
  }
  return blocks;
}

const themeFragments = ruleBlocks(defineMeowtailTheme({ families: [chatStyles] }).cssText);

/** Properties declared or read by the theme rules that paint this component family. */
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
