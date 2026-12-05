export interface AbortSignalLike {
  readonly aborted: boolean;
  readonly reason?: unknown;
  addEventListener(type: "abort", listener: () => void, options?: { once?: boolean }): void;
  removeEventListener(type: "abort", listener: () => void): void;
}

export interface AbortControllerLike {
  readonly signal: AbortSignalLike;
  abort(reason?: unknown): void;
}

export function createAbortController(): AbortControllerLike {
  const NativeController = (globalThis as { AbortController?: new () => AbortControllerLike })
    .AbortController;
  if (NativeController) return new NativeController();
  let aborted = false;
  let reason: unknown;
  const listeners = new Map<() => void, boolean>();
  const signal: AbortSignalLike = {
    get aborted() {
      return aborted;
    },
    get reason() {
      return reason;
    },
    addEventListener(_type, listener, options) {
      if (!listeners.has(listener)) listeners.set(listener, options?.once ?? false);
    },
    removeEventListener(_type, listener) {
      listeners.delete(listener);
    },
  };
  return {
    signal,
    abort(value) {
      if (aborted) return;
      aborted = true;
      reason = value;
      for (const [listener, once] of Array.from(listeners.entries())) {
        if (!listeners.has(listener)) continue;
        if (once) listeners.delete(listener);
        listener();
      }
    },
  };
}

export function createAbortedSignal(reason?: unknown): AbortSignalLike {
  const controller = createAbortController();
  controller.abort(reason);
  return controller.signal;
}
