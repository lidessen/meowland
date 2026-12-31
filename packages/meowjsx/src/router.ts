import { createAbortController, type AbortControllerLike, type AbortSignalLike } from "./abort";
import type { LazyComponent } from "./async";
import { createContext, useContext } from "./context";
import { claimRealmModule } from "./realm";
import { batch, derived, mapSignal, signal } from "./signal";
import type { Child, Component, ComponentRenderContext, Props, ReadableSignal } from "./types";

claimRealmModule("router", {});

/** The standard URLSearchParams interface available in browsers and modern server runtimes. */
export interface RouterQuery {
  readonly size: number;
  append(name: string, value: string): void;
  delete(name: string, value?: string): void;
  set(name: string, value: string): void;
  sort(): void;
  get(name: string): string | null;
  getAll(name: string): string[];
  has(name: string, value?: string): boolean;
  toString(): string;
  entries(): IterableIterator<[string, string]>;
  keys(): IterableIterator<string>;
  values(): IterableIterator<string>;
  forEach(callback: (value: string, key: string, parent: RouterQuery) => void): void;
  [Symbol.iterator](): IterableIterator<[string, string]>;
}

interface ParsedURL {
  pathname: string;
  search: string;
  hash: string;
  origin: string;
  searchParams: RouterQuery;
}
const URLConstructor = (
  globalThis as unknown as {
    URL: new (input: string, base?: string) => ParsedURL;
  }
).URL;
const memoryOrigin = "http://meowjsx.invalid";

export interface RouterLocation {
  pathname: string;
  search: string;
  query: RouterQuery;
  hash: string;
}
export interface RouterAdapter {
  getLocation(): { pathname: string; search: string; hash: string };
  push(url: string, state?: unknown): void;
  replace(url: string, state?: unknown): void;
  back(): void;
  subscribe(listener: () => void): () => void;
}
export interface RouteLoadContext {
  params: Record<string, string>;
  query: RouterQuery;
  pathname: string;
  signal: AbortSignalLike;
}
export type RouteLoadResult =
  | Component<any>
  | { default: Component<any> }
  | { component: Component<any>; data?: unknown };
type ResolvedRouteData = { component?: Component<any>; data?: unknown };
type PreloadedRoute = { key: string; promise: Promise<ResolvedRouteData | null> };

function normalizeLoad(
  result: RouteLoadResult | undefined,
  loaded: Component<any> | undefined,
  fallback: RouteDefinition["component"],
): ResolvedRouteData {
  const resolved =
    typeof result === "function"
      ? { component: result }
      : result && "default" in result
        ? { component: result.default }
        : result;
  return { component: resolved?.component ?? loaded ?? fallback, data: resolved?.data };
}

export interface RouteComponentProps {
  params: Record<string, string>;
  data?: unknown;
  pending?: boolean;
}
export interface RouteDefinition {
  path: string;
  component?: Component<any> | LazyComponent<any>;
  load?: (context: RouteLoadContext) => Promise<RouteLoadResult>;
  fallback?: Child;
  error?: Child | ((error: unknown, retry: () => void) => Child);
}
export interface RouteMatch {
  route: RouteDefinition;
  params: Record<string, string>;
  pattern: string;
  component?: Component<any>;
  data?: unknown;
}
export interface Router {
  readonly location: ReadableSignal<RouterLocation>;
  readonly route: ReadableSignal<RouteMatch | null>;
  readonly pending: ReadableSignal<boolean>;
  readonly error: ReadableSignal<unknown>;
  resolve(to: string): string;
  navigate(to: string, options?: { replace?: boolean; state?: unknown }): void;
  preload(to: string): Promise<void>;
  retry(): void;
  back(): void;
  dispose(): void;
}
export interface RouterOptions {
  routes?: RouteDefinition[];
  base?: string;
  initialPath?: string;
  adapter?: RouterAdapter;
}

