import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import {
  AssistantView,
  ComposerPanel,
  createAssistantViewController,
  createComposerPanelController,
} from "../../../src/chat";
import { createAgentBridge } from "../../../src/agent/bridge";
import { mountComponent } from "../components/mount";

const models = [
  { value: "fast", label: "Fast" },
  { value: "deep", label: "Deep" },
  { value: "retired", label: "Retired", disabled: true },
];

test("controller writes the draft and choices through the host's cancelable callbacks", () => {
  const controller = createAssistantViewController();
  const readOnly = signal(false);
  const changes: string[] = [];
  const view = mountComponent(
    <AssistantView
      messages={[]}
      controller={controller}
      readOnly={readOnly}
      models={models}
      onDraftChange={(draft, details) => {
        changes.push(`draft:${draft.text}:${details.reason}:${details.source}`);
        if (draft.text === "deny") details.cancel();
      }}
      onModelChange={(value, details) => {
        changes.push(`model:${value}:${details.reason}`);
        if (value === "deep") details.cancel();
      }}
      reasoningOptions={[{ value: "low", label: "Low" }]}
      defaultDraft={{ text: "start", attachments: [] }}
    />,
    createRuntime(),
    { popover: true },
  );
  try {
    expect(controller.getDraft()).toEqual({ text: "start", attachments: [] });
    expect(controller.setDraft({ text: "start", attachments: [] })).toBe(false);
    expect(controller.setDraft({ text: "deny", attachments: [] })).toBe(false);
    expect(controller.getDraft().text).toBe("start");
    expect(controller.setDraft({ text: "next", attachments: [] })).toBe(true);
    expect(controller.getDraft().text).toBe("next");
    expect(controller.getModel()).toBe("fast");
    expect(controller.setModel("fast")).toBe(false);
    expect(controller.setModel("unknown")).toBe(false);
    expect(controller.setModel("retired")).toBe(false);
    expect(controller.setModel("deep")).toBe(false);
    expect(controller.getModel()).toBe("fast");
    expect(controller.getReasoning()).toBe("low");
    expect(controller.setReasoning("low")).toBe(false);
    expect(controller.focus()).toBe(true);
    expect(controller.scrollToEnd()).toBeBoolean();
    readOnly.value = true;
    expect(controller.setDraft({ text: "locked", attachments: [] })).toBe(false);
    expect(controller.setModel("fast")).toBe(false);
    expect(changes).toEqual([
      "draft:deny:imperative:programmatic",
      "draft:next:imperative:programmatic",
      "model:deep:imperative",
    ]);
  } finally {
    view.unmount();
  }
  expect(controller.setDraft({ text: "gone", attachments: [] })).toBe(false);
  expect(controller.getModel()).toBeNull();
});

test("a controlled choice reports acceptance once the host is asked and needs a callback", () => {
  const controller = createAssistantViewController();
  const model = signal("fast");
  const asked: string[] = [];
  const view = mountComponent(
    <AssistantView
      messages={[]}
      controller={controller}
      models={models}
      model={model}
      onModelChange={(value) => asked.push(value)}
    />,
    createRuntime(),
    { popover: true },
  );
  try {
    expect(controller.setModel("deep")).toBe(true);
    expect(asked).toEqual(["deep"]);
    expect(controller.getModel()).toBe("fast");
  } finally {
    view.unmount();
  }
  const bare = mountComponent(
    <AssistantView messages={[]} controller={controller} models={models} model={model} />,
    createRuntime(),
    { popover: true },
  );
  try {
    expect(controller.setModel("deep")).toBe(false);
  } finally {
    bare.unmount();
  }
});

test("agent actions on the assistant set its choices with agent origin", async () => {
  const sources: string[] = [];
  const view = mountComponent(
    <AssistantView
      messages={[]}
      models={models}
      onModelChange={(value, details) => {
        sources.push(`${value}:${details.source}`);
        if (value === "deep") details.cancel();
      }}
    />,
    createRuntime(),
    { popover: true },
  );
  try {
    const bridge = createAgentBridge({ root: view.host, authorize: () => true });
    const assistant = bridge.query({ part: "assistant-view" })[0]!;
    expect(assistant.actions).toEqual(["setModel", "setReasoning", "focus"]);
    await expect(
      bridge.act({ targetRef: assistant.ref, type: "setModel", value: "deep" }),
    ).rejects.toThrow("refused");
    await expect(
      bridge.act({ targetRef: assistant.ref, type: "setModel", value: 1 }),
    ).rejects.toThrow("refused");
    expect(sources).toEqual(["deep:agent"]);
  } finally {
    view.unmount();
  }
});

test("a composer panel controller reads and writes its draft through the cancelable path", () => {
  const controller = createComposerPanelController();
  const changes: string[] = [];
  const view = mountComponent(
    <ComposerPanel
      controller={controller}
      defaultValue="first"
      onValueChange={(next, details) => {
        changes.push(`${next}:${details.reason}`);
        if (next === "deny") details.cancel();
      }}
    />,
  );
  try {
    expect(controller.getValue()).toBe("first");
    expect(controller.setValue("first")).toBe(false);
    expect(controller.setValue("deny")).toBe(false);
    expect(controller.setValue("second")).toBe(true);
    expect(controller.getValue()).toBe("second");
    expect(controller.clear()).toBe(true);
    expect(controller.focus()).toBe(true);
    expect(changes).toEqual(["deny:imperative", "second:imperative", ":imperative"]);
  } finally {
    view.unmount();
  }
  expect(controller.setValue("gone")).toBe(false);
});
