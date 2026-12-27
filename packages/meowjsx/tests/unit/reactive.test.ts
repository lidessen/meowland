import { expect, test } from "bun:test";
import { createReactiveEffect } from "../../src/reactive";
import { batch, derived, mapSignal, signal, unwrap } from "../../src/signal";
import type { ReadableSignal } from "../../src/types";

function observeSubscriptions<T>(source: ReadableSignal<T>) {
  const subscribe = source.subscribe;
  const active = new Set<() => void>();
  source.subscribe = (listener) => {
    const unsubscribe = subscribe.call(source, listener);
    active.add(unsubscribe);
    return () => {
      active.delete(unsubscribe);
      unsubscribe();
    };
  };
  return active;
}

test("derived reuses reads when first attached and when reattached to unchanged sources", () => {
  const left = signal(1);
  const right = signal(2);
  const leftSubscriptions = observeSubscriptions(left);
  const rightSubscriptions = observeSubscriptions(right);
  let reads = 0;
  const sum = derived(() => {
    reads++;
    return unwrap(left) + unwrap(right);
  });
  const values: number[] = [];
  const notify = (value: number) => values.push(value);

  expect(sum.value).toBe(3);
  expect([leftSubscriptions.size, rightSubscriptions.size]).toEqual([0, 0]);
  const stop = sum.subscribe(notify);
  expect(reads).toBe(1);
  expect([leftSubscriptions.size, rightSubscriptions.size]).toEqual([1, 1]);
  stop();
  expect([leftSubscriptions.size, rightSubscriptions.size]).toEqual([0, 0]);

  const stopAgain = sum.subscribe(notify);
  expect(reads).toBe(1);
  batch(() => right.set(4));
  expect(values).toEqual([5]);
  expect(reads).toBe(2);
  stopAgain();

  batch(() => left.set(3));
  expect(reads).toBe(2);
  const stopAfterChange = sum.subscribe(notify);
  expect(reads).toBe(3);
  expect(sum.value).toBe(7);
  batch(() => right.set(5));
  expect(values).toEqual([5, 8]);
  expect(reads).toBe(4);
  stopAfterChange();
  expect([leftSubscriptions.size, rightSubscriptions.size]).toEqual([0, 0]);
});

test("derived refreshes a stale read before setting the initial notification baseline", () => {
  const source = signal(1);
  let reads = 0;
  const value = derived(() => {
    reads++;
    return source.value;
  });
  const values: number[] = [];

  expect(value.value).toBe(1);
  const stop = batch(() => {
    source.set(2);
    const unsubscribe = value.subscribe((next) => values.push(next));
    expect(reads).toBe(2);
    expect(value.value).toBe(2);
    expect(reads).toBe(2);
    return unsubscribe;
  });
  expect(values).toEqual([]);
  batch(() => source.set(3));
  expect(values).toEqual([3]);
  expect(reads).toBe(3);
  stop();
});

test("a downstream derived wakes its cached chain and tracks conditional source switches", () => {
  const condition = signal(true);
  const left = signal(1);
  const right = signal(10);
  const leftSubscriptions = observeSubscriptions(left);
  const rightSubscriptions = observeSubscriptions(right);
  let innerReads = 0;
  let outerReads = 0;
  const inner = derived(() => {
    innerReads++;
    return condition.value ? left.value : right.value;
  });
  const outer = derived(() => {
    outerReads++;
    return inner.value + 1;
  });
  const values: number[] = [];
  const notify = (value: number) => values.push(value);

  expect(outer.value).toBe(2);
  const stop = outer.subscribe(notify);
  expect([innerReads, outerReads]).toEqual([1, 1]);
  expect([leftSubscriptions.size, rightSubscriptions.size]).toEqual([1, 0]);
  stop();
  expect([leftSubscriptions.size, rightSubscriptions.size]).toEqual([0, 0]);

  const stopAgain = batch(() => {
    condition.set(false);
    return outer.subscribe(notify);
  });
  expect(values).toEqual([]);
  expect([innerReads, outerReads]).toEqual([2, 2]);
  expect(outer.value).toBe(11);
  expect([leftSubscriptions.size, rightSubscriptions.size]).toEqual([0, 1]);

  batch(() => left.set(2));
  expect([innerReads, outerReads]).toEqual([2, 2]);
  batch(() => right.set(20));
  expect([innerReads, outerReads]).toEqual([3, 3]);
  expect(values).toEqual([21]);
  stopAgain();
  expect([leftSubscriptions.size, rightSubscriptions.size]).toEqual([0, 0]);
});

