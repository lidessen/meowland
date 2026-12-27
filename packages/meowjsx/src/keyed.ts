import { outsideComponentBody } from "./context";
import { isSignal } from "./reactive";
import type { Child, Key, MaybeSignal, ReadableSignal } from "./types";

const keyedBrand = Symbol("meowjsx.keyed");

export interface KeyedChild<T> {
  readonly [keyedBrand]: true;
  readonly items: MaybeSignal<readonly T[]>;
  readonly key: (item: T) => Key;
  readonly render: (item: ReadableSignal<T>) => Child;
}

/** Keep rows mounted by identity. The callback constructs children, not a lifecycle scope. */
export function keyed<T>(
  items: MaybeSignal<readonly T[]>,
  key: (item: T) => Key,
  render: (item: ReadableSignal<T>) => Child,
): KeyedChild<T> {
  return {
    [keyedBrand]: true,
    items,
    key: (item) => outsideComponentBody(() => key(item)),
    render: (row) => outsideComponentBody(() => render(row)),
  };
}

export function isKeyedChild(value: unknown): value is KeyedChild<unknown> {
  return typeof value === "object" && value !== null && keyedBrand in value;
}

export function readKeyedItems<T>(
  child: KeyedChild<T>,
  items: readonly T[] = isSignal<readonly T[]>(child.items) ? child.items.value : child.items,
): readonly T[] {
  if (!Array.isArray(items)) throw new Error("Keyed children require an array");
  return items;
}

export function checkKeyedKey(key: Key, seen: Set<Key>): Key {
  if (typeof key !== "string" && (typeof key !== "number" || !Number.isFinite(key)))
    throw new Error("Keyed children require string or finite number keys");
  if (seen.has(key)) throw new Error("Keyed children require unique keys");
  seen.add(key);
  return key;
}

/** Shared admission for target mounting and static HTML; invalid keys never alter rows. */
export function readKeyedEntries<T>(
  child: KeyedChild<T>,
  items?: readonly T[],
): readonly { key: Key; value: T }[] {
  const seen = new Set<Key>();
  return readKeyedItems(child, items).map((value) => ({
    key: checkKeyedKey(child.key(value), seen),
    value,
  }));
}
