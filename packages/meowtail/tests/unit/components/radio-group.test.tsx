import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import {
  RadioGroup,
  RadioGroupLabel,
  RadioGroupItem,
  RadioGroupItemLabel,
  RadioGroupItemDescription,
  createRadioGroupController,
} from "../../../src/components/radio-group";
import { mountComponent } from "./mount";

test("radio group preserves native form semantics and wires composed item text in SSR", () => {
  const html = createWebRenderer(createRuntime()).renderToHtml(
    <RadioGroup name="delivery" form="review-form" defaultValue="review" required>
      <RadioGroupLabel>Delivery</RadioGroupLabel>
      <RadioGroupItem value="draft" render={(props) => <div {...props} />}>
        <RadioGroupItemLabel id="draft-label">Draft</RadioGroupItemLabel>
        <RadioGroupItemDescription id="draft-description">Not published</RadioGroupItemDescription>
      </RadioGroupItem>
      <RadioGroupItem value="review">
        <RadioGroupItemLabel>Review</RadioGroupItemLabel>
      </RadioGroupItem>
      <RadioGroupItem value="locked" disabled>
        <RadioGroupItemLabel>Locked</RadioGroupItemLabel>
      </RadioGroupItem>
    </RadioGroup>,
  );
  expect(html).toContain('data-slot="radio-group"');
  expect(html).toContain('<legend data-slot="radio-group-label">Delivery</legend>');
  expect(html.match(/type="radio"/g)).toHaveLength(3);
  expect(html.match(/name="delivery"/g)).toHaveLength(3);
  expect(html).toContain('aria-labelledby="draft-label"');
  expect(html).toContain('aria-describedby="draft-description"');
  expect(html).toMatch(/value="review"[^>]*checked[^>]*required/);
  expect(html).toMatch(/value="locked"[^>]*disabled[^>]*required/);
});

test("controller reports acceptance, cancellation, disabled items and controlled ownership", () => {
  const selected = signal<string | null>("draft");
  const disabled = signal(false);
  const controller = createRadioGroupController();
  const changes: string[] = [];
  const view = mountComponent(
    <RadioGroup
      value={selected}
      disabled={disabled}
      controller={controller}
      onValueChange={(value, details) => {
        changes.push(`${value}:${details.reason}:${details.source}`);
        if (value === "locked") details.cancel();
      }}
    >
      <RadioGroupLabel>Delivery</RadioGroupLabel>
      <RadioGroupItem value="draft">
        <RadioGroupItemLabel>Draft</RadioGroupItemLabel>
      </RadioGroupItem>
      <RadioGroupItem value="review">
        <RadioGroupItemLabel>Review</RadioGroupItemLabel>
      </RadioGroupItem>
      <RadioGroupItem value="locked">
        <RadioGroupItemLabel>Locked</RadioGroupItemLabel>
      </RadioGroupItem>
      <RadioGroupItem value="disabled" disabled>
        <RadioGroupItemLabel>Disabled</RadioGroupItemLabel>
      </RadioGroupItem>
    </RadioGroup>,
  );
  expect(controller.setValue("draft")).toBe(false);
  expect(controller.setValue("review")).toBe(true);
  expect(controller.getValue()).toBe("draft");
  expect(controller.setValue("locked")).toBe(false);
  expect(controller.setValue("disabled")).toBe(false);
  expect(changes).toEqual(["review:imperative:programmatic", "locked:imperative:programmatic"]);
  disabled.value = true;
  expect(controller.setValue("review")).toBe(false);
  view.unmount();
  expect(controller.setValue("review")).toBe(false);
});

test("a hidden legend names a disabled native fieldset", () => {
  const html = createWebRenderer(createRuntime()).renderToHtml(
    <RadioGroup disabled>
      <RadioGroupLabel data-hidden="true">Select an option</RadioGroupLabel>
      <RadioGroupItem value="one">
        <RadioGroupItemLabel>One</RadioGroupItemLabel>
      </RadioGroupItem>
    </RadioGroup>,
  );
  expect(html).toContain('data-hidden="true" data-slot="radio-group-label"');
  expect(html).toMatch(/<fieldset[^>]*disabled/);
  expect(html).toMatch(/type="radio"[^>]*disabled/);
});

