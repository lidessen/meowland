import { expect, test } from "bun:test";
import { Window } from "happy-dom";
import { createRuntime, h, type Child } from "meowjsx";
// Fragment is required by the classic JSX transform.
// eslint-disable-next-line no-unused-vars
import { Fragment } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { createAgentBridge } from "../../../src/agent/bridge";
import {
  Combobox,
  ComboboxInput,
  ComboboxTrigger,
  ComboboxContent,
  ComboboxList,
  ComboboxEmpty,
  createComboboxController,
  Field,
  FieldControl,
  FieldLabel,
} from "../../../src";
import { createMeowtail } from "../../../src/registry";
function mount(view: unknown, shadow = false) {
  const before = Object.getOwnPropertyDescriptors(globalThis);
  const dom = new Window();
  const opened = new WeakSet<Element>();
  const prototype = dom.HTMLElement.prototype;
  const originals = Object.getOwnPropertyDescriptors(prototype);
  const originalMatches = prototype.matches;
  Object.defineProperties(dom.HTMLElement.prototype, {
    showPopover: {
      configurable: true,
      value(this: Element) {
        opened.add(this);
      },
    },
    hidePopover: {
      configurable: true,
      value(this: Element) {
        opened.delete(this);
      },
    },
    matches: {
      configurable: true,
      value(this: Element, selector: string) {
        return selector === ":popover-open"
          ? opened.has(this)
          : originalMatches.call(this, selector);
      },
    },
  });
  for (const name of [
    "window",
    "document",
    "HTMLElement",
    "HTMLInputElement",
    "Element",
    "Node",
    "MutationObserver",
  ] as const)
    Object.defineProperty(globalThis, name, {
      value: dom[name],
      configurable: true,
      writable: true,
    });
  Object.defineProperty(globalThis, "getComputedStyle", {
    value: dom.getComputedStyle.bind(dom),
    configurable: true,
    writable: true,
  });
  const host = dom.document.createElement("div");
  dom.document.body.append(host);
  const root = dom.document.createElement("div");
  (shadow ? host.attachShadow({ mode: "open" }) : host).append(root);
  const mounted = createWebRenderer(createRuntime()).render(
    view as never,
    root as unknown as Element,
  );
  return {
    root: root as unknown as HTMLElement,
    active: () =>
      (shadow
        ? host.shadowRoot!.activeElement
        : dom.document.activeElement) as unknown as Element | null,
    key(target: Element, key: string, extra: KeyboardEventInit = {}) {
      const Keyboard = dom.KeyboardEvent as unknown as typeof KeyboardEvent;
      const event = new Keyboard("keydown", {
        key,
        bubbles: true,
        cancelable: true,
        composed: true,
        ...extra,
      });
      target.dispatchEvent(event as unknown as Event);
      return event;
    },
    async unmount() {
      mounted.unmount();
      await new Promise((resolve) => setTimeout(resolve, 0));
      for (const name of ["showPopover", "hidePopover", "matches"] as const) {
        const descriptor = originals[name];
        if (descriptor) Object.defineProperty(prototype, name, descriptor);
        else Reflect.deleteProperty(prototype, name);
      }
      host.remove();
      for (const name of Reflect.ownKeys(globalThis))
        if (!Object.hasOwn(before, name)) Reflect.deleteProperty(globalThis, name);
      for (const name of Reflect.ownKeys(before))
        Object.defineProperty(globalThis, name, before[name as keyof typeof before]!);
    },
  };
}

const items = [
  { value: "", label: "Empty key" },
  { value: "one", label: "First" },
  { value: "locked", label: "Locked", disabled: true },
];
const parts = (
  <>
    <ComboboxInput />
    <ComboboxContent>
      <ComboboxList />
    </ComboboxContent>
  </>
);

test("the open result follows the controlled request when the suggestion surface is unavailable", async () => {
  const controller = createComboboxController();
  const open = signal(false);
  const disabled = signal(false);
  const view = mount(
    <Combobox
      items={items}
      controller={controller}
      open={open}
      disabled={disabled}
      onOpenChange={(next) => {
        if (next) open.value = true;
      }}
    >
      {parts}
    </Combobox>,
  );
  try {
    const results: unknown[] = [];
    void controller.open().then((result) => results.push(result));
    const input = view.root.querySelector('input[role="combobox"]')!;
    view.key(input, "Escape");
    disabled.value = true;
    expect(controller.isOpen()).toBe(false);
    await Promise.resolve();
    expect(results).toEqual([]);
    open.value = false;
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(results).toEqual([{ reason: "escape-key", source: "keyboard", value: null }]);
  } finally {
    await view.unmount();
  }
});

test("static output exposes one labeled native select with a disabled placeholder", () => {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const html = createWebRenderer(runtime).renderToHtml(
    <Field>
      <FieldControl>
        <Combobox name="choice" items={items} required>
          {parts}
        </Combobox>
      </FieldControl>
      <FieldLabel>Choice</FieldLabel>
    </Field>,
  );
  const id = /<label for="([^"]+)"/.exec(html)![1]!;
  expect(html).toMatch(new RegExp(`<select[^>]*id="${id}"`));
  expect(html).toMatch(/<option value="" disabled[^>]*>Select an option/);
  expect(html).toMatch(/<option value=""[^>]*>Empty key/);
  expect(html.match(new RegExp(`id="${id}"`, "g")) ?? []).toHaveLength(1);
});

