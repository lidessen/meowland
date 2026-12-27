import { expect, test } from "bun:test";
import { Window } from "happy-dom";
import { createRuntime, h } from "meowjsx";
import type { SignalLike } from "meowjsx/renderer";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { Reasoning } from "../../../src/chat/reasoning";
import { TaskList, type TaskListEntry } from "../../../src/components/task-list";
import { createMeowtail } from "../../../src/registry";

const dom = new Window() as unknown as Record<string, unknown>;
for (const key of ["document", "HTMLElement", "Element", "Node", "MutationObserver"]) {
  Object.defineProperty(globalThis, key, { value: dom[key], configurable: true, writable: true });
}

function mount(node: unknown) {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const host = document.createElement("div");
  document.body.append(host);
  const mounted = createWebRenderer(runtime).render(node as never, host);
  return {
    host,
    unmount() {
      mounted.unmount();
      host.remove();
    },
  };
}

const plan = (current: number): TaskListEntry[] =>
  ["Scaffold", "Registry", "Gating"].map((label, index) => ({
    id: label.toLowerCase(),
    label,
    status: index < current ? "success" : index === current ? "running" : "queued",
  }));

test("a task list counts done steps, keeps rows by id and states them in text", async () => {
  const items = signal(plan(1));
  const view = mount(<TaskList items={items} />);
  const root = view.host.querySelector("details")!;
  const count = view.host.querySelector("[data-slot='task-list-count']")!;
  const rows = () => [...view.host.querySelectorAll("li")];
  expect(root.open).toBe(true);
  expect(root.hasAttribute("data-status")).toBe(false);
  expect(count.textContent).toBe("1/3");
  expect(count.getAttribute("aria-label")).toBe("1 of 3 done");
  expect(rows().map((row) => row.getAttribute("data-status"))).toEqual([
    "success",
    "running",
    "queued",
  ]);
  expect(rows()[1]!.querySelector("[data-slot='task-list-state']")!.textContent).toBe("Running");
  const registry = rows()[1];

  items.value = plan(3);
  await Promise.resolve();
  expect(count.textContent).toBe("3/3");
  expect(root.hasAttribute("data-status")).toBe(false);
  expect(rows()[1]).toBe(registry!);
  view.unmount();
});

test("task progress shows a percent only for checked host values", async () => {
  const items = signal<TaskListEntry[]>([
    { id: "a", label: "Registry", status: "running", progress: { value: 1, max: 25 } },
  ]);
  const view = mount(<TaskList items={items} />);
  expect(view.host.querySelector("[data-slot='task-list-progress']")!.textContent).toBe("4%");
  view.unmount();
  expect(() =>
    mount(
      <TaskList
        items={[{ id: "b", label: "Bad", status: "running", progress: { value: 2, max: 1 } }]}
      />,
    ),
  ).toThrow(RangeError);
});

test("reasoning stays open while active and folds to its done label afterwards", async () => {
  const active = signal(true);
  const text = signal("Reading the timeline.");
  const view = mount(
    <Reasoning
      activity="Drafting the rollout policy"
      doneActivity="Thought for 12s"
      text={text}
      active={active}
    />,
  );
  const root = view.host.querySelector("details")!;
  expect(root.open).toBe(true);
  expect(root.getAttribute("data-status")).toBe("running");
  expect(root.getAttribute("aria-busy")).toBe("true");
  expect(root.querySelector("summary")!.textContent).toContain("Drafting the rollout policy");

  text.value = "Reading the timeline.\nChecking the deploy policy.";
  active.value = false;
  await Promise.resolve();
  expect(root.open).toBe(false);
  expect(root.hasAttribute("aria-busy")).toBe(false);
  expect(root.querySelector("summary")!.textContent).toContain("Thought for 12s");
  expect(root.querySelector("p")!.textContent).toContain("Checking the deploy policy.");
  view.unmount();
});

test("reasoning preserves paragraph nodes while streaming, duplicating, shrinking and clearing", async () => {
  const text = signal("First.\n\nSecond");
  const view = mount(<Reasoning activity="Thinking" text={text} active />);
  const paragraphs = () => [...view.host.querySelectorAll("[data-slot='reasoning-text']")];
  const [first, second] = paragraphs();
  expect(paragraphs().map((node) => node.textContent)).toEqual(["First.", "Second"]);

  text.value = "First.\n\nSecond more";
  await Promise.resolve();
  expect(paragraphs()[0]).toBe(first!);
  expect(paragraphs()[1]).toBe(second!);
  expect(second!.textContent).toBe("Second more");

  text.value = "First.\n\nSecond more\n\nSame\n\nSame";
  await Promise.resolve();
  const grown = paragraphs();
  expect(grown).toHaveLength(4);
  expect(new Set(grown).size).toBe(4);
  expect(grown[0]).toBe(first!);
  expect(grown[1]).toBe(second!);
  expect(grown.map((node) => node.textContent)).toEqual(["First.", "Second more", "Same", "Same"]);

  const third = grown[2];
  text.value = "First.\n\nSecond more\n\nSame";
  await Promise.resolve();
  expect(paragraphs()).toHaveLength(3);
  expect(paragraphs()[0]).toBe(first!);
  expect(paragraphs()[1]).toBe(second!);
  expect(paragraphs()[2]).toBe(third!);

  text.value = "   \n\n  ";
  await Promise.resolve();
  expect(paragraphs()).toHaveLength(0);

  text.value = "Fresh one\n\nFresh two";
  await Promise.resolve();
  expect(paragraphs().map((node) => node.textContent)).toEqual(["Fresh one", "Fresh two"]);
  view.unmount();
});

