import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { TokenInput, createTokenInputController } from "../../../src";
import { createMeowtail } from "../../../src/registry";
import { defineMeowtailTheme } from "../../../src/theme";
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

test("TokenInput ignores composing keys that arrive with keyCode 229 after compositionend", async () => {
  const controller = createTokenInputController();
  const view = mountComponent(
    <form>
      <TokenInput name="to" defaultValue={["seed"]} controller={controller} />
    </form>,
  );
  try {
    await Promise.resolve();
    const draft = view.host.querySelector<HTMLInputElement>('input[type="text"]')!;
    const win = draft.ownerDocument.defaultView!;
    const composingKey = (key: string) => {
      const event = new win.KeyboardEvent("keydown", {
        key,
        bubbles: true,
        cancelable: true,
        isComposing: false,
      });
      // Safari can end composition before keydown and reports 229 with isComposing false.
      Object.defineProperty(event, "keyCode", { value: 229 });
      draft.dispatchEvent(event);
      return event;
    };
    const compose = (text: string) => {
      draft.focus();
      draft.dispatchEvent(new win.CompositionEvent("compositionstart", { bubbles: true }));
      draft.value = text;
      draft.dispatchEvent(
        new win.InputEvent("input", {
          bubbles: true,
          isComposing: true,
          inputType: "insertCompositionText",
        }),
      );
      draft.dispatchEvent(new win.CompositionEvent("compositionend", { bubbles: true }));
    };

    compose("composed");
    expect(composingKey("Enter").defaultPrevented).toBe(false);
    expect(composingKey(",").defaultPrevented).toBe(false);
    expect(composingKey("Backspace").defaultPrevented).toBe(false);
    expect(controller.getValue()).toEqual(["seed"]);
    expect(draft.value).toBe("composed");

    // A real Enter after composition commits the composed draft as one token.
    draft.dispatchEvent(
      new win.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }),
    );
    expect(controller.getValue()).toEqual(["seed", "composed"]);
    expect(draft.value).toBe("");
  } finally {
    view.unmount();
  }
});

test("TokenInput blocks edits and keeps ARIA and form values in disabled and read-only states", async () => {
  const readOnly = signal(false);
  const disabled = signal(false);
  const controller = createTokenInputController();
  const view = mountComponent(
    <form>
      <TokenInput
        name="to"
        defaultValue={["seed"]}
        controller={controller}
        readOnly={readOnly}
        disabled={disabled}
      />
    </form>,
  );
  try {
    await Promise.resolve();
    const form = view.host.querySelector("form")!;
    const draft = form.querySelector<HTMLInputElement>('input[type="text"]')!;
    const win = draft.ownerDocument.defaultView!;
    const remove = () => view.host.querySelector<HTMLButtonElement>('[aria-label="Remove seed"]')!;
    const formData = () => new win.FormData(form).getAll("to");
    const paste = () => {
      const clipboardData = new win.DataTransfer();
      clipboardData.setData("text", "extra,another");
      const event = new win.ClipboardEvent("paste", {
        bubbles: true,
        cancelable: true,
        clipboardData,
      });
      draft.dispatchEvent(event);
    };
    const beforeInput = () => {
      const event = new win.InputEvent("beforeinput", {
        bubbles: true,
        cancelable: true,
        inputType: "insertText",
        data: "x",
      });
      draft.dispatchEvent(event);
      return event.defaultPrevented;
    };

    readOnly.value = true;
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(draft.readOnly).toBe(true);
    expect(draft.disabled).toBe(false);
    expect(remove().disabled).toBe(true);
    expect(remove().tabIndex).toBe(-1);
    expect(beforeInput()).toBe(true);
    paste();
    remove().click();
    remove().dispatchEvent(
      new win.KeyboardEvent("keydown", { key: "Backspace", bubbles: true, cancelable: true }),
    );
    expect(controller.add("typed")).toBe(false);
    expect(controller.remove("seed")).toBe(false);
    expect(controller.clear()).toBe(false);
    expect(controller.getValue()).toEqual(["seed"]);
    expect(formData()).toEqual(["seed"]);

    readOnly.value = false;
    disabled.value = true;
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(draft.disabled).toBe(true);
    expect(remove().disabled).toBe(true);
    expect(remove().tabIndex).toBe(-1);
    expect(beforeInput()).toBe(true);
    expect(controller.add("typed")).toBe(false);
    expect(controller.getValue()).toEqual(["seed"]);
    expect(formData()).toEqual([]);

    disabled.value = false;
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(beforeInput()).toBe(false);
    expect(controller.add("typed")).toBe(true);
    expect(controller.getValue()).toEqual(["seed", "typed"]);
  } finally {
    view.unmount();
  }
});

