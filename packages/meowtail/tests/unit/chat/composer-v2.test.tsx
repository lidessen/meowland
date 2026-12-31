import { expect, test } from "bun:test";
import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { PromptInput, ComposerPanel, createChatComposerController } from "../../../src/chat";
import { createAgentBridge } from "../../../src/agent/bridge";
import { mountComponent } from "../components/mount";

test("composer controller follows the cancelable input path and disabled state", async () => {
  const controller = createChatComposerController();
  const disabled = signal(false);
  const changes: string[] = [];
  const view = mountComponent(
    <ComposerPanel
      controller={controller}
      defaultValue="initial"
      disabled={disabled}
      onValueChange={(next, details) => {
        changes.push(`${next}:${details.reason}:${details.source}`);
        if (next === "deny") details.cancel();
      }}
    />,
  );
  expect(controller.getValue()).toBe("initial");
  expect(controller.setValue("deny")).toBe(false);
  expect(controller.getValue()).toBe("initial");
  expect(controller.setValue("updated")).toBe(true);
  expect(controller.getValue()).toBe("updated");
  expect(controller.focus()).toBe(true);
  expect(controller.focus()).toBe(false);
  disabled.value = true;
  expect(controller.clear()).toBe(false);
  disabled.value = false;
  const bridge = createAgentBridge({ root: view.host });
  const root = bridge.snapshot().find((node) => node.part === "prompt-input")!;
  expect(root.actions).toContain("setValue");
  expect(root.actions).not.toContain("submit");
  await bridge.act({ targetRef: root.ref, type: "setValue", value: "agent" });
  expect(controller.getValue()).toBe("agent");
  expect(changes).toContain("agent:imperative:agent");
  view.unmount();
  expect(controller.clear()).toBe(false);
});

test("a controlled composer without an owner callback refuses controller writes", () => {
  const controller = createChatComposerController();
  const view = mountComponent(<PromptInput controller={controller} value="host" />);
  expect(controller.setValue("other")).toBe(false);
  expect(controller.getValue()).toBe("host");
  view.unmount();
});
