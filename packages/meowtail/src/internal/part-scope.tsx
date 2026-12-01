import {
  composePartRef,
  createContext,
  h,
  useContext,
  type Child,
  type Props,
  type PartDescriptor,
} from "meowjsx";

/** Props every composition part takes: a host element through `render`, plus element props. */
export interface PartProps extends Props {
  render?: (props: Props) => Child;
}

/**
 * Lets a component expose some of its own `meta.parts` as public part components. The owner
 * provides its part descriptors to its subtree; each part component reads them during setup, so
 * the slot, descriptor and theme rules stay those of the owner's part. A part outside its owner
 * throws, as the PageHeader and WorkCard families do.
 */
export function createPartScope<Parts extends object>(owner: string) {
  const scope = createContext<Parts | null>(null);
  return {
    Provider: scope.Provider,
    /** Renders the owner's part `name` as `tag`, or as the host's `render` element. */
    part(name: keyof Parts, tag: string, { render, ref, ...props }: PartProps): Child {
      const parts = useContext(scope);
      if (!parts) throw new Error(`${owner} parts require ${owner}`);
      const bindings: Props = {
        ...props,
        ref: [composePartRef(parts[name] as unknown as PartDescriptor), ref],
      };
      return render ? render(bindings) : h(tag, bindings);
    },
  };
}

/**
 * Lifts the direct children made by the given part components out of `children`, so an owner can
 * lay a region outside its content wrapper whatever order the author wrote them in. It returns
 * the elements of each component, in the order the components are given, and every other child
 * (an omitted, `undefined` child is not one).
 * A part wrapped in another element or a Fragment is not lifted and stays in `rest`.
 */
export function takeParts<const Types extends readonly unknown[]>(
  children: Child,
  ...types: Types
): { parts: { [Index in keyof Types]: Child[] }; rest: Child[] } {
  const parts = types.map((): Child[] => []);
  const rest: Child[] = [];
  for (const child of ([] as Child[]).concat(children).flat(Infinity as 1)) {
    if (child === undefined) continue;
    const index =
      typeof child === "object" && child !== null && "type" in child
        ? types.indexOf(child.type)
        : -1;
    (index < 0 ? rest : parts[index]!).push(child);
  }
  return { parts: parts as { [Index in keyof Types]: Child[] }, rest };
}
