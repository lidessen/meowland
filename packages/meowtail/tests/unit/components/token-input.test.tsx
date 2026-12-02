import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { TokenInput, createMeowtail, createTokenInputController } from "../../../src/index";
import { mountComponent } from "./mount";

function html(view: unknown) {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  return createWebRenderer(runtime).renderToHtml(view as never);
}

test("tokens are a labelled list with one tab stop, named removals and submitted values", () => {
  const output = html(
    <TokenInput
      id="to"
      name="to"
      labels={{ list: "Recipients" }}
      value={["ada", "x value"]}
      items={[
        { value: "ada", label: "Ada Lovelace" },
        { value: "x value", label: "x@example", invalid: true },
      ]}
    />,
  );
  expect(output).toContain('role="list" aria-label="Recipients"');
  expect(output).toContain('aria-label="Remove Ada Lovelace"');
  // The last token, nearest the draft, holds the single tab stop.
  expect(output.match(/tabindex="0"/g)).toHaveLength(1);
  expect(output).toMatch(/tabindex="0"[^>]*aria-label="Remove x@example"/);
  // Invalid state is part of the token's description, not aria-invalid on a button.
  const description = output.match(/aria-describedby="([^"\s]+)"/)?.[1];
  expect(description).toBeDefined();
  expect(output).toContain(`id="${description}"`);
  expect(output).toMatch(/<li data-invalid(?:\s|>)/);
  expect(output).not.toMatch(/<button[^>]*aria-invalid/);
  expect(output).toContain('<input type="hidden" name="to" value="ada">');
  expect(output).toContain('<input type="hidden" name="to" value="x value">');
  expect(output).toMatch(/<input [^>]*id="to"/);
});

test("TokenInput restores selected values through a form in its shadow root", async () => {
  const controller = createTokenInputController();
  const carrier = mountComponent(<div />);
  const document = carrier.host.ownerDocument;
  const container = document.createElement("div");
  carrier.host.attachShadow({ mode: "open" }).append(container);
  const view = createWebRenderer(createRuntime()).render(
    <form>
      <TokenInput name="to" defaultValue={["first", "second"]} controller={controller} />
    </form>,
    container,
  );
  try {
    await Promise.resolve();
    const form = container.querySelector("form")!;
    const formValues = () => new document.defaultView!.FormData(form).getAll("to");
    expect(controller.setValue(["temporary"])).toBe(true);
    await Promise.resolve();
    expect(formValues()).toEqual(["temporary"]);
    form.reset();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(controller.getValue()).toEqual(["first", "second"]);
    expect(formValues()).toEqual(["first", "second"]);
  } finally {
    view.unmount();
    carrier.unmount();
  }
});

test("TokenInput reconciles newer selected values and draft text independently", async () => {
  const controller = createTokenInputController();
  const view = mountComponent(
    <form>
      <TokenInput name="to" defaultValue={["initial"]} controller={controller} />
    </form>,
  );
  try {
    await Promise.resolve();
    const form = view.host.querySelector("form")!;
    const draft = form.querySelector<HTMLInputElement>('input[type="text"]')!;
    const win = draft.ownerDocument.defaultView!;
    const type = (value: string) => {
      draft.value = value;
      draft.dispatchEvent(new win.InputEvent("input", { bubbles: true, inputType: "insertText" }));
    };

    expect(controller.setValue(["previous selection"])).toBe(true);
    type("Previous draft");
    form.reset();
    type("New draft");
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(controller.getValue()).toEqual(["initial"]);
    expect(draft.value).toBe("New draft");

    form.reset();
    expect(controller.setValue(["new selection"])).toBe(true);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(draft.value).toBe("");
    expect(new win.FormData(form).getAll("to")).toEqual(["new selection"]);
  } finally {
    view.unmount();
  }
});

test("TokenInput does not revive or tokenize a composition discarded by reset", async () => {
  const controller = createTokenInputController();
  const view = mountComponent(
    <form>
      <TokenInput name="to" defaultValue={["initial"]} controller={controller} />
    </form>,
  );
  try {
    await Promise.resolve();
    const form = view.host.querySelector("form")!;
    const draft = form.querySelector<HTMLInputElement>('input[type="text"]')!;
    const win = draft.ownerDocument.defaultView!;
    draft.dispatchEvent(new win.CompositionEvent("compositionstart", { bubbles: true }));
    draft.value = "Old composition";
    draft.dispatchEvent(new win.InputEvent("input", { bubbles: true, isComposing: true }));
    form.reset();
    await new Promise((resolve) => setTimeout(resolve, 0));

    draft.value = "Old composition";
    draft.dispatchEvent(new win.CompositionEvent("compositionend", { bubbles: true }));
    draft.value = "Old composition";
    draft.dispatchEvent(
      new win.InputEvent("input", { bubbles: true, inputType: "insertFromComposition" }),
    );
    expect(draft.value).toBe("");
    expect(controller.getValue()).toEqual(["initial"]);

    draft.value = "Fresh";
    draft.dispatchEvent(new win.InputEvent("input", { bubbles: true, inputType: "insertText" }));
    draft.dispatchEvent(
      new win.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }),
    );
    expect(controller.getValue()).toEqual(["initial", "Fresh"]);
    expect(draft.value).toBe("");
  } finally {
    view.unmount();
  }
});

test("TokenInput cannot tokenize a pending composition before reset is settled", async () => {
  const value = signal<readonly string[]>(["owner"]);
  const proposals: string[][] = [];
  const view = mountComponent(
    <form>
      <TokenInput
        name="to"
        value={value}
        onValueChange={(next) => {
          proposals.push([...next]);
          value.value = next;
        }}
      />
    </form>,
  );
  try {
    await Promise.resolve();
    const form = view.host.querySelector("form")!;
    const draft = form.querySelector<HTMLInputElement>('input[type="text"]')!;
    const win = draft.ownerDocument.defaultView!;
    const enter = () =>
      draft.dispatchEvent(
        new win.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }),
      );
    const type = (text: string, isComposing = false) => {
      draft.value = text;
      draft.dispatchEvent(
        new win.InputEvent("input", { bubbles: true, isComposing, inputType: "insertText" }),
      );
    };
    draft.dispatchEvent(new win.CompositionEvent("compositionstart", { bubbles: true }));
    type("Old composition", true);
    form.addEventListener(
      "reset",
      () => {
        draft.value = "Old composition";
        draft.dispatchEvent(new win.CompositionEvent("compositionend", { bubbles: true }));
        enter();
        value.value = ["new owner"];
      },
      { once: true },
    );
    form.reset();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(proposals).toEqual([]);
    expect(new win.FormData(form).getAll("to")).toEqual(["new owner"]);
    expect(draft.value).toBe("");

    draft.dispatchEvent(new win.CompositionEvent("compositionstart", { bubbles: true }));
    type("No final composition event", true);
    form.reset();
    await new Promise((resolve) => setTimeout(resolve, 0));
    type("New token");
    enter();
    expect(proposals).toEqual([["new owner", "New token"]]);
  } finally {
    view.unmount();
  }
});