/** Match whole path segments; a final wildcard also matches an empty suffix. */
export function matchPath(
  pattern: string,
  pathname: string,
): { params: Record<string, string>; pattern: string } | null {
  if (pattern === "*") return { params: {}, pattern };
  const parts = pattern.split("/").filter(Boolean);
  const path = pathname.split("/").filter(Boolean);
  const params: Record<string, string> = {};
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i]!;
    if (part === "*" && i === parts.length - 1) return { params, pattern };
    const value = path[i];
    if (value === undefined) return null;
    if (part.startsWith(":")) {
      if (part.length === 1) return null;
      try {
        params[part.slice(1)] = decodeURIComponent(value);
      } catch {
        return null;
      }
    } else if (part !== value) return null;
  }
  return path.length === parts.length ? { params, pattern } : null;
}

type BrowserWindow = {
  location: { pathname: string; search: string; hash: string; origin: string };
  history: {
    pushState(state: unknown, unused: string, url: string): void;
    replaceState(state: unknown, unused: string, url: string): void;
    back(): void;
  };
  addEventListener(type: string, listener: () => void): void;
  removeEventListener(type: string, listener: () => void): void;
};
function browserWindow(): BrowserWindow | undefined {
  return (globalThis as unknown as { window?: BrowserWindow }).window;
}
function browserAdapter(win: BrowserWindow): RouterAdapter {
  return {
    getLocation: () => win.location,
    push: (url, state) => win.history.pushState(state ?? null, "", url),
    replace: (url, state) => win.history.replaceState(state ?? null, "", url),
    back: () => win.history.back(),
    subscribe: (listener) => {
      win.addEventListener("popstate", listener);
      return () => win.removeEventListener("popstate", listener);
    },
  };
}

