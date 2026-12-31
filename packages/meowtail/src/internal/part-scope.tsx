import {
  composePartRef,
  createContext,
  h,
  useContext,
  type Child,
  type Props,
  type PartDescriptor,
} from "meowjsx";
import { attachPartAttributes } from "./part-attributes";

/** Props every composition part takes: a host element through `render`, plus element props. */
export interface PartProps extends Props {
  render?: (props: Props) => Child;
}

/** Whether development-only checks run: everywhere except an explicit production build. */
export function development(): boolean {
  return (
    (globalThis as { process?: { env?: { NODE_ENV?: string } } }).process?.env?.NODE_ENV !==
    "production"
  );
}

/** Warn when controlled and default ownership are passed together. */
export function warnControlledConflict(
  name: string,
  prop: string,
  defaultProp: string,
  value: unknown,
  defaultValue: unknown,
  owner = "state",
): void {
  if (development() && value !== undefined && defaultValue !== undefined)
    console.warn(`${name} received both ${prop} and ${defaultProp}; ${prop} owns the ${owner}.`);
}

/** Warn after mount when the bound native control still has no accessible name. */
export function warnWhenUnnamed(
  control: HTMLInputElement | null,
  when: () => boolean,
  message: string,
): void {
  if (!development()) return;
  queueMicrotask(() =>
    queueMicrotask(() => {
      if (
        when() &&
        control?.isConnected &&
        !control.labels?.length &&
        !control.getAttribute("aria-label") &&
        !control.getAttribute("aria-labelledby")
      )
        console.warn(message);
    }),
  );
}

/** Like `createPartScope`, for part families whose parts also receive a scoped value. */
interface StatePartInput<State> extends Omit<PartProps, "render" | "ref"> {
  render?: (props: Props, state: State) => Child;
  ref?: Props["ref"];
}

export function createStatePartScope<Value extends { parts: object; state: unknown }>(
  owner: string,
) {
  const scope = createContext<Value | null>(null);
  const use = () => {
    const value = useContext(scope);
    if (!value) throw new Error(`${owner} parts require ${owner}`);
    return value;
  };
  const part = (
    name: keyof Value["parts"],
    tag: string,
    input: StatePartInput<Value["state"]>,
  ): Child => {
    const { render, ref, ...props } = input;
    const value = use();
    const bindings: Props = {
      ...(props as Props),
      ref: [
        composePartRef((value.parts as Record<string, unknown>)[name as string] as PartDescriptor),
        ref,
      ],
    };
    attachPartAttributes(bindings, props);
    return render ? render(bindings, value.state) : h(tag, bindings);
  };
  return { Provider: scope.Provider, use, peek: () => useContext(scope), part };
}

/**
 * Lets a component expose some of its own `meta.parts` as public part components. The owner
 * provides its part descriptors to its subtree; each part component reads them during setup, so
 * the slot, descriptor and theme rules stay those of the owner's part. A part outside its owner
 * throws, as the PageHeader and WorkCard families do.
 *
 * Parts the owner lifts out of its children by `takeParts` are rendered with `lifted` and
 * placed inside the owner's `Lift` region. A lifted part that renders anywhere else, because it
 * was wrapped in an element, a Fragment or a Signal, would silently stay in the owner's content
 * instead of its region, so in development it throws and names the part and its owner.
 */
export function createPartScope<Parts extends object>(owner: string) {
  const scope = createContext<Parts | null>(null);
  const region = createContext<Parts | null>(null);
  const use = (): Parts => {
    const parts = useContext(scope);
    if (!parts) throw new Error(`${owner} parts require ${owner}`);
    return parts;
  };
  /** Renders the owner's part `name` as `tag`, or as the host's `render` element. */
  const part = (name: keyof Parts, tag: string, { render, ref, ...props }: PartProps): Child => {
    const bindings: Props = {
      ...props,
      ref: [composePartRef(use()[name] as unknown as PartDescriptor), ref],
    };
    attachPartAttributes(bindings, props);
    return render ? render(bindings) : h(tag, bindings);
  };
  return {
    Provider: scope.Provider,
    use,
    peek: () => useContext(scope),
    part,
    /**
     * Marks the owner's lifted parts as correctly placed. Give it the owner's `parts` when no
     * `Provider` wraps it already; inside a `Provider` it reads them from there.
     */
    Lift({ parts, children }: { parts?: Parts; children?: Child }): Child {
      const own = parts ?? useContext(scope);
      if (!own) throw new Error(`${owner} parts require ${owner}`);
      return h(scope.Provider, {
        value: own,
        children: h(region.Provider, { value: own, children }),
      });
    },
    /**
     * Renders the lifted part `name` like `part`, after checking the owner placed it. `name` is
     * the part key; the component is named by the owner and the capitalized key (`SidebarHeader`).
     */
    lifted(name: keyof Parts & string, tag: string, props: PartProps): Child {
      const parts = useContext(scope);
      if (!parts || (useContext(region) !== parts && development()))
        throw new Error(
          `${owner}${name[0]!.toUpperCase()}${name.slice(1)} must be a direct child of ${owner}`,
        );
      return part(name, tag, props);
    },
  };
}

/**
 * Lifts the direct children made by the given part components out of `children`, so an owner can
 * lay a region outside its content wrapper whatever order the author wrote them in. It returns
 * the elements of each component, in the order the components are given, and every other child
 * (an omitted, `undefined` child is not one).
 * A part wrapped in another element, a Fragment or a Signal is not lifted and stays in `rest`;
 * the part itself reports that in development (see `createPartScope`).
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

/**
 * For an owner that renders only its lifted parts: in development, throws when `rest` (what
 * `takeParts` left over) holds anything that would render, because the owner would drop it before
 * its setup runs and a misplaced part could never report itself. Omitted, `null`, boolean and
 * empty-string children render nothing and are accepted.
 */
export function rejectUnliftedChildren(
  owner: string,
  accepted: readonly string[],
  rest: readonly Child[],
): void {
  if (!development()) return;
  if (rest.every((child) => child === null || typeof child === "boolean" || child === "")) return;
  throw new Error(
    `${owner} renders only ${accepted.join(", ")} as direct children; ` +
      "other children, including a part wrapped in an element, a Fragment or a Signal, would be dropped",
  );
}
