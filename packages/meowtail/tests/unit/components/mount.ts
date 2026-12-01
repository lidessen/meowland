import { Window } from "happy-dom";
import { createRuntime, type Child, type Runtime } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";

/** Stands in for the browser Popover API on happy-dom elements and returns a function that removes it. */
function installPopoverApi(dom: Window) {
  const opened = new WeakSet<Element>();
  const prototype = dom.HTMLElement.prototype;
  const names = ["showPopover", "hidePopover", "matches"] as const;
  const originals = Object.getOwnPropertyDescriptors(prototype);
  const originalMatches = prototype.matches;
  Object.defineProperties(prototype, {
    showPopover: {
      configurable: true,
      writable: true,
      value(this: Element) {
        opened.add(this);
      },
    },
    hidePopover: {
      configurable: true,
      writable: true,
      value(this: Element) {
        opened.delete(this);
      },
    },
    matches: {
      configurable: true,
      writable: true,
      value(this: Element, selector: string) {
        return selector === ":popover-open"
          ? opened.has(this)
          : originalMatches.call(this, selector);
      },
    },
  });
  return () => {
    for (const name of names) {
      const descriptor = originals[name];
      if (descriptor) Object.defineProperty(prototype, name, descriptor);
      else Reflect.deleteProperty(prototype, name);
    }
  };
}

export function mountComponent(
  node: Child,
  runtime: Runtime = createRuntime(),
  options: { popover?: boolean } = {},
) {
  const window = new Window();
  const removePopoverApi = options.popover ? installPopoverApi(window) : undefined;
  const dom = window as unknown as Record<string, unknown>;
  if (options.popover) {
    for (const key of ["window", "getComputedStyle"]) {
      Object.defineProperty(globalThis, key, {
        value: key === "window" ? window : window.getComputedStyle.bind(window),
        configurable: true,
        writable: true,
      });
    }
  }
  for (const key of [
    "document",
    "HTMLElement",
    "HTMLInputElement",
    "Element",
    "Node",
    "MutationObserver",
    "ResizeObserver",
  ]) {
    Object.defineProperty(globalThis, key, {
      value: dom[key],
      configurable: true,
      writable: true,
    });
  }
  const host = document.createElement("div");
  document.body.append(host);
  const mounted = createWebRenderer(runtime).render(node, host);
  return {
    host,
    unmount() {
      mounted.unmount();
      host.remove();
      removePopoverApi?.();
    },
  };
}