test("editing preserves selected ownership but removes its stale submitted value", async () => {
  const selected = signal<string | null>("one");
  const options = signal(items);
  const controller = createComboboxController();
  const view = mount(
    <form>
      <Combobox
        name="choice"
        items={options}
        value={selected}
        controller={controller}
        onValueChange={() => {}}
      >
        {parts}
      </Combobox>
    </form>,
  );
  try {
    const input = view.root.querySelector<HTMLInputElement>('[role="combobox"]')!;
    const native = view.root.querySelector<HTMLSelectElement>("select")!;
    await Promise.resolve();
    await Promise.resolve();
    expect(input.value).toBe("First");
    expect(native.selectedIndex).toBe(2);
    input.value = "draft";
    input.dispatchEvent(new input.ownerDocument.defaultView!.Event("input", { bubbles: true }));
    await Promise.resolve();
    await Promise.resolve();
    expect(selected.value).toBe("one");
    expect(native.selectedIndex).toBe(0);
    expect(native.required).toBe(true);
    // Happy DOM serializes disabled options; browser coverage verifies FormData omission.
    expect(native.selectedOptions[0]!.disabled).toBe(true);
    selected.value = "";
    await Promise.resolve();
    await Promise.resolve();
    expect(input.value).toBe("Empty key");
    expect(native.selectedIndex).toBe(1);
    expect(new input.ownerDocument.defaultView!.FormData(input.form!).get("choice")).toBe("");
    options.value = [{ value: "", label: "Empty key", disabled: true }];
    await Promise.resolve();
    await Promise.resolve();
    expect(input.value).toBe("Empty key");
    expect(native.selectedIndex).toBe(0);
  } finally {
    await view.unmount();
  }
});

test("Combobox follows the native select's current form and retains a newer draft", async () => {
  const controller = createComboboxController();
  const view = mount(
    <div>
      <form id="choices" />
      <Combobox
        form="choices"
        name="choice"
        defaultValue="one"
        items={items}
        controller={controller}
      >
        {parts}
      </Combobox>
    </div>,
  );
  try {
    await Promise.resolve();
    const input = view.root.querySelector<HTMLInputElement>('[role="combobox"]')!;
    const native = view.root.querySelector("select")!;
    const original = view.root.querySelector("form")!;
    const replacement = original.cloneNode(false) as HTMLFormElement;
    original.replaceWith(replacement);
    expect(native.form === replacement).toBe(true);
    expect(controller.setValue("")).toBe(true);
    replacement.reset();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(controller.getValue()).toBe("one");
    expect(input.value).toBe("First");
    expect(new input.ownerDocument.defaultView!.FormData(replacement).get("choice")).toBe("one");

    expect(controller.setValue("")).toBe(true);
    replacement.addEventListener(
      "reset",
      () => {
        input.value = "new draft";
        input.dispatchEvent(new input.ownerDocument.defaultView!.Event("input", { bubbles: true }));
      },
      { once: true },
    );
    replacement.reset();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(controller.getValue()).toBe("");
    expect(input.value).toBe("new draft");
    expect(native.selectedIndex).toBe(0);
    expect(native.required).toBe(true);
  } finally {
    await view.unmount();
  }
});

test("Combobox keeps its native fallback available without an editable input", async () => {
  const controller = createComboboxController();
  const editor = signal<Child>(null);
  const view = mount(
    <form>
      <Combobox name="choice" defaultValue="one" items={items} controller={controller}>
        {editor}
      </Combobox>
    </form>,
  );
  try {
    await Promise.resolve();
    const native = view.root.querySelector("select")!;
    expect(native.hidden).toBe(false);
    expect(controller.setValue("")).toBe(true);
    native.form!.reset();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(controller.getValue()).toBe("one");
    expect(native.value).toBe("one");

    editor.value = <ComboboxInput />;
    await Promise.resolve();
    expect(native.hidden).toBe(true);
    expect(view.root.querySelector<HTMLInputElement>('[role="combobox"]')!.value).toBe("First");
    editor.value = null;
    await Promise.resolve();
    expect(native.hidden).toBe(false);
    expect(native.value).toBe("one");
  } finally {
    await view.unmount();
  }
});

test("a rejected selection leaves the controlled key and draft with their owner", async () => {
  const selected = signal<string | null>("one");
  const seen: string[] = [];
  const controller = createComboboxController();
  const view = mount(
    <Combobox
      items={items}
      value={selected}
      controller={controller}
      onValueChange={(next, details) => {
        seen.push(String(next));
        details.cancel();
      }}
    >
      {parts}
    </Combobox>,
  );
  try {
    expect(controller.setValue("")).toBe(false);
    expect(seen).toEqual([""]);
    expect(view.root.querySelector<HTMLInputElement>('[role="combobox"]')!.value).toBe("First");
    expect(controller.setValue("locked")).toBe(false);
  } finally {
    await view.unmount();
  }
});

