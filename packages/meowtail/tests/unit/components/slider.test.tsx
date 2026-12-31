import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
// eslint-disable-next-line no-unused-vars
import { Fragment } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import {
  Slider,
  SliderControl,
  SliderTrack,
  SliderThumb,
  SliderValue,
  Field,
  FieldControl,
  FieldError,
  FieldLabel,
  createSliderController,
} from "../../../src";
import { createMeowtail } from "../../../src/registry";
import { mountComponent } from "./mount";
const parts = (
  <>
    <SliderControl />
    <SliderTrack>
      <SliderThumb />
    </SliderTrack>
    <SliderValue />
  </>
);

test("static slider exposes one labeled native range and visible value", () => {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const html = createWebRenderer(runtime).renderToHtml(
    <Field>
      <FieldControl>
        <Slider id="volume" defaultValue={40} min={0} max={100} step={5}>
          {parts}
        </Slider>
      </FieldControl>
      <FieldLabel>Volume</FieldLabel>
    </Field>,
  );
  expect(html).toContain('type="range"');
  expect(html).toContain('<label for="volume"');
  expect(html).toContain('value="40"');
  expect(html).toContain('data-slot="slider-value">40');
});

test("a late Field error marks the static native range", () => {
  const html = createWebRenderer(createRuntime()).renderToHtml(
    <Field>
      <FieldControl>
        <Slider aria-label="Range">
          <SliderControl />
        </Slider>
      </FieldControl>
      <FieldError>Choose another value.</FieldError>
    </Field>,
  );
  const control = html.match(/<input\b[^>]*>/)?.[0];
  expect(control).toContain('type="range"');
  expect(control).toContain('aria-invalid="true"');
  expect(control).toMatch(/\sdata-invalid(?=\s|>)/);
});

test.each([
  [0, 1, 0.1, 0.15, 0.2],
  [-1, 1, 0.1, -0.15, -0.1],
  [0, 0.88, 0.3, 0.88, 0.6],
  [0, Number.MAX_SAFE_INTEGER, 1, Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER],
])(
  "static slider uses the nearest step in [%s, %s] with step %s and value %s",
  (min, max, step, value, expected) => {
    const html = createWebRenderer(createRuntime()).renderToHtml(
      <Slider aria-label="Range" min={min} max={max} step={step} value={value}>
        <SliderControl />
      </Slider>,
    );
    expect(html).toContain(`value="${expected}"`);
  },
);

test("controlled rejection restores the range and emits no false commit", () => {
  const value = signal(10);
  let accept = false;
  const changes: number[] = [];
  const commits: number[] = [];
  const view = mountComponent(
    <Slider
      aria-label="Range"
      value={value}
      onValueChange={(next) => {
        changes.push(next);
        if (accept) value.value = next;
      }}
      onValueCommit={(next) => commits.push(next)}
    >
      {parts}
    </Slider>,
  );
  try {
    const input = view.host.querySelector<HTMLInputElement>('input[type="range"]')!;
    const win = input.ownerDocument.defaultView!;
    input.value = "25";
    input.dispatchEvent(new win.Event("input", { bubbles: true }));
    input.dispatchEvent(new win.Event("change", { bubbles: true }));
    expect(input.value).toBe("10");
    expect(commits).toEqual([]);
    accept = true;
    input.value = "25";
    input.dispatchEvent(new win.Event("input", { bubbles: true }));
    input.dispatchEvent(new win.Event("change", { bubbles: true }));
    expect(value.value).toBe(25);
    expect(changes).toEqual([25, 25]);
    expect(commits).toEqual([25]);
  } finally {
    view.unmount();
  }
});

test("live constraints normalize uncontrolled range without reporting a change", async () => {
  const max = signal(100);
  const changes: number[] = [];
  const controller = createSliderController();
  const view = mountComponent(
    <Slider
      aria-label="Range"
      defaultValue={80}
      max={max}
      controller={controller}
      onValueChange={(next) => changes.push(next)}
    >
      {parts}
    </Slider>,
  );
  try {
    const input = view.host.querySelector<HTMLInputElement>('input[type="range"]')!;
    max.value = 40;
    await Promise.resolve();
    await Promise.resolve();
    expect(controller.getValue()).toBe(40);
    expect(input.value).toBe("40");
    max.value = 100;
    await Promise.resolve();
    await Promise.resolve();
    expect(controller.getValue()).toBe(40);
    expect(changes).toEqual([]);
  } finally {
    view.unmount();
  }
});

test("readonly prevents writes and uncontrolled reset follows the native form", async () => {
  const readOnly = signal(false);
  const controller = createSliderController();
  const view = mountComponent(
    <form>
      <Slider
        aria-label="Range"
        name="range"
        defaultValue={20}
        readOnly={readOnly}
        controller={controller}
      >
        {parts}
      </Slider>
    </form>,
  );
  try {
    const input = view.host.querySelector<HTMLInputElement>('input[type="range"]')!;
    const form = input.form!;
    expect(controller.setValue(50)).toBe(true);
    await Promise.resolve();
    expect(input.value).toBe("50");
    readOnly.value = true;
    expect(controller.setValue(30)).toBe(false);
    readOnly.value = false;
    form.reset();
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(input.value).toBe("20");
    expect(controller.getValue()).toBe(20);
  } finally {
    view.unmount();
  }
});