test("effect reads and resubscriptions share each derived evaluation", () => {
  const source = signal(1);
  const subscriptions = observeSubscriptions(source);
  let reads = 0;
  const doubled = derived(() => {
    reads++;
    return source.value * 2;
  });
  const values: number[] = [];
  const stop = createReactiveEffect(() => {
    values.push(doubled.value);
  });

  expect(values).toEqual([2]);
  expect(reads).toBe(1);
  batch(() => source.set(2));
  expect(values).toEqual([2, 4]);
  expect(reads).toBe(2);
  expect(subscriptions.size).toBe(1);
  stop();
  expect(subscriptions.size).toBe(0);
});

test("a chain with a mapped dependency refreshes on attach and deduplicates notifications", () => {
  const source = signal(1);
  let offset = 0;
  const mapped = mapSignal(source, (value) => value + offset);
  let innerReads = 0;
  let outerReads = 0;
  const inner = derived(() => {
    innerReads++;
    return mapped.value;
  });
  const outer = derived(() => {
    outerReads++;
    return inner.value;
  });
  const values: number[] = [];

  expect(outer.value).toBe(1);
  offset = 1;
  const stop = outer.subscribe((value) => values.push(value));
  expect([innerReads, outerReads]).toEqual([3, 2]);
  offset = 0;
  batch(() => source.set(2));
  expect(values).toEqual([]);
  batch(() => source.set(3));
  expect(values).toEqual([3]);
  stop();
});

