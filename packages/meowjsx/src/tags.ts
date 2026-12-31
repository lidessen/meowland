import { isPropsObject } from "./guard";
import { claimRealmModule } from "./realm";
import { h } from "./vnode";
import type { Child, Component, Props, VNode } from "./types";

claimRealmModule("tags", {});

export type Tag<PropsType extends object = Props> = {
  (props?: PropsType | null, ...children: Child[]): VNode;
  (...children: Child[]): VNode;
};

export type ComponentTag<C extends Component<any, any>> = Tag<
  Parameters<C> extends [] ? Props : Parameters<C>[0] & object
>;

function createTag(type: string | Component<any, any>): (...args: unknown[]) => VNode {
  return (...args: unknown[]): VNode => {
    const props = isPropsObject(args[0]) ? (args.shift() as Props) : null;
    return h(type as any, props, ...(args as Child[]));
  };
}

/** Wrap a component so its props are optional and detectable around children. */
export function tag<C extends Component<any, any>>(component: C): ComponentTag<C> {
  return createTag(component) as ComponentTag<C>;
}

export type Tags = { readonly [name: string]: Tag };

const cache = new Map<string, Tag>();

export const tags: Tags = new Proxy(Object.create(null) as Tags, {
  get(target, property, receiver) {
    if (typeof property !== "string") return Reflect.get(target, property, receiver);
    let entry = cache.get(property);
    if (!entry) {
      entry = createTag(property) as Tag;
      cache.set(property, entry);
    }
    return entry;
  },
  has(_target, property) {
    return typeof property === "string";
  },
});
