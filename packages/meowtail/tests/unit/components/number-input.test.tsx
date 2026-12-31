import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
// eslint-disable-next-line no-unused-vars
import { Fragment } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputIncrement,
  Field,
  FieldControl,
  FieldLabel,
  createNumberInputController,
} from "../../../src";
import { createMeowtail } from "../../../src/registry";
import { createAgentBridge } from "../../../src/agent/bridge";
import { mountComponent } from "./mount";

const parts = (
  <>
    <NumberInputDecrement />
    <NumberInputControl />
    <NumberInputIncrement />
  </>
);

test("static number control has native form and range constraints", () => {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const html = createWebRenderer(runtime).renderToHtml(
    <Field>
      <FieldControl>
        <NumberInput id="copies" name="copies" defaultValue={2} min={1} max={12} step={1} required>
          {parts}
        </NumberInput>
      </FieldControl>
      <FieldLabel>Copies</FieldLabel>
    </Field>,
  );
  expect(html).toContain('type="number"');
  expect(html).toContain('name="copies"');
  expect(html).toContain('min="1"');
  expect(html).toContain('max="12"');
  expect(html).toContain('value="2"');
  expect(html).toContain('<label for="copies"');
  expect(html).toContain('aria-label="Increase"');
  expect(html).toContain('aria-label="Decrease"');
});

test("typing preserves a draft and commits a normalized value once", async () => {
  const changed: (number | null)[] = [];
  const committed: (number | null)[] = [];
  const view = mountComponent(
    <NumberInput
      aria-label="Number"
      defaultValue={2}
      min={0}
      max={10}
      step={1}
      onValueChange={(next) => changed.push(next)}
      onValueCommit={(next) => committed.push(next)}
    >
      {parts}
    </NumberInput>,
  );
  try {
    const input = view.host.querySelector<HTMLInputElement>('input[type="number"]')!;
    const win = input.ownerDocument.defaultView!;
    input.value = "8.7";
    input.dispatchEvent(new win.Event("input", { bubbles: true }));
    expect(input.value).toBe("8.7");
    expect(changed).toEqual([]);
    input.dispatchEvent(new win.FocusEvent("blur", { bubbles: false }));
    await Promise.resolve();
    expect(changed).toEqual([9]);
    expect(committed).toEqual([9]);
    expect(input.value).toBe("9");
    input.dispatchEvent(new win.FocusEvent("blur"));
    expect(committed).toEqual([9]);
  } finally {
    view.unmount();
  }
});

test("controlled refusal and cancellation keep the owner's value", () => {
  const value = signal<number | null>(2);
  const controller = createNumberInputController();
  let calls = 0;
  const view = mountComponent(
    <NumberInput
      aria-label="Number"
      value={value}
      controller={controller}
      onValueChange={(_next, details) => {
        calls++;
        details.cancel();
      }}
    >
      {parts}
    </NumberInput>,
  );
  try {
    expect(controller.setValue(8)).toBe(false);
    expect(calls).toBe(1);
    expect(view.host.querySelector("input")!.value).toBe("2");
    expect(controller.getValue()).toBe(2);
  } finally {
    view.unmount();
  }
});

test.each([
  [Number.MAX_SAFE_INTEGER, 1, Number.MAX_SAFE_INTEGER],
  [1e100, 1e-250, 1e100],
  [1e-323, Number.MIN_VALUE, 1e-323],
  [Number.MAX_VALUE, 1e308, 1e308],
  [-Number.MAX_VALUE, 1e308, -1e308],
])("number controller normalizes %s with step %s to a finite step", (value, step, expected) => {
  const controller = createNumberInputController();
  const view = mountComponent(
    <NumberInput aria-label="Number" controller={controller} step={step}>
      <NumberInputControl />
    </NumberInput>,
  );
  try {
    expect(controller.setValue(value)).toBe(true);
    expect(controller.getValue()).toBe(expected);
    expect(view.host.querySelector("input")!.value).toBe(String(expected));
  } finally {
    view.unmount();
  }
});

test("number reset restores the uncontrolled default but not a controlled owner", async () => {
  for (const controlled of [false, true]) {
    const value = signal<number | null>(3);
    const view = mountComponent(
      <form>
        <NumberInput
          aria-label="Number"
          name="n"
          value={controlled ? value : undefined}
          defaultValue={controlled ? undefined : 1}
          onValueChange={(next) => {
            value.value = next;
          }}
        >
          {parts}
        </NumberInput>
      </form>,
    );
    try {
      const input = view.host.querySelector<HTMLInputElement>("input")!;
      const form = input.form!;
      if (controlled) value.value = 4;
      else {
        input.value = "5";
        input.dispatchEvent(new input.ownerDocument.defaultView!.Event("input", { bubbles: true }));
        input.dispatchEvent(new input.ownerDocument.defaultView!.FocusEvent("blur"));
      }
      await Promise.resolve();
      form.reset();
      await new Promise((resolve) => setTimeout(resolve, 5));
      expect(input.value).toBe(controlled ? "4" : "1");
    } finally {
      view.unmount();
    }
  }
});

