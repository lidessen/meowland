/** Observe resets on the current form owner and record whether a newer write followed the event. */
export function bindFormReset(
  control: HTMLInputElement,
  readRevision: () => number,
  afterReset: (superseded: boolean) => void,
  defer: "microtask" | "task" = "microtask",
) {
  let active = true;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let root: Node = control.ownerDocument;
  const reset = (event: Event) => {
    if (event.target !== control.form) return;
    const revision = readRevision();
    const finish = () => {
      if (active && !event.defaultPrevented) afterReset(readRevision() !== revision);
    };
    if (defer === "task") {
      clearTimeout(timer);
      timer = setTimeout(finish, 0);
    } else queueMicrotask(finish);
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
    clearTimeout(timer);
    root.removeEventListener("reset", reset, true);
  };
}
