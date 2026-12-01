/** Apply a numeric control reset after native handling unless a newer write superseded it. */
export function bindNumericFormReset(
  control: HTMLInputElement,
  readRevision: () => number,
  restore: () => void,
) {
  let active = true;
  let root: Node = control.ownerDocument;
  const reset = (event: Event) => {
    if (event.target !== control.form) return;
    const revision = readRevision();
    queueMicrotask(() => {
      if (active && !event.defaultPrevented && readRevision() === revision) restore();
    });
  };
  root.addEventListener("reset", reset, true);
  // Refs can run before insertion. Once mounted, use the tree receiving the native event.
  queueMicrotask(() => {
    if (!active) return;
    const mountedRoot = control.getRootNode();
    if (mountedRoot === root) return;
    root.removeEventListener("reset", reset, true);
    root = mountedRoot;
    root.addEventListener("reset", reset, true);
  });
  return () => {
    active = false;
    root.removeEventListener("reset", reset, true);
  };
}