test("reasoning tracks an external SignalLike text source and unsubscribes on unmount", async () => {
  let current = "Intro\n\nWorking";
  const listeners = new Set<(value: string) => void>();
  const text: SignalLike<string> = {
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
  const emit = (next: string) => {
    current = next;
    for (const listener of listeners) listener(next);
  };
  const view = mount(<Reasoning activity="Thinking" text={text} active />);
  const paragraphs = () => [...view.host.querySelectorAll("[data-slot='reasoning-text']")];
  expect(listeners.size).toBe(1);
  const [first, second] = paragraphs();

  emit("Intro\n\nWorking harder");
  await Promise.resolve();
  expect(paragraphs()[0]).toBe(first!);
  expect(paragraphs()[1]).toBe(second!);
  expect(second!.textContent).toBe("Working harder");

  emit("Intro\n\nWorking harder\n\nDone");
  await Promise.resolve();
  expect(paragraphs()[0]).toBe(first!);
  expect(paragraphs()[1]).toBe(second!);
  expect(paragraphs()[2]!.textContent).toBe("Done");

  view.unmount();
  expect(listeners.size).toBe(0);
});

test("reasoning tracks external SignalLike active, activity, doneActivity and text and cleans up", async () => {
  const make = <T,>(current: T) => {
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
    const set = (next: T) => {
      current = next;
      for (const listener of listeners) listener(next);
    };
    return { source, listeners, set };
  };
  const active = make(true);
  const activity = make("Drafting plan");
  const doneActivity = make("Thought for 4s");
  const text = make("First.\n\nSecond");
  const view = mount(
    <Reasoning
      active={active.source}
      activity={activity.source}
      doneActivity={doneActivity.source}
      text={text.source}
    />,
  );
  const root = view.host.querySelector("details")!;
  const summary = root.querySelector("summary")!;
  const paragraphs = () => [...view.host.querySelectorAll("[data-slot='reasoning-text']")];
  const [first, second] = paragraphs();

  expect(root.open).toBe(true);
  expect(root.getAttribute("data-status")).toBe("running");
  expect(root.getAttribute("aria-busy")).toBe("true");
  expect(summary.textContent).toContain("Drafting plan");

  activity.set("Checking cases");
  text.set("First.\n\nSecond refined");
  await Promise.resolve();
  expect(summary.textContent).toContain("Checking cases");
  expect(paragraphs().slice(0, 2)).toEqual([first!, second!]);
  expect(second!.textContent).toBe("Second refined");

  active.set(false);
  doneActivity.set("Thought for 9s");
  await Promise.resolve();
  expect([root.open, root.hasAttribute("data-status"), root.hasAttribute("aria-busy")]).toEqual([
    false,
    false,
    false,
  ]);
  expect(summary.textContent).toContain("Thought for 9s");
  expect(paragraphs().slice(0, 2)).toEqual([first!, second!]);

  view.unmount();
  for (const item of [active, activity, doneActivity, text]) expect(item.listeners.size).toBe(0);
});

test("only confirmed successes count; canceled, returned and unknown do not imply group success", async () => {
  const items = signal<TaskListEntry[]>([
    { id: "a", label: "Canceled", status: "canceled", claim: "done" },
    { id: "b", label: "Returned", status: "returned" },
    { id: "c", label: "Unknown", status: "unknown" },
  ]);
  const view = mount(<TaskList items={items} />);
  const root = view.host.querySelector("details")!;
  const count = view.host.querySelector("[data-slot='task-list-count']")!;
  expect(root.hasAttribute("data-status")).toBe(false);
  expect(count.textContent).toBe("0/3");
  expect(view.host.textContent).toContain("Canceled");
  expect(view.host.textContent).toContain("Returned");
  expect(view.host.textContent).toContain("Unconfirmed result");
  const row = view.host.querySelectorAll("li")[1];
  items.value = items.value.map((item) =>
    item.id === "b" ? { ...item, status: "success" } : item,
  );
  await Promise.resolve();
  expect(count.textContent).toBe("1/3");
  expect(view.host.querySelectorAll("li")[1]).toBe(row!);
  expect(root.hasAttribute("data-status")).toBe(false);
  view.unmount();
});
