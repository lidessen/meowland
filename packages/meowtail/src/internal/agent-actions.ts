import { getPartMeta, type PartDescriptor } from "meowjsx";
import type { JsonValue } from "meowjsx/json";
import { getElementPart } from "meowjsx/web";

declare module "meowjsx" {
  interface ComponentToolMeta {
    /** Finite controller actions available to the agent bridge. */
    agent?: readonly string[];
  }
}

type ActionHandler = (value?: JsonValue) => boolean;
const bindings = new WeakMap<Element, ReadonlyMap<string, ActionHandler>>();

/** Bind only actions declared by the element's primary semantic component. */
export function bindAgentActions(
  element: Element,
  part: PartDescriptor,
  actions: Readonly<Record<string, ActionHandler>>,
): (() => void) | undefined {
  if (getElementPart(element) !== part) return undefined;
  const declared = getPartMeta(part)?.agent ?? [];
  const bound = new Map<string, ActionHandler>();
  for (const name of declared) {
    if (Object.hasOwn(actions, name)) bound.set(name, actions[name]!);
  }
  if (!bound.size) return undefined;
  bindings.set(element, bound);
  return () => {
    if (bindings.get(element) === bound) bindings.delete(element);
  };
}

export function getAgentActions(element: Element): ReadonlyMap<string, ActionHandler> | undefined {
  return bindings.get(element);
}
