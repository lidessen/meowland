import { Window } from "happy-dom";

/** DOM window properties that also exist on the Node global object. */
export type DomGlobalName = keyof Window & keyof typeof globalThis;

type WindowOptions = ConstructorParameters<typeof Window>[0];

function globalValue(dom: Window, name: DomGlobalName): unknown {
  const value: unknown = dom[name];
  if (typeof value !== "function") return value;
  // Window methods need the window as receiver; constructors keep their identity for `instanceof`.
  return value.prototype === undefined ? value.bind(dom) : value;
}

/**
 * Run a test against a happy-dom window with only the requested DOM globals installed.
 * Every touched global is restored in `finally`, and the window is closed afterwards.
 */
export async function withDom<T>(
  names: readonly DomGlobalName[],
  run: (dom: Window) => T | Promise<T>,
  options: WindowOptions = {},
): Promise<T> {
  const dom = new Window({
    url: "https://example.test",
    settings: { disableIframePageLoading: true },
    ...options,
  });
  const saved = names.map(
    (name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)] as const,
  );
  try {
    for (const name of names) {
      const value = globalValue(dom, name);
      if (value === undefined) continue;
      Object.defineProperty(globalThis, name, {
        value,
        configurable: true,
        writable: true,
      });
    }
    return await run(dom);
  } finally {
    for (const [name, descriptor] of [...saved].reverse()) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else Reflect.deleteProperty(globalThis, name);
    }
    await dom.happyDOM.close();
  }
}
