import { themeAttributes, type ThemeDefinition } from "meowcss";
import { h, type Child } from "meowjsx";
import { renderToHtml } from "./runtime";
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbCurrent,
  BreadcrumbSeparator,
  SidebarContent,
  SearchInput,
  tabsIndex,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarMenuIcon,
  SidebarMenuLabel,
} from "meowtail";
import { Icon, IconSource, type IconSourceProps } from "meowtail/icons";
import { focusModalityScript } from "meowtail/web";
import {
  BookOpen,
  LayoutPanelLeft,
  Monitor,
  Moon,
  Palette,
  Pencil,
  PawPrint,
  Sun,
  TreePine,
  Waves,
} from "meowtail/icons/lucide";
import type { Catalog, NavigationGroup } from "./catalog";
import { groupIcon, packageIcon, PAGE_ICONS } from "./icons";
import type { DocsPackage } from "./packages";
import {
  DOCS_APPEARANCE_STORE,
  DOCS_THEME_ATTRIBUTE,
  DOCS_THEME_STORE,
  DOCS_THEMES,
  DOCS_THEME_LABELS,
} from "./theme";

/** The name the site gives itself. */
export const SITE_NAME = "Meowland";

/** The one-line description the site uses in its metadata. */
export const SITE_DESCRIPTION =
  "A small UI capability library: a JSX runtime, a style system, a component library, a presentation engine, a workbench and a site generator.";

/** The light and dark variants of the site mark. */
export const LIGHT_LOGO = "meowland-logo-a.svg";
export const DARK_LOGO = "meowland-logo-c.svg";

function logoHref(depth: number, asset: string): string {
  return depth <= 0 ? `./${asset}` : `${"../".repeat(depth)}${asset}`;
}
const FAVICON = "/favicon.ico?v=4";

function SiteMark({ depth }: { depth: number }): Child {
  return [
    <img
      className="docs-logo-light"
      src={logoHref(depth, LIGHT_LOGO)}
      alt=""
      width="28"
      height="28"
    />,
    <img
      className="docs-logo-dark"
      src={logoHref(depth, DARK_LOGO)}
      alt=""
      width="28"
      height="28"
    />,
  ];
}

/** A Blocks category page the sidebar links to. */
export interface BlockPageLink {
  /** Site path without slashes at the ends. */
  path: string;
  title: string;
}

/** One level of the trail that says where the reader is. */
export interface TrailItem {
  label: string;
  href?: string;
}

export interface DocumentOptions {
  /** The theme that paints the page. */
  theme: ThemeDefinition;
  /** The component reference, used by the sidebar. */
  catalog: Catalog;
  /** The workspace packages, used by the sidebar. */
  packages: DocsPackage[];
  /** The block category pages, used by the sidebar and the pager. */
  blockPages?: readonly BlockPageLink[];
  /** Site path of the current page, without a leading slash. */
  path: string;
  /** The page title, without the site name. */
  title: string;
  /** The page description, used in the metadata. */
  description?: string;
  /** The trail in the page header. */
  trail: readonly TrailItem[];
  /** The page body. */
  children: Child;
}

/** The name of the theme stylesheet the build writes. */
export const THEME_STYLESHEET = "docs-theme.css";

/** The stylesheet path for a page at a given depth. */
export function stylesheetHref(depth: number): string {
  return depth <= 0 ? `./${THEME_STYLESHEET}` : `${"../".repeat(depth)}${THEME_STYLESHEET}`;
}

/**
 * The catalog filter. The catalog is static HTML, so the search field and the
 * matching it drives run in the page itself; the field itself is a Meowtail
 * control, and the matching belongs to the site.
 */
const CATALOG_FILTER = `(() => {
  const input = document.querySelector('[data-slot="search-input-control"]');
  const catalog = document.getElementById("docs-catalog");
  if (!input || !catalog) return;
  const groups = Array.from(
    catalog.querySelectorAll('[data-slot="sidebar-content-group"]'),
  );
  const empty = document.getElementById("docs-catalog-empty");
  // Spaces do not count, so "card action", "cardaction" and "CardAction" find Card Action.
  const plain = (text) => text.toLowerCase().replace(/\\s+/g, "");
  input.addEventListener("input", () => {
    const query = plain(input.value);
    let visible = 0;
    for (const group of groups) {
      let shown = 0;
      const title = group.querySelector('[data-slot="sidebar-content-group-label"]');
      // A query that names the group shows the whole group.
      const named = !!query && !!title && plain(title.textContent || "").includes(query);
      const items = Array.from(
        group.querySelectorAll('[data-slot="sidebar-content-menu-button"]'),
      );
      for (const item of items) {
        const terms = item.querySelector("[data-docs-terms]");
        const text = (item.textContent || "") + " " + (terms ? terms.getAttribute("data-docs-terms") : "");
        const match = !query || named || plain(text).includes(query);
        const row = item.closest("li") ?? item;
        row.hidden = !match;
        if (match) shown++;
      }
      group.hidden = shown === 0;
      visible += shown;
    }
    if (empty) empty.hidden = visible > 0 || !query;
    // While filtering, every match shows, whether or not its group is folded.
    catalog.toggleAttribute("data-docs-filtering", !!query);
  });
})();`;

/**
 * Fit each live preview to its story. The canvas is same-origin, so the page reads the story's
 * height directly; the fixed height is the no-script fallback, and a cap keeps a tall story
 * scrolling inside its frame. A story that sizes itself to its content shrinks to it, down to a
 * floor; one with a dialog or popover keeps its starting height, since those open inside the frame. A story that fills its viewport never reads shorter than
 * its frame, so it only grows; one that sizes itself from the viewport shows itself by shrinking
 * along with the frame, which then returns to its starting height and from then on only grows.
 */