test("draft cancellation keeps the confirmed value, text and caret", async () => {
  const controller = createComboboxController();
  const view = mount(
    <Combobox
      items={items}
      defaultValue="one"
      controller={controller}
      onInputValueChange={(_next, details) => details.cancel()}
    >
      {parts}
    </Combobox>,
  );
  try {
    const input = view.root.querySelector<HTMLInputElement>('[role="combobox"]')!;
    const win = input.ownerDocument.defaultView!;
    input.focus();
    input.setSelectionRange(2, 2);
    input.dispatchEvent(new win.InputEvent("beforeinput", { bubbles: true }) as unknown as Event);
    input.value = "FiXrst";
    input.dispatchEvent(new win.InputEvent("input", { bubbles: true }) as unknown as Event);
    expect(input.value).toBe("First");
    expect(input.selectionStart).toBe(2);
    expect(controller.getValue()).toBe("one");
  } finally {
    await view.unmount();
  }
});

test("custom input id and Field attributes address the visible native fallback in static output", () => {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const output = createWebRenderer(runtime).renderToHtml(
    <Field>
      <FieldControl>
        <Combobox items={items} aria-invalid="true" aria-describedby="outer">
          <ComboboxInput id="explicit" aria-invalid="false" aria-describedby="inner" />
          <ComboboxContent>
            <ComboboxList />
          </ComboboxContent>
        </Combobox>
      </FieldControl>
      <FieldLabel>Choice</FieldLabel>
    </Field>,
  );
  expect(output).toMatch(
    /<select[^>]*id="explicit"[^>]*aria-describedby="inner"[^>]*aria-invalid="false"/,
  );
  expect(output).toContain('<label for="explicit"');
  expect(output.match(/id="explicit"/g) ?? []).toHaveLength(1);
});

test("an in-progress composition cannot submit the old selection", async () => {
  const view = mount(
    <form>
      <Combobox name="choice" items={items} defaultValue="one">
        {parts}
      </Combobox>
    </form>,
  );
  try {
    const input = view.root.querySelector<HTMLInputElement>('[role="combobox"]')!;
    const native = view.root.querySelector<HTMLSelectElement>("select")!;
    const win = input.ownerDocument.defaultView!;
    await Promise.resolve();
    await Promise.resolve();
    input.dispatchEvent(
      new win.CompositionEvent("compositionstart", { bubbles: true }) as unknown as Event,
    );
    input.value = "draft";
    input.dispatchEvent(
      new win.InputEvent("input", { bubbles: true, isComposing: true }) as unknown as Event,
    );
    expect(input.value).toBe("draft");
    expect(native.selectedIndex).toBe(0);
    expect(native.required).toBe(true);
    input.dispatchEvent(
      new win.CompositionEvent("compositionend", { bubbles: true }) as unknown as Event,
    );
    expect(input.value).toBe("draft");
    expect(native.selectedIndex).toBe(0);
  } finally {
    await view.unmount();
  }
});

test("the declared agent selection uses the same cancelable path", async () => {
  const sources: string[] = [];
  const view = mount(
    <Combobox
      items={items}
      onValueChange={(_value, details) => {
        sources.push(details.source);
        details.cancel();
      }}
    >
      {parts}
    </Combobox>,
  );
  try {
    const bridge = createAgentBridge({ root: view.root });
    const target = bridge.snapshot().find((node) => node.part === "combobox")!;
    await expect(
      bridge.act({ targetRef: target.ref, type: "setValue", value: "one" }),
    ).rejects.toThrow("refused");
    expect(sources).toEqual(["agent"]);
  } finally {
    await view.unmount();
  }
});

test("rejected, prevented, and unchanged compositionend edits do not clear highlight or open popup", async () => {
  const controller = createComboboxController();
  const view = mount(
    <Combobox
      id="edit-guard"
      items={items}
      defaultValue="one"
      controller={controller}
      onInputValueChange={(_next, details) => details.cancel()}
    >
      {parts}
    </Combobox>,
  );
  try {
    const input = view.root.querySelector<HTMLInputElement>('[role="combobox"]')!;
    const win = input.ownerDocument.defaultView!;
    input.focus();

    // Canceled edit when closed does not open.
    input.value = "FirX";
    input.dispatchEvent(new win.InputEvent("input", { bubbles: true }) as unknown as Event);
    expect(input.value).toBe("First");
    expect(input.getAttribute("aria-expanded")).toBe("false");

    // Open and highlight an option.
    view.key(input, "ArrowDown");
    await Promise.resolve();
    await Promise.resolve();
    const activeId = input.getAttribute("aria-activedescendant");
    expect(activeId).toBeTruthy();

    // Canceled edit when open does not clear active highlight.
    input.value = "FirX";
    input.dispatchEvent(new win.InputEvent("input", { bubbles: true }) as unknown as Event);
    await Promise.resolve();
    expect(input.getAttribute("aria-activedescendant")).toBe(activeId);

    // compositionend reverting to unchanged text does not clear active highlight.
    input.dispatchEvent(
      new win.CompositionEvent("compositionstart", { bubbles: true }) as unknown as Event,
    );
    input.value = "draft";
    input.dispatchEvent(
      new win.InputEvent("input", { bubbles: true, isComposing: true }) as unknown as Event,
    );
    input.value = "First";
    input.dispatchEvent(
      new win.CompositionEvent("compositionend", {
        bubbles: true,
        data: "First",
      }) as unknown as Event,
    );
    await Promise.resolve();
    expect(input.getAttribute("aria-activedescendant")).toBe(activeId);
    expect(input.value).toBe("First");

    // Close and verify unchanged compositionend does not open popup.
    view.key(input, "Escape");
    await Promise.resolve();
    expect(input.getAttribute("aria-expanded")).toBe("false");
    input.dispatchEvent(
      new win.CompositionEvent("compositionstart", { bubbles: true }) as unknown as Event,
    );
    input.value = "draft";
    input.dispatchEvent(
      new win.InputEvent("input", { bubbles: true, isComposing: true }) as unknown as Event,
    );
    input.value = "First";
    input.dispatchEvent(
      new win.CompositionEvent("compositionend", {
        bubbles: true,
        data: "First",
      }) as unknown as Event,
    );
    await Promise.resolve();
    expect(input.getAttribute("aria-expanded")).toBe("false");
  } finally {
    await view.unmount();
  }
});

