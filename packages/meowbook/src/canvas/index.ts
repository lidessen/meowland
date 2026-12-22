export type CanvasScheme = "auto" | "light" | "dark";
export interface CanvasQuery {
  story?: string;
  embedded?: boolean;
  view?: boolean;
  theme?: string;
  scheme?: CanvasScheme;
  liveTheme?: boolean;
  fit?: boolean;
}
export interface CanvasAppearance {
  theme?: string;
  scheme?: CanvasScheme;
}
export interface CanvasMessage {
  type: string;
  story?: string;
  [key: string]: unknown;
}

/** Self-contained browser protocol, also usable in static pages with inline scripts. */
export function createCanvasProtocol() {
  const attribute = (name: string) => "data-meowbook-" + name;
  const parse = (search: string): CanvasQuery => {
    const query = new URLSearchParams(search);
    const scheme = query.get("scheme");
    return {
      story: query.get("story") ?? undefined,
      embedded: query.has("embedded") || query.has("view"),
      view: query.has("view"),
      theme: query.get("theme") ?? undefined,
      scheme: scheme === "light" || scheme === "dark" || scheme === "auto" ? scheme : undefined,
      liveTheme: query.get("liveTheme") === "1",
      fit: query.get("fit") === "1",
    };
  };
  const url = (path: string, options: CanvasQuery) => {
    const [base, hash] = path.split("#", 2);
    const [pathname, search] = base!.split("?", 2);
    const query = new URLSearchParams(search);
    for (const [key, value] of Object.entries(options)) {
      if (value) query.set(key, value === true ? "1" : value);
    }
    return pathname + (query.size ? "?" + query : "") + (hash === undefined ? "" : "#" + hash);
  };
  const apply = (root: Element, options: CanvasQuery) => {
    for (const key of ["embedded", "view", "liveTheme", "fit"] as const)
      root.toggleAttribute(attribute(key === "liveTheme" ? "live-theme" : key), !!options[key]);
    appearance(root, options);
  };
  const appearance = (root: Element, options: CanvasAppearance, paint = true) => {
    if (
      typeof options.theme === "string" &&
      root.getAttribute(attribute("theme")) !== options.theme
    )
      root.setAttribute(attribute("theme"), options.theme);
    if (options.scheme === "auto" || options.scheme === "light" || options.scheme === "dark") {
      if (root.getAttribute(attribute("scheme")) !== options.scheme)
        root.setAttribute(attribute("scheme"), options.scheme);
      if (paint && root.getAttribute("data-meowcss-color-scheme") !== options.scheme)
        root.setAttribute("data-meowcss-color-scheme", options.scheme);
    }
  };
  const envelope = (data: CanvasMessage) => ({ ...data, channel: "meowbook" });
  const receive = (
    event: Pick<MessageEvent, "source" | "origin" | "data">,
    source: Window | null,
    origin: string,
  ) =>
    source !== null &&
    event.source === source &&
    event.origin === origin &&
    event.data?.channel === "meowbook" &&
    typeof event.data.type === "string"
      ? event.data
      : undefined;
  const post = (frame: HTMLIFrameElement | undefined, data: CanvasMessage) =>
    frame?.contentWindow?.postMessage(
      envelope(data),
      frame.ownerDocument.defaultView!.location.origin,
    );
  const sync = (frame: HTMLIFrameElement, options: CanvasAppearance) => {
    appearance(frame, options, false);
    try {
      const root = frame.contentDocument?.documentElement;
      if (root) appearance(root, options);
    } catch {
      // The same-origin message transport does not require document access.
    }
    post(frame, { type: "appearance", ...options });
  };
  const liveTheme = (root: Element, fallback: string, update: (theme: string) => void) => {
    const paint = () => update(root.getAttribute(attribute("theme")) || fallback);
    const observer = new root.ownerDocument.defaultView!.MutationObserver(paint);
    observer.observe(root, { attributes: true, attributeFilter: [attribute("theme")] });
    paint();
    return () => observer.disconnect();
  };
  const activate = (frame: HTMLIFrameElement) => {
    const source = frame.getAttribute(attribute("src"));
    if (!source) return;
    frame.src = source;
    frame.removeAttribute(attribute("src"));
    frame.removeAttribute("loading");
  };
  const lazy = (
    frames: Iterable<HTMLIFrameElement>,
    allowed = (_frame: HTMLIFrameElement) => true,
  ) => {
    const start = (frame: HTMLIFrameElement) => {
      if (!allowed(frame)) return false;
      activate(frame);
      return true;
    };
    if (typeof IntersectionObserver !== "function") {
      for (const frame of frames) start(frame);
      return () => {};
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting && start(entry.target as HTMLIFrameElement))
            observer.unobserve(entry.target);
      },
      { rootMargin: "600px" },
    );
    for (const frame of frames) observer.observe(frame);
    return () => observer.disconnect();
  };
  const bindings = new Map<HTMLIFrameElement, () => void>();
  let removalObserver: MutationObserver | undefined;
  const bind = (frame: HTMLIFrameElement, onFit?: (height: number, dialog: boolean) => void) => {
    bindings.get(frame)?.();
    const host = frame.ownerDocument.defaultView!;
    const ready = () => frame.setAttribute(attribute("ready"), "");
    const begin = () => frame.removeAttribute(attribute("ready"));
    const observer = new host.MutationObserver(begin);
    observer.observe(frame, { attributes: true, attributeFilter: ["src"] });
    const message = (event: MessageEvent) => {
      const data = receive(event, frame.contentWindow, host.location.origin);
      if (!data) return;
      if (data.type === "ready" || data.type === "error") ready();
      if (data.type === "fit" && Number.isFinite(data.height) && data.height >= 0)
        onFit?.(data.height, data.dialog === true);
    };
    const request = () => post(frame, { type: "state" });
    const loaded = () => {
      begin();
      request();
    };
    host.addEventListener("message", message);
    frame.addEventListener("load", loaded);
    request();
    const dispose = () => {
      observer.disconnect();
      host.removeEventListener("message", message);
      frame.removeEventListener("load", loaded);
      bindings.delete(frame);
      if (!bindings.size) removalObserver?.disconnect();
    };
    bindings.set(frame, dispose);
    if (!removalObserver) {
      removalObserver = new host.MutationObserver(() => {
        for (const [frame, dispose] of bindings) if (!frame.isConnected) dispose();
      });
    }
    removalObserver.observe(frame.ownerDocument, { childList: true, subtree: true });
    return dispose;
  };
  return {
    attribute,
    parse,
    url,
    apply,
    appearance,
    envelope,
    receive,
    post,
    sync,
    liveTheme,
    activate,
    lazy,
    bind,
  };
}
export const canvas = createCanvasProtocol();

