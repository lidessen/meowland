import { outsideComponentBody } from "./context";
import type { Cleanup, Effect, MaybeSignal, ReadableSignal, WritableSignal } from "./types";

type Job = () => void;
type ReactiveEffectState = {
  dependencies: Set<ReadableSignal<unknown>>;
  subscriptions: Cleanup[];
  stopped: boolean;
  scheduled: boolean;
};

/**
 * The host microtask queue is the one host capability core scheduling needs.
 * It is declared here rather than pulled from a DOM or Node lib so the core
 * typecheck stays free of platform libs.
 */
declare const queueMicrotask: (callback: () => void) => void;

const versions = new WeakMap<ReadableSignal<unknown>, () => number | undefined>();
const pendingJobs = new Set<Job>();
let flushScheduled = false;
let batchDepth = 0;
let activeEffect: ReactiveEffectState | undefined;

function flushJobs(): void {
  flushScheduled = false;
  while (pendingJobs.size > 0) {
    const jobs = [...pendingJobs];
    pendingJobs.clear();
    for (const job of jobs) outsideComponentBody(job);
  }
}

function schedule(job: Job): void {
  pendingJobs.add(job);
  if (batchDepth > 0 || flushScheduled) return;
  flushScheduled = true;
  queueMicrotask(flushJobs);
}

function trackSignal(source: ReadableSignal<unknown>): void {
  activeEffect?.dependencies.add(source);
}

export function batch<T>(run: () => T): T {
  batchDepth += 1;
  try {
    return run();
  } finally {
    batchDepth -= 1;
    if (batchDepth === 0 && pendingJobs.size > 0) flushJobs();
  }
}

export function signal<T>(initialValue: T): WritableSignal<T> {
  let value = initialValue;
  let version = 0;
  const subscribers = new Set<(value: T) => void>();

  const notify = (): void => {
    for (const listener of Array.from(subscribers)) listener(value);
  };

  const source: WritableSignal<T> = {
    get value(): T {
      trackSignal(source);
      return value;
    },
    set value(next: T) {
      if (Object.is(value, next)) return;
      value = next;
      version += 1;
      schedule(notify);
    },
    set(next: T): void {
      if (Object.is(value, next)) return;
      value = next;
      version += 1;
      schedule(notify);
    },
    update(updater: (previous: T) => T): void {
      const next = updater(value);
      if (Object.is(value, next)) return;
      value = next;
      version += 1;
      schedule(notify);
    },
    subscribe(listener: (value: T) => void): () => void {
      subscribers.add(listener);
      return () => subscribers.delete(listener);
    },
  };
  versions.set(source, () => version);
  return source;
}

export function createReactiveEffect(run: Effect): Cleanup {
  const state: ReactiveEffectState = {
    dependencies: new Set(),
    subscriptions: [],
    stopped: false,
    scheduled: false,
  };
  let currentCleanup: Cleanup | undefined;

  const clearSubscriptions = (): void => {
    for (const unsubscribe of state.subscriptions) unsubscribe();
    state.subscriptions = [];
  };

  function scheduleRun(): void {
    if (state.stopped || state.scheduled) return;
    state.scheduled = true;
    schedule(runEffect);
  }

  function runEffect(): void {
    if (state.stopped) return;
    state.scheduled = false;
    clearSubscriptions();
    state.dependencies.clear();
    currentCleanup?.();
    currentCleanup = undefined;

    const previousEffect = activeEffect;
    activeEffect = state;
    try {
      currentCleanup = outsideComponentBody(run) ?? undefined;
    } finally {
      activeEffect = previousEffect;
    }

    state.subscriptions = [...state.dependencies].map((source) => source.subscribe(scheduleRun));
  }

  runEffect();

  return () => {
    if (state.stopped) return;
    state.stopped = true;
    state.scheduled = false;
    clearSubscriptions();
    currentCleanup?.();
    currentCleanup = undefined;
  };
}

export function isSignal<T = unknown>(value: unknown): value is ReadableSignal<T> {
  return (
    value !== null &&
    (typeof value === "object" || typeof value === "function") &&
    "value" in value &&
    "subscribe" in value &&
    typeof value.subscribe === "function"
  );
}

export function isPromiseLike<T = unknown>(value: unknown): value is PromiseLike<T> {
  return (
    value !== null &&
    (typeof value === "object" || typeof value === "function") &&
    typeof (value as { then?: unknown }).then === "function"
  );
}

export function isAsyncIterable<T = unknown>(value: unknown): value is AsyncIterable<T> {
  return (
    value !== null &&
    (typeof value === "object" || typeof value === "function") &&
    typeof (value as { [Symbol.asyncIterator]?: unknown })[Symbol.asyncIterator] === "function"
  );
}

