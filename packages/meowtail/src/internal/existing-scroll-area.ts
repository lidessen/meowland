import { createScrollAreaEngine } from "./scroll-area";

/** Attach the shared scroll engine without changing a host-owned element or its children. */
export function attachExistingScrollArea(element: HTMLElement): () => void {
  const engine = createScrollAreaEngine({ type: "auto", scrollHideDelay: 600, stickToEnd: false });
  const detachRoot = engine.attachRoot(element);
  const detachViewport = engine.attachViewport(element);
  const window = element.ownerDocument.defaultView;
  let frame: number | undefined;
  let disposed = false;
  const schedule = () => {
    if (disposed || frame !== undefined) return;
    if (!window) {
      engine.refresh();
      return;
    }
    frame = window.requestAnimationFrame(() => {
      frame = undefined;
      if (!disposed) engine.refresh();
    });
  };
  const resize = window?.ResizeObserver ? new window.ResizeObserver(schedule) : undefined;
  const observeChildren = () => {
    resize?.disconnect();
    for (const child of element.children) resize?.observe(child);
  };
  const mutation = window?.MutationObserver
    ? new window.MutationObserver((records) => {
        if (records.some((record) => record.type === "childList" && record.target === element))
          observeChildren();
        if (records.some((record) => record.type !== "attributes" || record.target !== element))
          schedule();
      })
    : undefined;
  observeChildren();
  mutation?.observe(element, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ["style", "class", "hidden", "open"],
  });
  element.addEventListener("load", schedule, true);
  schedule();
  return () => {
    disposed = true;
    if (frame !== undefined) window?.cancelAnimationFrame(frame);
    element.removeEventListener("load", schedule, true);
    mutation?.disconnect();
    resize?.disconnect();
    detachViewport();
    detachRoot();
    engine.dispose();
  };
}
