import {
  isSignal,
  unwrap,
  type PropertyBinding,
  type RendererCleanup,
  type RenderStrategy,
} from "../src/index";
import { ATTRIBUTE_NAMES, HTML_NAMESPACE, SVG_NAMESPACE, isRecord } from "./html-facts";
import { classText } from "../src/style";
import { bindElementPart } from "./parts";

/** DOM nodes are text, comment, and element nodes; the strategy owns all three. */
export type DomNode = Node;

function cssPropertyName(property: string): string {
  return property.startsWith("--")
    ? property
    : property.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}

function applyStyleEntry(element: HTMLElement, cssProperty: string, value: unknown): void {
  const resolved = unwrap(value);
  if (resolved === null || resolved === undefined || resolved === false)
    element.style.removeProperty(cssProperty);
  else element.style.setProperty(cssProperty, String(resolved));
}

function bindDOMStyle(element: Element, initialValue: unknown): PropertyBinding {
  let mode: "none" | "string" | "object" = "none";
  const innerCleanups = new Map<string, RendererCleanup>();
  const appliedValues = new Map<string, unknown>();

  const clearInner = (): void => {
    for (const unsubscribe of innerCleanups.values()) unsubscribe();
    innerCleanups.clear();
    appliedValues.clear();
  };

  const apply = (value: unknown): void => {
    const resolved = unwrap(value);
    if (resolved === null || resolved === undefined || resolved === false) {
      clearInner();
      if (mode !== "none") {
        element.removeAttribute("style");
        mode = "none";
      }
      return;
    }

    if (!(element instanceof HTMLElement)) {
      clearInner();
      element.setAttribute("style", String(resolved));
      mode = "string";
      return;
    }

    if (typeof resolved === "string") {
      clearInner();
      element.style.cssText = resolved;
      mode = "string";
      return;
    }

    if (isRecord(resolved)) {
      if (mode === "string") element.style.cssText = "";
      mode = "object";
      const nextKeys = new Set<string>();
      for (const [property, propertyValue] of Object.entries(resolved)) {
        const cssProperty = cssPropertyName(property);
        nextKeys.add(cssProperty);
        if (
          appliedValues.has(cssProperty) &&
          Object.is(appliedValues.get(cssProperty), propertyValue)
        )
          continue;
        innerCleanups.get(cssProperty)?.();
        innerCleanups.delete(cssProperty);
        appliedValues.set(cssProperty, propertyValue);
        applyStyleEntry(element, cssProperty, propertyValue);
        if (isSignal(propertyValue)) {
          innerCleanups.set(
            cssProperty,
            propertyValue.subscribe((next) => applyStyleEntry(element, cssProperty, next)),
          );
        }
      }
      for (const cssProperty of appliedValues.keys()) {
        if (nextKeys.has(cssProperty)) continue;
        innerCleanups.get(cssProperty)?.();
        innerCleanups.delete(cssProperty);
        appliedValues.delete(cssProperty);
        element.style.removeProperty(cssProperty);
      }
      return;
    }

    clearInner();
    element.setAttribute("style", String(resolved));
    mode = "string";
  };

  apply(initialValue);
  return {
    update: apply,
    cleanup: clearInner,
  };
}

function bindDOMEvent(element: Element, name: string, initialValue: unknown): PropertyBinding {
  const eventName = name.slice(2).replace(/^:/, "").toLowerCase();
  const propertyName = `on${eventName}`;
  const target = element as unknown as Record<string, unknown>;
  const useListener = !(propertyName in element);
  let current: ((event: Event) => void) | null = null;
  let attached = false;
  const dispatch: EventListener = (event) => {
    current?.(event);
  };

  const update = (value: unknown): void => {
    const resolved = unwrap(value);
    const handler = typeof resolved === "function" ? (resolved as (event: Event) => void) : null;
    current = handler;
    if (useListener) {
      if (handler && !attached) {
        element.addEventListener(eventName, dispatch);
        attached = true;
      } else if (!handler && attached) {
        element.removeEventListener(eventName, dispatch);
        attached = false;
      }
      return;
    }
    target[propertyName] = handler;
  };

  update(initialValue);
  return {
    update,
    cleanup() {
      if (useListener) {
        if (attached) {
          element.removeEventListener(eventName, dispatch);
          attached = false;
        }
      } else if (target[propertyName] === current) {
        target[propertyName] = null;
      }
      current = null;
    },
  };
}