test("defaultPrevented input events do not open popup or clear highlight", async () => {
  const view = mount(
    <Combobox id="prevented" items={items} defaultValue="one">
      <ComboboxInput onInput={(event: Event) => event.preventDefault()} />
      <ComboboxContent>
        <ComboboxList />
      </ComboboxContent>
    </Combobox>,
  );
  try {
    const input = view.root.querySelector<HTMLInputElement>('[role="combobox"]')!;
    const win = input.ownerDocument.defaultView!;
    input.focus();
    input.value = "blocked";
    input.dispatchEvent(
      new win.InputEvent("input", { bubbles: true, cancelable: true }) as unknown as Event,
    );
    expect(input.value).toBe("First");
    expect(input.getAttribute("aria-expanded")).toBe("false");

    view.key(input, "ArrowDown");
    await Promise.resolve();
    await Promise.resolve();
    const activeId = input.getAttribute("aria-activedescendant");
    expect(activeId).toBeTruthy();
    input.value = "blocked";
    input.dispatchEvent(
      new win.InputEvent("input", { bubbles: true, cancelable: true }) as unknown as Event,
    );
    await Promise.resolve();
    expect(input.getAttribute("aria-activedescendant")).toBe(activeId);
  } finally {
    await view.unmount();
  }
});

test("modifier arrow, Home, End, and Enter keys preserve native editing shortcuts", async () => {
  const view = mount(
    <Combobox id="modifiers" items={items}>
      {parts}
    </Combobox>,
  );
  try {
    const input = view.root.querySelector<HTMLInputElement>('[role="combobox"]')!;
    input.focus();

    for (const extra of [
      { metaKey: true },
      { ctrlKey: true },
      { shiftKey: true },
      { altKey: true, shiftKey: true },
      { ctrlKey: true, shiftKey: true },
    ]) {
      expect(view.key(input, "ArrowDown", extra).defaultPrevented).toBe(false);
      expect(view.key(input, "ArrowUp", extra).defaultPrevented).toBe(false);
      expect(input.getAttribute("aria-expanded")).toBe("false");
    }

    // Alt+ArrowDown opens without highlight; ArrowDown opens and highlights first.
    expect(view.key(input, "ArrowDown", { altKey: true }).defaultPrevented).toBe(true);
    await Promise.resolve();
    expect(input.getAttribute("aria-expanded")).toBe("true");
    expect(input.hasAttribute("aria-activedescendant")).toBe(false);

    view.key(input, "ArrowDown");
    await Promise.resolve();
    const first = input.getAttribute("aria-activedescendant");
    expect(first).toBeTruthy();

    // Open: Shift+Arrow/Home/End and modified Enter do not hijack.
    expect(view.key(input, "ArrowDown", { shiftKey: true }).defaultPrevented).toBe(false);
    expect(view.key(input, "ArrowUp", { shiftKey: true }).defaultPrevented).toBe(false);
    expect(view.key(input, "Home", { shiftKey: true }).defaultPrevented).toBe(false);
    expect(view.key(input, "End", { shiftKey: true }).defaultPrevented).toBe(false);
    expect(view.key(input, "Enter", { metaKey: true }).defaultPrevented).toBe(false);
    expect(view.key(input, "Enter", { ctrlKey: true }).defaultPrevented).toBe(false);
    expect(view.key(input, "Enter", { shiftKey: true }).defaultPrevented).toBe(false);
    expect(input.getAttribute("aria-activedescendant")).toBe(first);
    expect(input.getAttribute("aria-expanded")).toBe("true");

    // Unmodified End moves to last eligible option.
    expect(view.key(input, "End").defaultPrevented).toBe(true);
    await Promise.resolve();
    expect(input.getAttribute("aria-activedescendant")).toBe("modifiers-option-one");

    // Escape closes; Home/End stay native when closed.
    view.key(input, "Escape");
    await Promise.resolve();
    expect(input.getAttribute("aria-expanded")).toBe("false");
    expect(view.key(input, "Home").defaultPrevented).toBe(false);
    expect(view.key(input, "End").defaultPrevented).toBe(false);
  } finally {
    await view.unmount();
  }
});

