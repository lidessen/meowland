import { expect, test } from "bun:test";
import { Window } from "happy-dom";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { createMeowtail } from "../../src/registry";
import { Button } from "../../src/components/button";
import { AssistantView } from "../../src/chat/assistant";
import { Input } from "../../src/components/input";
import { Popover, PopoverTrigger } from "../../src/components/popover";
import { RadioGroup, RadioGroupItem } from "../../src/components/radio-group";
import { createAgentBridge, type AgentActionReceipt } from "../../src/agent";

function setup(shadow = false) {
  const dom = new Window();
  for (const key of [
    "window",
    "document",
    "HTMLElement",
    "HTMLInputElement",
    "Element",
    "Node",
    "MutationObserver",
    "ResizeObserver",
  ] as const) {
    Object.defineProperty(globalThis, key, { value: dom[key], configurable: true, writable: true });
  }
  const host = dom.document.createElement("div");
  dom.document.body.append(host);
  const root = dom.document.createElement("main");
  (shadow ? host.attachShadow({ mode: "open" }) : host).append(root);
  return { root: root as unknown as HTMLElement, host };
}

for (const shadow of [false, true]) {
  test(`snapshot filters and labels nodes in ${shadow ? "shadow root" : "document"}`, () => {
    const { root, host } = setup(shadow);
    root.innerHTML =
      '<span id="name">Task title</span><input data-slot="input" aria-labelledby="name" value="Hello"><div data-agent-secret><input aria-label="private label" value="private"><div contenteditable>private text</div><span id="secret">private reference</span><input placeholder="private hint"></div><input aria-labelledby="secret" value="Public"><div data-agent-hidden><button>Hidden task</button></div><div hidden><button>Hidden button</button></div><div inert><button>Inert button</button></div>';
    const bridge = createAgentBridge({ root });
    expect(bridge.query({ role: "textbox", label: "Task title" })[0]).toMatchObject({
      part: null,
      value: "Hello",
      actions: expect.arrayContaining(["input"]),
    });
    expect(bridge.query({ label: "[REDACTED]" }).map((node) => node.value)).toEqual([
      "[REDACTED]",
      "[REDACTED]",
      "[REDACTED]",
      "Public",
    ]);
    expect(JSON.stringify(bridge.snapshot())).not.toContain("private");
    expect(bridge.snapshot().map((node) => node.label)).not.toContain("Hidden task");
    expect(bridge.query({ role: "button" })).toHaveLength(0);
    expect(bridge.query({ label: "Task title" })[0]?.ref).toBe(
      bridge.query({ label: "Task title" })[0]?.ref,
    );
    host.remove();
  });
}

test("permission hooks guard mutations and receipts record approved actions", async () => {
  const { root, host } = setup();
  root.innerHTML =
    '<div data-agent-confirm><input aria-label="Title"></div><button disabled>Disabled</button><button>Later hidden</button>';
  const receipts: AgentActionReceipt[] = [];
  let approved = false;
  const bridge = createAgentBridge({
    root,
    authorize: () => approved,
    onAction: (receipt) => receipts.push(receipt),
  });
  const title = bridge.query({ label: "Title" })[0]!;
  const action = { targetRef: title.ref, type: "input" as const, value: "Draft" };
  await expect(bridge.act(action)).rejects.toThrow("permission");
  expect(root.querySelector("input")!.value).toBe("");
  approved = true;
  expect(await bridge.act(action)).toEqual({
    source: "agent",
    type: "input",
    targetRef: title.ref,
    part: null,
  });
  expect(receipts).toHaveLength(1);
  expect(root.querySelector("input")!.value).toBe("Draft");
  const disabled = bridge.query({ label: "Disabled" })[0]!;
  await expect(bridge.act({ targetRef: disabled.ref, type: "click" })).rejects.toThrow("disabled");
  const hidden = bridge.query({ label: "Later hidden" })[0]!;
  root.querySelectorAll("button")[1]!.setAttribute("data-agent-hidden", "");
  await expect(bridge.act({ targetRef: hidden.ref, type: "click" })).rejects.toThrow("unavailable");
  const noHook = createAgentBridge({ root });
  await expect(
    noHook.act({ ...action, targetRef: noHook.query({ label: "Title" })[0]!.ref }),
  ).rejects.toThrow("permission");
  host.remove();
});

test("Popover actions go through its cancelable change with agent origin", async () => {
  const { root, host } = setup();
  const reasons: string[] = [];
  const mount = createWebRenderer(createRuntime()).render(
    <Popover
      onOpenChange={(next, details) => {
        reasons.push(`${next}:${details.reason}:${details.source}`);
        details.cancel();
      }}
    >
      <PopoverTrigger>Details</PopoverTrigger>
    </Popover>,
    root,
  );
  try {
    const bridge = createAgentBridge({ root });
    const popover = bridge.query({ part: "popover" })[0]!;
    expect(popover.actions).toEqual(["open", "close", "setOpen"]);
    await expect(bridge.act({ targetRef: popover.ref, type: "open" })).rejects.toThrow("refused");
    expect(reasons).toEqual(["true:imperative:agent"]);
    expect(root.querySelector('[data-slot="popover-trigger"]')?.getAttribute("aria-expanded")).toBe(
      "false",
    );
  } finally {
    mount.unmount();
    host.remove();
  }
});