const PREVIEW_FIT = `(() => {
  const FLOOR = 320;
  const markReady = (frame) => frame.setAttribute("data-frame-ready", "");
  const fit = (frame, state) => {
    let doc;
    try { doc = frame.contentDocument; } catch { return; }
    if (!doc || !doc.documentElement) return;
    const tall = frame.classList.contains("docs-preview-frame-tall");
    const cap = tall ? 960 : 720;
    // The body's own extent, not the document's: the document never reports less than the frame.
    const body = doc.body;
    if (!body) return;
    const margin = parseFloat(getComputedStyle(body).marginBottom) || 0;
    let content = Math.ceil(Math.max(body.scrollHeight, body.getBoundingClientRect().bottom + margin));
    // An open popover is out of flow and squeezed to the room it finds: make room for its whole
    // content below its trigger, where it opens when it fits.
    const scroll = doc.defaultView ? doc.defaultView.scrollY : 0;
    for (const panel of doc.querySelectorAll("[popover]")) {
      if (!panel.matches(":popover-open")) continue;
      const trigger = panel.id ? doc.querySelector('[aria-controls="' + CSS.escape(panel.id) + '"]') : null;
      const top = trigger ? trigger.getBoundingClientRect().bottom + 6 : panel.getBoundingClientRect().top;
      // The panel or a scroller inside it hides what the squeeze cut off.
      let hidden = 0;
      for (const node of [panel, ...panel.querySelectorAll("*")])
        hidden = Math.max(hidden, node.scrollHeight - node.clientHeight);
      const extent = panel.offsetHeight + hidden;
      state.reach = Math.max(state.reach || 0, Math.ceil(scroll + top + extent + 8));
    }
    // Room a popover once needed stays, so closing it does not pull the page up.
    content = Math.max(content, state.reach || 0);
    const current = frame.getBoundingClientRect().height;
    const set = (height) => {
      if (Math.abs(current - height) > 1) frame.style.height = height + "px";
    };
    if (state.fixed) return set(Math.max(state.start, Math.min(content, cap)));
    // Until the story has mounted, the document only reports the frame back.
    const status = doc.getElementById("story-state");
    if (status && status.getAttribute("data-status") !== "ready") return;
    if (status) markReady(frame);
    if (state.start === undefined) state.start = current;
    // Content that shrank after the frame did follows the viewport: keep the starting height.
    if (state.shrunk !== undefined && content < state.shrunk - 1 && current < state.start - 1) {
      state.fixed = true;
      return set(state.start);
    }
    // Content that reaches the frame may fill it: grow, never shrink.
    if (content >= current - 1) return set(Math.max(current, Math.min(content, cap)));
    state.shrunk = content;
    // A dialog opens centered in the frame, so a story that has one keeps its room; a popover
    // grows the frame when it opens instead.
    const floor = doc.querySelector("dialog") ? state.start : FLOOR;
    set(Math.max(floor, Math.min(content, cap)));
  };
  const hydrate = (root = document) => {
  const deferred = (root || document).querySelectorAll(".docs-preview-frame[data-src]");
  const start = (frame) => {
    if (!frame.dataset.src) return;
    frame.src = frame.dataset.src;
    frame.removeAttribute("data-src");
    frame.removeAttribute("loading");
  };
  if (typeof IntersectionObserver === "function") {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) if (entry.isIntersecting) { start(entry.target); observer.unobserve(entry.target); }
    }, { rootMargin: "600px" });
    for (const frame of deferred) observer.observe(frame);
  } else {
    for (const frame of deferred) start(frame);
  }
  for (const frame of (root || document).querySelectorAll(".docs-preview-frame")) {
    if (frame.hasAttribute("data-docs-fit-bound")) continue;
    frame.setAttribute("data-docs-fit-bound", "");
    const state = {};
    let timer;
    let statusObserver;
    const ready = () => {
      window.clearTimeout(timer);
      statusObserver?.disconnect();
      markReady(frame);
    };
    const begin = () => {
      window.clearTimeout(timer);
      statusObserver?.disconnect();
      frame.removeAttribute("data-frame-ready");
      if (frame.getAttribute("src") && frame.getAttribute("src") !== "about:blank")
        timer = window.setTimeout(ready, 2500);
    };
    new MutationObserver(begin).observe(frame, { attributes: true, attributeFilter: ["src"] });
    begin();
    const watch = () => {
      if (!frame.getAttribute("src") || frame.getAttribute("src") === "about:blank") return;
      let doc;
      try { doc = frame.contentDocument; } catch { ready(); return; }
      if (!doc || doc.URL === "about:blank") return;
      const status = doc.getElementById("story-state");
      const check = () => {
        if (!status || ["ready", "error"].includes(status.getAttribute("data-status"))) {
          if (status && status.getAttribute("data-status") === "error") ready();
          else requestAnimationFrame(() => requestAnimationFrame(ready));
        }
      };
      if (status) {
        statusObserver = new MutationObserver(check);
        statusObserver.observe(status, { attributes: true, attributeFilter: ["data-status"] });
      }
      check();
      fit(frame, state);
      if (!window.ResizeObserver) return;
      // Resize on the next frame, outside the observer's delivery, so the story's own
      // observers never see a resize loop.
      let pending = 0;
      const observer = new ResizeObserver(() => {
        if (pending) return;
        pending = requestAnimationFrame(() => {
          pending = 0;
          fit(frame, state);
        });
      });
      if (doc.body) observer.observe(doc.body);
      // The story reports itself ready on its state element; fit again when it does.
      if (status) new MutationObserver(() => fit(frame, state)).observe(status, { attributes: true });
      // A popover positions itself after it opens; fit once it has settled.
      doc.addEventListener(
        "toggle",
        () => requestAnimationFrame(() => requestAnimationFrame(() => fit(frame, state))),
        true,
      );
    };
    frame.addEventListener("load", watch);
    try { if (frame.contentDocument && frame.contentDocument.readyState === "complete") watch(); } catch { ready(); }
  }
  };
  window.__meowDocsHydrators.push(hydrate);
  hydrate();
})();`;

/**
 * The reader's appearance and theme choices, applied before the stylesheet paints so no page
 * flashes.
 */
const APPEARANCE_STORE = DOCS_APPEARANCE_STORE;
const THEME_STORE = DOCS_THEME_STORE;
/** Where the reader's folded and unfolded navigation groups persist. */
const NAVIGATION_STORE = "meowland-docs-navigation";
const APPEARANCE_EARLY = `(() => {
  // Groups fold only where the script can unfold them again.
  document.documentElement.setAttribute("data-docs-navigation-folds", "");
  try {
    const choice = localStorage.getItem("${APPEARANCE_STORE}");
    if (choice === "light" || choice === "dark")
      document.documentElement.setAttribute("data-meowcss-color-scheme", choice);
    const theme = localStorage.getItem("${THEME_STORE}");
    if (${JSON.stringify(DOCS_THEMES)}.includes(theme))
      document.documentElement.setAttribute("${DOCS_THEME_ATTRIBUTE}", theme);
  } catch {}
})();`;

