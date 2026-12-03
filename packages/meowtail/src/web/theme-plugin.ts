import type { Cleanup, ContainerContext, RuntimePlugin, VNode } from "meowjsx";
import type { MaybeSignal } from "meowjsx/signal";
import type { Selection } from "meowcss";
import type { MeowtailTheme } from "../theme";
import { chatFamilyComponents } from "../theme/families";
import { applyTheme, mountStyles } from "meowcss/web";
import { installFocusModality } from "./focus-modality";
import { createTailwind } from "./tailwind";
import { pageAttribute } from "../shared/page-attribute";

export interface MeowtailThemeOptions {
  /** The theme every Web mount delivers, from `defineMeowtailTheme` in `meowtail/theme`. */
  readonly theme: MeowtailTheme;
  /**
   * Whether Tailwind utility classes on rendered elements get their CSS, compiled at runtime by
   * Tailwind's own compiler with Meowland tokens under shadcn's names. Defaults to true; await
   * the plugin's `ready` before the first render to avoid a flash of unstyled utilities.
   */
  readonly tailwind?: boolean;
  /** The root selection, such as `standardOptions.select({ scheme: "dark" })`; a Signal stays live. */
  readonly config?: MaybeSignal<Selection>;
  /**
   * Whether the mount owns the page: the document element takes the theme's canvas and color
   * scheme, so a dark scheme does not sit on a white page. Defaults to true; pass false for a
   * region embedded in a page whose ground belongs to someone else.
   */
  readonly page?: boolean;
}

/** The theme plugin; `ready` settles once utility CSS can be built (at once without Tailwind). */
export type MeowtailThemePlugin = RuntimePlugin & { readonly ready: Promise<void> };

/** The documents whose page a theme plugin paints, with the number of mounts holding it. */
const pages = new WeakMap<Document, { count: number; release: Cleanup }>();

/**
 * Paints the page for one more mount. The first holder binds the document element; later holders
 * share that binding, and its theme and selection, until the last one releases it.
 */
function holdPage(
  document: Document,
  root: Element,
  theme: MeowtailTheme,
  config: MaybeSignal<Selection> | undefined,
): Cleanup {
  let entry = pages.get(document);
  if (!entry) {
    const html = document.documentElement;
    // A container that is the document element already carries the theme attributes.
    const removeTheme = root === html ? undefined : applyTheme(html, theme, config);
    html.setAttribute(pageAttribute, "");
    const created = {
      count: 0,
      release: () => {
        pages.delete(document);
        html.removeAttribute(pageAttribute);
        removeTheme?.();
      },
    };
    pages.set(document, (entry = created));
  }
  entry.count++;
  const held = entry;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    if (--held.count === 0) held.release();
  };
}

/**
 * In development, warns once when a chat component renders under a theme without `chatStyles`:
 * its parts would otherwise render unstyled without any error.
 */
function familyWarning(theme: MeowtailTheme): ((vnode: VNode) => void) | undefined {
  const nodeEnv = (globalThis as { process?: { env?: { NODE_ENV?: string } } }).process?.env
    ?.NODE_ENV;
  if (nodeEnv === "production" || theme.families.includes("chat")) return undefined;
  let warned = false;
  return (vnode) => {
    const component = vnode.componentPart?.component;
    if (warned || !component || !chatFamilyComponents.has(component)) return;
    warned = true;
    console.warn(
      `meowtail: <${component}> renders under a theme without chatStyles; add it with defineMeowtailTheme({ families: [chatStyles] }).`,
    );
  };
}

/** The containers a theme plugin currently binds, so a second mount into one fails loudly. */
const bound = new WeakSet<Element>();

function prepare(
  { theme, config, page = true }: MeowtailThemeOptions,
  { container, target }: ContainerContext,
): Cleanup | undefined {
  if (target !== "web") return undefined;
  const root = container as Element;
  const document = root.ownerDocument;
  if (root.getRootNode() !== document && root.isConnected) {
    throw new Error(
      "meowtail theme delivery needs a container in the document, not in a shadow root; mount the stylesheet in the shadow root yourself and omit createMeowtailTheme",
    );
  }
  if (bound.has(root)) {
    throw new Error(
      "meowtail theme delivery already binds this container; unmount the earlier render or render into a child element",
    );
  }
  const releases: Cleanup[] = [];
  try {
    releases.push(mountStyles(document, theme.cssText));
    releases.push(applyTheme(root, theme, config));
    releases.push(installFocusModality(document));
    if (page) releases.push(holdPage(document, root, theme, config));
  } catch (error) {
    for (const release of releases.reverse()) release();
    throw error;
  }
  bound.add(root);
  return () => {
    bound.delete(root);
    for (const release of releases.reverse()) release();
  };
}

/**
 * The runtime plugin that makes each Web mount render styled: it puts the theme's stylesheet in
 * the container's document (shared with any other holder of the same text), binds the theme
 * attributes to the container, paints the page with the theme's canvas and color scheme (unless
 * `page: false`) and tracks focus modality. It also gives Tailwind utility classes their CSS
 * (see `tailwind`). Install it next to `createMeowtail`:
 *
 * ```ts
 * const theme = createMeowtailTheme({ theme: defineMeowtailTheme({ families: [chatStyles] }) });
 * const runtime = createRuntime({
 *   plugins: [createMeowtail(), theme],
 * });
 * await theme.ready;
 * ```
 *
 * Static output does not mount it; deliver the theme CSS at build time, use `themeAttributes`
 * there, and build utility CSS with `createTailwind().cssText()` after its `ready`.
 */
export function createMeowtailTheme(options: MeowtailThemeOptions): MeowtailThemePlugin {
  const scanner = options.tailwind === false ? undefined : createTailwind();
  const missingFamily = familyWarning(options.theme);
  return {
    name: "meowtail-theme",
    ready: scanner?.ready ?? Promise.resolve(),
    render:
      missingFamily && scanner?.render
        ? (context, next) => {
            missingFamily(context.vnode);
            return scanner.render!(context, next);
          }
        : missingFamily
          ? (context, next) => {
              missingFamily(context.vnode);
              return next(context.vnode);
            }
          : scanner?.render,
    prepareContainer(context) {
      const releaseTheme = prepare(options, context);
      try {
        const releaseScanner = scanner?.prepareContainer?.(context);
        return () => {
          releaseScanner?.();
          releaseTheme?.();
        };
      } catch (error) {
        releaseTheme?.();
        throw error;
      }
    },
  };
}