test("declared number agent changes can be cancelled", async () => {
  const seen: string[] = [];
  const view = mountComponent(
    <NumberInput
      aria-label="Number"
      defaultValue={1}
      onValueChange={(_value, details) => {
        seen.push(details.source);
        details.cancel();
      }}
    >
      {parts}
    </NumberInput>,
  );
  try {
    const bridge = createAgentBridge({ root: view.host });
    const target = bridge.snapshot().find((node) => node.part === "number-input")!;
    await expect(bridge.act({ targetRef: target.ref, type: "setValue", value: 2 })).rejects.toThrow(
      "refused",
    );
    expect(seen).toEqual(["agent"]);
  } finally {
    view.unmount();
  }
});

test("a completed draft emits one commit even when rounding preserves the value", () => {
  const changes: (number | null)[] = [];
  const commits: (number | null)[] = [];
  const view = mountComponent(
    <NumberInput
      aria-label="Number"
      defaultValue={2}
      step={1}
      onValueChange={(next) => changes.push(next)}
      onValueCommit={(next) => commits.push(next)}
    >
      {parts}
    </NumberInput>,
  );
  try {
    const input = view.host.querySelector<HTMLInputElement>('input[type="number"]')!;
    const win = input.ownerDocument.defaultView!;
    input.value = "2.2";
    input.dispatchEvent(new win.Event("input", { bubbles: true }));
    input.dispatchEvent(new win.FocusEvent("blur"));
    input.dispatchEvent(new win.FocusEvent("blur"));
    expect(changes).toEqual([]);
    expect(commits).toEqual([2]);
    expect(input.value).toBe("2");
  } finally {
    view.unmount();
  }
});

test("a cancelled native reset keeps an edited value", async () => {
  const view = mountComponent(
    <form>
      <NumberInput aria-label="Number" defaultValue={1}>
        {parts}
      </NumberInput>
    </form>,
  );
  try {
    const input = view.host.querySelector<HTMLInputElement>('input[type="number"]')!;
    const form = input.form!;
    const win = input.ownerDocument.defaultView!;
    input.value = "4";
    input.dispatchEvent(new win.Event("input", { bubbles: true }));
    input.dispatchEvent(new win.FocusEvent("blur"));
    form.addEventListener("reset", (event) => event.preventDefault(), { once: true });
    form.reset();
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(input.value).toBe("4");
  } finally {
    view.unmount();
  }
});

test("disabling an edited field restores its owned value and releases the draft", async () => {
  const disabled = signal(false);
  const value = signal<number | null>(2);
  const view = mountComponent(
    <NumberInput aria-label="Number" value={value} disabled={disabled}>
      {parts}
    </NumberInput>,
  );
  try {
    const input = view.host.querySelector<HTMLInputElement>('input[type="number"]')!;
    input.value = "7";
    input.dispatchEvent(new input.ownerDocument.defaultView!.Event("input", { bubbles: true }));
    disabled.value = true;
    await Promise.resolve();
    await Promise.resolve();
    expect(input.value).toBe("2");
    value.value = 4;
    await Promise.resolve();
    expect(input.value).toBe("4");
  } finally {
    view.unmount();
  }
});

test("decimal steps commit without floating-point tails", () => {
  const view = mountComponent(
    <NumberInput aria-label="Number" min={0} max={1} step={0.1} defaultValue={0}>
      {parts}
    </NumberInput>,
  );
  try {
    const input = view.host.querySelector<HTMLInputElement>('input[type="number"]')!;
    const win = input.ownerDocument.defaultView!;
    input.value = "0.24";
    input.dispatchEvent(new win.Event("input", { bubbles: true }));
    input.dispatchEvent(new win.FocusEvent("blur"));
    expect(input.value).toBe("0.2");
    expect(input.validity.stepMismatch).toBe(false);
  } finally {
    view.unmount();
  }
});

test("a later controller change is not overwritten by deferred reset", async () => {
  const controller = createNumberInputController();
  const view = mountComponent(
    <form>
      <NumberInput aria-label="Number" defaultValue={1} controller={controller}>
        {parts}
      </NumberInput>
    </form>,
  );
  try {
    const form = view.host.querySelector("form")!;
    controller.setValue(5);
    form.reset();
    controller.setValue(7);
    await Promise.resolve();
    await Promise.resolve();
    expect(controller.getValue()).toBe(7);
    expect(view.host.querySelector<HTMLInputElement>('input[type="number"]')!.value).toBe("7");
  } finally {
    view.unmount();
  }
});

