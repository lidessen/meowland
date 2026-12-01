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