test("cancelled reset retains the range value", async () => {
  const controller = createSliderController();
  const view = mountComponent(
    <form>
      <Slider aria-label="Range" defaultValue={20} controller={controller}>
        {parts}
      </Slider>
    </form>,
  );
  try {
    const input = view.host.querySelector<HTMLInputElement>('input[type="range"]')!;
    const form = input.form!;
    controller.setValue(50);
    form.addEventListener("reset", (event) => event.preventDefault(), { once: true });
    form.reset();
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(input.value).toBe("50");
    expect(controller.getValue()).toBe(50);
  } finally {
    view.unmount();
  }
});

test("a reset in Shadow DOM restores the range controller and native value", async () => {
  const controller = createSliderController();
  const carrier = mountComponent(<div />);
  const host = carrier.host.firstElementChild!;
  const shadow = host.attachShadow({ mode: "open" });
  const content = host.ownerDocument.createElement("div");
  shadow.append(content);
  const view = createWebRenderer(createRuntime()).render(
    <form>
      <Slider aria-label="Range" name="range" defaultValue={20} controller={controller}>
        <SliderControl />
      </Slider>
    </form>,
    content,
  );
  try {
    const input = content.querySelector<HTMLInputElement>('input[type="range"]')!;
    const form = content.querySelector("form")!;
    expect(input.form === form).toBe(true);
    expect(controller.setValue(50)).toBe(true);
    await Promise.resolve();
    expect(input.value).toBe("50");
    const Event = form.ownerDocument.defaultView!.Event;
    form.addEventListener("reset", (event) => event.preventDefault(), { once: true });
    expect(form.dispatchEvent(new Event("reset", { bubbles: true, cancelable: true }))).toBe(false);
    await Promise.resolve();
    expect(controller.getValue()).toBe(50);

    form.reset();
    await Promise.resolve();
    expect(input.value).toBe("20");
    expect(controller.getValue()).toBe(20);

    expect(controller.setValue(50)).toBe(true);
    form.reset();
    expect(controller.setValue(70)).toBe(true);
    await Promise.resolve();
    expect(input.value).toBe("70");
    expect(controller.getValue()).toBe(70);
  } finally {
    view.unmount();
    carrier.unmount();
  }
});

test("a document form can reset the range before the first mount microtask", async () => {
  const controller = createSliderController();
  const view = mountComponent(
    <form>
      <Slider aria-label="Range" defaultValue={20} controller={controller}>
        <SliderControl />
      </Slider>
    </form>,
  );
  try {
    expect(controller.setValue(50)).toBe(true);
    view.host.querySelector("form")!.reset();
    await Promise.resolve();
    expect(controller.getValue()).toBe(20);
  } finally {
    view.unmount();
  }
});

test("Slider agent changes use the same cancellable controller path", async () => {
  const seen: string[] = [];
  const view = mountComponent(
    <Slider
      aria-label="Range"
      defaultValue={20}
      onValueChange={(_value, details) => {
        seen.push(details.source);
        details.cancel();
      }}
    >
      {parts}
    </Slider>,
  );
  try {
    const { createAgentBridge } = await import("../../../src/agent/bridge");
    const bridge = createAgentBridge({ root: view.host });
    const target = bridge.snapshot().find((node) => node.part === "slider")!;
    await expect(
      bridge.act({ targetRef: target.ref, type: "setValue", value: 40 }),
    ).rejects.toThrow("refused");
    expect(seen).toEqual(["agent"]);
  } finally {
    view.unmount();
  }
});

test("a later controller change is not overwritten by deferred reset", async () => {
  const controller = createSliderController();
  const view = mountComponent(
    <form>
      <Slider aria-label="Range" defaultValue={20} controller={controller}>
        {parts}
      </Slider>
    </form>,
  );
  try {
    const form = view.host.querySelector("form")!;
    controller.setValue(50);
    form.reset();
    controller.setValue(70);
    await Promise.resolve();
    await Promise.resolve();
    expect(controller.getValue()).toBe(70);
    expect(view.host.querySelector<HTMLInputElement>('input[type="range"]')!.value).toBe("70");
  } finally {
    view.unmount();
  }
});

test("invalid numeric constraints use native range defaults", async () => {
  const step = signal(0);
  const controller = createSliderController();
  const view = mountComponent(
    <Slider
      aria-label="Range"
      defaultValue={2.7}
      min={Number.NaN}
      max={Number.NaN}
      step={step}
      controller={controller}
    >
      {parts}
    </Slider>,
  );
  try {
    const input = view.host.querySelector<HTMLInputElement>('input[type="range"]')!;
    await Promise.resolve();
    expect(controller.getValue()).toBe(3);
    expect(input.value).toBe("3");
  } finally {
    view.unmount();
  }
});
