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

/** Index the properties declared or read by rules that paint each slot. */
export function indexThemeVariables(cssText: string): Readonly<Record<string, string[]>> {
  const bySlot = new Map<string, Set<string>>();
  for (const fragment of ruleBlocks(cssText)) {
    for (const slot of fragment.slots) {
      const variables = bySlot.get(slot) ?? new Set<string>();
      for (const variable of fragment.variables) variables.add(variable);
      bySlot.set(slot, variables);
    }
  }
  return Object.fromEntries([...bySlot].map(([slot, variables]) => [slot, [...variables].sort()]));
}

/** Properties declared or read by rules that paint the supplied slots. */
export function variablesForSlots(
  index: Readonly<Record<string, string[]>>,
  slots: readonly string[],
): string[] {
  return [
    ...new Set(slots.flatMap((slot) => (Object.hasOwn(index, slot) ? index[slot]! : []))),
  ].sort();
}

export function extractThemeVariables(cssText: string, slots: readonly string[]): string[] {
  return variablesForSlots(indexThemeVariables(cssText), slots);
}