test("ArrowDown/ArrowUp with no popup content do not leave stale localOpen=true", async () => {
  const options = signal<readonly { value: string; label?: string }[]>([]);
  const controller = createComboboxController();
  const view = mount(
    <Combobox items={options} controller={controller}>
      {parts}
    </Combobox>,
  );
  try {
    const input = view.root.querySelector<HTMLInputElement>('[role="combobox"]')!;
    input.focus();
    expect(view.key(input, "ArrowDown").defaultPrevented).toBe(false);
    expect(view.key(input, "ArrowUp").defaultPrevented).toBe(false);
    expect(controller.isOpen()).toBe(false);

    // Later items arriving must not unexpectedly open the popup.
    options.value = items;
    await Promise.resolve();
    expect(input.getAttribute("aria-expanded")).toBe("false");
    expect(controller.isOpen()).toBe(false);

    // Once items exist, ArrowDown opens cleanly.
    expect(view.key(input, "ArrowDown").defaultPrevented).toBe(true);
    await Promise.resolve();
    expect(input.getAttribute("aria-expanded")).toBe("true");
  } finally {
    await view.unmount();
  }
});

test("ArrowDown with onOpenChange starting loading synchronously opens the popup", async () => {
  const loading = signal(false);
  const view = mount(
    <Combobox
      items={[]}
      loading={loading}
      onOpenChange={(next) => {
        if (next) loading.value = true;
      }}
    >
      <ComboboxInput />
      <ComboboxContent>
        <ComboboxList />
        <ComboboxEmpty />
      </ComboboxContent>
    </Combobox>,
  );
  try {
    const input = view.root.querySelector<HTMLInputElement>('[role="combobox"]')!;
    input.focus();
    expect(view.key(input, "ArrowDown").defaultPrevented).toBe(true);
    await Promise.resolve();
    expect(loading.value).toBe(true);
    expect(input.getAttribute("aria-expanded")).toBe("true");
  } finally {
    await view.unmount();
  }
});

test("re-selecting the already-selected value after editing draft clears invalid state and syncs native select", async () => {
  const controller = createComboboxController();
  const view = mount(
    <form>
      <Combobox
        id="reselect"
        name="choice"
        items={items}
        defaultValue="one"
        controller={controller}
      >
        {parts}
      </Combobox>
    </form>,
  );
  try {
    const input = view.root.querySelector<HTMLInputElement>('[role="combobox"]')!;
    const native = view.root.querySelector<HTMLSelectElement>("select")!;
    const win = input.ownerDocument.defaultView!;
    await Promise.resolve();
    input.focus();

    input.value = "Fir";
    input.dispatchEvent(new win.Event("input", { bubbles: true }));
    await Promise.resolve();
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(native.selectedIndex).toBe(0);
    expect(native.required).toBe(true);

    // Trigger native invalid event to set invalidated flag.
    native.dispatchEvent(new win.Event("invalid", { cancelable: true }));

    // Reopen and re-select the already-selected option "one".
    view.key(input, "ArrowDown");
    await Promise.resolve();
    const optionOne = view.root.querySelector<HTMLElement>("#reselect-option-one")!;
    optionOne.click();
    await Promise.resolve();

    expect(controller.getValue()).toBe("one");
    expect(input.value).toBe("First");
    expect(input.hasAttribute("aria-invalid")).toBe(false);
    expect(native.selectedIndex).toBe(2);
    expect(native.required).toBe(false);
    expect(input.getAttribute("aria-expanded")).toBe("false");
  } finally {
    await view.unmount();
  }
});

test("late-loaded items sync initial draft when untouched without overwriting a user-cleared draft", async () => {
  const options = signal<readonly { value: string; label?: string }[]>([]);
  const view = mount(
    <form>
      <Combobox name="choice" items={options} defaultValue="one">
        {parts}
      </Combobox>
    </form>,
  );
  try {
    const input = view.root.querySelector<HTMLInputElement>('[role="combobox"]')!;
    const native = view.root.querySelector<HTMLSelectElement>("select")!;
    await Promise.resolve();
    expect(input.value).toBe("");
    options.value = items;
    await Promise.resolve();
    await Promise.resolve();
    expect(input.value).toBe("First");
    expect(native.selectedIndex).toBe(2);
  } finally {
    await view.unmount();
  }

  // Empty-string key also syncs when items arrive late.
  const emptyOptions = signal<readonly { value: string; label?: string }[]>([]);
  const emptyView = mount(
    <form>
      <Combobox name="choice" items={emptyOptions} defaultValue="">
        {parts}
      </Combobox>
    </form>,
  );
  try {
    const input = emptyView.root.querySelector<HTMLInputElement>('[role="combobox"]')!;
    await Promise.resolve();
    expect(input.value).toBe("");
    emptyOptions.value = items;
    await Promise.resolve();
    expect(input.value).toBe("Empty key");
  } finally {
    await emptyView.unmount();
  }

  // User-cleared draft is NOT overwritten by late items.
  const lateOptions = signal<readonly { value: string; label?: string }[]>([]);
  const dirtyView = mount(
    <form>
      <Combobox name="choice" items={lateOptions} defaultValue="one">
        {parts}
      </Combobox>
    </form>,
  );
  try {
    const input = dirtyView.root.querySelector<HTMLInputElement>('[role="combobox"]')!;
    const win = input.ownerDocument.defaultView!;
    input.value = "temp";
    input.dispatchEvent(new win.Event("input", { bubbles: true }));
    input.value = "";
    input.dispatchEvent(new win.Event("input", { bubbles: true }));
    lateOptions.value = items;
    await Promise.resolve();
    expect(input.value).toBe("");
  } finally {
    await dirtyView.unmount();
  }
});