/**
 * The appearance menu: one button opens the theme and scheme choices. Both persist for the reader.
 * Docs previews read the current selection when they mount. Once mounted, they switch token
 * scopes in place without reloading the story.
 */
const APPEARANCE_MENU = `(() => {
  const button = document.getElementById("docs-appearance");
  const panel = document.getElementById("docs-appearance-panel");
  if (!button || !panel) return;
  const names = { auto: "System", light: "Light", dark: "Dark" };
  const root = document.documentElement;
  const scheme = () => root.getAttribute("data-meowcss-color-scheme") || "auto";
  const themes = ${JSON.stringify(DOCS_THEME_LABELS)};
  const theme = () => {
    const choice = root.getAttribute("${DOCS_THEME_ATTRIBUTE}");
    return choice in themes ? choice : "standard";
  };
  const frames = (scope = document) => scope.querySelectorAll("iframe.docs-preview-frame");
  const paintScheme = (choice, scope = document) => {
    for (const frame of frames(scope)) {
      try {
        const doc = frame.contentDocument;
        if (doc && doc.documentElement) doc.documentElement.setAttribute("data-meowcss-color-scheme", choice);
      } catch {}
    }
  };
  const paintTheme = (choice, scope = document) => {
    for (const frame of frames(scope)) {
      // A preview that names its theme, such as a theme guide, keeps it.
      if (frame.hasAttribute("data-docs-fixed-theme")) continue;
      const attr = frame.getAttribute("src") ? "src" : frame.getAttribute("data-src") ? "data-src" : null;
      if (!attr) continue;
      const raw = frame.getAttribute(attr);
      const url = new URL(raw, location.href);
      if (url.searchParams.get("liveTheme") === "1") {
        if (attr !== "src") continue;
        try {
          const root = frame.contentDocument?.documentElement;
          if (root?.hasAttribute("data-docs-live-theme")) {
            if (choice === "standard") root.removeAttribute("${DOCS_THEME_ATTRIBUTE}");
            else root.setAttribute("${DOCS_THEME_ATTRIBUTE}", choice);
          }
        } catch {}
        continue;
      }
      if (url.searchParams.get("theme") === choice) continue;
      url.searchParams.set("theme", choice);
      frame.setAttribute(attr, url.pathname + url.search);
    }
  };
  const show = () => {
    const choice = scheme();
    button.setAttribute("data-appearance", choice);
    button.title = "Appearance: " + themes[theme()] + ", " + names[choice];
    for (const input of panel.querySelectorAll("input")) {
      input.checked = input.value === (input.name === "docs-theme" ? theme() : choice);
    }
  };
  const open = (next) => {
    panel.hidden = !next;
    button.setAttribute("aria-expanded", String(next));
  };
  button.addEventListener("click", () => {
    open(panel.hidden);
    if (!panel.hidden) (panel.querySelector("input:checked") || panel.querySelector("input")).focus();
  });
  panel.addEventListener("change", (event) => {
    const input = event.target;
    if (input.name === "docs-theme") {
      if (input.value === "standard") root.removeAttribute("${DOCS_THEME_ATTRIBUTE}");
      else root.setAttribute("${DOCS_THEME_ATTRIBUTE}", input.value);
      try {
        if (input.value === "standard") localStorage.removeItem("${THEME_STORE}");
        else localStorage.setItem("${THEME_STORE}", input.value);
      } catch {}
      paintTheme(input.value);
    } else {
      root.setAttribute("data-meowcss-color-scheme", input.value);
      try {
        if (input.value === "auto") localStorage.removeItem("${APPEARANCE_STORE}");
        else localStorage.setItem("${APPEARANCE_STORE}", input.value);
      } catch {}
      paintScheme(input.value);
    }
    show();
  });
  panel.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    open(false);
    button.focus();
  });
  const closeOutside = (event) => {
    if (!panel.hidden && !button.parentElement.contains(event.target)) open(false);
  };
  document.addEventListener("pointerdown", closeOutside);
  // A tap can blur the checked radio without focusing the next one. Dismiss only when
  // focus actually lands outside, not between blur and the radio's click.
  document.addEventListener("focusin", closeOutside);
  // A story re-applies its theme as it mounts; keep the reader's scheme on each preview.
  const follow = (frame) => {
    let doc;
    try { doc = frame.contentDocument; } catch { return; }
    if (!doc || !doc.documentElement) return;
    const sync = () => {
      const choice = scheme();
      if (doc.documentElement.getAttribute("data-meowcss-color-scheme") !== choice)
        doc.documentElement.setAttribute("data-meowcss-color-scheme", choice);
    };
    new MutationObserver(sync).observe(doc.documentElement, {
      attributes: true,
      attributeFilter: ["data-meowcss-color-scheme"],
    });
    sync();
  };
  const syncFrames = (scope = document) => {
    scope = scope || document;
    paintTheme(theme(), scope);
    paintScheme(scheme(), scope);
    for (const frame of frames(scope)) {
      if (frame.hasAttribute("data-docs-appearance-bound")) continue;
      frame.setAttribute("data-docs-appearance-bound", "");
      frame.addEventListener("load", () => follow(frame));
      if (frame.contentDocument && frame.contentDocument.readyState === "complete") follow(frame);
    }
  };
  window.__meowDocsHydrators.push(syncFrames);
  syncFrames();
  show();
  button.hidden = false;
})();`;

/**
 * Wire each static code surface's own Soft wrap and Copy code buttons, which the library renders
 * but cannot run without its runtime. Copy reads the code's text, so it copies what the reader sees.
 */