function bindDOMProperty(element: Element, name: string, value: unknown): PropertyBinding | void {
  if (name === "style") return bindDOMStyle(element, value);
  if (name.startsWith("on") && name.length > 2) return bindDOMEvent(element, name, value);
  return;
}

/**
 * Land one prop on a real element: class and style, raw HTML, events, and the
 * attribute/property split the Web runtime has always used.
 */
export function setDOMProperty(
  element: Element,
  name: string,
  value: unknown,
): RendererCleanup | void {
  const resolved = unwrap(value);
  const target = element as unknown as Record<string, unknown>;

  if (name === "ref") {
    const cleanup = typeof resolved === "function" ? resolved(element) : undefined;
    if (typeof cleanup === "function") return cleanup;
    return;
  }

  if (name === "class" || name === "className") {
    element.setAttribute(
      "class",
      typeof resolved === "string" ? (resolved.trim() ? resolved : "") : classText(resolved),
    );
    return;
  }

  if (name === "style") {
    return bindDOMStyle(element, resolved).cleanup;
  }

  if (name === "dangerouslySetInnerHTML") {
    if (isRecord(resolved) && typeof resolved.__html === "string")
      element.innerHTML = resolved.__html;
    return;
  }

  if (name.startsWith("on") && name.length > 2) {
    return bindDOMEvent(element, name, resolved).cleanup;
  }

  const attributeName = ATTRIBUTE_NAMES[name] ?? name;
  if (resolved === null || resolved === undefined || resolved === false) {
    if (typeof target[name] === "boolean") target[name] = false;
    element.removeAttribute(attributeName);
    return;
  }

  if (resolved === true) {
    if (typeof target[name] === "boolean") target[name] = true;
    element.setAttribute(attributeName, "");
    return;
  }

  if (
    !name.includes("-") &&
    !name.startsWith("data") &&
    !name.startsWith("aria") &&
    name in target
  ) {
    try {
      if (Reflect.set(target, name, resolved)) return;
    } catch {
      // Some DOM setters reject values by throwing instead of returning false.
    }
    // Getter-only DOM properties must also fall through in non-strict bundles.
  }

  element.setAttribute(attributeName, String(resolved));
  return;
}

function createHostElement(type: string, parent: DomNode | undefined): Element {
  const parentElement = parent as Element | undefined;
  const parentNamespace = parentElement?.namespaceURI;
  const parentName = (parentElement?.localName ?? parentElement?.nodeName)?.toLowerCase();

  if (type === "svg") return document.createElementNS(SVG_NAMESPACE, type);
  if (parentNamespace === SVG_NAMESPACE && parentName !== "foreignobject")
    return document.createElementNS(SVG_NAMESPACE, type);
  if (parentNamespace === SVG_NAMESPACE && parentName === "foreignobject")
    return document.createElementNS(HTML_NAMESPACE, type);
  return document.createElement(type);
}

/**
 * The DOM target of the MeowJSX renderer seam: node creation, tree operations,
 * and property landing. Component, Signal, lifecycle, and hook semantics stay
 * in core.
 */
export function createDomStrategy(): RenderStrategy<DomNode> {
  return {
    createText: (value) => document.createTextNode(value),
    setText(node, value) {
      (node as Text).data = value;
    },
    createElement: (type, parent) => createHostElement(type, parent),
    createMarker: (kind) => document.createComment(`meowjsx:${kind}`),
    getNextSibling: (node) => node.nextSibling,
    insert(parent, node, before) {
      parent.insertBefore(node, before ?? null);
    },
    remove(node) {
      (node as ChildNode).remove();
    },
    setProperty(node, name, value) {
      return setDOMProperty(node as unknown as Element, name, value);
    },
    bindProperty(node, name, value) {
      return bindDOMProperty(node as unknown as Element, name, value);
    },
    bindPart(node, part) {
      return bindElementPart(node as Element, part);
    },
    ownsChildren(vnode) {
      return Object.hasOwn(vnode.props, "dangerouslySetInnerHTML");
    },
  };
}