export function unwrap<T>(value: MaybeSignal<T>): T {
  if (!isSignal(value)) return value;
  const first = value.value;
  if (!isSignal(first)) return first as T;
  const seen = new Set<ReadableSignal<unknown>>();
  seen.add(value);
  let current: ReadableSignal<unknown> = first;
  while (!seen.has(current)) {
    seen.add(current);
    const next = current.value;
    if (!isSignal(next)) return next as T;
    current = next;
  }
  return current as T;
}

export function mapSignal<T, M>(
  source: ReadableSignal<T>,
  map: (value: T) => M,
): ReadableSignal<M> {
  const mapped: ReadableSignal<M> = {
    get value(): M {
      trackSignal(mapped);
      return outsideComponentBody(() => map(source.value));
    },
    subscribe(listener: (value: M) => void): () => void {
      return source.subscribe((value) => listener(outsideComponentBody(() => map(value))));
    },
  };
  return mapped;
}

/**
 * Read-only signal. `read` runs again when any signal it touched changes.
 * Subscribers are told only when `Object.is` sees a new value. `read` must not
 * write signals; a cyclic read throws.
 */
export function derived<T>(read: () => T): ReadableSignal<T> {
  const listeners = new Set<(value: T) => void>();
  const depVersions = new Map<ReadableSignal<unknown>, number | undefined>();
  const subscriptions = new Map<ReadableSignal<unknown>, Cleanup>();
  let previous: T;
  let notified: T;
  let version = 0;
  let ready = false;
  let allVersioned = false;
  let computing = false;
  let scheduledRefresh = false;

  const detach = (): void => {
    for (const cleanup of subscriptions.values()) cleanup();
    subscriptions.clear();
  };
  const isFresh = (): boolean => {
    if (!ready || !allVersioned) return false;
    for (const [dep, value] of depVersions) {
      if (versions.get(dep)?.() !== value) return false;
    }
    return true;
  };

  const syncSubscriptions = (
    dependencies:
      | ReadonlySet<ReadableSignal<unknown>>
      | ReadonlyMap<ReadableSignal<unknown>, unknown>,
  ): void => {
    const added: ReadableSignal<unknown>[] = [];
    try {
      for (const dep of dependencies.keys()) {
        if (subscriptions.has(dep)) continue;
        subscriptions.set(dep, dep.subscribe(onDepChange));
        added.push(dep);
      }
    } catch (error) {
      for (const dep of added) {
        subscriptions.get(dep)?.();
        subscriptions.delete(dep);
      }
      throw error;
    }
    for (const [dep, cleanup] of subscriptions) {
      if (dependencies.has(dep)) continue;
      cleanup();
      subscriptions.delete(dep);
    }
  };

  const flushRefresh = (): void => {
    scheduledRefresh = false;
    if (listeners.size === 0) return;
    if (!isFresh()) evaluate();
    if (!Object.is(notified, previous)) {
      notified = previous;
      for (const listener of Array.from(listeners)) listener(previous);
    }
  };
  const onDepChange = (): void => {
    if (scheduledRefresh) return;
    scheduledRefresh = true;
    schedule(flushRefresh);
  };
  const evaluate = (): void => {
    if (computing) throw new Error("derived read is cyclic");
    allVersioned = false;
    const dependencies = new Set<ReadableSignal<unknown>>();
    const previousEffect = activeEffect;
    activeEffect = { dependencies, subscriptions: [], stopped: false, scheduled: false };
    computing = true;
    let next: T;
    try {
      next = outsideComponentBody(read);
    } finally {
      activeEffect = previousEffect;
      computing = false;
    }
    depVersions.clear();
    let versioned = true;
    for (const dep of dependencies) {
      const depVersion = versions.get(dep)?.();
      depVersions.set(dep, depVersion);
      if (depVersion === undefined) versioned = false;
    }
    if (listeners.size > 0) syncSubscriptions(dependencies);
    if (!ready || !Object.is(previous, next)) {
      previous = next;
      version += 1;
    }
    ready = true;
    allVersioned = versioned;
  };
  const computed: ReadableSignal<T> = {
    get value(): T {
      if (computing) throw new Error("derived read is cyclic");
      trackSignal(computed);
      if (!isFresh()) evaluate();
      return previous;
    },
    subscribe(listener: (value: T) => void): () => void {
      const start = listeners.size === 0;
      listeners.add(listener);
      try {
        if (start) {
          if (isFresh()) syncSubscriptions(depVersions);
          else evaluate();
          notified = previous;
        }
      } catch (error) {
        listeners.delete(listener);
        detach();
        allVersioned = false;
        throw error;
      }
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) detach();
      };
    },
  };
  versions.set(computed, () => {
    // A version is reusable only when the entire dependency chain is versioned.
    if (!allVersioned) return undefined;
    if (!isFresh()) evaluate();
    return allVersioned ? version : undefined;
  });
  return computed;
}
