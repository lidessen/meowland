import { expect, test } from "bun:test";
import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { renderToHtml } from "meowjsx/web";
import { Textarea, createTextareaController } from "../../../src/components/textarea";
import { getAgentActions } from "../../../src/internal/agent-actions";
import { mountComponent } from "./mount";

test("textarea keeps static initial text in native HTML", () => {
  const html = renderToHtml(<Textarea name="notes" rows={4} defaultValue={"\nFirst & second"} />);
  expect(html).toContain('name="notes"');
  expect(html).toContain('rows="4"');
  expect(html).toContain(">\n\nFirst &amp; second</textarea>");
});

test("textarea controller follows ownership, veto, readonly, and agent action contracts", async () => {
  const value = signal("Saved\nnotes");
  const readOnly = signal(false);
  const name = signal("draft");
  const rows = signal(3);
  const controller = createTextareaController();
  const changes: string[] = [];
  const view = mountComponent(
    <Textarea
      value={value}
      readOnly={readOnly}
      name={name}
      rows={rows}
      controller={controller}
      render={(bindings) => <textarea {...bindings} />}
      onValueChange={(next, details) => {
        changes.push(`${details.reason}:${details.source}:${next}`);
        if (next === "Refused") details.cancel();
      }}
    />,
  );
  try {
    const area = view.host.querySelector("textarea")!;
    expect(area.value).toBe("Saved\nnotes");
    expect(area.name).toBe("draft");
    expect(area.getAttribute("rows")).toBe("3");
    expect(controller.setValue("Refused")).toBe(false);
    expect(controller.setValue("Proposed")).toBe(true);
    expect(area.value).toBe("Saved\nnotes");
    const actions = getAgentActions(area)!;
    expect(actions.get("setValue")!("Agent proposal")).toBe(true);
    expect(changes).toContain("imperative:agent:Agent proposal");
    value.value = "Accepted\nsecond line";
    name.value = "notes";
    rows.value = 4;
    await Promise.resolve();
    expect(area.value).toBe("Accepted\nsecond line");
    expect(area.name).toBe("notes");
    expect(area.getAttribute("rows")).toBe("4");
    readOnly.value = true;
    await Promise.resolve();
    expect(area.readOnly).toBe(true);
    expect(controller.clear()).toBe(false);
    expect(actions.get("clear")!()).toBe(false);
  } finally {
    view.unmount();
  }
  expect(controller.setValue("Detached")).toBe(false);
});

test("uncontrolled textarea accepts native edits and silently resets its initial multiline value", async () => {
  const controller = createTextareaController();
  let changes = 0;
  const view = mountComponent(
    <form>
      <Textarea
        name="notes"
        defaultValue={"\nDraft"}
        controller={controller}
        onValueChange={() => changes++}
      />
    </form>,
  );
  try {
    const form = view.host.querySelector("form")!;
    const area = form.querySelector("textarea")!;
    await Promise.resolve();
    expect(area.value).toBe("\nDraft");
    area.value = "Edited\nline";
    area.dispatchEvent(new area.ownerDocument.defaultView!.Event("input", { bubbles: true }));
    expect(controller.getValue()).toBe("Edited\nline");
    expect(changes).toBe(1);
    form.reset();
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    expect(area.value).toBe("\nDraft");
    expect(controller.getValue()).toBe("\nDraft");
    expect(changes).toBe(1);
  } finally {
    view.unmount();
  }
});

test("textarea edits report their keyboard origin and honor cancellation", () => {
  const events: string[] = [];
  const view = mountComponent(
    <Textarea
      defaultValue="Draft"
      onValueChange={(next, details) => {
        events.push(`${details.reason}:${details.source}:${next}`);
        details.cancel();
      }}
    />,
  );
  try {
    const area = view.host.querySelector("textarea")!;
    const win = area.ownerDocument.defaultView!;
    area.dispatchEvent(new win.KeyboardEvent("keydown", { key: "a", bubbles: true }));
    area.value = "Rejected";
    area.dispatchEvent(new win.Event("input", { bubbles: true }));
    expect(events).toEqual(["input-edit:keyboard:Rejected"]);
    expect(area.value).toBe("Draft");
  } finally {
    view.unmount();
  }
});

test("textarea values follow native line ending normalization", async () => {
  const controller = createTextareaController();
  const view = mountComponent(<Textarea defaultValue={"one\r\ntwo"} controller={controller} />);
  try {
    const area = view.host.querySelector("textarea")!;
    expect(controller.getValue()).toBe("one\ntwo");
    expect(area.value).toBe("one\ntwo");
    expect(controller.setValue("three\rfour")).toBe(true);
    await Promise.resolve();
    expect(controller.getValue()).toBe("three\nfour");
    expect(area.value).toBe("three\nfour");
  } finally {
    view.unmount();
  }
});
