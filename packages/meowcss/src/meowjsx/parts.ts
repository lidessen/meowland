import {
  createPartDescriptor,
  getPartMeta,
  partSlot,
  type Component,
  type ComponentMeta,
  type PartDescriptor,
  type Props,
  type RuntimePlugin,
} from "meowjsx";
import { isSignal, type MaybeSignal, type ReadableSignal } from "meowjsx/signal";
import type { Options } from "../values";

export type StyleOptionValues<O extends Options<any>> = {
  [K in keyof O["axes"]]?: MaybeSignal<O["axes"][K][number] | undefined>;
};

export type ThemedProps<O extends Options<any>> = StyleOptionValues<O>;
export type StyleAttributes = Record<string, MaybeSignal<string>>;

type Selected<O extends Options<any>> = {
  [K in keyof O["axes"]]: O["axes"][K][number];
};
export interface StylePropsBinding<O extends Options<any> = Options<any>> {
  readonly options: O;
  readonly defaults: Selected<O>;
  readonly parts: readonly string[];
}

/* @__NO_SIDE_EFFECTS__ */
export function defineStyleProps<O extends Options<any>>(
  options: O,
  config: {
    defaults: Selected<NoInfer<O>>;
    parts?: readonly string[];
  },
): StylePropsBinding<O> {
  const fields = Object.keys(options.axes);
  if (Object.keys(config.defaults).some((field) => !fields.includes(field)))
    throw new Error("Unknown style default");
  for (const field of fields) {
    if (!options.axes[field].includes(config.defaults[field]))
      throw new Error(`Missing or invalid default: ${field}`);
  }
  return Object.freeze({
    options,
    defaults: Object.freeze({ ...config.defaults }),
    parts: Object.freeze([...(config.parts ?? ["root"])]),
  });
}

type ComponentWithMeta = Component<any, any> & {
  readonly meta: ComponentMeta;
};
type ComponentName<C> = C extends {
  readonly meta: { readonly name: infer Name extends string };
}
  ? Name
  : never;
type ComponentParts<C> = C extends {
  readonly meta: { readonly parts: readonly (infer Part extends string)[] };
}
  ? Part
  : never;
export type Parts<C> = {
  readonly [Part in ComponentParts<C>]: PartDescriptor<ComponentName<C>, Part>;
};

/** Creates type-checked, runtime-lazy descriptors for a component's declared parts. */
/* @__NO_SIDE_EFFECTS__ */
export function parts<C extends ComponentWithMeta>(componentName: ComponentName<C>): Parts<C> {
  return new Proxy(Object.create(null) as Parts<C>, {
    get(_target, property) {
      if (typeof property !== "string") return undefined;
      return createPartDescriptor(componentName, property);
    },
  });
}

function derived<T>(sources: readonly unknown[], read: () => T): MaybeSignal<T> {
  const signals = [...new Set(sources.filter(isSignal))];
  if (!signals.length) return read();
  return {
    get value() {
      return read();
    },
    subscribe(listener) {
      let previous = read();
      const update = () => {
        const value = read();
        if (value !== previous) {
          previous = value;
          listener(value);
        }
      };
      const cleanups = signals.map((source) => source.subscribe(update));
      return () => cleanups.forEach((cleanup) => cleanup());
    },
  } as ReadableSignal<T>;
}

function selectedValue(
  explicit: unknown,
  original: unknown,
  fallback: string,
  choices: readonly string[],
  field: string,
): MaybeSignal<string> {
  return derived([explicit, original], () => {
    const local = isSignal(explicit) ? explicit.value : explicit;
    const input = isSignal(original) ? original.value : original;
    const value = local !== undefined ? local : input !== undefined ? input : fallback;
    if (typeof value !== "string" || !choices.includes(value))
      throw new Error(`Invalid style option ${field}: ${String(value)}`);
    return value;
  });
}

/**
 * Computes the `data-option-*` attributes for one style binding from explicit values, an optional
 * inherited carrier snapshot and the binding defaults. The result is stateless and never touches
 * the DOM or a component registry; Signal inputs become reactive attribute values.
 */