const CODE_ACTIONS = `(() => {
  const hydrate = (root = document) => {
  const blocks = (root || document).querySelectorAll('.docs-article [data-slot="code-block"]:not([data-docs-code-bound])');
  for (const block of blocks) {
    const content = block.querySelector('[data-slot="code-block-content"]');
    const code = block.querySelector('[data-slot="code-block-code"]');
    const buttons = block.querySelectorAll('[data-slot="code-block-actions"] button');
    const [wrap, copy] = buttons;
    if (!content || !code || !wrap || !copy) continue;
    block.setAttribute("data-docs-code-bound", "");
    wrap.addEventListener("click", () => {
      const next = content.getAttribute("data-wrap") === "true" ? "false" : "true";
      content.setAttribute("data-wrap", next);
      wrap.setAttribute("aria-pressed", next);
    });
    const label = copy.getAttribute("aria-label");
    copy.addEventListener("click", async () => {
      try {
        const lines = [...code.querySelectorAll("[data-line-text]")];
        const source = lines.length ? lines.map((line) => line.textContent || "").join("") : code.textContent || "";
        await navigator.clipboard.writeText(source);
        copy.setAttribute("data-copied", "true");
        copy.setAttribute("aria-label", "Copied");
      } catch {
        copy.setAttribute("aria-label", "Copy failed");
      }
      setTimeout(() => {
        copy.setAttribute("data-copied", "false");
        copy.setAttribute("aria-label", label || "Copy code");
      }, 1600);
    });
  }
  for (const button of (root || document).querySelectorAll(".docs-install-copy:not([data-docs-code-bound])")) {
    const text = button.parentElement?.querySelector("[data-docs-install-command]");
    if (!text) continue;
    button.setAttribute("data-docs-code-bound", "");
    button.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(text.textContent || "");
        button.setAttribute("data-copied", "");
        button.setAttribute("aria-label", "Copied");
      } catch {
        button.setAttribute("aria-label", "Copy failed");
      }
      setTimeout(() => {
        button.removeAttribute("data-copied");
        button.setAttribute("aria-label", "Copy install command");
      }, 1600);
    });
    button.hidden = false;
  }
  document.documentElement.setAttribute("data-docs-code-actions", "");
  };
  window.__meowDocsHydrators.push(hydrate);
  hydrate();
})();`;

/**
 * Preview and Code tabs on each example. The page ships both panels; the script turns them into
 * tabs with the preview selected, so the source stays one click away instead of filling the page.
 */
const EXAMPLE_TABS = `(() => {
  const hydrate = (root = document) => {
  for (const example of (root || document).querySelectorAll('[data-docs-tabs]:not([data-docs-tabs="ready"])')) {
    const list = example.querySelector('[role="tablist"]');
    if (!list) continue;
    const tabs = Array.from(list.querySelectorAll('[role="tab"]'));
    const panels = tabs.map((tab) => document.getElementById(tab.getAttribute("aria-controls")));
    if (!tabs.length || panels.some((panel) => !panel)) continue;
    const select = (selected, focus) => {
      list.style.setProperty("${tabsIndex.name}", String(selected));
      tabs.forEach((tab, index) => {
        const on = index === selected;
        tab.setAttribute("aria-selected", String(on));
        tab.tabIndex = on ? 0 : -1;
        panels[index].hidden = !on;
      });
      if (focus) tabs[selected].focus();
    };
    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => select(index, false));
      tab.addEventListener("keydown", (event) => {
        const last = tabs.length - 1;
        const next =
          event.key === "ArrowRight" ? (index === last ? 0 : index + 1)
          : event.key === "ArrowLeft" ? (index === 0 ? last : index - 1)
          : event.key === "Home" ? 0
          : event.key === "End" ? last
          : -1;
        if (next < 0) return;
        event.preventDefault();
        select(next, true);
      });
    });
    select(0, false);
    example.setAttribute("data-docs-tabs", "ready");
  }
  };
  window.__meowDocsHydrators.push(hydrate);
  hydrate();
})();`;

/**
 * Site search: a dialog over the index the build writes. The index loads on first open, titles
 * outrank section names, which outrank descriptions and body text, and a result can land on the
 * section that matched.
 */
const SEARCH = `(() => {
  const open = document.getElementById("docs-search-open");
  const dialog = document.getElementById("docs-search-dialog");
  if (!open || !dialog || !dialog.showModal) return;
  const input = dialog.querySelector("input");
  const list = dialog.querySelector("ul");
  const empty = dialog.querySelector(".docs-search-empty");
  let index, active = 0, results = [];
  const load = () => (index ??= fetch("/search-index.json").then((r) => r.json()).catch(() => []));
  const snippet = (entry, term) => {
    const source = entry.description || entry.text;
    const at = source.toLowerCase().indexOf(term);
    if (at < 0) return source.slice(0, 110);
    const from = Math.max(0, at - 40);
    return (from > 0 ? "…" : "") + source.slice(from, from + 110);
  };
  const score = (entry, terms) => {
    let total = 0, section;
    const title = entry.title.toLowerCase();
    // Titles read with spaces; "CardHeader" still finds "Card Header".
    const flat = title.replace(/\\s+/g, "");
    for (const term of terms) {
      let best = 0;
      if (title === term || flat === term) best = 40;
      else if (title.startsWith(term) || flat.startsWith(term)) best = 24;
      else if (title.includes(term) || flat.includes(term)) best = 16;
      const hit = entry.sections.find((s) => s.title.toLowerCase().includes(term));
      if (hit && best < 8) { best = 8; section = hit; }
      if (!best && (entry.description + " " + entry.group).toLowerCase().includes(term)) best = 4;
      if (!best && entry.text.toLowerCase().includes(term)) best = 1;
      if (!best) return undefined;
      total += best;
    }
    return { entry, total, section };
  };
  const paint = () => {
    list.replaceChildren(...results.map((result, i) => {
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.href = result.entry.url + (result.section ? "#" + result.section.id : "");
      link.id = "docs-search-result-" + i;
      link.setAttribute("role", "option");
      link.setAttribute("aria-selected", String(i === active));
      const head = document.createElement("span");
      head.className = "docs-search-title";
      head.textContent = result.entry.title + (result.section ? " › " + result.section.title : "");
      const meta = document.createElement("span");
      meta.className = "docs-search-meta";
      meta.textContent = [result.entry.group, result.snippet].filter(Boolean).join(" · ");
      link.append(head, meta);
      link.addEventListener("mousemove", () => { if (active !== i) { active = i; mark(); } });
      item.append(link);
      return item;
    }));
    empty.hidden = results.length > 0 || !input.value.trim();
    mark();
  };
  const mark = () => {
    list.querySelectorAll("a").forEach((link, i) => link.setAttribute("aria-selected", String(i === active)));
    const current = list.querySelector('[aria-selected="true"]');
    if (current) { input.setAttribute("aria-activedescendant", current.id); current.scrollIntoView({ block: "nearest" }); }
    else input.removeAttribute("aria-activedescendant");
  };
  const search = async () => {
    const entries = await load();
    const terms = input.value.toLowerCase().split(/\\s+/).filter(Boolean);
    results = terms.length
      ? entries.map((entry) => score(entry, terms)).filter(Boolean)
          .sort((a, b) => b.total - a.total).slice(0, 12)
          .map((r) => ({ ...r, snippet: snippet(r.entry, terms[0]) }))
      : [];
    active = 0;
    paint();
  };
  const show = () => {
    if (dialog.open) return;
    dialog.showModal();
    input.select();
    load();
  };
  open.addEventListener("click", show);
  document.addEventListener("keydown", (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      dialog.open ? dialog.close() : show();
    }
  });
  input.addEventListener("input", search);
  input.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!results.length) return;
      active = (active + (event.key === "ArrowDown" ? 1 : results.length - 1)) % results.length;
      mark();
    } else if (event.key === "Enter" && results[active]) {
      event.preventDefault();
      list.querySelectorAll("a")[active].click();
    }
  });
  dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
  open.hidden = false;
})();`;

