interface Shortcut {
  handle(event: KeyboardEvent): boolean | void;
  priority?: () => number;
}

interface Phase {
  shortcuts: Set<Shortcut>;
  release(): void;
}

const documents = new WeakMap<Document, Map<boolean, Phase>>();

/** Share the document listener. A negative priority excludes an inactive layer. */
export function registerShortcut(
  document: Document,
  handle: Shortcut["handle"],
  { capture = false, priority }: { capture?: boolean; priority?: Shortcut["priority"] } = {},
): () => void {
  let phases = documents.get(document);
  if (!phases) documents.set(document, (phases = new Map()));
  let phase = phases.get(capture);
  if (!phase) {
    const shortcuts = new Set<Shortcut>();
    const dispatch = (event: KeyboardEvent) => {
      if (event.isComposing) return;
      const order = [...shortcuts].reverse().map((shortcut) => ({
        shortcut,
        priority: shortcut.priority?.() ?? 0,
      }));
      order.sort((left, right) => right.priority - left.priority);
      for (const { shortcut, priority } of order) {
        if (priority < 0) break;
        if (shortcuts.has(shortcut) && shortcut.handle(event)) break;
      }
    };
    document.addEventListener("keydown", dispatch, capture);
    phase = {
      shortcuts,
      release: () => document.removeEventListener("keydown", dispatch, capture),
    };
    phases.set(capture, phase);
  }
  const registration = { handle, priority };
  phase.shortcuts.add(registration);
  const installed = phase;
  return () => {
    if (!installed.shortcuts.delete(registration) || installed.shortcuts.size) return;
    installed.release();
    phases.delete(capture);
  };
}
