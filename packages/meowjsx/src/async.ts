import { createContext, useContext } from "./context";
import { isPromiseLike, isSignal, signal } from "./reactive";
import type { Child, Component, Props } from "./types";

export type LazyComponent<P extends object = Props> = Component<P> & {
  preload(): Promise<Component<P>>;
  peek(): Component<P> | undefined;
};

type Boundary = { track(promise: PromiseLike<unknown>): void };
const BoundaryContext = createContext<Boundary | undefined>(undefined);

export function lazy<P extends object = Props>(
  loader: () => Promise<Component<P> | { default: Component<P> }>,
): LazyComponent<P> {
  let resolved: Component<P> | undefined;
  let pending: Promise<Component<P>> | undefined;
  const preload = (): Promise<Component<P>> => {
    if (resolved) return Promise.resolve(resolved);
    if (!pending) {
      pending = Promise.resolve()
        .then(loader)
        .then(
          (value) => {
            resolved = typeof value === "function" ? value : value.default;
            pending = undefined;
            return resolved;
          },
          (error: unknown) => {
            pending = undefined;
            throw error;
          },
        );
    }
    return pending;
  };
  const component: LazyComponent<P> = Object.assign(
    ((props, context) => {
      if (resolved) return context.runtime.h(resolved, props);
      const boundary = useContext(BoundaryContext);
      const promise = preload();
      if (boundary) {
        boundary.track(promise);
        return null;
      }
      const output = signal<Child>(null);
      const abort = context.abortSignal;
      void promise.then(
        (loaded) => {
          if (!abort.aborted) output.value = context.runtime.h(loaded, props);
        },
        () => {},
      );
      return output;
    }) satisfies Component<P>,
    { preload, peek: () => resolved },
  );
  return component;
}

export interface AsyncBoundaryProps {
  fallback?: Child;
  error?: Child | ((error: unknown, retry: () => void) => Child);
  keepPrevious?: boolean;
  children?: Child;
}

export const AsyncBoundary: Component<AsyncBoundaryProps> = (props, context) => {
  const abort = context.abortSignal;
  const view = signal<Child>(null);
  let generation = 0;
  let pending = 0;
  let failed = false;
  let previous: Child;
  let current: Child = props.children;
  let hasPrevious = false;
  const retry = () => {
    generation++;
    pending = 0;
    failed = false;
    render(current);
  };
  const boundary: Boundary = {
    track(promise) {
      const attempt = generation;
      pending++;
      view.value = props.keepPrevious && hasPrevious ? previous : (props.fallback ?? null);
      void Promise.resolve(promise).then(
        () => {
          if (abort.aborted || attempt !== generation || failed) return;
          pending--;
          if (!pending) render(current);
        },
        (error: unknown) => {
          if (abort.aborted || attempt !== generation || failed) return;
          failed = true;
          view.value =
            typeof props.error === "function" ? props.error(error, retry) : (props.error ?? null);
        },
      );
    },
  };
  function render(child: Child): void {
    if (isPromiseLike<Child>(child)) {
      const attempt = generation;
      pending++;
      view.value = props.keepPrevious && hasPrevious ? previous : (props.fallback ?? null);
      void Promise.resolve(child as PromiseLike<unknown>).then(
        (result) => {
          const value = result as Child;
          if (abort.aborted || attempt !== generation || failed) return;
          pending--;
          current = value;
          render(value);
        },
        (error: unknown) => {
          if (abort.aborted || attempt !== generation || failed) return;
          failed = true;
          view.value =
            typeof props.error === "function" ? props.error(error, retry) : (props.error ?? null);
        },
      );
      return;
    }
    const attempt = generation;
    const next = context.runtime.h(BoundaryContext.Provider, { value: boundary, children: child });
    view.value = next;
    Promise.resolve().then(() => {
      if (!abort.aborted && attempt === generation && pending === 0 && !failed) {
        previous = next;
        hasPrevious = child != null;
      }
    });
  }
  if (isSignal<Child>(current)) {
    const source = current;
    current = source.value;
    context.onCleanup(
      source.subscribe((value) => {
        generation++;
        pending = 0;
        failed = false;
        current = value;
        render(value);
      }),
    );
  }
  render(current);
  return view;
};
