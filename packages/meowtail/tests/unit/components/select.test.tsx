import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import * as publicComponents from "../../../src/index";
import {
  Field,
  FieldControl,
  FieldDescription,
  FieldLabel,
  NativeSelect,
  NativeSelectOption,
  Select,
  createNativeSelectController,
  createSelectController,
  type NativeSelectState,
} from "../../../src";
import { createMeowtail } from "../../../src/registry";
import { mountComponent } from "./mount";

test("the native selector has one public name during the family migration", () => {
  expect(publicComponents.NativeSelect).toBe(NativeSelect);
  expect(publicComponents.Select).toBeDefined();
  expect("ChoiceSelect" in publicComponents).toBe(false);
});

test("NativeSelect renders the chosen native option and Field wiring without a visual plugin", () => {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const web = createWebRenderer(runtime);
  const view = (
    <Field>
      <FieldLabel>Delivery method</FieldLabel>
      <FieldDescription id="delivery-description">Review first</FieldDescription>
      <FieldControl>
        <NativeSelect id="delivery" name="delivery" value="review" required disabled>
          <NativeSelectOption value="draft">Draft</NativeSelectOption>
          <NativeSelectOption value="review">Review</NativeSelectOption>
        </NativeSelect>
      </FieldControl>
    </Field>
  );
  const html = web.renderToHtml(view);
  expect(html).toContain('name="delivery"');
  expect(html).not.toMatch(/<select[^>]*\bvalue=/);
  expect(html).toMatch(/<option[^>]*value="review"[^>]* selected\b/);
  expect(html).toMatch(/<select[^>]*\brequired\b/);
  expect(html).toMatch(/<select[^>]*\bdisabled\b/);
  expect(html).toContain('aria-describedby="delivery-description"');
  expect(html).toContain('data-slot="native-select"');
});

const deliveryOptions = [
  { value: "draft", label: "Draft" },
  { value: "review", label: "Review" },
  { value: "archived", label: "Archived" },
];

test("NativeSelect restores state through the replacement form and preserves a later write", async () => {
  const controller = createNativeSelectController();
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  let state: NativeSelectState | undefined;
  const view = mountComponent(
    <div>
      <form id="delivery-form" />
      <NativeSelect
        form="delivery-form"
        name="delivery"
        defaultValue="draft"
        controller={controller}
        render={(bindings, current) => {
          state = current;
          return <select {...bindings} />;
        }}
      >
        {deliveryOptions.map(({ value, label }) => (
          <NativeSelectOption value={value}>{label}</NativeSelectOption>
        ))}
      </NativeSelect>
    </div>,
    runtime,
  );
  try {
    await Promise.resolve();
    const control = view.host.querySelector("select")!;
    const original = view.host.querySelector("form")!;
    const replacement = original.cloneNode(false) as HTMLFormElement;
    original.replaceWith(replacement);
    expect(control.form === replacement).toBe(true);
    expect(controller.setValue("review")).toBe(true);
    replacement.reset();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(state?.value.value).toBe("draft");
    expect(control.value).toBe("draft");

    expect(controller.setValue("review")).toBe(true);
    replacement.addEventListener(
      "reset",
      () => expect(controller.setValue("archived")).toBe(true),
      {
        once: true,
      },
    );
    replacement.reset();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(state?.value.value).toBe("archived");
    expect(control.value).toBe("archived");

    replacement.reset();
    expect(controller.getValue()).toBe("draft");
    expect(controller.setValue("archived")).toBe(true);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(state?.value.value).toBe("archived");
    expect(control.value).toBe("archived");
  } finally {
    view.unmount();
  }
});

test("Select restores state and closes through the replacement form without losing a later write", async () => {
  const controller = createSelectController();
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const view = mountComponent(
    <div>
      <form id="delivery-form" />
      <Select
        form="delivery-form"
        name="delivery"
        items={deliveryOptions}
        defaultValue="draft"
        defaultOpen
        controller={controller}
      />
    </div>,
    runtime,
  );
  try {
    await Promise.resolve();
    const control = view.host.querySelector("select")!;
    const submitted = view.host.querySelector<HTMLInputElement>('input[name="delivery"]')!;
    const original = view.host.querySelector("form")!;
    const replacement = original.cloneNode(false) as HTMLFormElement;
    original.replaceWith(replacement);
    expect(control.form === replacement).toBe(true);
    expect(submitted.form === replacement).toBe(true);
    expect(controller.isOpen()).toBe(true);
    expect(controller.setValue("review")).toBe(true);
    replacement.reset();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(controller.isOpen()).toBe(false);
    expect(controller.getValue()).toBe("draft");
    expect(control.value).toBe("draft");
    expect(submitted.value).toBe("draft");

    expect(controller.setValue("review")).toBe(true);
    replacement.reset();
    expect(controller.setValue("archived")).toBe(true);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(controller.getValue()).toBe("archived");
    expect(control.value).toBe("archived");
    expect(submitted.value).toBe("archived");
  } finally {
    view.unmount();
  }
});