test("TokenInput focuses the draft from a token click and keeps one tab stop across many long labels", async () => {
  const labels = Array.from({ length: 6 }, (_, index) => `a-very-long-token-label-${index}`);
  const view = mountComponent(
    <form>
      <TokenInput name="to" defaultValue={labels} />
    </form>,
  );
  try {
    await Promise.resolve();
    const form = view.host.querySelector("form")!;
    const draft = form.querySelector<HTMLInputElement>('input[type="text"]')!;
    const win = draft.ownerDocument.defaultView!;
    const buttons = () => [
      ...view.host.querySelectorAll<HTMLButtonElement>('[data-slot="token-input-remove"]'),
    ];
    expect(buttons()).toHaveLength(6);
    expect(buttons().filter((button) => button.tabIndex === 0)).toHaveLength(1);
    expect(new win.FormData(form).getAll("to")).toEqual(labels);

    const label = view.host.querySelector<HTMLElement>('[data-slot="token-input-label"]')!;
    label.dispatchEvent(new win.MouseEvent("click", { bubbles: true, cancelable: true }));
    expect(win.document.activeElement).toBe(draft);

    buttons()[0]!.click();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(new win.FormData(form).getAll("to")).toEqual(labels.slice(1));
  } finally {
    view.unmount();
  }
});

test("TokenInput deletion steps focus from the last token to its neighbour and back to the draft", async () => {
  const controller = createTokenInputController();
  const view = mountComponent(
    <TokenInput controller={controller} defaultValue={["a", "b", "c"]} />,
  );
  try {
    await Promise.resolve();
    const doc = view.host.ownerDocument;
    const win = doc.defaultView!;
    const draft = view.host.querySelector<HTMLInputElement>('input[type="text"]')!;
    const key = (target: HTMLElement, name: string) =>
      target.dispatchEvent(
        new win.KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }),
      );
    const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

    draft.focus();
    key(draft, "Backspace");
    expect(doc.activeElement?.getAttribute("aria-label")).toBe("Remove c");
    expect(controller.getValue()).toEqual(["a", "b", "c"]);

    key(doc.activeElement as HTMLElement, "Backspace");
    await settle();
    expect(controller.getValue()).toEqual(["a", "b"]);
    expect(doc.activeElement?.getAttribute("aria-label")).toBe("Remove b");
    expect(
      view.host.querySelectorAll('[data-slot="token-input-remove"][tabindex="0"]'),
    ).toHaveLength(1);

    key(doc.activeElement as HTMLElement, "Delete");
    await settle();
    expect(controller.getValue()).toEqual(["a"]);
    expect(
      view.host.querySelectorAll('[data-slot="token-input-remove"][tabindex="0"]'),
    ).toHaveLength(1);

    key(doc.activeElement as HTMLElement, "Backspace");
    await settle();
    expect(controller.getValue()).toEqual(["a"]);
    key(doc.activeElement as HTMLElement, "Delete");
    await settle();
    expect(controller.getValue()).toEqual([]);
    expect(doc.activeElement).toBe(draft);
  } finally {
    view.unmount();
  }
});

test("TokenInput theme rules wrap tokens, truncate long labels and size the draft without overflow", () => {
  const cssText = defineMeowtailTheme().cssText;
  expect(cssText).toContain('[data-slot="token-input-control"]');
  expect(cssText).toContain("flex-wrap: wrap");
  expect(cssText).toContain("text-overflow: ellipsis");
  expect(cssText).toContain("min-width: min(96px, 100%)");
  expect(cssText).toContain("background: var(--ui-surface-fill)");
  expect(cssText).toContain(':has(:where([data-slot="token-input-input"]');
  const compact = cssText.replace(/\s+/g, "");
  expect(compact).toContain("position:relative;");
  expect(compact).toContain(":is([readonly],:disabled):is([data-empty],:placeholder-shown){");
  expect(compact).toContain("flex:000;");
  expect(compact).toContain("min-width:0;");
  expect(compact).toContain("min-height:0;");
  expect(compact).toContain("clip-path:inset(50%);");
});

test("TokenInput tracks draft emptiness via data-empty for locked layout collapsing", async () => {
  const view = mountComponent(<TokenInput defaultValue={["seed"]} />);
  try {
    await Promise.resolve();
    const draft = view.host.querySelector<HTMLInputElement>('input[type="text"]')!;
    const win = draft.ownerDocument.defaultView!;
    expect(draft.hasAttribute("data-empty")).toBe(true);

    draft.value = "draft";
    draft.dispatchEvent(new win.InputEvent("input", { bubbles: true, inputType: "insertText" }));
    await Promise.resolve();
    expect(draft.hasAttribute("data-empty")).toBe(false);

    draft.dispatchEvent(
      new win.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }),
    );
    await Promise.resolve();
    expect(draft.value).toBe("");
    expect(draft.hasAttribute("data-empty")).toBe(true);
  } finally {
    view.unmount();
  }
});