/* @__NO_SIDE_EFFECTS__ */
export function optionAttributes<O extends Options<any>>(
  binding: StylePropsBinding<O>,
  values?: StyleOptionValues<O> | Readonly<Record<string, unknown>>,
  inherited?: Readonly<Record<string, unknown>>,
): StyleAttributes {
  const provided = values as Readonly<Record<string, unknown>> | undefined;
  const defaults = binding.defaults as Readonly<Record<string, string>>;
  const attributes: StyleAttributes = {};
  for (const [field, choices] of Object.entries(binding.options.axes)) {
    attributes[binding.options.attribute(field)] = selectedValue(
      provided?.[field],
      inherited?.[field],
      defaults[field]!,
      choices as readonly string[],
      field,
    );
  }
  return attributes;
}

interface ResolvedStyleProps {
  readonly attributes: StyleAttributes;
  readonly consumed: readonly string[];
}

function resolveStyleProps(
  identities: readonly PartDescriptor[],
  props: Readonly<Record<string, unknown>>,
): ResolvedStyleProps {
  const attributes: StyleAttributes = {};
  const appearances = identities.slice(0, -1);
  if (appearances.length) attributes["data-meowcss-part"] = appearances.map(partSlot).join(" ");
  const remaining: Record<string, unknown> = { ...props };
  const consumed: string[] = [];
  for (const identity of identities) {
    const metadata = getPartMeta(identity);
    const binding = metadata?.style as StylePropsBinding | undefined;
    if (!metadata || !binding) continue;
    const declared = new Set(metadata.parts);
    for (const part of binding.parts)
      if (!declared.has(part)) throw new Error(`Unknown bound part: ${part}`);
    const bound = binding.parts.includes(identity.part);
    const explicit: Record<string, unknown> = {};
    for (const field of Object.keys(binding.options.axes)) {
      explicit[field] = remaining[field];
      delete remaining[field];
      if (!consumed.includes(field)) consumed.push(field);
    }
    if (bound)
      Object.assign(attributes, optionAttributes(binding, explicit, identity.componentProps));
  }
  return { attributes, consumed };
}

/**
 * Stateless replacement for the runtime style plugin: the last descriptor is the carrier part and
 * any earlier descriptors are composed appearance parts. Returns `data-option-*` attributes and,
 * for composed parts, `data-meowcss-part` without registering a global `runtime.use()` plugin.
 */
/* @__NO_SIDE_EFFECTS__ */
export function styleProps(
  identities: PartDescriptor | readonly PartDescriptor[],
  props: Readonly<Record<string, unknown>> = {},
): StyleAttributes {
  const list = Array.isArray(identities) ? identities : [identities as PartDescriptor];
  if (!list.length) throw new Error("Expected at least one part descriptor");
  return resolveStyleProps(list, props).attributes;
}

/**
 * Applies style options from the component that declared the part, and writes
 * `data-meowcss-part` for the inner parts a composed part (`composePartRef`) also styles.
 * MeowJSX only exposes those parts as `appearanceParts` on the vnode. The pure `styleProps`
 * helper computes the same attributes for components that emit them directly.
 */
export function createStylePropsPlugin(): RuntimePlugin {
  return {
    name: "meowtail-style-props",
    enforce: "pre",
    render({ vnode }, next) {
      if (!vnode.componentPart) return next(vnode);
      const identities = vnode.appearanceParts
        ? [...vnode.appearanceParts, vnode.componentPart]
        : [vnode.componentPart];
      const resolved = resolveStyleProps(identities, vnode.props);
      if (!resolved.consumed.length && !Object.keys(resolved.attributes).length) return next(vnode);
      const props: Props = { ...vnode.props };
      for (const field of resolved.consumed) delete props[field];
      Object.assign(props, resolved.attributes);
      return next({ ...vnode, props });
    },
  };
}

export type { PartDescriptor };
