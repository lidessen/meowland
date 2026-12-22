import { createCanvasProtocol } from "../canvas";

/** Attach a stage rendered by either server or browser. All interaction state lives in its DOM. */
export function attachStage(block: HTMLElement, protocol = createCanvasProtocol()) {
  if (block.hasAttribute("data-block-ready")) return () => {};
  const doc = block.ownerDocument;
  const host = doc.defaultView!;
  const query = <T extends HTMLElement>(selector: string) => block.querySelector<T>(selector)!;
  const frame = query<HTMLIFrameElement>("iframe");
  const stage = query("[data-block-stage]");
  const win = query("[data-block-window]");
  const surface = frame.parentElement!;
  const picker = query<HTMLSelectElement>(".docs-block-viewports");
  const theme = query<HTMLSelectElement>(".docs-block-theme");
  const handle = query("[data-block-handle]");
  const bar = query("[data-block-fullscreen-bar]");
  const exit = query('[data-block-action="exit-fullscreen"]');
  const fullscreen = query('[data-block-action="fullscreen"]');
  const copy = query('[data-block-action="copy"]');
  const reload = query('[data-block-action="reload"]');
  const abort = new AbortController();
  const options = { signal: abort.signal };
  const root = doc.documentElement;
  const themeAttribute = block.dataset.stageThemeAttribute || "data-meowbook-theme";
  const hostTheme = () => root.getAttribute(themeAttribute) || "standard";
  const paintTarget = (target: HTMLElement) => {
    const choice = target.dataset.themeChoice || "site";
    const effective = choice === "site" ? hostTheme() : choice;
    const scheme =
      root.dataset.meowcssColorScheme === "dark"
        ? "dark"
        : root.dataset.meowcssColorScheme === "light"
          ? "light"
          : "auto";
    protocol.sync(target.querySelector<HTMLIFrameElement>("iframe")!, { theme: effective, scheme });
    const link = target.querySelector<HTMLAnchorElement>("[data-block-open]")!;
    const url = new URL(link.getAttribute("href")!, doc.baseURI);
    const followChoice = target.hasAttribute("data-standalone-theme-choice");
    url.searchParams.set("theme", followChoice ? choice : effective);
    if (!followChoice) url.searchParams.set("scheme", scheme);
    link.href = url.href;
  };
  const paint = () => paintTarget(block);
  const appearance = new host.MutationObserver(paint);
  appearance.observe(root, {
    attributes: true,
    attributeFilter: [themeAttribute, "data-meowcss-color-scheme"],
  });
  const selectTheme = (target: HTMLElement, value: string) => {
    target.dataset.themeChoice = value;
    target.querySelector<HTMLSelectElement>(".docs-block-theme")!.value = value;
    paintTarget(target);
  };
  selectTheme(block, block.dataset.themeChoice || "site");
  theme.addEventListener(
    "change",
    () => {
      const siblings = block
        .closest("[data-stage-group]")
        ?.querySelectorAll<HTMLElement>("[data-meowbook-stage]") ?? [block];
      for (const target of siblings) selectTheme(target, theme.value);
      paint();
    },
    options,
  );
  const presetWidth = (value: string) =>
    Number(
      Array.from(picker.options).find((option) => option.value === value)?.dataset.stageWidth,
    ) || 0;
  const layout = () => {
    const width = surface.clientWidth;
    if (!width) return;
    const fit = block.dataset.viewport === "fit" && !block.hasAttribute("data-fullscreen");
    const fixedWidth = presetWidth(block.dataset.viewport || "fit");
    const fitted =
      fit && width >= 768
        ? Math.min(1, Math.max(0.8, width / (Number(block.dataset.fitWidth) || 1120)))
        : 1;
    const scale =
      !block.hasAttribute("data-fullscreen") && fixedWidth > width ? width / fixedWidth : fitted;
    const logical = Math.round(width / scale);
    frame.style.width = scale < 1 ? logical + "px" : "";
    frame.style.transform = scale < 1 ? "scale(" + scale + ")" : "";
    surface.style.height = scale < 1 ? Math.round(frame.offsetHeight * scale) + "px" : "";
    picker.title = logical + " px at " + Math.round(scale * 100) + "%";
    picker.querySelector('[value="fit"]')!.textContent = fit
      ? "Fit " + Math.round(scale * 100) + "%"
      : "Fit";
    picker.querySelector('[value="custom"]')!.textContent = width + " px";
    handle.setAttribute("aria-valuenow", String(width));
  };
  const limit = () =>
    stage.clientWidth -
    parseFloat(host.getComputedStyle(stage).paddingLeft || "0") -
    parseFloat(host.getComputedStyle(stage).paddingRight || "0");
  const setViewport = (value: string, width?: number, notify = true) => {
    const pixels = width ?? presetWidth(value);
    block.dataset.viewport = value;
    picker.value = value;
    win.style.width = pixels ? Math.max(320, Math.round(pixels)) + "px" : "";
    layout();
    if (notify) block.dispatchEvent(new host.CustomEvent("stage-viewport", { detail: value }));
  };
  const resize = new host.ResizeObserver(layout);
  resize.observe(stage);
  resize.observe(win);
  picker.addEventListener("change", () => setViewport(picker.value), options);
  handle.hidden = false;
  handle.addEventListener(
    "pointerdown",
    (event) => {
      event.preventDefault();
      handle.setPointerCapture(event.pointerId);
      block.setAttribute("data-resizing", "");
      const start = event.clientX;
      const from = win.getBoundingClientRect().width;
      const move = (next: PointerEvent) =>
        setViewport("custom", Math.min(limit(), from + 2 * (next.clientX - start)));
      const stop = () => {
        block.removeAttribute("data-resizing");
        handle.removeEventListener("pointermove", move);
        handle.removeEventListener("lostpointercapture", stop);
      };
      handle.addEventListener("pointermove", move, options);
      handle.addEventListener("lostpointercapture", stop, options);
    },
    options,
  );
  handle.addEventListener(
    "keydown",
    (event) => {
      const delta =
        (event.shiftKey ? 64 : 16) *
        (event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0);
      if (!delta) return;
      event.preventDefault();
      setViewport("custom", Math.min(limit(), win.getBoundingClientRect().width + delta));
    },
    options,
  );
  let disposed = false;
  let feedbackTimer: number | undefined;
  const resetCopy = () => {
    copy.removeAttribute("data-copied");
    copy.setAttribute("aria-label", "Copy file");
  };
  const syncFile = (id: string) => {
    block.dataset.file = id;
    for (const panel of block.querySelectorAll<HTMLElement>("[data-block-file]"))
      panel.hidden = panel.dataset.blockFile !== id;
    for (const item of block.querySelectorAll<HTMLElement>("[data-tree-id]")) {
      if (item.hasAttribute("aria-expanded")) continue;
      const selected = item.dataset.treeId === id;
      item.setAttribute("aria-pressed", String(selected));
      item.toggleAttribute("data-selected", selected);
    }
  };
  const selectFile = (id: string) => {
    resetCopy();
    syncFile(id);
  };
  const sources = query(".docs-block-sources");
  let request: Promise<boolean> | undefined;
  const ensureSources = () => {
    const url = sources.dataset.blockSourceUrl;
    if (!url || sources.dataset.blockSourceLoaded) return Promise.resolve(true);
    return (request ??= host
      .fetch(url, { credentials: "same-origin", signal: abort.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Source request failed");
        const html = await response.text();
        if (disposed || abort.signal.aborted) return false;
        sources.innerHTML = html;
        sources.dataset.blockSourceLoaded = "true";
        selectFile(block.dataset.file || "");
        return true;
      })
      .catch(() => {
        if (disposed || abort.signal.aborted) return false;
        sources.textContent = "Could not load source files.";
        return false;
      })
      .finally(() => {
        request = undefined;
      }));
  };
  const tabs = Array.from(block.querySelectorAll<HTMLElement>("[data-stage-tab]"));
  const setView = (value: string, activateFrame = true) => {
    block.dataset.view = value;
    for (const tab of tabs) {
      const selected = tab.dataset.stageTab === value;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
    }
    for (const panel of block.querySelectorAll<HTMLElement>("[data-stage-panel]"))
      panel.hidden = panel.dataset.stagePanel !== value;
    copy.hidden = value !== "code" || !block.dataset.file;
    if (value === "code") void ensureSources();
    else {
      if (activateFrame) protocol.activate(frame);
      layout();
    }
  };
  for (const tab of tabs) {
    tab.addEventListener("click", () => setView(tab.dataset.stageTab!), options);
    tab.addEventListener(
      "keydown",
      (event) => {
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
        event.preventDefault();
        const next =
          event.key === "Home"
            ? tabs[0]!
            : event.key === "End"
              ? tabs[tabs.length - 1]!
              : tabs[(tabs.indexOf(tab) + 1) % tabs.length]!;
        next.click();
        next.focus();
      },
      options,
    );
  }
  block.addEventListener(
    "click",
    (event) => {
      const item = (event.target as Element).closest<HTMLElement>("[data-tree-id]");
      if (item) {
        selectFile(item.dataset.treeId!);
        void ensureSources();
      }
    },
    options,
  );
  copy.addEventListener(
    "click",
    async () => {
      if (!(await ensureSources()) || disposed || abort.signal.aborted) return;
      const panel = Array.from(block.querySelectorAll<HTMLElement>("[data-block-file]")).find(
        (item) => item.dataset.blockFile === block.dataset.file,
      );
      const code = panel?.querySelector('[data-slot="code-block-code"]');
      try {
        const lines = [...(code?.querySelectorAll("[data-line-text]") ?? [])];
        await host.navigator.clipboard.writeText(
          lines.length
            ? lines.map((line) => line.textContent || "").join("")
            : code?.textContent || "",
        );
        if (disposed || abort.signal.aborted) return;
        copy.setAttribute("data-copied", "");
        copy.setAttribute("aria-label", "Copied");
      } catch {
        if (disposed || abort.signal.aborted) return;
        copy.setAttribute("aria-label", "Copy failed");
      }
      if (disposed || abort.signal.aborted) return;
      host.clearTimeout(feedbackTimer);
      feedbackTimer = host.setTimeout(() => {
        feedbackTimer = undefined;
        if (!disposed && !abort.signal.aborted) resetCopy();
      }, 1600);
    },
    options,
  );
  const setFullscreen = (next: boolean) => {
    if (next) setView("preview");
    block.toggleAttribute("data-fullscreen", next);
    if (next) block.setAttribute("data-fullscreen", "true");
    doc.body.toggleAttribute("data-docs-block-fullscreen", next);
    if (next) doc.body.setAttribute("data-docs-block-fullscreen", "true");
    bar.hidden = exit.hidden = !next;
    if (next) bar.insertBefore(theme, exit);
    else picker.after(theme);
    (next ? exit : fullscreen).focus();
    layout();
  };
  fullscreen.hidden = reload.hidden = false;
  fullscreen.addEventListener("click", () => setFullscreen(true), options);
  exit.addEventListener("click", () => setFullscreen(false), options);
  doc.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape" && block.hasAttribute("data-fullscreen")) setFullscreen(false);
    },
    options,
  );
  reload.addEventListener(
    "click",
    () => {
      if (!block.dispatchEvent(new host.CustomEvent("stage-reload", { cancelable: true }))) return;
      protocol.activate(frame);
      frame.removeAttribute("data-meowbook-ready");
      frame.setAttribute("src", frame.src);
    },
    options,
  );
  block.addEventListener(
    "stage-show",
    (event) => {
      const previous = (event as CustomEvent<HTMLElement>).detail;
      if (!previous) return;
      setViewport(
        previous.dataset.viewport || "fit",
        parseFloat(previous.querySelector<HTMLElement>("[data-block-window]")!.style.width) ||
          undefined,
      );
      if (previous.hasAttribute("data-fullscreen")) {
        previous.querySelector<HTMLElement>('[data-block-action="exit-fullscreen"]')?.click();
        setFullscreen(true);
      }
    },
    options,
  );
  const onLoad = () => {
    paint();
    try {
      const inner = frame.contentDocument;
      if (!inner || inner.URL === "about:blank") return;
      inner.addEventListener(
        "keydown",
        (event) => {
          if (event.key === "Escape" && block.hasAttribute("data-fullscreen")) setFullscreen(false);
        },
        options,
      );
      const links = JSON.parse(frame.dataset.blockLinks || "{}");
      inner.addEventListener(
        "click",
        (event) => {
          if (
            event.defaultPrevented ||
            event.button !== 0 ||
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey
          )
            return;
          const href = (event.target as Element).closest?.('a[href^="#"]')?.getAttribute("href");
          if (!href || !Object.hasOwn(links, href)) return;
          event.preventDefault();
          block.dispatchEvent(
            new host.CustomEvent("stage-navigate", { bubbles: true, detail: links[href] }),
          );
        },
        options,
      );
    } catch {
      /* Cross-origin frames use the message protocol. */
    }
  };
  frame.addEventListener("load", onLoad, options);
  const initialHeight = Number.parseFloat(frame.style.height) || 420;
  let shrunk: number | undefined;
  let fixed = false;
  const unbind = protocol.bind(
    frame,
    block.hasAttribute("data-auto-height")
      ? (height, dialog) => {
          if (block.hasAttribute("data-fullscreen")) return;
          const current = frame.offsetHeight || initialHeight;
          const cap = Number(block.dataset.autoHeightCap) || 960;
          let next = Math.max(dialog ? initialHeight : 320, Math.min(cap, height));
          if (shrunk !== undefined && height < shrunk - 1 && current < initialHeight - 1)
            fixed = true;
          if (fixed) next = Math.max(initialHeight, next);
          else if (height < current - 1) shrunk = height;
          else next = Math.max(current, next);
          if (Math.abs(current - next) > 1) frame.style.height = next + "px";
          layout();
        }
      : undefined,
  );
  const unlazy = protocol.lazy(
    [frame].filter((frame) => frame.hasAttribute("data-meowbook-src")),
    (frame) => !frame.closest("[data-stage-defer]")?.hasAttribute("hidden"),
  );
  const initialView = (() => {
    const candidate =
      block.dataset.view ||
      tabs.find((tab) => tab.getAttribute("aria-selected") === "true")?.dataset.stageTab ||
      "preview";
    return tabs.some((tab) => tab.dataset.stageTab === candidate) ? candidate : "preview";
  })();
  const initialViewport = block.dataset.viewport || "fit";
  const initialWidth =
    initialViewport === "custom" ? Number.parseFloat(win.style.width) || undefined : undefined;
  paint();
  block.setAttribute("data-block-ready", "");
  query("[data-stage-tabs]").setAttribute("data-stage-tabs", "ready");
  if (block.dataset.file) syncFile(block.dataset.file);
  setViewport(initialViewport, initialWidth, false);
  // Keep deferred frames deferred while preserving and synchronizing existing DOM state.
  setView(initialView, false);
  return () => {
    disposed = true;
    if (block.hasAttribute("data-fullscreen")) setFullscreen(false);
    if (feedbackTimer !== undefined) {
      host.clearTimeout(feedbackTimer);
      feedbackTimer = undefined;
      resetCopy();
    }
    abort.abort();
    resize.disconnect();
    appearance.disconnect();
    unbind();
    unlazy();
    block.removeAttribute("data-block-ready");
  };
}

/** Inline static-page bootstrap uses the same controller as the browser wrapper. */
export const stageScript = `(() => {
  const protocol = (${createCanvasProtocol.toString()})();
  const attach = (${attachStage.toString()});
  const mounted = new Map();
  const hydrate = (root = document) => {
    for (const block of root.querySelectorAll("[data-meowbook-stage]")) if (!mounted.has(block)) mounted.set(block, attach(block, protocol));
    for (const [block, dispose] of mounted) if (!block.isConnected) {dispose(); mounted.delete(block);}
  };
  hydrate();
  const observer = new MutationObserver(() => hydrate());
  observer.observe(document.body, {childList:true,subtree:true});
})();`;
