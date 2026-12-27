import { expect, test } from "bun:test";
import { Window } from "happy-dom";
import { createRuntime, h } from "meowjsx";
import type { SignalLike } from "meowjsx/renderer";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { Reasoning } from "../../../src/chat/reasoning";

function mount(node: unknown) {
  const dom = new Window();
  const keys = ["document", "HTMLElement", "Element", "Node"] as const;
  const previous = new Map<string, PropertyDescriptor | undefined>();
  for (const key of keys) {
    previous.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, {
      value: (dom as unknown as Record<string, unknown>)[key],
      configurable: true,
      writable: true,
    });
  }
  const host = dom.document.createElement("div");
  dom.document.body.append(host);
  const mounted = createWebRenderer(createRuntime()).render(
    node as never,
    host as unknown as Element,
  );
  const paragraphs = () =>
    [...host.querySelectorAll('[data-slot="reasoning-text"]')] as unknown as HTMLElement[];
  return {
    host,
    paragraphs,
    unmount() {
      mounted.unmount();
      host.remove();
      for (const key of keys) {
        const descriptor = previous.get(key);
        if (descriptor) Object.defineProperty(globalThis, key, descriptor);
        else Reflect.deleteProperty(globalThis, key);
      }
    },
  };
}

function createExternalSignal<T>(initial: T) {
  let current = initial;
  const listeners = new Set<(value: T) => void>();
  const source: SignalLike<T> = {
    get value() {
      return current;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
  return {
    source,
    get subscriberCount() {
      return listeners.size;
    },
    set(next: T) {
      current = next;
      for (const listener of [...listeners]) listener(next);
    },
  };
}

test("preserves DOM identity for older paragraphs and the streaming paragraph", async () => {
  const text = signal("First paragraph.\n\nSecond start");
  const view = mount(<Reasoning activity="Thinking" text={text} active />);
  try {
    const initial = view.paragraphs();
    expect(initial.map((node) => node.textContent)).toEqual([
      "First paragraph.",
      "Second start",
    ]);
    const [first, second] = initial as [HTMLElement, HTMLElement];

    text.value = "First paragraph.\n\nSecond start, continuing";
    await Promise.resolve();
    expect(view.paragraphs()).toEqual([first, second]);
    expect(second.textContent).toBe("Second start, continuing");

    text.value = "First paragraph.\n\nSecond start, continuing.\n\nThird begins";
    await Promise.resolve();
    const grown = view.paragraphs();
    expect(grown).toHaveLength(3);
    expect(grown[0]).toBe(first);
    expect(grown[1]).toBe(second);
    expect(grown[2]?.textContent).toBe("Third begins");

    const third = grown[2]!;
    text.value = "First paragraph.\n\nSecond start, continuing.\n\nThird begins and grows";
    await Promise.resolve();
    expect(view.paragraphs()).toEqual([first, second, third]);
    expect(third.textContent).toBe("Third begins and grows");
  } finally {
    view.unmount();
  }
});

test("handles duplicate paragraph text without key collisions", async () => {
  const text = signal("Same line\n\nSame line\n\nSame line");
  const view = mount(<Reasoning activity="Checking" text={text} active />);
  try {
    const initial = view.paragraphs();
    expect(initial).toHaveLength(3);
    expect(new Set(initial).size).toBe(3);
    expect(initial.map((node) => node.textContent)).toEqual([
      "Same line",
      "Same line",
      "Same line",
    ]);

    text.value = "Same line\n\nSame line updated\n\nSame line";
    await Promise.resolve();
    expect(view.paragraphs()).toEqual(initial);
    expect(initial.map((node) => node.textContent)).toEqual([
      "Same line",
      "Same line updated",
      "Same line",
    ]);
  } finally {
    view.unmount();
  }
});

test("grows, shrinks, clears, and regrows paragraphs by position", async () => {
  const text = signal("One");
  const view = mount(<Reasoning activity="Drafting" text={text} active />);
  try {
    const [one] = view.paragraphs() as [HTMLElement];
    expect(one.textContent).toBe("One");

    text.value = "One\n\nTwo\n\nThree";
    await Promise.resolve();
    const grown = view.paragraphs();
    expect(grown).toHaveLength(3);
    expect(grown[0]).toBe(one);
    expect(grown.map((node) => node.textContent)).toEqual(["One", "Two", "Three"]);

    text.value = "One\n\nTwo";
    await Promise.resolve();
    expect(view.paragraphs()).toEqual([grown[0]!, grown[1]!]);

    text.value = "   \n\n  ";
    await Promise.resolve();
    expect(view.paragraphs()).toEqual([]);

    text.value = "Fresh one\n\nFresh two";
    await Promise.resolve();
    expect(view.paragraphs().map((node) => node.textContent)).toEqual(["Fresh one", "Fresh two"]);
  } finally {
    view.unmount();
  }
});

test("tracks an external SignalLike text source and unsubscribes on unmount", async () => {
  const external = createExternalSignal("Intro\n\nWorking");
  const view = mount(<Reasoning activity="Thinking" text={external.source} active />);
  try {
    expect(external.subscriberCount).toBe(1);
    const [first, second] = view.paragraphs() as [HTMLElement, HTMLElement];

    external.set("Intro\n\nWorking harder");
    await Promise.resolve();
    expect(view.paragraphs()).toEqual([first, second]);
    expect(second.textContent).toBe("Working harder");

    external.set("Intro\n\nWorking harder\n\nDone");
    await Promise.resolve();
    const grown = view.paragraphs();
    expect(grown[0]).toBe(first);
    expect(grown[1]).toBe(second);
    expect(grown[2]?.textContent).toBe("Done");
  } finally {
    view.unmount();
  }
  expect(external.subscriberCount).toBe(0);
});

test("static HTML preserves paragraph splitting and disclosure semantics", () => {
  const html = createWebRenderer(createRuntime()).renderToHtml(
    <Reasoning activity="Thinking" doneActivity="Thought for 2s" text="First\n\n  \n\nSecond" />,
  );
  expect(html).toContain("Thought for 2s");
  expect(html.match(/data-slot="reasoning-text"/g)).toHaveLength(2);
  expect(html).toContain(">First</p>");
  expect(html).toContain(">Second</p>");
});