/** In-memory history for server rendering and non-browser hosts. */
export function createMemoryRouterAdapter(initialPath = "/"): RouterAdapter {
  const initial = new URLConstructor(initialPath, memoryOrigin);
  let entries = [initial.pathname + initial.search + initial.hash];
  let index = 0;
  const listeners = new Set<() => void>();
  return {
    getLocation: () => new URLConstructor(entries[index]!, memoryOrigin),
    push: (url) => {
      entries = entries.slice(0, index + 1);
      entries.push(url);
      index++;
    },
    replace: (url) => {
      entries[index] = url;
    },
    back: () => {
      if (index > 0) {
        index--;
        for (const listener of Array.from(listeners)) listener();
      }
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

const routeMatchers = new WeakMap<Router, (location: RouterLocation) => RouteMatch | null>();

export function createRouter(options: RouterOptions = {}): Router {
  const win = browserWindow();
  const adapter =
    options.adapter ??
    (win && options.initialPath === undefined
      ? browserAdapter(win)
      : createMemoryRouterAdapter(options.initialPath));
  const base =
    options.base && options.base !== "/"
      ? "/" + options.base.split("/").filter(Boolean).join("/")
      : "";
  const read = (): RouterLocation => {
    const location = adapter.getLocation();
    const parsed = new URLConstructor(
      location.pathname + location.search + location.hash,
      memoryOrigin,
    );
    return {
      pathname: location.pathname,
      search: location.search,
      hash: location.hash,
      query: parsed.searchParams,
    };
  };
  const location = signal(read());
  const route = signal<RouteMatch | null>(null);
  const pending = signal(false);
  const error = signal<unknown>(undefined);
  const preloadCache = new Map<string, PreloadedRoute["promise"]>();
  let generation = 0;
  let activeController: AbortControllerLike | undefined;
  let disposed = false;
  const matchLocation = (current: RouterLocation): RouteMatch | null => {
    if (base && current.pathname !== base && !current.pathname.startsWith(base + "/")) return null;
    const path = current.pathname.slice(base.length) || "/";
    for (const definition of options.routes ?? []) {
      const match = matchPath(definition.path, path);
      if (match) return { route: definition, ...match };
    }
    return null;
  };
  const lazyComponent = (
    component: RouteDefinition["component"],
  ): LazyComponent<any> | undefined =>
    component &&
    "peek" in component &&
    typeof component.peek === "function" &&
    "preload" in component &&
    typeof component.preload === "function"
      ? (component as LazyComponent<any>)
      : undefined;
  const resolveLocation = (current: RouterLocation): void => {
    activeController?.abort();
    const token = ++generation;
    const matched = matchLocation(current);
    if (!matched) {
      activeController = undefined;
      batch(() => {
        route.value = null;
        pending.value = false;
        error.value = undefined;
      });
      return;
    }
    const def = matched.route;
    const lazy = lazyComponent(def.component);
    if (!def.load && (!lazy || lazy.peek())) {
      activeController = undefined;
      batch(() => {
        route.value = { ...matched, component: lazy ? lazy.peek() : def.component };
        pending.value = false;
        error.value = undefined;
      });
      return;
    }
    const controller = createAbortController();
    activeController = controller;
    batch(() => {
      pending.value = true;
      error.value = undefined;
    });
    const run = async () => {
      const key = current.pathname + current.search;
      const preloaded = preloadCache.get(key);
      if (preloaded) preloadCache.delete(key);
      const resolved = preloaded
        ? await preloaded
        : await Promise.all([
            def.load?.({
              params: matched.params,
              query: current.query,
              pathname: current.pathname,
              signal: controller.signal,
            }),
            lazy?.preload(),
          ]).then(([result, loaded]) => normalizeLoad(result, loaded, def.component));
      if (disposed || token !== generation || controller.signal.aborted) return;
      activeController = undefined;
      batch(() => {
        route.value = { ...matched, ...resolved };
        pending.value = false;
        error.value = undefined;
      });
    };
    void run().catch((err: unknown) => {
      if (disposed || token !== generation || controller.signal.aborted) return;
      activeController = undefined;
      batch(() => {
        error.value = err;
        pending.value = false;
      });
    });
  };
  const resolve = (to: string): string => {
    const current = location.value;
    const origin = win?.location.origin ?? memoryOrigin;
    const currentURL = origin + current.pathname + current.search + current.hash;
    const absolute = /^[a-z][a-z\d+.-]*:/i.test(to) || to.startsWith("//");
    const target = new URLConstructor(to, currentURL);
    if (target.origin !== origin) throw new Error("Cannot navigate to an external URL");
    if (
      !absolute &&
      to.startsWith("/") &&
      base &&
      target.pathname !== base &&
      !target.pathname.startsWith(base + "/")
    )
      target.pathname = base + target.pathname;
    const hash = to.includes("#") ? target.hash : current.hash;
    return target.pathname + target.search + hash;
  };
  const unsubscribe = adapter.subscribe(() => {
    if (!disposed) {
      batch(() => {
        location.value = read();
        resolveLocation(location.value);
      });
    }
  });
  const router: Router = {
    location,
    route,
    pending,
    error,
    resolve,
    navigate(to, navigation = {}) {
      if (disposed) return;
      const url = resolve(to);
      if (navigation.replace) adapter.replace(url, navigation.state);
      else adapter.push(url, navigation.state);
      batch(() => {
        location.value = read();
        resolveLocation(location.value);
      });
    },
    async preload(to) {
      if (disposed) return;
      const target = new URLConstructor(resolve(to), memoryOrigin);
      const key = target.pathname + target.search;
      const cached = preloadCache.get(key);
      if (cached) return void (await cached);
      const current = {
        pathname: target.pathname,
        search: target.search,
        hash: target.hash,
        query: target.searchParams,
      };
      const matched = matchLocation(current);
      if (!matched) return;
      const def = matched.route;
      const lazy = lazyComponent(def.component);
      if (!def.load && !lazy) return;
      const promise = Promise.all([
        def.load?.({
          params: matched.params,
          query: current.query,
          pathname: current.pathname,
          signal: createAbortController().signal,
        }),
        lazy?.preload(),
      ]).then(([result, loaded]) => normalizeLoad(result, loaded, def.component));
      if (preloadCache.size >= 16) preloadCache.delete(preloadCache.keys().next().value!);
      preloadCache.set(key, promise);
      try {
        await promise;
      } catch (error) {
        if (preloadCache.get(key) === promise) preloadCache.delete(key);
        throw error;
      }
    },
    retry() {
      if (!disposed) resolveLocation(location.value);
    },
    back() {
      if (!disposed) adapter.back();
    },
    dispose() {
      if (!disposed) {
        disposed = true;
        preloadCache.clear();
        unsubscribe();
        activeController?.abort();
        activeController = undefined;
      }
    },
  };
  routeMatchers.set(router, matchLocation);
  resolveLocation(location.value);
  return router;
}

const RouterContext = createContext<Router | undefined>(undefined);
export const RouterProvider = RouterContext.Provider;
export function useRouter(): Router {
  const router = useContext(RouterContext);
  if (!router) throw new Error("useRouter requires a RouterProvider");
  return router;
}

export interface LinkClickEvent {
  button: number;
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
  defaultPrevented: boolean;
  preventDefault(): void;
}
export interface LinkProps extends Props {
  href: string;
  replace?: boolean;
  target?: string;
  download?: unknown;
  onClick?: (event: LinkClickEvent) => void;
  prefetch?: "none" | "intent" | "render";
  onPointerEnter?: (event: unknown) => void;
  onFocus?: (event: unknown) => void;
}
export function Link(
  {
    href,
    replace,
    target,
    download,
    onClick,
    prefetch = "none",
    onPointerEnter,
    onFocus,
    children,
    ...props
  }: LinkProps,
  context: ComponentRenderContext,
): Child {
  const router = useRouter();
  const prefetchLink = () => {
    try {
      router.resolve(href);
      void router.preload(href).catch(() => {});
    } catch {
      // Invalid and external links are not prefetched.
    }
  };
  if (prefetch === "render") prefetchLink();
  const click = (event: LinkClickEvent): void => {
    onClick?.(event);
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      (target && target.toLowerCase() !== "_self") ||
      download !== undefined
    )
      return;
    const win = browserWindow();
    const origin = win?.location.origin ?? memoryOrigin;
    let url: ParsedURL;
    try {
      url = new URLConstructor(href, origin + router.location.value.pathname);
    } catch {
      return;
    }
    if (url.origin !== origin) return;
    event.preventDefault();
    router.navigate(href, { replace });
  };
  const linkHref = mapSignal(router.location, () => {
    try {
      return router.resolve(href);
    } catch {
      return href;
    }
  });
  return context.runtime.h(
    "a",
    {
      ...props,
      href: linkHref,
      target,
      download,
      onClick: click,
      onPointerEnter: (event: unknown) => {
        onPointerEnter?.(event);
        if (prefetch === "intent") prefetchLink();
      },
      onFocus: (event: unknown) => {
        onFocus?.(event);
        if (prefetch === "intent") prefetchLink();
      },
    },
    children,
  );
}
export interface RouterViewProps {
  fallback?: Child;
  loading?: Child;
  error?: Child | ((error: unknown, retry: () => void) => Child);
  keepPrevious?: boolean;
}
export function RouterView(
  { fallback = null, loading, error, keepPrevious = true }: RouterViewProps,
  context: ComponentRenderContext,
): Child {
  const router = useRouter();
  return derived(() => {
    const match = router.route.value;
    const current = routeMatchers.get(router)?.(router.location.value);
    const failure = router.error.value;
    if (failure !== undefined) {
      const renderer = current?.route.error ?? error;
      return typeof renderer === "function"
        ? renderer(failure, () => router.retry())
        : (renderer ?? fallback);
    }
    if (router.pending.value) {
      if (keepPrevious && match?.component)
        return context.runtime.h(match.component, {
          params: match.params,
          data: match.data,
          pending: true,
        });
      return current?.route.fallback ?? loading ?? fallback;
    }
    return match?.component
      ? context.runtime.h(match.component, {
          params: match.params,
          data: match.data,
          pending: false,
        })
      : fallback;
  });
}
