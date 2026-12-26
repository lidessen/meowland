/** IDs and focus are scoped to the actual DOM tree, including isolated content leaves. */
export function elementByIdInRoot(element: Element, id: string): HTMLElement | null {
  const root = element.getRootNode() as Document | ShadowRoot;
  return typeof root.getElementById === "function" ? root.getElementById(id) : null;
}

export function activeElementInRoot(element: Element): Element | null {
  return (element.getRootNode() as Document | ShadowRoot).activeElement ?? null;
}

/** Focus a connected enabled control when it is not already active. */
export function focusElementIfAvailable(
  element: HTMLElement | null | undefined,
  disabled = false,
): boolean {
  if (
    !element?.isConnected ||
    disabled ||
    element.matches(":disabled") ||
    activeElementInRoot(element) === element
  )
    return false;
  element.focus();
  return activeElementInRoot(element) === element;
}