test("mapSignal maps external notifications per subscriber while derived deduplicates", () => {
  let current = 1;
  const listeners = new Set<(value: number) => void>();
  const external: ReadableSignal<number> = {
    get value() {
      return current;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
  let mappings = 0;
  const mapped = mapSignal(external, (value) => {
    mappings++;
    return value % 2;
  });
  let reads = 0;
  const parity = derived(() => {
    reads++;
    return mapped.value;
  });
  const values: number[] = [];
  const explicit: number[] = [];

  expect(parity.value).toBe(1);
  current = 2;
  const stop = parity.subscribe((value) => values.push(value));
  const stopMapped = mapped.subscribe((value) => explicit.push(value));
  expect(reads).toBe(2);
  expect(mappings).toBe(2);
  expect(listeners.size).toBe(2);

  batch(() => {
    for (const listener of listeners) listener(current);
  });
  expect(reads).toBe(3);
  expect(mappings).toBe(5);
  expect(values).toEqual([]);
  expect(explicit).toEqual([0]);

  batch(() => {
    current = 3;
    for (const listener of listeners) listener(current);
  });
  expect(values).toEqual([1]);
  expect(explicit).toEqual([0, 1]);
  stop();
  stopMapped();
  expect(listeners.size).toBe(0);
});

test("failed derived reads and first subscriptions retry without retaining dependencies", () => {
  const source = signal(1);
  const branch = signal(10);
  const sourceSubscriptions = observeSubscriptions(source);
  const branchSubscriptions = observeSubscriptions(branch);
  let fail = false;
  let reads = 0;
  const computed = derived(() => {
    reads++;
    const value = source.value;
    if (fail) throw new Error(String(branch.value));
    return value * 2;
  });
  const values: number[] = [];
  const notify = (value: number) => values.push(value);

  expect(computed.value).toBe(2);
  batch(() => source.set(2));
  fail = true;
  expect(() => computed.subscribe(notify)).toThrow("10");
  expect(() => computed.value).toThrow("10");
  expect(reads).toBe(3);
  expect([sourceSubscriptions.size, branchSubscriptions.size]).toEqual([0, 0]);

  fail = false;
  expect(computed.value).toBe(4);
  const stop = computed.subscribe(notify);
  expect(reads).toBe(4);
  batch(() => {
    source.set(3);
    fail = true;
    expect(() => computed.value).toThrow("10");
    expect([sourceSubscriptions.size, branchSubscriptions.size]).toEqual([1, 0]);
    fail = false;
  });
  expect(reads).toBe(6);
  expect(values).toEqual([6]);
  stop();
  expect([sourceSubscriptions.size, branchSubscriptions.size]).toEqual([0, 0]);
});

test("a failed upstream activation rolls back subscriptions already attached", () => {
  const source = signal(1);
  const subscriptions = observeSubscriptions(source);
  const mapped = mapSignal(source, (value) => value);
  let reads = 0;
  const inner = derived(() => {
    const value = mapped.value;
    if (++reads === 2) throw new Error("upstream activation failed");
    return value;
  });
  const outer = derived(() => source.value + inner.value);
  const values: number[] = [];
  const notify = (value: number) => values.push(value);

  expect(() => outer.subscribe(notify)).toThrow("upstream activation failed");
  expect(subscriptions.size).toBe(0);
  const stop = outer.subscribe(notify);
  expect(reads).toBe(4);
  batch(() => source.set(2));
  expect(values).toEqual([4]);
  stop();
  expect(subscriptions.size).toBe(0);
});

test("unwrap returns plain and nested values and terminates at the first repeated signal", () => {
  const plain = {};
  expect(unwrap(plain)).toBe(plain);
  expect(unwrap(signal(plain))).toBe(plain);
  expect(unwrap<unknown>(signal(signal(plain)))).toBe(plain);

  const self = signal<unknown>(undefined);
  self.value = self;
  expect(unwrap(self)).toBe(self);

  const first = signal<unknown>(undefined);
  const second = signal<unknown>(first);
  first.value = second;
  expect(unwrap(first)).toBe(first);
});

function externalSignal<T>(initial: T, emitOnSubscribe = false) {
  let value = initial;
  const listeners = new Set<(value: T) => void>();
  const source: ReadableSignal<T> = {
    get value() {
      return value;
    },
    subscribe(listener) {
      listeners.add(listener);
      if (emitOnSubscribe) listener(value);
      return () => listeners.delete(listener);
    },
  };
  return {
    source,
    listeners,
    emit(next: T) {
      value = next;
      for (const listener of listeners) listener(value);
    },
  };
}

test("derived tracks each unwrapped external layer and detaches replaced layers", () => {
  const left = externalSignal(1);
  const right = externalSignal(10);
  const middle = externalSignal(left.source);
  const outer = externalSignal(middle.source);
  const computed = derived(() => unwrap<unknown>(outer.source));
  const values: unknown[] = [];

  expect(unwrap<unknown>(outer.source)).toBe(1);
  expect(computed.value).toBe(1);
  expect([outer.listeners.size, middle.listeners.size, left.listeners.size]).toEqual([0, 0, 0]);
  batch(() => left.emit(2));
  expect(computed.value).toBe(2);

  const stop = computed.subscribe((value) => values.push(value));
  expect([outer.listeners.size, middle.listeners.size, left.listeners.size]).toEqual([1, 1, 1]);
  batch(() => left.emit(2));
  batch(() => left.emit(3));
  batch(() => middle.emit(right.source));
  expect([left.listeners.size, right.listeners.size]).toEqual([0, 1]);
  batch(() => left.emit(4));
  batch(() => outer.emit(externalSignal(left.source).source));
  expect([middle.listeners.size, right.listeners.size]).toEqual([0, 0]);
  expect(values).toEqual([3, 10, 4]);
  stop();
  expect([outer.listeners.size, left.listeners.size]).toEqual([0, 0]);
});

test("direct external value reads inside derived do not track", () => {
  const external = externalSignal(1);
  const trigger = signal(0);
  const computed = derived(() => trigger.value + external.source.value);
  const values: number[] = [];
  const stop = computed.subscribe((value) => values.push(value));

  batch(() => external.emit(2));
  expect(external.listeners.size).toBe(0);
  expect(values).toEqual([]);
  batch(() => trigger.set(1));
  expect(values).toEqual([3]);
  stop();
});

test("external unwrap snapshots in effects and stays live through a derived bridge", () => {
  const external = externalSignal(1, true);
  const snapshot: number[] = [];
  const stopSnapshot = createReactiveEffect(() => {
    snapshot.push(unwrap(external.source));
  });
  try {
    expect(external.listeners.size).toBe(0);
    batch(() => external.emit(2));
    expect(snapshot).toEqual([1]);
  } finally {
    stopSnapshot();
  }

  const live = derived(() => unwrap(external.source));
  const values: number[] = [];
  const stopLive = batch(() =>
    createReactiveEffect(() => {
      values.push(live.value);
    }),
  );
  expect(external.listeners.size).toBe(1);
  expect(values).toEqual([2]);
  batch(() => external.emit(3));
  expect(values).toEqual([2, 3]);
  expect(external.listeners.size).toBe(1);
  stopLive();
  expect(external.listeners.size).toBe(0);
});

test("derived unwrap stops reading at a repeated structural signal", () => {
  const reads: string[] = [];
  const first: ReadableSignal<unknown> = {
    get value() {
      reads.push("first");
      return second;
    },
    subscribe: () => () => {},
  };
  const second: ReadableSignal<unknown> = {
    get value() {
      reads.push("second");
      return first;
    },
    subscribe: () => () => {},
  };
  const firstSubscriptions = observeSubscriptions(first);
  const secondSubscriptions = observeSubscriptions(second);
  const cyclic = derived(() => unwrap(first));
  const stop = cyclic.subscribe(() => {});

  expect(cyclic.value).toBe(first);
  expect(reads).toEqual(["first", "second", "first", "second"]);
  expect([firstSubscriptions.size, secondSubscriptions.size]).toEqual([1, 1]);
  stop();
  expect([firstSubscriptions.size, secondSubscriptions.size]).toEqual([0, 0]);
});

test.each([
  new Error("subscribe failed"),
  new TypeError("Signal subscribe must return an unsubscribe function"),
])(
  "a failed external subscription rolls back the branch and batch siblings still refresh",
  (failure) => {
    const current = signal(1);
    const switchBranch = signal(false);
    const eager = externalSignal(2, true);
    const broken: ReadableSignal<number> = {
      value: 3,
      subscribe(listener) {
        listener(3);
        if (!(failure instanceof TypeError)) throw failure;
        return undefined as unknown as () => void;
      },
    };
    const computed = derived(() =>
      switchBranch.value ? unwrap(eager.source) + unwrap(broken) : current.value,
    );
    const values: number[] = [];
    const stop = computed.subscribe((value) => values.push(value));

    const sibling = signal(0);
    const siblingValues: number[] = [];
    const stopSibling = derived(() => sibling.value).subscribe((value) =>
      siblingValues.push(value),
    );
    expect(() =>
      batch(() => {
        switchBranch.set(true);
        sibling.set(1);
      }),
    ).toThrow(failure);
    expect(eager.listeners.size).toBe(0);
    expect(siblingValues).toEqual([1]);

    batch(() => {
      switchBranch.set(false);
      current.set(4);
    });
    expect(values).toEqual([4]);
    stopSibling();
    stop();
  },
);

test("synchronous replay of a read external value during subscribe does not refresh derived", () => {
  let attaches = 0;
  let runs = 0;
  const source: ReadableSignal<number> = {
    get value() {
      return 3;
    },
    subscribe(listener) {
      attaches++;
      if (attaches <= 10) listener(3);
      return () => {};
    },
  };
  const computed = derived(() => ({ count: unwrap(source) }));
  let stop!: () => void;

  batch(() => {
    stop = createReactiveEffect(() => {
      runs++;
      expect(computed.value.count).toBe(3);
    });
  });

  expect(attaches).toBe(1);
  expect(runs).toBe(1);
  stop();
});

test("a synchronous changed notification during external subscribe refreshes derived", () => {
  let current = 1;
  let attaches = 0;
  const source: ReadableSignal<number> = {
    get value() {
      return current;
    },
    subscribe(listener) {
      attaches++;
      current = 2;
      listener(current);
      return () => {};
    },
  };
  const computed = derived(() => unwrap(source));
  const values: number[] = [];
  let stop!: () => void;

  batch(() => {
    stop = computed.subscribe((value) => values.push(value));
  });

  expect(attaches).toBe(1);
  expect(values).toEqual([2]);
  stop();
});

test("external derived subscriptions keep normal notifications and unsubscribe cleanly", () => {
  let current = 1;
  let attaches = 0;
  let cleanups = 0;
  const listeners = new Set<(value: number) => void>();
  const source: ReadableSignal<number> = {
    get value() {
      return current;
    },
    subscribe(listener) {
      attaches++;
      listeners.add(listener);
      listener(current);
      return () => {
        listeners.delete(listener);
        cleanups++;
      };
    },
  };
  const computed = derived(() => unwrap(source));
  const values: number[] = [];
  let stop!: () => void;

  batch(() => {
    stop = computed.subscribe((value) => values.push(value));
  });
  expect(attaches).toBe(1);
  expect(cleanups).toBe(0);
  expect(values).toEqual([]);

  batch(() => {
    current = 2;
    for (const listener of listeners) listener(current);
  });
  expect(values).toEqual([2]);

  stop();
  expect(cleanups).toBe(1);
  expect(listeners.size).toBe(0);
});

test("repeated external reads record the latest value and failed subscriptions release it", () => {
  let current = 1;
  let attempts = 0;
  let reads = 0;
  const source: ReadableSignal<number> = {
    get value() {
      return current;
    },
    subscribe(listener) {
      attempts++;
      if (attempts === 1) {
        current = 2;
        listener(2);
        throw new Error("subscribe failed");
      }
      listener(current);
      return () => {};
    },
  };
  const computed = derived(() => {
    reads++;
    const first = unwrap(source);
    current = 2;
    return first + unwrap(source);
  });

  expect(() => computed.subscribe(() => {})).toThrow("subscribe failed");
  let stop!: () => void;
  batch(() => {
    stop = computed.subscribe(() => {});
  });
  expect(attempts).toBe(2);
  expect(reads).toBe(2);
  stop();
});