/**
 * Fold and unfold the component groups. Every group starts open; a group the reader folds stays
 * folded from page to page, except the one that holds the current page, so the reader never lands
 * on a hidden row.
 */
const NAVIGATION_GROUPS = `(() => {
  const toggles = document.querySelectorAll("#docs-catalog .docs-nav-toggle");
  let stored = {};
  try { stored = JSON.parse(localStorage.getItem("${NAVIGATION_STORE}") || "{}") || {}; } catch {}
  for (const toggle of toggles) {
    const name = toggle.getAttribute("data-docs-group");
    // Every group starts open; only a group the reader folded stays folded, and never the current one.
    if (stored[name] === false && !toggle.hasAttribute("data-docs-current"))
      toggle.setAttribute("aria-expanded", "false");
    toggle.addEventListener("click", () => {
      const open = toggle.getAttribute("aria-expanded") !== "true";
      toggle.setAttribute("aria-expanded", String(open));
      stored[name] = open;
      try { localStorage.setItem("${NAVIGATION_STORE}", JSON.stringify(stored)); } catch {}
    });
  }
})();`;

/** Bring the current page's row into the rail's view, without scrolling the page itself. */
const NAVIGATION_REVEAL = `(() => {
  const catalog = document.getElementById("docs-catalog");
  const current = catalog && catalog.querySelector('[aria-current="page"]');
  if (!current || !catalog.clientHeight) return;
  const box = catalog.getBoundingClientRect();
  const row = current.getBoundingClientRect();
  if (row.top < box.top || row.bottom > box.bottom) catalog.scrollTop += row.top - box.top - box.height / 3;
})();`;

/** Press "/" anywhere outside a field to filter the navigation. */
const FILTER_SHORTCUT = `(() => {
  const input = document.querySelector('[data-slot="search-input-control"]');
  if (!input) return;
  document.addEventListener("keydown", (event) => {
    if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
    const target = event.target;
    if (target instanceof HTMLElement && target.closest("input, textarea, select, [contenteditable]")) return;
    event.preventDefault();
    input.focus();
  });
})();`;

/** Enhance the one navigation rail into an inline disclosure on narrow screens. */
const NAVIGATION_DISCLOSURE = `(() => {
  const button = document.getElementById("docs-navigation-toggle");
  const navigation = document.getElementById("docs-navigation");
  if (!button || !navigation || !window.matchMedia) return;
  const narrow = window.matchMedia("(max-width: 900px)");
  let open = false;
  const update = () => {
    navigation.hidden = narrow.matches && !open;
    button.setAttribute("aria-expanded", String(!narrow.matches || open));
    document.body.setAttribute("data-docs-navigation-open", String(open));
  };
  button.addEventListener("click", () => {
    open = !open;
    update();
  });
  navigation.addEventListener("click", (event) => {
    if (narrow.matches && open && event.target.closest("a[href]")) { open = false; update(); }
  });
  const escape = (event) => {
    if (event.key !== "Escape" || !narrow.matches || !open) return;
    event.preventDefault();
    open = false;
    update();
    button.focus();
  };
  navigation.addEventListener("keydown", escape);
  button.addEventListener("keydown", escape);
  narrow.addEventListener("change", () => {
    open = narrow.matches && navigation.contains(document.activeElement);
    update();
  });
  update();
  document.body.setAttribute("data-docs-navigation-enhanced", "true");
  button.hidden = false;
})();`;

const HYDRATION_REGISTRY = `(() => {
  window.__meowDocsHydrators = window.__meowDocsHydrators || [];
  window.__meowDocsHydrate = (root) => { for (const fn of window.__meowDocsHydrators || []) fn(root); };
})();`;

