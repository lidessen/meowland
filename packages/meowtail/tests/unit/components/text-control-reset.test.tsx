import { expect, test } from "bun:test";
import { h, type Child } from "meowjsx";
import { type WritableSignal, signal } from "meowjsx/signal";
import { createSearchInputController, SearchInput } from "../../../src/components/search-input";
import { createTextareaController, Textarea } from "../../../src/components/textarea";
import type { InputController } from "../../../src/components/input";
import { mountComponent } from "./mount";

interface TextControlProps {
  defaultValue?: string;
  value?: WritableSignal<string>;
  controller: InputController;
  onValueChange?: (next: string) => void;
}

interface TextControlCase {
  name: string;
  defaultValue: string;
  edited: string;
  afterReset: string;
  createController(): InputController;
  render(props: TextControlProps): Child;
  query(form: HTMLFormElement): HTMLInputElement | HTMLTextAreaElement;
}

const cases: TextControlCase[] = [
  {
    name: "Textarea",
    defaultValue: "Initial\nline",
    edited: "Edited\nline",
    afterReset: "After\nreset",
    createController: createTextareaController,
    render: ({ defaultValue, value, controller, onValueChange }) => (
      <Textarea
        name="notes"
        defaultValue={defaultValue}
        value={value}
        controller={controller}
        onValueChange={onValueChange}
      />
    ),
    query: (form) => form.querySelector("textarea")!,
  },
  {
    name: "SearchInput",
    defaultValue: "Initial query",
    edited: "Edited query",
    afterReset: "After reset",
    createController: createSearchInputController,
    render: ({ defaultValue, value, controller, onValueChange }) => (
      <SearchInput
        name="query"
        defaultValue={defaultValue}
        value={value}
        controller={controller}
        onValueChange={onValueChange}
      />
    ),
    query: (form) => form.querySelector('input[type="search"]')!,
  },
];

const settle = () => new Promise<void>((resolve) => setTimeout(resolve, 5));

for (const item of cases) {
  test(`${item.name} honors normal and canceled uncontrolled form resets`, async () => {
    const controller = item.createController();
    const view = mountComponent(
      <form>{item.render({ defaultValue: item.defaultValue, controller })}</form>,
    );
    try {
      const form = view.host.querySelector("form")!;
      const control = item.query(form);
      const win = control.ownerDocument.defaultView!;
      await Promise.resolve();
      expect(control.value).toBe(item.defaultValue);

      control.value = item.edited;
      control.dispatchEvent(new win.Event("input", { bubbles: true }));
      expect(controller.getValue()).toBe(item.edited);

      form.addEventListener("reset", (event) => event.preventDefault(), { once: true });
      form.reset();
      await settle();
      expect(controller.getValue()).toBe(item.edited);
      expect(control.value).toBe(item.edited);

      form.reset();
      await settle();
      expect(controller.getValue()).toBe(item.defaultValue);
      expect(control.value).toBe(item.defaultValue);
    } finally {
      view.unmount();
    }
  });

  test(`${item.name} keeps same-task controller writes after an uncontrolled form.reset()`, async () => {
    const controller = item.createController();
    const view = mountComponent(
      <form>{item.render({ defaultValue: item.defaultValue, controller })}</form>,
    );
    try {
      const form = view.host.querySelector("form")!;
      const control = item.query(form);
      await Promise.resolve();

      form.reset();
      expect(controller.setValue(item.afterReset)).toBe(true);
      await settle();
      expect(controller.getValue()).toBe(item.afterReset);
      expect(control.value).toBe(item.afterReset);

      form.reset();
      expect(controller.setValue(item.edited)).toBe(true);
      await settle();
      expect(controller.getValue()).toBe(item.edited);
      expect(control.value).toBe(item.edited);
    } finally {
      view.unmount();
    }
  });

  test(`${item.name} keeps controlled ownership across resets and same-task writes`, async () => {
    const value: WritableSignal<string> = signal(item.defaultValue);
    const controller = item.createController();
    const view = mountComponent(
      <form>
        {item.render({
          value,
          controller,
          onValueChange: (next) => {
            value.value = next;
          },
        })}
      </form>,
    );
    try {
      const form = view.host.querySelector("form")!;
      const control = item.query(form);
      await Promise.resolve();
      expect(control.value).toBe(item.defaultValue);

      expect(controller.setValue(item.edited)).toBe(true);
      await Promise.resolve();
      expect(control.value).toBe(item.edited);

      form.reset();
      await settle();
      expect(value.value).toBe(item.edited);
      expect(control.value).toBe(item.edited);

      form.reset();
      expect(controller.setValue(item.afterReset)).toBe(true);
      await settle();
      expect(value.value).toBe(item.afterReset);
      expect(control.value).toBe(item.afterReset);
    } finally {
      view.unmount();
    }
  });
}