test("pressing the trigger while open closes once without a dismiss attempt", async () => {
  const changes: boolean[] = [];
  const attempts: string[] = [];
  const view = mount(
    <Combobox
      id="trigger-close"
      items={items}
      onOpenChange={(next) => changes.push(next)}
      onDismissAttempt={(attempt) => attempts.push(attempt.reason)}
    >
      <ComboboxInput />
      <ComboboxTrigger />
      <ComboboxContent>
        <ComboboxList />
      </ComboboxContent>
    </Combobox>,
  );
  try {
    const input = view.root.querySelector<HTMLInputElement>('[role="combobox"]')!;
    const trigger = view.root.querySelector<HTMLButtonElement>("button")!;
    const win = input.ownerDocument.defaultView!;
    const press = () => {
      trigger.dispatchEvent(
        new win.PointerEvent("pointerdown", { bubbles: true }) as unknown as Event,
      );
      trigger.click();
    };
    press();
    await Promise.resolve();
    expect(input.getAttribute("aria-expanded")).toBe("true");
    expect(changes).toEqual([true]);
    press();
    await Promise.resolve();
    expect(input.getAttribute("aria-expanded")).toBe("false");
    expect(changes).toEqual([true, false]);
    expect(attempts).toEqual([]);
  } finally {
    await view.unmount();
  }
});

test("reopen after Escape preserves @keyboardFrom Autocomplete contract and draft", async () => {
  const controller = createComboboxController();
  const view = mount(
    <Combobox id="reopen" items={items} defaultValue="one" controller={controller}>
      <ComboboxInput />
      <ComboboxTrigger />
      <ComboboxContent>
        <ComboboxList />
      </ComboboxContent>
    </Combobox>,
  );
  try {
    const input = view.root.querySelector<HTMLInputElement>('[role="combobox"]')!;
    const trigger = view.root.querySelector<HTMLButtonElement>("button")!;
    const win = input.ownerDocument.defaultView!;
    input.focus();
    input.value = "Fi";
    input.dispatchEvent(new win.Event("input", { bubbles: true }));
    await Promise.resolve();
    expect(input.getAttribute("aria-expanded")).toBe("true");
    view.key(input, "Escape");
    await Promise.resolve();
    expect(input.getAttribute("aria-expanded")).toBe("false");
    expect(input.value).toBe("Fi");
    expect(controller.getValue()).toBe("one");

    // Reopen via ArrowDown -> highlights first eligible option.
    view.key(input, "ArrowDown");
    await Promise.resolve();
    await Promise.resolve();
    expect(input.getAttribute("aria-expanded")).toBe("true");
    expect(input.getAttribute("aria-activedescendant")).toBe(
      `reopen-option-${encodeURIComponent("")}`,
    );

    // Close and reopen via ArrowUp -> highlights last eligible option.
    view.key(input, "Escape");
    await Promise.resolve();
    view.key(input, "ArrowUp");
    await Promise.resolve();
    await Promise.resolve();
    expect(input.getAttribute("aria-activedescendant")).toBe("reopen-option-one");

    // Close and reopen via trigger -> no highlight.
    view.key(input, "Escape");
    await Promise.resolve();
    trigger.click();
    await Promise.resolve();
    expect(input.getAttribute("aria-expanded")).toBe("true");
    expect(input.hasAttribute("aria-activedescendant")).toBe(false);

    // Close and reopen via typing -> no highlight.
    view.key(input, "Escape");
    await Promise.resolve();
    input.value = "Fir";
    input.dispatchEvent(new win.Event("input", { bubbles: true }));
    await Promise.resolve();
    expect(input.getAttribute("aria-expanded")).toBe("true");
    expect(input.hasAttribute("aria-activedescendant")).toBe(false);
  } finally {
    await view.unmount();
  }
});

test("IME keyCode 229 Escape, Enter, and ArrowDown do not close, commit, or navigate", async () => {
  const controller = createComboboxController();
  const view = mount(
    <Combobox id="ime-229" items={items} controller={controller}>
      {parts}
    </Combobox>,
  );
  try {
    const input = view.root.querySelector<HTMLInputElement>('[role="combobox"]')!;
    input.focus();

    expect(view.key(input, "ArrowDown", { keyCode: 229 }).defaultPrevented).toBe(false);
    expect(input.getAttribute("aria-expanded")).toBe("false");

    view.key(input, "ArrowDown");
    await Promise.resolve();
    await Promise.resolve();
    expect(input.getAttribute("aria-expanded")).toBe("true");
    const active = input.getAttribute("aria-activedescendant");
    expect(active).toBeTruthy();

    expect(view.key(input, "Escape", { keyCode: 229 }).defaultPrevented).toBe(false);
    expect(input.getAttribute("aria-expanded")).toBe("true");
    expect(view.key(input, "Enter", { keyCode: 229 }).defaultPrevented).toBe(false);
    expect(controller.getValue()).toBe(null);
    expect(input.getAttribute("aria-expanded")).toBe("true");
    expect(view.key(input, "ArrowDown", { keyCode: 229 }).defaultPrevented).toBe(false);
    expect(input.getAttribute("aria-activedescendant")).toBe(active);
  } finally {
    await view.unmount();
  }
});