const SOFT_NAVIGATION = `(() => {
  const cache = new Map();
  let activeController = null;
  let hoverTimer = 0;
  let prefetchController = null;
  let sequence = 0;
  const root = document.documentElement;
  const selector = '.docs-sidebar a[href], .docs-header a[href], .docs-pager a[href], .docs-block-categories a[href], .docs-suite-banner a[href], .docs-article a[href]';
  const isEligibleLink = (link) => {
    if (!link || !link.matches(selector) || link.target === "_blank" || link.hasAttribute("download")) return false;
    const url = new URL(link.href, location.href);
    return url.origin === location.origin && !(url.pathname + url.search === location.pathname + location.search && url.hash)
      && !url.pathname.startsWith("/playground" + "/") && !url.pathname.startsWith("/view/")
      && !/[.](md|txt|json|xml|png|ico|css|js)$/i.test(url.pathname);
  };
  const store = (key, promise) => {
    if (!cache.has(key) && cache.size >= 24) cache.delete(cache.keys().next().value);
    cache.set(key, promise);
    promise.then((html) => { if (!html && cache.get(key) === promise) cache.delete(key); });
    return promise;
  };
  const read = (response) => response.ok && (response.headers.get("content-type") || "").includes("text/html") ? response.text() : null;
  const prefetch = (url) => {
    const key = url.pathname + url.search;
    if (cache.has(key)) return cache.get(key);
    prefetchController?.abort();
    prefetchController = typeof AbortController === "function" ? new AbortController() : null;
    return store(key, fetch(url.href, { credentials: "same-origin", signal: prefetchController?.signal }).then(read).catch(() => null));
  };
  document.addEventListener("pointerover", (event) => {
    if (event.pointerType === "touch") return;
    const link = event.target.closest?.("a[href]");
    if (!isEligibleLink(link)) return;
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => {
      if (isEligibleLink(link)) void prefetch(new URL(link.href, location.href));
    }, 65);
  });
  document.addEventListener("pointerout", (event) => {
    const link = event.target.closest?.("a[href]");
    if (link && !link.contains(event.relatedTarget)) clearTimeout(hoverTimer);
  });
  document.addEventListener("focusin", (event) => {
    const link = event.target.closest?.("a[href]");
    if (isEligibleLink(link)) void prefetch(new URL(link.href, location.href));
  });
  const navigate = async (url, push) => {
    clearTimeout(hoverTimer);
    const key = url.pathname + url.search;
    if (cache.has(key)) prefetchController = null;
    else prefetchController?.abort();
    activeController?.abort();
    const controller = typeof AbortController === "function" ? new AbortController() : null;
    activeController = controller;
    const currentSequence = ++sequence;
    const stale = () => currentSequence !== sequence || activeController !== controller || controller?.signal.aborted;
    root.setAttribute("data-docs-navigating", "");
    try {
      let html = cache.has(key) ? await cache.get(key) : null;
      if (!html && !stale()) {
        html = await store(key, fetch(url.href, { credentials: "same-origin", signal: controller?.signal }).then(read).catch(() => null));
      }
      if (stale()) return;
      if (!html) { location.href = url.href; return; }
      const nextDoc = new DOMParser().parseFromString(html, "text/html");
      const nextMain = nextDoc.querySelector("main.docs-content");
      const currentMain = document.querySelector("main.docs-content");
      if (!nextMain || !currentMain) { location.href = url.href; return; }
      document.title = nextDoc.title;
      const breadcrumb = document.querySelector('.docs-header nav[aria-label="Breadcrumb"]');
      const nextBreadcrumb = nextDoc.querySelector('.docs-header nav[aria-label="Breadcrumb"]');
      if (breadcrumb && nextBreadcrumb) breadcrumb.innerHTML = nextBreadcrumb.innerHTML;
      for (const frame of currentMain.querySelectorAll('iframe.docs-block-frame[src], iframe.docs-preview-frame[src]')) frame.setAttribute("src", "about:blank");
      currentMain.className = nextMain.className;
      currentMain.innerHTML = nextMain.innerHTML;
      const catalog = document.getElementById("docs-catalog");
      if (catalog) {
        catalog.querySelectorAll('[aria-current="page"]').forEach((node) => node.removeAttribute("aria-current"));
        catalog.querySelectorAll(".docs-nav-toggle[data-docs-current]").forEach((node) => node.removeAttribute("data-docs-current"));
        const link = Array.from(catalog.querySelectorAll("a[href]")).find((item) => new URL(item.href, location.href).pathname === url.pathname);
        if (link) {
          link.setAttribute("aria-current", "page");
          const toggle = link.closest('[data-slot="sidebar-content-group"]')?.querySelector(".docs-nav-toggle");
          if (toggle) { toggle.setAttribute("aria-expanded", "true"); toggle.setAttribute("data-docs-current", ""); }
        }
      }
      for (const script of currentMain.querySelectorAll("script:not([src])")) {
        const clone = document.createElement("script");
        for (const attribute of script.attributes) clone.setAttribute(attribute.name, attribute.value);
        clone.textContent = script.textContent;
        script.replaceWith(clone);
      }
      window.__meowDocsHydrate?.(currentMain);
      if (push) history.pushState({ docsSoftNav: true }, "", url.pathname + url.search + url.hash);
      let target = null;
      try { if (url.hash) target = document.getElementById(decodeURIComponent(url.hash.slice(1))); } catch {}
      if (target) target.scrollIntoView(); else window.scrollTo(0, 0);
    } catch {
      if (!stale()) location.href = url.href;
    } finally {
      if (!stale()) { activeController = null; root.removeAttribute("data-docs-navigating"); }
    }
  };
  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest?.("a[href]");
    if (!isEligibleLink(link)) {
      if (link && link.matches('.docs-sidebar a[href], .docs-header a[href], .docs-pager a[href], .docs-block-categories a[href]') && link.target !== "_blank" && !link.hasAttribute("download")) {
        const url = new URL(link.href, location.href);
        if (url.origin === location.origin && url.pathname !== location.pathname)
          for (const frame of document.querySelectorAll('iframe.docs-block-frame[src], iframe.docs-preview-frame[src]')) frame.setAttribute("src", "about:blank");
      }
      return;
    }
    event.preventDefault();
    void navigate(new URL(link.href, location.href), true);
  });
  window.addEventListener("popstate", () => void navigate(new URL(location.href), false));
})();`;

/** A sidebar row icon, sized to the SidebarContent icon slot. */
function navIcon(source: IconSourceProps["source"]): Child {
  return <IconSource source={source} size={16} />;
}

/**
 * A component group title: a disclosure button with the group's icon, its name and a chevron. Every
 * group renders open; the script folds the ones the reader folded, never the current page's group.
 */
function groupTitle(label: string, current: boolean): Child {
  return (
    <button
      type="button"
      className="docs-nav-toggle"
      aria-expanded="true"
      data-docs-group={label}
      data-docs-current={current ? "" : undefined}
    >
      <IconSource source={groupIcon(label)} size={14} className="docs-nav-group-icon" />
      <span>{label}</span>
      <Icon name="chevron-down" size={14} className="docs-nav-chevron" />
    </button>
  );
}

interface SidebarGroup {
  label: Child;
  items: readonly { id: string; href: string; label: Child; icon?: Child }[];
}

