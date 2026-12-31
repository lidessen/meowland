import { isPartDescriptor, partSlot, type PartDescriptor, type Props } from "meowjsx";
import { styleProps } from "meowcss/meowjsx";

interface PartSelection {
  readonly primary?: PartDescriptor;
  readonly appearances: readonly PartDescriptor[];
}

function selectParts(ref: unknown): PartSelection {
  let primaryPlain: PartDescriptor | undefined;
  const projected: PartDescriptor[] = [];
  const visit = (entry: unknown): void => {
    if (entry === undefined || entry === null || entry === false) return;
    if (Array.isArray(entry)) {
      for (const nested of entry) visit(nested);
      return;
    }
    if (isPartDescriptor(entry)) {
      if (
        primaryPlain &&
        (primaryPlain.component !== entry.component || primaryPlain.part !== entry.part)
      )
        throw new Error("meowjsx host refs cannot bind multiple distinct parts");
      if (
        !primaryPlain ||
        (primaryPlain.componentProps === undefined && entry.componentProps !== undefined)
      )
        primaryPlain = entry;
      return;
    }
    if (typeof entry === "function") return;
    if (typeof entry !== "object") return;
    for (const symbol of Object.getOwnPropertySymbols(entry)) {
      const value = (entry as Record<symbol, unknown>)[symbol];
      if (isPartDescriptor(value)) {
        projected.push(value);
        return;
      }
    }
  };
  visit(ref);
  const primary = projected.at(-1) ?? primaryPlain;
  const appearances = new Map<string, PartDescriptor>();
  if (primary && projected.length) {
    const primarySlot = partSlot(primary);
    for (const candidate of primaryPlain ? [primaryPlain, ...projected] : projected) {
      const slot = partSlot(candidate);
      if (slot !== primarySlot) appearances.set(slot, candidate);
    }
  }
  return { ...(primary ? { primary } : {}), appearances: [...appearances.values()] };
}

/**
 * Complete slot, composed-part and style-option attributes for one host ref binding. The result
 * matches the stateless MeowCSS helpers, so a component carries its own `data-slot`,
 * `data-meowcss-part` and `data-option-*` values without installing `createMeowtail()`.
 */
export function partAttributes(ref: unknown, explicit?: Readonly<Record<string, unknown>>): Props {
  const { primary, appearances } = selectParts(ref);
  if (!primary) return {};
  const identities = [...appearances, primary];
  const attributes = styleProps(identities, explicit ?? {});
  return {
    "data-slot": partSlot(primary),
    ...attributes,
  } as Props;
}

/** Writes the complete part attributes onto compacted component bindings in place. */
export function attachPartAttributes(
  bindings: Props,
  explicit?: Readonly<Record<string, unknown>>,
): Props {
  const attributes = partAttributes(bindings.ref, explicit);
  for (const [name, value] of Object.entries(attributes))
    (bindings as Record<string, unknown>)[name] = value;
  return bindings;
}