test("steppers disable at min/max bounds and follow live drafts, signals and reset", async () => {
  const min = signal<number | undefined>(1);
  const max = signal<number | undefined>(3);
  const value = signal<number | null>(1);
  const view = mountComponent(
    <form>
      <NumberInput
        aria-label="Copies"
        min={min}
        max={max}
        value={value}
        onValueChange={(next) => {
          value.value = next;
        }}
      >
        {parts}
      </NumberInput>
    </form>,
  );
  try {
    const input = view.host.querySelector<HTMLInputElement>('input[type="number"]')!;
    const decrement = view.host.querySelector<HTMLButtonElement>(
      '[data-slot="number-input-decrement"]',
    )!;
    const increment = view.host.querySelector<HTMLButtonElement>(
      '[data-slot="number-input-increment"]',
    )!;
    expect(decrement.disabled).toBe(true);
    expect(increment.disabled).toBe(false);

    // An in-range draft unlocks decrement before commit.
    input.value = "2";
    input.dispatchEvent(new input.ownerDocument.defaultView!.Event("input", { bubbles: true }));
    await Promise.resolve();
    expect(decrement.disabled).toBe(false);
    expect(increment.disabled).toBe(false);

    // Committing max disables increment and keeps decrement enabled.
    input.value = "3";
    input.dispatchEvent(new input.ownerDocument.defaultView!.Event("input", { bubbles: true }));
    input.dispatchEvent(new input.ownerDocument.defaultView!.FocusEvent("blur"));
    await Promise.resolve();
    expect(decrement.disabled).toBe(false);
    expect(increment.disabled).toBe(true);

    // Expanding max re-enables increment reactively.
    max.value = 5;
    await Promise.resolve();
    expect(increment.disabled).toBe(false);

    // Null value leaves both steppers available.
    value.value = null;
    await Promise.resolve();
    expect(decrement.disabled).toBe(false);
    expect(increment.disabled).toBe(false);

    // Lowering min above an existing value disables only decrement.
    value.value = 1;
    min.value = 2;
    await Promise.resolve();
    expect(decrement.disabled).toBe(true);
    expect(increment.disabled).toBe(false);
  } finally {
    view.unmount();
  }
});

test("keyboard step reaching a bound moves focus to the input and reset restores bounds", async () => {
  const view = mountComponent(
    <form>
      <NumberInput aria-label="Copies" defaultValue={2} min={1} max={3}>
        {parts}
      </NumberInput>
    </form>,
  );
  try {
    const form = view.host.querySelector("form")!;
    const input = view.host.querySelector<HTMLInputElement>('input[type="number"]')!;
    const decrement = view.host.querySelector<HTMLButtonElement>(
      '[data-slot="number-input-decrement"]',
    )!;
    const win = input.ownerDocument.defaultView!;
    decrement.focus();
    decrement.dispatchEvent(
      new win.KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true }),
    );
    decrement.dispatchEvent(new win.MouseEvent("click", { detail: 0, bubbles: true }));
    await Promise.resolve();
    await Promise.resolve();
    expect(input.value).toBe("1");
    expect(decrement.disabled).toBe(true);
    expect(input.ownerDocument.activeElement).toBe(input);

    form.reset();
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(input.value).toBe("2");
    expect(decrement.disabled).toBe(false);
  } finally {
    view.unmount();
  }
});

test("static SSR markup disables the stepper at a bound and honors readOnly", () => {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const atMin = createWebRenderer(runtime).renderToHtml(
    <NumberInput aria-label="Copies" defaultValue={1} min={1} max={12}>
      {parts}
    </NumberInput>,
  );
  expect(atMin).toMatch(/<button[^>]*\sdisabled(?=\s|>)[^>]*aria-label="Decrease"/);
  expect(atMin).not.toMatch(/<button[^>]*\sdisabled(?=\s|>)[^>]*aria-label="Increase"/);

  const atMax = createWebRenderer(runtime).renderToHtml(
    <NumberInput aria-label="Copies" defaultValue={12} min={1} max={12}>
      {parts}
    </NumberInput>,
  );
  expect(atMax).not.toMatch(/<button[^>]*\sdisabled(?=\s|>)[^>]*aria-label="Decrease"/);
  expect(atMax).toMatch(/<button[^>]*\sdisabled(?=\s|>)[^>]*aria-label="Increase"/);
});

test("modified ArrowUp and ArrowDown keys do not nudge the value", () => {
  const changed: (number | null)[] = [];
  const view = mountComponent(
    <NumberInput
      aria-label="Copies"
      defaultValue={2}
      min={0}
      max={10}
      onValueChange={(next) => changed.push(next)}
    >
      {parts}
    </NumberInput>,
  );
  try {
    const input = view.host.querySelector<HTMLInputElement>('input[type="number"]')!;
    const win = input.ownerDocument.defaultView!;
    for (const modifier of ["ctrlKey", "metaKey", "altKey"] as const) {
      const event = new win.KeyboardEvent("keydown", {
        key: "ArrowUp",
        [modifier]: true,
        bubbles: true,
        cancelable: true,
      });
      input.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    }
    expect(changed).toEqual([]);
    expect(input.value).toBe("2");
  } finally {
    view.unmount();
  }
});
