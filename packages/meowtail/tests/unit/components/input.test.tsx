import { expect, test } from "bun:test";
import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { Input, createInputController } from "../../../src/components/input";
import { mountComponent } from "./mount";

test("controller writes respect controlled ownership, refusal and read-only state", async () => {
  const value = signal("Saved");
  const readOnly = signal(false);
  const required = signal(false);
  const invalid = signal<boolean | undefined>(undefined);
  const controller = createInputController();
  let changes = 0;
  const view = mountComponent(
    <Input
      value={value}
      readOnly={readOnly}
      required={required}
      aria-invalid={invalid}
      controller={controller}
      onValueChange={(next, details) => {
        changes += 1;
        if (next === "Refused") details.cancel();
      }}
    />,
  );
  try {
    const input = view.host.querySelector("input")!;
    expect(input.hasAttribute("data-required")).toBe(false);
    expect(input.hasAttribute("data-invalid")).toBe(false);
    expect(controller.setValue("Refused")).toBe(false);
    expect(controller.setValue("Proposed")).toBe(true);
    expect(input.value).toBe("Saved");
    value.value = "Accep\r\nted";
    await Promise.resolve();
    expect(input.value).toBe("Accepted");
    expect(controller.getValue()).toBe("Accepted");
    expect(value.value).toBe("Accep\r\nted");
    readOnly.value = true;
    required.value = true;
    invalid.value = true;
    await Promise.resolve();
    expect(input.required).toBe(true);
    expect(input.getAttribute("data-required")).toBe("");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("data-invalid")).toBe("");
    expect(controller.clear()).toBe(false);
    required.value = false;
    invalid.value = false;
    await Promise.resolve();
    expect(input.required).toBe(false);
    expect(input.hasAttribute("data-required")).toBe(false);
    expect(input.getAttribute("aria-invalid")).toBe("false");
    expect(input.hasAttribute("data-invalid")).toBe(false);
    expect(changes).toBe(2);
  } finally {
    view.unmount();
  }
  expect(controller.setValue("Detached")).toBe(false);
});

test("an uncontrolled Input keeps native editing and resets to the authored default", async () => {
  const controller = createInputController();
  const view = mountComponent(
    <form>
      <Input name="title" defaultValue="Draft" controller={controller} />
    </form>,
  );
  try {
    const form = view.host.querySelector("form")!;
    const field = form.querySelector("input")!;
    await Promise.resolve();
    expect(controller.getValue()).toBe("Draft");
    field.value = "Edited";
    field.dispatchEvent(new field.ownerDocument.defaultView!.Event("input", { bubbles: true }));
    expect(controller.getValue()).toBe("Edited");
    expect(controller.clear()).toBe(true);
    await Promise.resolve();
    expect(field.value).toBe("");
    form.reset();
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    expect(controller.getValue()).toBe("Draft");
    expect(field.value).toBe("Draft");
  } finally {
    view.unmount();
  }
});
