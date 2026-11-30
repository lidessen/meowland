import type { Runtime } from "meowjsx";

type Priority = "polite" | "assertive";
type Root = Document | ShadowRoot | HTMLDialogElement;

interface Region {
  node: HTMLElement;
  pending: string[];
}

interface Announcer {
  count: number;
  regions: Record<Priority, Region>;
  remove(): void;
}

const runtimes = new WeakMap<Runtime, WeakMap<Root, Announcer>>();

function acquire(runtime: Runtime, element: Element) {
  const document = element.ownerDocument;
  let current: Element | null = element;
  let dialog: HTMLDialogElement | undefined;
  while (current) {
    if (current.localName === "dialog") {
      dialog = current as HTMLDialogElement;
      break;
    }
    const tree = current.getRootNode();
    current = current.parentElement ?? ("host" in tree ? (tree as ShadowRoot).host : null);
  }
  const root = dialog ?? (element.getRootNode() as Document | ShadowRoot);
  let roots = runtimes.get(runtime);
  if (!roots) runtimes.set(runtime, (roots = new WeakMap()));
  let announcer = roots.get(root);
  if (!announcer) {
    const wrapper = document.createElement("div");
    wrapper.setAttribute("data-meowtail-announcer", "");
    Object.assign(wrapper.style, {
      position: "fixed",
      width: "1px",
      height: "1px",
      overflow: "hidden",
      clipPath: "inset(50%)",
      pointerEvents: "none",
    });
    const region = (role: "status" | "alert"): Region => {
      const node = document.createElement("div");
      node.setAttribute("role", role);
      node.setAttribute("aria-atomic", "true");
      wrapper.append(node);
      return { node, pending: [] };
    };
    announcer = {
      count: 0,
      regions: { polite: region("status"), assertive: region("alert") },
      remove: () => wrapper.remove(),
    };
    (root === document ? (document.body ?? document.documentElement) : root).append(wrapper);
    roots.set(root, announcer);
  }
  const active = announcer;
  active.count += 1;
  return {
    announce(message: string, priority: Priority) {
      const { node, pending } = active.regions[priority];
      pending.push(message);
      if (pending.length === 1) {
        queueMicrotask(() => {
          const text = pending.splice(0).join(" ");
          if (active.count) node.replaceChildren(document.createTextNode(text));
        });
      }
    },
    release() {
      active.count -= 1;
      if (!active.count) {
        active.remove();
        roots.delete(root);
      }
    },
  };
}

/** A component's announcements share regions with the other components in its runtime and tree. */
export function createAnnouncements(runtime: Runtime) {
  let connection: ReturnType<typeof acquire> | undefined;
  const waiting: { message: string; priority: Priority }[] = [];
  return {
    attach(element: Element) {
      let live = true;
      queueMicrotask(() => {
        if (!live || !element.isConnected) return;
        connection = acquire(runtime, element);
        for (const { message, priority } of waiting) connection.announce(message, priority);
        waiting.length = 0;
      });
      return () => {
        live = false;
        connection?.release();
        connection = undefined;
        waiting.length = 0;
      };
    },
    announce(message: string, priority: Priority = "polite") {
      if (!message) return;
      if (connection) connection.announce(message, priority);
      else waiting.push({ message, priority });
    },
  };
}