test("Assistant draft agent edits use the cancelable host change path", async () => {
  const { root, host } = setup();
  const changes: string[] = [];
  const mount = createWebRenderer(createRuntime()).render(
    <AssistantView
      messages={[]}
      onDraftChange={(_draft, details) => {
        changes.push(`${details.reason}:${details.source}`);
        details.cancel();
      }}
    />,
    root,
  );
  try {
    const bridge = createAgentBridge({ root });
    const composer = bridge.query({ part: "chat-composer" })[0]!;
    expect(composer.actions).toContain("setValue");
    expect(composer.actions).not.toContain("submit");
    await expect(
      bridge.act({ targetRef: composer.ref, type: "setValue", value: "agent" }),
    ).rejects.toThrow("refused");
    expect(changes).toEqual(["imperative:agent"]);
    expect(root.querySelector("textarea")!.value).toBe("");
  } finally {
    mount.unmount();
    host.remove();
  }
});

test("rechecks the target after asynchronous permission", async () => {
  const { root, host } = setup();
  root.innerHTML = '<input aria-label="Title">';
  let finish!: (allowed: boolean) => void;
  const bridge = createAgentBridge({
    root,
    authorize: () =>
      new Promise<boolean>((resolve) => {
        finish = resolve;
      }),
  });
  const ref = bridge.query({ label: "Title" })[0]!.ref;
  const pending = bridge.act({ targetRef: ref, type: "input", value: "Draft" });
  root.querySelector("input")!.disabled = true;
  finish(true);
  await expect(pending).rejects.toThrow("disabled");
  expect(root.querySelector("input")!.value).toBe("");
  host.remove();
});

test("async authorization applies to the target as described when requested", async () => {
  const { root, host } = setup();
  root.innerHTML = "<button>View</button>";
  const button = root.querySelector("button")!;
  let clicks = 0;
  button.addEventListener("click", () => clicks++);
  let approve!: (allowed: boolean) => void;
  const bridge = createAgentBridge({
    root,
    authorize: () =>
      new Promise<boolean>((resolve) => {
        approve = resolve;
      }),
  });
  const target = bridge.query({ label: "View" })[0]!;
  const pending = bridge.act({ targetRef: target.ref, type: "click" });
  button.textContent = "Delete";
  approve(true);
  await expect(pending).rejects.toThrow("changed during authorization");
  expect(clicks).toBe(0);
  host.remove();
});

test("component-owned native controls cannot take the host DOM action path", async () => {
  const { root, host } = setup();
  const mount = createWebRenderer(createRuntime()).render(
    <RadioGroup name="queue">
      <RadioGroupItem value="local" aria-label="Local" />
      <button>Host action</button>
    </RadioGroup>,
    root,
  );
  try {
    expect(root.querySelector("input[type=radio]")).not.toBeNull();
    const bridge = createAgentBridge({ root });
    expect(bridge.query({ role: "radio" })).toEqual([]);
    expect(bridge.query({ label: "Host action", role: "button" })[0]?.actions).toContain("click");
  } finally {
    mount.unmount();
    host.remove();
  }
});

test("creates and dispatches a task through mounted components", async () => {
  const { root, host } = setup();
  const events: string[] = [];
  const tasks: { title: string; queue: string }[] = [];
  let title = "";
  let queue = "local";
  const runtime = createRuntime({ plugins: [createMeowtail()] });
  const mounted = createWebRenderer(runtime).render(
    <div>
      <Input
        aria-label="Task title"
        onValueChange={(next, details) => {
          title = next;
          events.push(`value:${details.source}`);
          if (next === "Rejected") details.cancel();
        }}
      />
      <select
        aria-label="Queue"
        onChange={(event: Event) => {
          queue = (event.currentTarget as HTMLSelectElement).value;
        }}
      >
        <option value="local">Local</option>
        <option value="remote">Remote</option>
      </select>
      <Button
        data-agent-confirm=""
        onAction={(details) => {
          events.push(`press:${details.source}`);
          tasks.push({ title, queue });
        }}
      >
        Dispatch
      </Button>
    </div>,
    root,
  );
  const receipts: AgentActionReceipt[] = [];
  const bridge = createAgentBridge({
    root,
    authorize: () => true,
    onAction: (receipt) => receipts.push(receipt),
  });
  const input = bridge.query({ part: "input", label: "Task title" })[0]!;
  await bridge.act({ targetRef: input.ref, type: "focus" });
  expect(root.ownerDocument.activeElement).toBe(root.querySelector("input"));
  expect(input.actions).toEqual(["setValue", "clear", "focus"]);
  await expect(
    bridge.act({ targetRef: input.ref, type: "input", value: "Bypass" }),
  ).rejects.toThrow("Unsupported");
  await expect(
    bridge.act({ targetRef: input.ref, type: "setValue", value: "Rejected" }),
  ).rejects.toThrow("refused");
  expect(root.querySelector("input")!.value).toBe("");
  await bridge.act({ targetRef: input.ref, type: "setValue", value: "Review\r\n task" });
  await bridge.act({
    targetRef: bridge.query({ role: "combobox", label: "Queue" })[0]!.ref,
    type: "select",
    value: "remote",
  });
  await bridge.act({
    targetRef: bridge.query({ part: "button", label: "Dispatch" })[0]!.ref,
    type: "press",
  });
  expect(tasks).toEqual([{ title: "Review task", queue: "remote" }]);
  expect(events).toEqual(["value:agent", "value:agent", "press:agent"]);
  expect(receipts.map((receipt) => receipt.source)).toEqual(["agent", "agent", "agent", "agent"]);
  mounted.unmount();
  host.remove();
});