test("native selection updates uncontrolled state and controlled callers retain ownership", async () => {
  for (const controlled of [false, true]) {
    const current = signal<string | null>("draft");
    const changes: string[] = [];
    const view = mountComponent(
      <RadioGroup
        value={controlled ? current : undefined}
        defaultValue="draft"
        onValueChange={(value) => changes.push(value ?? "none")}
      >
        <RadioGroupLabel>Delivery</RadioGroupLabel>
        <RadioGroupItem value="draft">
          <RadioGroupItemLabel>Draft</RadioGroupItemLabel>
        </RadioGroupItem>
        <RadioGroupItem value="review">
          <RadioGroupItemLabel>Review</RadioGroupItemLabel>
        </RadioGroupItem>
        <RadioGroupItem value="locked" disabled>
          <RadioGroupItemLabel>Locked</RadioGroupItemLabel>
        </RadioGroupItem>
      </RadioGroup>,
    );
    const review = view.host.querySelector<HTMLInputElement>('input[value="review"]')!;
    review.click();
    await Promise.resolve();
    expect(changes).toEqual(["review"]);
    expect(review.checked).toBe(!controlled);
    view.host.querySelector<HTMLInputElement>('input[value="locked"]')!.click();
    expect(changes).toEqual(["review"]);
    view.unmount();
  }
});

test("native form reset restores the uncontrolled default", async () => {
  const view = mountComponent(
    <form>
      <RadioGroup name="choice" defaultValue="one">
        <RadioGroupLabel>Mode</RadioGroupLabel>
        <RadioGroupItem value="one">
          <RadioGroupItemLabel>One</RadioGroupItemLabel>
        </RadioGroupItem>
        <RadioGroupItem value="two">
          <RadioGroupItemLabel>Two</RadioGroupItemLabel>
        </RadioGroupItem>
      </RadioGroup>
    </form>,
  );
  await Promise.resolve();
  const one = view.host.querySelector<HTMLInputElement>('input[value="one"]')!;
  const two = view.host.querySelector<HTMLInputElement>('input[value="two"]')!;
  two.click();
  await Promise.resolve();
  expect(two.checked).toBe(true);
  view.host.querySelector("form")!.reset();
  await new Promise((resolve) => setTimeout(resolve, 1));
  expect(one.checked).toBe(true);
  expect(two.checked).toBe(false);
  view.unmount();
});

test("arrow navigation uses the keyboard change path and skips disabled radios", async () => {
  const events: string[] = [];
  const view = mountComponent(
    <RadioGroup
      defaultValue="one"
      onValueChange={(value, details) =>
        events.push(`${value}:${details.reason}:${details.source}`)
      }
    >
      <RadioGroupLabel>Mode</RadioGroupLabel>
      <RadioGroupItem value="one">
        <RadioGroupItemLabel>One</RadioGroupItemLabel>
      </RadioGroupItem>
      <RadioGroupItem value="disabled" disabled>
        <RadioGroupItemLabel>Disabled</RadioGroupItemLabel>
      </RadioGroupItem>
      <RadioGroupItem value="two">
        <RadioGroupItemLabel>Two</RadioGroupItemLabel>
      </RadioGroupItem>
      <RadioGroupItem value="three">
        <RadioGroupItemLabel>Three</RadioGroupItemLabel>
      </RadioGroupItem>
    </RadioGroup>,
  );
  const one = view.host.querySelector<HTMLInputElement>('input[value="one"]')!;
  const two = view.host.querySelector<HTMLInputElement>('input[value="two"]')!;
  one.focus();
  const win = one.ownerDocument.defaultView!;
  one.dispatchEvent(
    new win.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }),
  );
  await Promise.resolve();
  expect(two.checked).toBe(true);
  expect(one.ownerDocument.activeElement).toBe(two);
  expect(events).toEqual(["two:arrow-key:keyboard"]);
  view.unmount();
});

test("space activation keeps the keyboard source until its native click", async () => {
  const changes: string[] = [];
  const view = mountComponent(
    <RadioGroup onValueChange={(value, details) => changes.push(`${value}:${details.source}`)}>
      <RadioGroupLabel>Mode</RadioGroupLabel>
      <RadioGroupItem value="one">
        <RadioGroupItemLabel>One</RadioGroupItemLabel>
      </RadioGroupItem>
    </RadioGroup>,
  );
  const input = view.host.querySelector<HTMLInputElement>("input")!;
  const win = input.ownerDocument.defaultView!;
  input.dispatchEvent(new win.KeyboardEvent("keydown", { key: " ", bubbles: true }));
  await Promise.resolve();
  input.dispatchEvent(new win.KeyboardEvent("keyup", { key: " ", bubbles: true }));
  await Promise.resolve();
  input.click();
  expect(changes).toEqual(["one:keyboard"]);
  view.unmount();
});