/** The sidebar groups, in the order the rail shows them. The home item id is the empty path. */
function sidebarGroups(
  catalog: Catalog,
  packages: DocsPackage[],
  path: string,
  blockPages: readonly BlockPageLink[],
): SidebarGroup[] {
  const groups: NavigationGroup[] = catalog.navigation;
  return [
    {
      label: "Start here",
      items: [
        { id: "", href: "/", label: "Home", icon: navIcon(PAGE_ICONS.home) },
        {
          id: "components",
          href: "/components/",
          label: "Components",
          icon: navIcon(PAGE_ICONS.components),
        },
        {
          id: "playground",
          href: "/playground/",
          label: "Playground",
          icon: navIcon(PAGE_ICONS.playground),
        },
      ],
    },
    {
      label: "Blocks",
      items: [
        {
          id: "blocks",
          href: "/blocks/",
          label: "Featured",
        },
        ...blockPages.map((page) => ({
          id: page.path,
          href: `/${page.path}/`,
          label: page.title,
        })),
      ],
    },
    {
      label: "Guides",
      items: [{ id: "guides/themes", href: "/guides/themes/", label: "Themes" }],
    },
    {
      label: "Packages",
      items: packages.map((entry) => ({
        id: entry.path,
        href: `/${entry.path}/`,
        label: entry.title,
        icon: navIcon(packageIcon(entry.title)),
      })),
    },
    ...groups.map((group) => ({
      label: groupTitle(
        group.label,
        group.entries.some((entry) => entry.path === path),
      ),
      items: group.entries.map((entry) => ({
        id: entry.path,
        href: entry.href,
        label: entry.terms ? <span data-docs-terms={entry.terms}>{entry.label}</span> : entry.label,
      })),
    })),
  ];
}

/** Every page in sidebar order with its plain name, for the pager. */
function sidebarPages(
  catalog: Catalog,
  packages: DocsPackage[],
  blockPages: readonly BlockPageLink[],
): { href: string; label: string }[] {
  return [
    { href: "/", label: "Home" },
    { href: "/components/", label: "Components" },
    { href: "/blocks/", label: "Blocks" },
    ...blockPages.map((page) => ({
      href: `/${page.path}/`,
      label: page.path.startsWith("blocks/suites/") ? page.title : `${page.title} blocks`,
    })),
    { href: "/guides/themes/", label: "Themes" },
    ...packages.map((entry) => ({ href: `/${entry.path}/`, label: entry.title })),
    ...catalog.navigation.flatMap((group) =>
      group.entries.map((entry) => ({ href: entry.href, label: entry.label })),
    ),
  ];
}

/**
 * The pages before and after this one in sidebar order, so a reader can keep going without
 * returning to the rail. The playground is a separate app, not a page in the sequence.
 */
function Pager({
  catalog,
  packages,
  path,
  blockPages,
}: {
  catalog: Catalog;
  packages: DocsPackage[];
  path: string;
  blockPages: readonly BlockPageLink[];
}): Child {
  const pages = sidebarPages(catalog, packages, blockPages);
  const index = pages.findIndex((page) => page.href === (path ? `/${path}/` : "/"));
  if (index < 0) return null;
  const previous = pages[index - 1];
  const next = pages[index + 1];
  if (!previous && !next) return null;
  return (
    <nav className="docs-pager" aria-label="Pages">
      {previous ? (
        <a className="docs-pager-link" href={previous.href} rel="prev">
          <span className="docs-pager-direction">
            <Icon name="arrow-left" size={14} />
            Previous
          </span>
          <span className="docs-pager-title">{previous.label}</span>
        </a>
      ) : (
        <span />
      )}
      {next ? (
        <a className="docs-pager-link docs-pager-next" href={next.href} rel="next">
          <span className="docs-pager-direction">
            Next
            <Icon name="arrow-right" size={14} />
          </span>
          <span className="docs-pager-title">{next.label}</span>
        </a>
      ) : null}
    </nav>
  );
}

