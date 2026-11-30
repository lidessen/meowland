import type { ReadableSignal } from "../src/signal";

const lateAttributes = new WeakSet<object>();

/** Read a cross-part attribute after the static render has visited all sibling parts. */
export function deferStaticAttribute<T>(source: ReadableSignal<T>): ReadableSignal<T> {
  const binding: ReadableSignal<T> = {
    get value() {
      return source.value;
    },
    subscribe(listener) {
      return source.subscribe(listener);
    },
  };
  lateAttributes.add(binding);
  return binding;
}

export function isLateStaticAttribute(value: unknown): value is ReadableSignal<unknown> {
  return typeof value === "object" && value !== null && lateAttributes.has(value);
}