test("pointer selection during active IME composition clears stale composition and ignores trailing commit", async () => {
  const controller = createComboboxController();
  const view = mount(
    <form>
      <Combobox id="ime-click" name="choice" items={items} controller={controller}>
        {parts}
      </Combobox>
    </form>,
  );
  try {
    const input = view.root.querySelector<HTMLInputElement>('[role="combobox"]')!;
    const native = view.root.querySelector<HTMLSelectElement>("select")!;
    const win = input.ownerDocument.defaultView!;
    input.focus();
    view.key(input, "ArrowDown");
    await Promise.resolve();

    input.dispatchEvent(
      new win.CompositionEvent("compositionstart", { bubbles: true }) as unknown as Event,
    );
    input.value = "ni";
    input.dispatchEvent(
      new win.InputEvent("input", { bubbles: true, isComposing: true }) as unknown as Event,
    );
    expect(native.selectedIndex).toBe(0);

    const optionOne = view.root.querySelector<HTMLElement>("#ime-click-option-one")!;
    optionOne.dispatchEvent(
      new win.MouseEvent("mousedown", { bubbles: true, cancelable: true }) as unknown as Event,
    );
    optionOne.click();
    await Promise.resolve();

    expect(controller.getValue()).toBe("one");
    expect(input.value).toBe("First");
    expect(input.hasAttribute("aria-invalid")).toBe(false);
    expect(native.selectedIndex).toBe(2);
    expect(input.getAttribute("aria-expanded")).toBe("false");

    // Trailing compositionend and final input must not overwrite or reopen.
    input.value = "ni";
    input.dispatchEvent(
      new win.CompositionEvent("compositionend", { bubbles: true, data: "ni" }) as unknown as Event,
    );
    input.dispatchEvent(
      new win.InputEvent("input", {
        bubbles: true,
        inputType: "insertFromComposition",
      }) as unknown as Event,
    );
    expect(input.value).toBe("First");
    expect(input.getAttribute("aria-expanded")).toBe("false");

    // Subsequent normal edit works cleanly.
    input.value = "First!";
    input.dispatchEvent(
      new win.InputEvent("input", { bubbles: true, inputType: "insertText" }) as unknown as Event,
    );
    await Promise.resolve();
    expect(input.value).toBe("First!");
    expect(input.getAttribute("aria-expanded")).toBe("true");
  } finally {
    await view.unmount();
  }
});

test("uncontrolled localOpen resets when disabled or readOnly toggles to true", async () => {
  const disabled = signal(false);
  const readOnly = signal(false);
  const controller = createComboboxController();
  const view = mount(
    <Combobox items={items} disabled={disabled} readOnly={readOnly} controller={controller}>
      {parts}
    </Combobox>,
  );
  try {
    const input = view.root.querySelector<HTMLInputElement>('[role="combobox"]')!;
    input.focus();
    view.key(input, "ArrowDown");
    await Promise.resolve();
    expect(input.getAttribute("aria-expanded")).toBe("true");

    disabled.value = true;
    await Promise.resolve();
    expect(input.getAttribute("aria-expanded")).toBe("false");
    disabled.value = false;
    await Promise.resolve();
    expect(input.getAttribute("aria-expanded")).toBe("false");

    view.key(input, "ArrowDown");
    await Promise.resolve();
    expect(input.getAttribute("aria-expanded")).toBe("true");
    readOnly.value = true;
    await Promise.resolve();
    expect(input.getAttribute("aria-expanded")).toBe("false");
    readOnly.value = false;
    await Promise.resolve();
    expect(input.getAttribute("aria-expanded")).toBe("false");
  } finally {
    await view.unmount();
  }
});

test("ComboboxTrigger preserves caller onMouseDown and respects defaultPrevented", async () => {
  let called = 0;
  let prevented = false;
  const view = mount(
    <Combobox items={items}>
      <ComboboxInput />
      <ComboboxTrigger
        onMouseDown={(event: MouseEvent) => {
          called++;
          if (prevented) event.preventDefault();
        }}
      />
      <ComboboxContent>
        <ComboboxList />
      </ComboboxContent>
    </Combobox>,
  );
  try {
    const trigger = view.root.querySelector<HTMLButtonElement>("button")!;
    const win = trigger.ownerDocument.defaultView!;
    const first = new win.MouseEvent("mousedown", { bubbles: true, cancelable: true });
    trigger.dispatchEvent(first as unknown as Event);
    expect(called).toBe(1);
    expect(first.defaultPrevented).toBe(true);

    prevented = true;
    const second = new win.MouseEvent("mousedown", { bubbles: true, cancelable: true });
    trigger.dispatchEvent(second as unknown as Event);
    expect(called).toBe(2);
    expect(second.defaultPrevented).toBe(true);
  } finally {
    await view.unmount();
  }
});

