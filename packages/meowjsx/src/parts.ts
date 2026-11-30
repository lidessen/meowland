import type { Cleanup, ComponentMeta } from "./types";

/** An opaque component and part identity carried by a host VNode. */
export interface PartDescriptor<Name extends string = string, Part extends string = string> {
  readonly component: Name;
  readonly part: Part;
  readonly componentProps?: Readonly<Record<string, unknown>>;
}

const descriptors = new WeakSet<object>();
const metadata = new WeakMap<PartDescriptor, ComponentMeta>();

/** Create a descriptor by stable component and part names. */
export function createPartDescriptor<Name extends string, Part extends string>(
  component: Name,
  part: Part,
  componentProps?: Readonly<Record<string, unknown>>,
  meta?: ComponentMeta,
): PartDescriptor<Name, Part> {
  const descriptor = Object.freeze({
    component,
    part,
    ...(componentProps === undefined ? {} : { componentProps }),
  });
  descriptors.add(descriptor);
  if (meta) metadata.set(descriptor, meta);
  return descriptor;
}

export function isPartDescriptor(value: unknown): value is PartDescriptor {
  return typeof value === "object" && value !== null && descriptors.has(value);
}

export function getPartMeta(part: PartDescriptor): ComponentMeta | undefined {
  return metadata.get(part);
}

/** The CSS slot for a component part. DOM consumers use the descriptor for identity. */
export function partSlot({ component, part }: PartDescriptor): string {
  return part === "root"
    ? component
    : `${component}-${part.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`;
}

export type RefCleanup = () => void | { readonly then?: never };
export type RefCallback<TNode> = (node: TNode) => void | RefCleanup;
const composedPart = Symbol("meowjsx.composedPart");
interface ComposedPartRef {
  readonly [composedPart]: PartDescriptor;
}

/** Project the enclosing part onto the element returned by a render callback. */
export function composePartRef(part: PartDescriptor): ComposedPartRef {
  if (!isPartDescriptor(part)) throw new Error("meowjsx cannot compose an invalid part descriptor");
  return Object.freeze({ [composedPart]: part });
}

export type RefBinding<TNode> =
  | RefCallback<TNode>
  | PartDescriptor
  | ComposedPartRef
  | false
  | null
  | undefined
  | readonly RefBinding<TNode>[];

const normalizedRef = Symbol("meowjsx.normalized-ref");
export interface NormalizedRef<TNode = unknown> {
  readonly [normalizedRef]: true;
  readonly callbacks: readonly RefCallback<TNode>[];
}

/** Flatten refs and resolve the outermost explicitly composed part before hooks. */
export function normalizeRefBinding<TNode>(value: unknown): {
  readonly ref?: NormalizedRef<TNode>;
  readonly part?: PartDescriptor;
  readonly appearanceParts?: readonly PartDescriptor[];
} {
  const callbacks: RefCallback<TNode>[] = [];
  let part: PartDescriptor | undefined;
  const projected: PartDescriptor[] = [];
  const visit = (entry: unknown): void => {
    if (entry === undefined || entry === null || entry === false) return;
    if (Array.isArray(entry)) {
      for (const nested of entry) visit(nested);
      return;
    }
    if (isPartDescriptor(entry)) {
      if (part && (part.component !== entry.component || part.part !== entry.part))
        throw new Error("meowjsx host refs cannot bind multiple distinct parts");
      if (!part || (part.componentProps === undefined && entry.componentProps !== undefined))
        part = entry;
      return;
    }
    if (typeof entry === "object" && Object.hasOwn(entry, composedPart)) {
      projected.push((entry as ComposedPartRef)[composedPart]);
      return;
    }
    if (typeof entry === "function") {
      callbacks.push(entry as RefCallback<TNode>);
      return;
    }
    throw new Error("meowjsx ref bindings must be callbacks, part descriptors, or nested arrays");
  };
  visit(value);
  const primary = projected.at(-1) ?? part;
  const appearance = new Map<string, PartDescriptor>();
  if (primary && projected.length) {
    const primarySlot = partSlot(primary);
    for (const candidate of part ? [part, ...projected] : projected) {
      const slot = partSlot(candidate);
      if (slot !== primarySlot) appearance.set(slot, candidate);
    }
  }
  return {
    ...(callbacks.length > 0
      ? {
          ref: Object.freeze({
            [normalizedRef]: true as const,
            callbacks: Object.freeze(callbacks),
          }),
        }
      : {}),
    ...(primary ? { part: primary } : {}),
    ...(appearance.size ? { appearanceParts: Object.freeze([...appearance.values()]) } : {}),
  };
}

export function isNormalizedRef(value: unknown): value is NormalizedRef {
  return (
    typeof value === "object" &&
    value !== null &&
    Object.hasOwn(value, normalizedRef) &&
    (value as NormalizedRef)[normalizedRef] === true
  );
}

/** Invoke callbacks in order and release their successful cleanups in reverse order. */
export function mountRefBindings<TNode>(ref: NormalizedRef<TNode>, node: TNode): Cleanup {
  const cleanups: RefCleanup[] = [];
  let active = true;
  const release: Cleanup = () => {
    if (!active) return;
    active = false;
    let firstError: unknown;
    let failed = false;
    for (let index = cleanups.length - 1; index >= 0; index -= 1) {
      try {
        cleanups[index]!();
      } catch (error) {
        if (!failed) {
          failed = true;
          firstError = error;
        }
      }
    }
    cleanups.length = 0;
    if (failed) throw firstError;
  };
  try {
    for (const callback of ref.callbacks) {
      const cleanup = callback(node);
      if (typeof cleanup === "function") cleanups.push(cleanup as RefCleanup);
    }
  } catch (error) {
    try {
      release();
    } catch {
      // Keep the callback failure primary while attempting every rollback cleanup.
    }
    throw error;
  }
  return release;
}
