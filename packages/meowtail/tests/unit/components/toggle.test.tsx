import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import {
  Checkbox,
  CheckboxInput,
  CheckboxLabel,
  Switch,
  SwitchInput,
  SwitchLabel,
  SwitchTrack,
  SwitchThumb,
  Field,
  FieldLabel,
  FieldControl,
  createMeowtail,
  createSwitchController,
} from "../../../src/index";
import { createAgentBridge } from "../../../src/agent/bridge";
import { mountComponent } from "./mount";

test("native controls render labeled, submittable markup and mixed state", () => {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const html = createWebRenderer(runtime).renderToHtml(
    <div>
      <Checkbox id="remember" name="remember" value="yes" defaultChecked="indeterminate" required>
        <CheckboxInput />
        <CheckboxLabel>Remember</CheckboxLabel>
      </Checkbox>
      <Switch id="notify" name="notify" disabled>
        <SwitchInput />
        <SwitchTrack>
          <SwitchThumb />
        </SwitchTrack>
        <SwitchLabel>Notifications</SwitchLabel>
      </Switch>
    </div>,
  );
  expect(html).toContain('name="remember"');
  expect(html).toContain('value="yes"');
  expect(html).toContain('aria-checked="mixed"');
  expect(html).toContain('<label for="remember"');
  expect(html).toContain('role="switch"');
  expect(html).toContain('<label for="notify"');
});

test("checkbox mixed is unchecked for forms, click selects, and reset restores mixed", async () => {
  const view = mountComponent(
    <form>
      <Checkbox name="choice" defaultChecked="indeterminate">
        <CheckboxInput />
        <CheckboxLabel>Choice</CheckboxLabel>
      </Checkbox>
    </form>,
  );
  const form = view.host.querySelector("form")!;
  const input = form.querySelector("input")!;
  try {
    expect(input.checked).toBe(false);
    expect(input.indeterminate).toBe(true);
    expect(new input.ownerDocument.defaultView!.FormData(form).has("choice")).toBe(false);
    input.click();
    expect(input.checked).toBe(true);
    expect(input.indeterminate).toBe(false);
    form.reset();
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(input.checked).toBe(false);
    expect(input.indeterminate).toBe(true);
  } finally {
    view.unmount();
  }
});

test("controlled state, refusal and live disabled/readOnly signals share one path", async () => {
  const checked = signal(false);
  const disabled = signal(false);
  const readOnly = signal(false);
  const controller = createSwitchController();
  const seen: string[] = [];
  const view = mountComponent(
    <Switch
      checked={checked}
      disabled={disabled}
      readOnly={readOnly}
      controller={controller}
      onCheckedChange={(next, details) => {
        seen.push(`${next}:${details.reason}`);
        if (next) details.cancel();
      }}
    >
      <SwitchInput />
      <SwitchTrack>
        <SwitchThumb />
      </SwitchTrack>
      <SwitchLabel>Switch</SwitchLabel>
    </Switch>,
  );
  try {
    const input = view.host.querySelector("input")!;
    expect(controller.setChecked(true)).toBe(false);
    expect(input.checked).toBe(false);
    expect(seen).toEqual(["true:imperative"]);
    expect(controller.setChecked("indeterminate" as never)).toBe(false);
    checked.value = true;
    await Promise.resolve();
    expect(input.checked).toBe(true);
    readOnly.value = true;
    expect(controller.setChecked(false)).toBe(false);
    readOnly.value = false;
    disabled.value = true;
    expect(controller.setChecked(false)).toBe(false);
  } finally {
    view.unmount();
  }
});

test("external Field label follows an authored reactive input id", async () => {
  const id = signal("actual");
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const node = (
    <Field>
      <FieldControl>
        <Checkbox>
          <CheckboxInput id={id} />
        </Checkbox>
      </FieldControl>
      <FieldLabel>Confirm</FieldLabel>
    </Field>
  );
  const html = createWebRenderer(runtime).renderToHtml(node);
  expect(html).toContain('<label for="actual"');
  const view = mountComponent(node, runtime);
  try {
    await Promise.resolve();
    const label = view.host.querySelector("label")!;
    expect(label.htmlFor).toBe("actual");
    id.value = "changed";
    await Promise.resolve();
    expect(label.htmlFor).toBe("changed");
    expect(view.host.querySelector("input")!.id).toBe("changed");
  } finally {
    view.unmount();
  }
});

test("declared Checkbox agent actions respect cancellation", async () => {
  const seen: string[] = [];
  const view = mountComponent(
    <Checkbox
      onCheckedChange={(_value, details) => {
        seen.push(details.source);
        details.cancel();
      }}
    >
      <CheckboxInput aria-label="Choice" />
    </Checkbox>,
  );
  try {
    const bridge = createAgentBridge({ root: view.host });
    const target = bridge.snapshot().find((node) => node.part === "checkbox")!;
    await expect(
      bridge.act({ targetRef: target.ref, type: "setChecked", value: true }),
    ).rejects.toThrow("refused");
    expect(seen).toEqual(["agent"]);
  } finally {
    view.unmount();
  }
});

test("controlled reset follows its form owner and releases its listener", async () => {
  const checked = signal(true);
  const view = mountComponent(
    <form>
      <Switch checked={checked}>
        <SwitchInput aria-label="Toggle" />
      </Switch>
    </form>,
  );
  const form = view.host.querySelector("form")!;
  const input = form.querySelector("input")!;
  const reset = () =>
    form.dispatchEvent(new form.ownerDocument.defaultView!.Event("reset", { bubbles: true }));
  try {
    input.checked = false;
    reset();
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(input.checked).toBe(true);
  } finally {
    view.unmount();
  }
  form.append(input);
  form.ownerDocument.body.append(form);
  try {
    input.checked = false;
    reset();
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(input.checked).toBe(false);
  } finally {
    form.remove();
  }
});
