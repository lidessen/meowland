import type { SignalLike } from "meowjsx/renderer";

export function externalSignal<T>(current: T) {
  const listeners = new Set<(value: T) => void>();
  let subscriptions = 0;
  return {
    listeners,
    get subscriptions() {
      return subscriptions;
    },
    get value() {
      return current;
    },
    subscribe(listener) {
      subscriptions++;
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    set(next: T) {
      current = next;
      for (const listener of listeners) listener(next);
    },
  } satisfies SignalLike<T> & { listeners: typeof listeners; readonly subscriptions: number; set(next: T): void };
}