function Sidebar({
  catalog,
  packages,
  path,
  blockPages,
}: {
  catalog: Catalog;
  packages: DocsPackage[];
  path: string;
  blockPages: readonly BlockPageLink[];
}): Child {
  return (
    <aside className="docs-sidebar" id="docs-navigation" aria-label="Documentation navigation">
      <a className="docs-brand" href="/">
        <SiteMark depth={path ? path.split("/").length : 0} />
        <strong>Meowland</strong>
        <span>docs</span>
      </a>
      <div className="docs-search-wrap">
        <SearchInput
          className="docs-search"
          aria-label="Filter navigation"
          placeholder="Filter navigation…"
        />
        <kbd className="docs-search-key" aria-hidden="true">
          /
        </kbd>
      </div>
      <div className="docs-catalog" id="docs-catalog">
        <SidebarContent aria-label="Documentation">
          {sidebarGroups(catalog, packages, path, blockPages).map((group) => (
            <SidebarGroup>
              <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
              <SidebarMenu>
                {group.items.map((item) => (
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      current={path === item.id}
                      render={(bindings) => <a {...bindings} href={item.href} />}
                    >
                      {item.icon ? <SidebarMenuIcon>{item.icon}</SidebarMenuIcon> : null}
                      <SidebarMenuLabel>{item.label}</SidebarMenuLabel>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroup>
          ))}
        </SidebarContent>
        <p className="docs-catalog-empty" id="docs-catalog-empty" hidden>
          No navigation entries match that filter.
        </p>
      </div>
    </aside>
  );
}

/** One choice in the appearance menu: a radio row with its icon and name. */
function AppearanceChoice({
  group,
  value,
  icon,
  children,
}: {
  group: string;
  value: string;
  icon: IconSourceProps["source"];
  children: Child;
}): Child {
  return (
    <label>
      <input type="radio" name={group} value={value} />
      <IconSource source={icon} size={14} />
      <span>{children}</span>
    </label>
  );
}

function Document({
  theme,
  catalog,
  packages,
  blockPages = [],
  path,
  title,
  description,
  trail,
  children,
}: DocumentOptions): Child {
  const depth = path ? path.split("/").length : 0;
  const documentTitle = title === SITE_NAME ? title : `${title} · ${SITE_NAME}`;
  return (
    <html lang="en" {...themeAttributes(theme)}>
      <head>
        <meta charSet="UTF-8" />
        <script dangerouslySetInnerHTML={{ __html: APPEARANCE_EARLY }} />
        {/* Focus rings follow the keyboard, not the browser's guess after a tap. */}
        <script dangerouslySetInnerHTML={{ __html: focusModalityScript }} />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="description" content={description ?? SITE_DESCRIPTION} />
        {/* Keep the versioned root URL out of Bun's page-relative icon bundling. */}
        <link rel="shortcut icon" href={FAVICON} />
        <link rel="stylesheet" href={stylesheetHref(depth)} />
        <title>{documentTitle}</title>
      </head>
      <body>
        <div className="docs-shell">
          <div className="docs-mobile-bar">
            <a className="docs-mobile-brand" href="/">
              <SiteMark depth={depth} />
              Meowland <span>docs</span>
            </a>
            <button
              className="docs-navigation-toggle"
              id="docs-navigation-toggle"
              type="button"
              aria-controls="docs-navigation"
              aria-expanded="false"
              hidden
            >
              <Icon name="menu" size={16} />
              Navigation
            </button>
          </div>
          <Sidebar catalog={catalog} packages={packages} path={path} blockPages={blockPages} />
          <div className="docs-main">
            <header className="docs-header">
              <Breadcrumb aria-label="Breadcrumb">
                <BreadcrumbList>
                  {trail.map((item, index) => (
                    <BreadcrumbItem>
                      {index > 0 ? <BreadcrumbSeparator /> : null}
                      {item.href ? (
                        <BreadcrumbLink
                          current={index === trail.length - 1}
                          render={(props) => <a {...props} href={item.href} />}
                        >
                          {item.label}
                        </BreadcrumbLink>
                      ) : index === trail.length - 1 ? (
                        <BreadcrumbCurrent>{item.label}</BreadcrumbCurrent>
                      ) : (
                        <span>{item.label}</span>
                      )}
                    </BreadcrumbItem>
                  ))}
                </BreadcrumbList>
              </Breadcrumb>
              <button className="docs-search-open" id="docs-search-open" type="button" hidden>
                <Icon name="search" size={14} />
                <span>Search</span>
                <kbd aria-hidden="true">⌘K</kbd>
              </button>
              <div className="docs-appearance-menu">
                <button
                  className="docs-appearance"
                  id="docs-appearance"
                  type="button"
                  aria-label="Appearance"
                  aria-expanded="false"
                  aria-controls="docs-appearance-panel"
                  hidden
                >
                  <IconSource source={Monitor} size={16} className="docs-appearance-auto" />
                  <IconSource source={Sun} size={16} className="docs-appearance-light" />
                  <IconSource source={Moon} size={16} className="docs-appearance-dark" />
                </button>
                <div className="docs-appearance-panel" id="docs-appearance-panel" hidden>
                  <fieldset>
                    <legend>Theme</legend>
                    <AppearanceChoice group="docs-theme" value="standard" icon={Palette}>
                      {DOCS_THEME_LABELS.standard}
                    </AppearanceChoice>
                    <AppearanceChoice group="docs-theme" value="journal" icon={BookOpen}>
                      {DOCS_THEME_LABELS.journal}
                    </AppearanceChoice>
                    <AppearanceChoice group="docs-theme" value="meow" icon={PawPrint}>
                      {DOCS_THEME_LABELS.meow}
                    </AppearanceChoice>
                    <AppearanceChoice group="docs-theme" value="ottr" icon={Waves}>
                      {DOCS_THEME_LABELS.ottr}
                    </AppearanceChoice>
                    <AppearanceChoice group="docs-theme" value="doodle" icon={Pencil}>
                      {DOCS_THEME_LABELS.doodle}
                    </AppearanceChoice>
                    <AppearanceChoice group="docs-theme" value="pine" icon={TreePine}>
                      {DOCS_THEME_LABELS.pine}
                    </AppearanceChoice>
                  </fieldset>
                  <fieldset>
                    <legend>Appearance</legend>
                    <AppearanceChoice group="docs-scheme" value="auto" icon={Monitor}>
                      System
                    </AppearanceChoice>
                    <AppearanceChoice group="docs-scheme" value="light" icon={Sun}>
                      Light
                    </AppearanceChoice>
                    <AppearanceChoice group="docs-scheme" value="dark" icon={Moon}>
                      Dark
                    </AppearanceChoice>
                  </fieldset>
                </div>
              </div>
              <a className="docs-header-link" href="/playground/">
                <IconSource source={LayoutPanelLeft} size={14} />
                <span>Playground</span>
              </a>
            </header>
            <main className={path === "" ? "docs-content docs-content-home" : "docs-content"}>
              <article className="docs-article">{children}</article>
              <Pager catalog={catalog} packages={packages} path={path} blockPages={blockPages} />
              <footer className="docs-footer">
                <span>Meowland documentation</span>
                <span>
                  <a href="/llms.txt">llms.txt</a> · <a href="/agents.md">agents.md</a>
                </span>
              </footer>
            </main>
          </div>
        </div>
        <dialog
          className="docs-search-dialog"
          id="docs-search-dialog"
          aria-label="Search the documentation"
        >
          <div className="docs-search-field">
            <Icon name="search" size={16} />
            {/* A text input, so Escape closes the dialog instead of clearing a search field. */}
            <input
              type="text"
              enterKeyHint="search"
              placeholder="Search components, packages and guides…"
              aria-label="Search the documentation"
              role="combobox"
              aria-expanded="true"
              aria-controls="docs-search-results"
              autoComplete="off"
              spellCheck={false}
            />
            <kbd aria-hidden="true">Esc</kbd>
          </div>
          <ul className="docs-search-results" id="docs-search-results" role="listbox" />
          <p className="docs-search-empty" hidden>
            No pages match. Try a component name or a word from its description.
          </p>
        </dialog>
        <script dangerouslySetInnerHTML={{ __html: HYDRATION_REGISTRY }} />
        <script dangerouslySetInnerHTML={{ __html: CATALOG_FILTER }} />
        <script dangerouslySetInnerHTML={{ __html: NAVIGATION_DISCLOSURE }} />
        <script dangerouslySetInnerHTML={{ __html: SOFT_NAVIGATION }} />
        <script dangerouslySetInnerHTML={{ __html: NAVIGATION_GROUPS }} />
        <script dangerouslySetInnerHTML={{ __html: NAVIGATION_REVEAL }} />
        <script dangerouslySetInnerHTML={{ __html: PREVIEW_FIT }} />
        <script dangerouslySetInnerHTML={{ __html: APPEARANCE_MENU }} />
        <script dangerouslySetInnerHTML={{ __html: FILTER_SHORTCUT }} />
        <script dangerouslySetInnerHTML={{ __html: EXAMPLE_TABS }} />
        <script dangerouslySetInnerHTML={{ __html: CODE_ACTIONS }} />
        <script dangerouslySetInnerHTML={{ __html: SEARCH }} />
      </body>
    </html>
  );
}

/** Render one page document. */
export function renderDocument(options: DocumentOptions): string {
  return `<!doctype html>\n${renderToHtml(<Document {...options} />)}`;
}
