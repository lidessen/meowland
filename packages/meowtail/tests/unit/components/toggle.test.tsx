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
  FieldError,
  createMeowtail,
  createCheckboxController,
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

test.each([
  <Checkbox aria-label="Choice">
    <CheckboxInput />
  </Checkbox>,
  <Switch aria-label="Setting">
    <SwitchInput />
  </Switch>,
])("a late Field error marks the static native toggle", (toggle) => {
  const html = createWebRenderer(createRuntime()).renderToHtml(
    <Field>
      <FieldControl>{toggle}</FieldControl>
      <FieldError>Review this setting.</FieldError>
    </Field>,
  );
  const control = html.match(/<input\b[^>]*>/)?.[0];
  expect(control).toContain('type="checkbox"');
  expect(control).toContain('aria-invalid="true"');
  expect(control).toMatch(/\sdata-invalid(?=\s|>)/);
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
    await Promise.resolve();
    expect(input.checked).toBe(true);
    expect(input.defaultChecked).toBe(false);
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
    expect(input.defaultChecked).toBe(false);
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

test("a shadow form reset restores the native toggles and their controllers", async () => {
  const checkbox = createCheckboxController();
  const switchController = createSwitchController();
  const carrier = mountComponent(<div />);
  const host = carrier.host.firstElementChild!;
  const shadow = host.attachShadow({ mode: "open" });
  const content = host.ownerDocument.createElement("div");
  shadow.append(content);
  const view = createWebRenderer(createRuntime()).render(
    <form>
      <Checkbox name="choice" defaultChecked="indeterminate" controller={checkbox}>
        <CheckboxInput aria-label="Choice" />
      </Checkbox>
      <Switch name="setting" defaultChecked controller={switchController}>
        <SwitchInput aria-label="Setting" />
      </Switch>
    </form>,
    content,
  );
  try {
    const form = content.querySelector("form")!;
    const choice = form.querySelector<HTMLInputElement>('[name="choice"]')!;
    const setting = form.querySelector<HTMLInputElement>('[name="setting"]')!;
    expect(checkbox.setChecked(true)).toBe(true);
    expect(switchController.setChecked(false)).toBe(true);
    await Promise.resolve();
    expect(choice.checked).toBe(true);
    expect(setting.checked).toBe(false);
    expect(choice.defaultChecked).toBe(false);
    expect(setting.defaultChecked).toBe(true);
    const Event = form.ownerDocument.defaultView!.Event;
    form.addEventListener("reset", (event) => event.preventDefault(), { once: true });
    expect(form.dispatchEvent(new Event("reset", { bubbles: true, cancelable: true }))).toBe(false);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(checkbox.getChecked()).toBe(true);
    expect(switchController.getChecked()).toBe(false);

    form.reset();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(checkbox.getChecked()).toBe("indeterminate");
    expect(choice.checked).toBe(false);
    expect(choice.indeterminate).toBe(true);
    expect(switchController.getChecked()).toBe(true);
    expect(setting.checked).toBe(true);
  } finally {
    view.unmount();
    carrier.unmount();
  }
});

test("a later accepted toggle write wins over a deferred reset", async () => {
  const controller = createCheckboxController();
  const view = mountComponent(
    <form>
      <Checkbox controller={controller}>
        <CheckboxInput aria-label="Choice" />
      </Checkbox>
    </form>,
  );
  try {
    const form = view.host.querySelector("form")!;
    const input = form.querySelector("input")!;
    expect(controller.setChecked(true)).toBe(true);
    form.reset();
    expect(controller.setChecked("indeterminate")).toBe(true);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(controller.getChecked()).toBe("indeterminate");
    expect(input.indeterminate).toBe(true);

    form.addEventListener(
      "reset",
      () => {
        expect(controller.setChecked(true)).toBe(true);
      },
      { once: true },
    );
    const Event = form.ownerDocument.defaultView!.Event;
    form.dispatchEvent(new Event("reset", { bubbles: true, cancelable: true }));
    // Model browser reset ordering. Happy DOM resets the value before dispatching the event.
    input.checked = input.defaultChecked;
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(controller.getChecked()).toBe(true);
    expect(input.checked).toBe(true);
  } finally {
    view.unmount();
  }
});

test("a canceled toggle reset leaves an earlier accepted reset pending", async () => {
  const controller = createSwitchController();
  const view = mountComponent(
    <form>
      <Switch controller={controller}>
        <SwitchInput aria-label="Setting" />
      </Switch>
    </form>,
  );
  try {
    const form = view.host.querySelector("form")!;
    const input = form.querySelector("input")!;
    expect(controller.setChecked(true)).toBe(true);
    form.reset();
    const Event = form.ownerDocument.defaultView!.Event;
    form.addEventListener("reset", (event) => event.preventDefault(), { once: true });
    expect(form.dispatchEvent(new Event("reset", { bubbles: true, cancelable: true }))).toBe(false);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(controller.getChecked()).toBe(false);
    expect(input.checked).toBe(false);
  } finally {
    view.unmount();
  }
});