test("Tab dismisses once even when focusin follows immediately, and Ctrl/Meta/Alt+Tab are ignored", async () => {
  const attempts: string[] = [];
  const view = mount(
    <div>
      <Combobox
        items={items}
        dismissible={false}
        onDismissAttempt={(attempt) => attempts.push(attempt.reason)}
      >
        {parts}
      </Combobox>
      <button type="button">Next</button>
    </div>,
  );
  try {
    const input = view.root.querySelector<HTMLInputElement>('[role="combobox"]')!;
    const next = view.root.querySelector<HTMLButtonElement>("button")!;
    input.focus();
    view.key(input, "ArrowDown");
    await Promise.resolve();
    expect(input.getAttribute("aria-expanded")).toBe("true");

    view.key(input, "Tab", { ctrlKey: true });
    view.key(input, "Tab", { metaKey: true });
    view.key(input, "Tab", { altKey: true });
    expect(attempts).toEqual([]);

    view.key(input, "Tab");
    next.focus();
    expect(attempts).toEqual(["focus-out"]);

    await Promise.resolve();
    // Subsequent focusin after microtask is no longer deduplicated.
    input.focus();
    next.focus();
    expect(attempts).toEqual(["focus-out", "focus-out"]);
  } finally {
    await view.unmount();
  }
});

test("selected item state stays separate from keyboard highlight across navigation, selection, and Escape", async () => {
  const controller = createComboboxController();
  const view = mount(
    <Combobox id="sel-channel" items={items} defaultValue="one" controller={controller}>
      {parts}
    </Combobox>,
  );
  try {
    const input = view.root.querySelector<HTMLInputElement>('[role="combobox"]')!;
    const emptyOption = view.root.querySelector<HTMLElement>("#sel-channel-option-")!;
    const oneOption = view.root.querySelector<HTMLElement>("#sel-channel-option-one")!;

    expect(oneOption.hasAttribute("data-selected")).toBe(true);
    expect(oneOption.getAttribute("aria-selected")).toBe("true");
    expect(emptyOption.hasAttribute("data-selected")).toBe(false);
    expect(emptyOption.getAttribute("aria-selected")).toBe("false");

    // ArrowDown opens and highlights the first item without flipping committed selection.
    input.focus();
    view.key(input, "ArrowDown");
    await Promise.resolve();
    await Promise.resolve();
    expect(emptyOption.hasAttribute("data-highlighted")).toBe(true);
    expect(emptyOption.hasAttribute("data-selected")).toBe(false);
    expect(emptyOption.getAttribute("aria-selected")).toBe("false");
    expect(oneOption.hasAttribute("data-highlighted")).toBe(false);
    expect(oneOption.hasAttribute("data-selected")).toBe(true);
    expect(oneOption.getAttribute("aria-selected")).toBe("true");

    // Escape clears highlight while preserving committed selection.
    view.key(input, "Escape");
    await Promise.resolve();
    expect(emptyOption.hasAttribute("data-highlighted")).toBe(false);
    expect(oneOption.hasAttribute("data-selected")).toBe(true);
    expect(oneOption.getAttribute("aria-selected")).toBe("true");

    // Reopen, highlight the first item, and press Enter to move selection.
    view.key(input, "ArrowDown");
    await Promise.resolve();
    await Promise.resolve();
    expect(emptyOption.hasAttribute("data-highlighted")).toBe(true);
    view.key(input, "Enter");
    await Promise.resolve();
    expect(controller.getValue()).toBe("");
    expect(emptyOption.hasAttribute("data-selected")).toBe(true);
    expect(emptyOption.getAttribute("aria-selected")).toBe("true");
    expect(oneOption.hasAttribute("data-selected")).toBe(false);
    expect(oneOption.getAttribute("aria-selected")).toBe("false");
  } finally {
    await view.unmount();
  }
});

const environments = [
  { value: "dev", label: "Development" },
  { value: "prod", label: "Production" },
  { value: "locked", label: "Archived", disabled: true },
];

test("a diverging draft withdraws the confirmed marker until a value is confirmed again", async () => {
  const controller = createComboboxController();
  const view = mount(
    <Combobox id="draft" items={environments} defaultValue="prod" controller={controller}>
      <ComboboxInput />
      <ComboboxContent>
        <ComboboxList />
      </ComboboxContent>
    </Combobox>,
  );
  try {
    const input = view.root.querySelector<HTMLInputElement>('[role="combobox"]')!;
    const option = (key: string) => view.root.querySelector<HTMLElement>(`#draft-option-${key}`)!;
    const win = input.ownerDocument.defaultView!;
    await Promise.resolve();
    expect(option("prod").hasAttribute("data-selected")).toBe(true);

    // Editing the draft diverges from the committed label: the marker leaves prod.
    input.focus();
    input.value = "Pro";
    input.dispatchEvent(new win.Event("input", { bubbles: true }));
    await Promise.resolve();
    expect(option("prod").hasAttribute("data-selected")).toBe(false);
    expect(input.getAttribute("aria-invalid")).toBe("true");

    // A cleared draft is also a divergence, not a hidden confirmation.
    input.value = "";
    input.dispatchEvent(new win.Event("input", { bubbles: true }));
    await Promise.resolve();
    expect(option("prod").hasAttribute("data-selected")).toBe(false);

    // Confirming from the open list restores the marker on the accepted value.
    view.key(input, "ArrowDown");
    await Promise.resolve();
    await Promise.resolve();
    view.key(input, "Enter");
    await Promise.resolve();
    expect(controller.getValue()).toBe("dev");
    expect(input.value).toBe("Development");
    expect(option("dev").hasAttribute("data-selected")).toBe(true);
    expect(option("prod").hasAttribute("data-selected")).toBe(false);
    expect(input.hasAttribute("aria-invalid")).toBe(false);
  } finally {
    await view.unmount();
  }
});
