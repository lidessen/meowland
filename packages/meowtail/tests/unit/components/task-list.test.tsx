import { expect, test } from "bun:test";
import { Window } from "happy-dom";
import { createRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { ChatReasoning } from "../../../src/chat/reasoning";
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
    <ChatReasoning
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
