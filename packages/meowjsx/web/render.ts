import {
  defaultRuntime,
  h,
  type ComponentObservation,
  type Child,
  type MountResult,
  type Runtime,
} from "../src/index";
import type { RenderableChild, RendererOptions } from "../src/renderer";
import {
  renderToHtmlWithRuntime,
  renderToHtmlAsyncWithRuntime,
  renderToHtmlStreamWithRuntime,
  type HtmlStreamOptions,
} from "./html";
import { createDomStrategy, setDOMProperty, type DomNode } from "./strategy";
import { WebObservationContext } from "./observation";

/**
 * The Web target API: a DOM mount entry and static HTML output bound to one
 * runtime, so a runtime that installed components, themes, or plugin overrides
 * renders its own tree.
 */
export interface WebRenderer {
  readonly runtime: Runtime;
  readonly render: (node: Child, container: Element) => MountResult;
  readonly renderToHtml: (node: Child) => string;
  readonly renderToHtmlAsync: (node: Child) => Promise<string>;
  readonly renderToHtmlStream: (node: Child, options?: HtmlStreamOptions) => AsyncIterable<string>;
}

export type WebRendererOptions = Pick<RendererOptions<DomNode>, "onError" | "observer"> & {
  observation?: ComponentObservation<DomNode>;
};

function createDomMount(
  runtime: Runtime = defaultRuntime,
  options: WebRendererOptions = {},
): WebRenderer["render"] {
  if (options.observation && options.observer)
    throw new Error("Web renderer accepts observation or observer, not both");
  const renderer = runtime.createRenderer<DomNode>(createDomStrategy(), {
    observer: options.observation?.observer ?? options.observer,
    onMount(vnode, node) {
      // A native select cannot resolve its value until its options exist.
      // The normal property subscription still handles subsequent Signal updates.
      if (vnode.type === "select") {
        // An explicit `value={undefined}` means no value, like an absent prop: select the first option.
        if (Object.hasOwn(vnode.props, "value") && vnode.props.value !== undefined)
          setDOMProperty(node as Element, "value", vnode.props.value);
        else resetSelectedness(node as unknown as HTMLSelectElement);
      }
    },
    onError:
      options.onError ??
      ((error) => {
        console.error("[meowjsx] async render failed", error);
      }),
  });

  return (node: Child, container: Element): MountResult => {
    const child = options.observation
      ? h(WebObservationContext.Provider, { value: options.observation }, node)
      : node;
    // Plugins prepare the container first, so a stylesheet or theme root exists when component
    // setup and refs run; they are released after the tree is gone.
    const release = runtime.targetHooks.prepareContainer(container, "web");
    let mounted: { unmount(): void };
    try {
      mounted = renderer.render(
        child as unknown as RenderableChild,
        container as unknown as DomNode,
        null,
      );
    } catch (error) {
      try {
        release();
      } catch {
        // Preserve the render error; the release is best-effort.
      }
      throw error;
    }
    return {
      unmount: () => {
        try {
          mounted.unmount();
        } finally {
          release();
        }
      },
    };
  };
}

function createWebRendererWithMount(runtime: Runtime, render: WebRenderer["render"]): WebRenderer {
  return {
    runtime,
    render,
    renderToHtml: (node) => renderToHtmlWithRuntime(runtime, node),
    renderToHtmlAsync: (node) => renderToHtmlAsyncWithRuntime(runtime, node),
    renderToHtmlStream: (node, options) => renderToHtmlStreamWithRuntime(runtime, node, options),
  };
}

export function createWebRenderer(
  runtime: Runtime = defaultRuntime,
  options: WebRendererOptions = {},
): WebRenderer {
  return createWebRendererWithMount(runtime, createDomMount(runtime, options));
}

/**
 * Siblings mount last to first, so the browser selects a single-choice select's first inserted
 * option, which is its last one. Without a host value, restore what parsing the same markup
 * would select: the last `selected` option, otherwise the first enabled one.
 */
function resetSelectedness(select: HTMLSelectElement): void {
  const options = Array.from(select.options ?? []);
  if (select.multiple || select.size > 1) {
    for (const option of options) option.selected = option.defaultSelected;
    return;
  }
  const chosen =
    options.filter((option) => option.defaultSelected).pop() ??
    options.find((option) => !option.disabled);
  if (chosen) chosen.selected = true;
}

const defaultDomRender = /* @__PURE__ */ createDomMount(defaultRuntime);

/** The default runtime's Web renderer; apps that install into it use this one. */
export const defaultWebRenderer = /* @__PURE__ */ createWebRendererWithMount(
  defaultRuntime,
  defaultDomRender,
);

// A pure read lets bundlers drop the default renderer when none of these members is used.
/* @__NO_SIDE_EFFECTS__ */
function defaultMember<Key extends keyof WebRenderer>(key: Key): WebRenderer[Key] {
  return defaultWebRenderer[key];
}

// Re-export the DOM mount directly so importing `render` does not retain the HTML helpers.
export const render: WebRenderer["render"] = defaultDomRender;
export const renderToHtml = /* @__PURE__ */ defaultMember("renderToHtml");
export const renderToHtmlAsync = /* @__PURE__ */ defaultMember("renderToHtmlAsync");
export const renderToHtmlStream = /* @__PURE__ */ defaultMember("renderToHtmlStream");
