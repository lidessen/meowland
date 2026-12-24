/** Observe resets on the current form owner and record whether a newer write followed the event. */
export function bindFormReset(
  control: HTMLInputElement | HTMLTextAreaElement | HTMLFieldSetElement | HTMLSelectElement,
  readRevision: () => number,
  afterReset: (superseded: boolean, revision: number) => void,
  {
    defer = "microtask",
    ownsForm = (target) => target === control.form,
    track,
  }: {
    defer?: "microtask" | "task";
    ownsForm?: (target: EventTarget | null) => boolean;
    /** Records a pending reset and releases it after the default action or cancellation. */
    track?: (revision: number) => (() => void) | undefined;
  } = {},
) {
  let active = true;
  const document = control.ownerDocument;
  let mountedRoot: Node | undefined;
  const reset = (event: Event) => {
    if (
      event.currentTarget === document &&
      mountedRoot &&
      event.composedPath().includes(mountedRoot)
    )
      return;
    if (!ownsForm(event.target)) return;
    const revision = readRevision();
    const untrack = track?.(revision);
    const finish = () => {
      try {
        if (active && !event.defaultPrevented) afterReset(readRevision() !== revision, revision);
      } finally {
        untrack?.();
      }
    };
    if (defer === "task") setTimeout(finish, 0);
    else queueMicrotask(finish);
  };
  document.addEventListener("reset", reset, true);
  // Refs can run before insertion. Keep the document listener for controls inserted later.
  queueMicrotask(() => {
    if (!active) return;
    const root = control.getRootNode();
    if (root === document) return;
    mountedRoot = root;
    mountedRoot.addEventListener("reset", reset, true);
  });
  return () => {
    active = false;
    document.removeEventListener("reset", reset, true);
    mountedRoot?.removeEventListener("reset", reset, true);
  };
}