/** Initialize the document before the preview environment mounts. */
export function connectCanvas(window: Window, options: CanvasQuery, capture = false) {
  const root = window.document.documentElement;
  const initial = {
    ...options,
    scheme: capture ? undefined : options.scheme,
    liveTheme: options.liveTheme && !capture,
  };
  if (!capture) {
    try {
      const frame = window.frameElement;
      if (frame) {
        if (initial.liveTheme)
          initial.theme = frame.getAttribute(canvas.attribute("theme")) ?? initial.theme;
        const scheme = frame.getAttribute(canvas.attribute("scheme"));
        if (scheme === "auto" || scheme === "light" || scheme === "dark") initial.scheme = scheme;
      }
    } catch {}
  }
  canvas.apply(root, initial);
  let status: CanvasMessage | undefined;
  let fit: CanvasMessage | undefined;
  const send = (data: CanvasMessage) => {
    if (data.type === "ready" || data.type === "error") status = data;
    if (data.type === "fit") fit = data;
    if (window.parent !== window)
      window.parent.postMessage(
        canvas.envelope({ story: options.story, ...data }),
        window.location.origin,
      );
  };
  const message = (event: MessageEvent) => {
    const data = canvas.receive(event, window.parent, window.location.origin);
    if (data?.type === "state") {
      if (status) send(status);
      if (fit) send(fit);
    }
    if (!capture && data?.type === "appearance")
      canvas.appearance(root, {
        theme: initial.liveTheme ? data.theme : undefined,
        scheme: data.scheme,
      });
  };
  window.addEventListener("message", message);
  const schemeObserver = new root.ownerDocument.defaultView!.MutationObserver(() => {
    const scheme = root.getAttribute(canvas.attribute("scheme"));
    if (!capture && scheme && root.getAttribute("data-meowcss-color-scheme") !== scheme)
      root.setAttribute("data-meowcss-color-scheme", scheme);
  });
  schemeObserver.observe(root, {
    attributes: true,
    attributeFilter: ["data-meowcss-color-scheme"],
  });
  return {
    send,
    ready() {
      root.setAttribute(canvas.attribute("ready"), "");
      send({ type: "ready" });
    },
    dispose() {
      schemeObserver.disconnect();
      window.removeEventListener("message", message);
    },
  };
}

/** Report the content extent, including the space needed by open popovers. */
export function observeCanvasFit(
  document: Document,
  report: (height: number, dialog: boolean) => void,
) {
  const view = document.defaultView!;
  let reach = 0;
  let pending = 0;
  const measure = () => {
    pending = 0;
    const body = document.body;
    const margin = parseFloat(view.getComputedStyle(body).marginBottom) || 0;
    const content = Math.ceil(
      Math.max(body.scrollHeight, body.getBoundingClientRect().bottom + margin),
    );
    for (const panel of document.querySelectorAll<HTMLElement>("[popover]")) {
      if (!panel.matches(":popover-open")) continue;
      const trigger = panel.id
        ? document.querySelector('[aria-controls="' + view.CSS.escape(panel.id) + '"]')
        : null;
      const top = trigger
        ? trigger.getBoundingClientRect().bottom + 6
        : panel.getBoundingClientRect().top;
      let hidden = 0;
      for (const node of [panel, ...panel.querySelectorAll("*")])
        hidden = Math.max(hidden, node.scrollHeight - node.clientHeight);
      reach = Math.max(
        reach,
        Math.ceil((document.defaultView?.scrollY ?? 0) + top + panel.offsetHeight + hidden + 8),
      );
    }
    report(Math.max(content, reach), !!document.querySelector("dialog"));
  };
  const schedule = () => {
    if (!pending) pending = view.requestAnimationFrame(measure);
  };
  const observer = new view.ResizeObserver(schedule);
  observer.observe(document.body);
  document.addEventListener("toggle", schedule, true);
  schedule();
  return () => {
    observer.disconnect();
    document.removeEventListener("toggle", schedule, true);
    view.cancelAnimationFrame(pending);
  };
}
