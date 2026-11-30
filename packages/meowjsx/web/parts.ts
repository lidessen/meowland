import { partSlot, type PartDescriptor } from "../src/parts";

const parts = new WeakMap<Node, PartDescriptor>();

/** The runtime identity of a rendered part, independent of its DOM attributes. */
export function getElementPart(node: Node): PartDescriptor | undefined {
  return parts.get(node);
}

/** Bind an element created by a Web adapter rather than by the JSX renderer. */
export function bindElementPart(element: Element, part: PartDescriptor): () => void {
  element.setAttribute("data-slot", partSlot(part));
  parts.set(element, part);
  return () => {
    if (parts.get(element) === part) parts.delete(element);
  };
}
