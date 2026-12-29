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
      if (event.isComposing || event.keyCode === 229) return;
      if (shortcuts.size === 1) {
        for (const shortcut of shortcuts) {
          if ((shortcut.priority?.() ?? 0) >= 0) shortcut.handle(event);
        }
        return;
      }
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

/** A chord is fixed for a mount. Mod means Meta on Apple platforms, Control elsewhere. */
export function shortcutKeys(chord: string, document: Document): string[] {
  const apple = /Mac|iPhone|iPad/.test(document.defaultView?.navigator.platform ?? "");
  return chord.split("+").map((key) => {
    const lower = key.trim().toLowerCase();
    return lower === "mod"
      ? apple
        ? "Meta"
        : "Control"
      : lower === "ctrl"
        ? "Control"
        : lower === "cmd"
          ? "Meta"
          : lower === "alt"
            ? "Alt"
            : lower === "shift"
              ? "Shift"
              : key.trim();
  });
}

const origins = new WeakMap<MouseEvent, KeyboardEvent>();
let activating: KeyboardEvent | undefined;
/** Retain the key event when a shortcut delegates to a native click. */
export function shortcutOrigin(event: MouseEvent): Event {
  if (activating) origins.set(event, activating);
  return origins.get(event) ?? event;
}

export function registerElementShortcut(
  element: HTMLElement,
  chord: string | undefined | (() => string | undefined),
  priority: () => number,
  activate?: (event: KeyboardEvent) => void,
): () => void {
  if (!chord) return () => {};
  const document = element.ownerDocument;
  type ParsedChord = {
    raw: string;
    key: string;
    ctrl: boolean;
    meta: boolean;
    alt: boolean;
    shift: boolean;
  };
  let cached: ParsedChord | null | undefined;
  const parse = (raw: string): ParsedChord | null => {
    if (cached && cached.raw === raw) return cached;
    const parts = shortcutKeys(raw, document).map((part) => part.toLowerCase());
    const key = parts.pop();
    if (!key || parts.some((part) => !["control", "meta", "alt", "shift"].includes(part))) {
      cached = null;
      return null;
    }
    cached = {
      raw,
      key,
      ctrl: parts.includes("control"),
      meta: parts.includes("meta"),
      alt: parts.includes("alt"),
      shift: parts.includes("shift"),
    };
    return cached;
  };
  if (typeof chord === "string") parse(chord);

  return registerShortcut(
    document,
    (event) => {
      if (event.defaultPrevented || event.repeat || event.isComposing || event.keyCode === 229)
        return;
      const value = typeof chord === "function" ? chord() : chord;
      if (!value) return;
      const parsed = parse(value);
      if (!parsed) return;
      // Match key and modifiers purely in memory before querying DOM state or layout.
      if (
        event.key.toLowerCase() !== parsed.key ||
        event.ctrlKey !== parsed.ctrl ||
        event.metaKey !== parsed.meta ||
        event.altKey !== parsed.alt ||
        event.shiftKey !== parsed.shift
      )
        return;
      if (
        !element.isConnected ||
        element.matches(':disabled, [aria-disabled="true"]') ||
        element.closest("[inert], [hidden]") ||
        !element.getClientRects().length
      )
        return;
      const editable = event.composedPath().some((node) => {
        if (!(node instanceof document.defaultView!.Element)) return false;
        return node.matches(
          'input, textarea, select, [contenteditable]:not([contenteditable="false"])',
        );
      });
      if (editable && !event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      if (activate) activate(event);
      else {
        activating = event;
        try {
          element.click();
        } finally {
          activating = undefined;
        }
      }
      return true;
    },
    { priority },
  );
}
