import { expect, test } from "bun:test";
import { Window } from "happy-dom";
import { checkPattern, checkSsrPurity } from "../pattern-kit";
import { createRuntime, h } from "meowjsx";
import { batch, signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import {
  Autocomplete,
  AutocompleteInput,
  AutocompleteTrigger,
  AutocompleteContent,
  AutocompleteList,
  AutocompleteEmpty,
  AutocompleteStatus,
  createAutocompleteController,
  Field,
  FieldControl,
  FieldDescription,
  FieldLabel,
} from "../../../src";
import { createMeowtail } from "../../../src/registry";

function html(view: unknown) {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  return createWebRenderer(runtime).renderToHtml(view as never);
}

test("the input is a closed list combobox that keeps native form participation", () => {
  const output = html(
    <Autocomplete
      id="path"
      name="path"
      required
      defaultValue="src/"
      items={[{ value: "src/index.ts" }]}
    >
      <AutocompleteInput />
      <AutocompleteContent>
        <AutocompleteList />
        <AutocompleteStatus />
      </AutocompleteContent>
    </Autocomplete>,
  );
  expect(output).toContain('id="path"');
  expect(output).toContain('role="combobox"');
  expect(output).toContain('aria-autocomplete="list"');
  expect(output).toContain('aria-expanded="false"');
  expect(output).toContain('aria-controls="path-list"');
  expect(output).toContain('name="path"');
  expect(output).toContain("required");
  expect(output).toContain('value="src/"');
  expect(output).not.toContain("aria-activedescendant");
  // Loading and empty text sit beside the listbox, never inside it.
  expect(output).toMatch(/<div id="path-list" role="listbox"[^>]*>.*<\/div><p role="status"/);
});

test("Field labels and describes the text input itself", () => {
  const output = html(
    <Field>
      <FieldLabel>Path</FieldLabel>
      <FieldDescription>Any path is valid</FieldDescription>
      <FieldControl>
        <Autocomplete items={[]}>
          <AutocompleteInput />
          <AutocompleteContent>
            <AutocompleteList />
            <AutocompleteStatus />
          </AutocompleteContent>
        </Autocomplete>
      </FieldControl>
    </Field>,
  );
  const id = /<label for="([^"]+)"/.exec(output)![1]!;
  const input = /<input [^>]*>/.exec(output)![0];
  expect(input).toContain(`id="${id}"`);
  const descriptionId = output.match(/id="([^"]+)" data-slot="field-description"/)?.[1];
  expect(descriptionId).toBeDefined();
  expect(input).toContain(`aria-describedby="${descriptionId}"`);
  expect(input).not.toContain("[object Object]");
});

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

test("renders without browser globals or nondeterminism", () => {
  expect(
    checkSsrPurity(() =>
      html(
        <Autocomplete id="paths" items={[{ value: "one" }]}>
          <AutocompleteInput />
          <AutocompleteContent>
            <AutocompleteList />
            <AutocompleteStatus />
          </AutocompleteContent>
        </Autocomplete>,
      ),
    ),
  ).toContain('role="combobox"');
});

for (const shadow of [false, true]) {
  test(`checks combobox navigation and references in ${shadow ? "shadow root" : "document"}`, async () => {
    const suggestions = signal([{ value: "one" }, { value: "two" }, { value: "three" }]);
    const accepted: string[] = [];
    const view = mount(
      <Autocomplete
        id="paths"
        items={suggestions}
        onValueChange={(value, details) => {
          if (details.reason === "item-press") accepted.push(value);
        }}
      >
        <AutocompleteInput />
        <AutocompleteContent>
          <AutocompleteList />
          <AutocompleteStatus />
        </AutocompleteContent>
      </Autocomplete>,
      shadow,
    );
    try {
      const input = view.root.querySelector<HTMLInputElement>('input[role="combobox"]')!;
      input.focus();
      expect(view.key(input, "Enter").defaultPrevented).toBe(false);
      view.key(input, "ArrowDown", { altKey: true });
      await Promise.resolve();
      expect(input.getAttribute("aria-expanded")).toBe("true");
      expect(input.hasAttribute("aria-activedescendant")).toBe(false);
      view.key(input, "ArrowDown");
      await Promise.resolve();
      expect(input.getAttribute("aria-activedescendant")).toBe("paths-option-one");
      await checkPattern(view.root, "combobox");
      expect(view.active() === input).toBe(true);
      suggestions.value = [{ value: "one" }, { value: "two" }];
      await Promise.resolve();
      expect(input.hasAttribute("aria-activedescendant")).toBe(false);
      suggestions.value = [{ value: "one" }, { value: "two" }, { value: "three" }];
      await Promise.resolve();
      expect(input.hasAttribute("aria-activedescendant")).toBe(false);
      view.key(input, "ArrowDown");
      view.key(input, "Enter");
      await Promise.resolve();
      expect(accepted).toEqual(["one"]);
      expect(input.getAttribute("aria-expanded")).toBe("false");
    } finally {
      await view.unmount();
    }
  });
}

test("opening arrows highlight, typing clears, and unhighlighted Home and Enter remain native", async () => {
  const view = mount(
    <Autocomplete id="keyboard" items={[{ value: "one" }, { value: "two" }]}>
      <AutocompleteInput />
      <AutocompleteContent>
        <AutocompleteList />
        <AutocompleteStatus />
      </AutocompleteContent>
    </Autocomplete>,
  );
  try {
    const input = view.root.querySelector<HTMLInputElement>('input[role="combobox"]')!;
    input.focus();
    expect(view.key(input, "Home").defaultPrevented).toBe(false);
    view.key(input, "ArrowUp");
    await Promise.resolve();
    await Promise.resolve();
    expect(input.getAttribute("aria-activedescendant")).toBe("keyboard-option-two");
    input.value = "draft";
    input.dispatchEvent(new input.ownerDocument.defaultView!.Event("input", { bubbles: true }));
    await Promise.resolve();
    expect(input.hasAttribute("aria-activedescendant")).toBe(false);
    expect(view.key(input, "Home").defaultPrevented).toBe(false);
    expect(view.key(input, "Enter").defaultPrevented).toBe(false);
    view.key(input, "ArrowDown");
    await Promise.resolve();
    expect(input.getAttribute("aria-activedescendant")).toBe("keyboard-option-one");
    view.key(input, "Escape");
    await Promise.resolve();
    expect(input.hasAttribute("aria-activedescendant")).toBe(false);
  } finally {
    await view.unmount();
  }
});

test("composition keeps its draft until the IME commits and reports one change", async () => {
  const changes: string[] = [];
  const view = mount(
    <Autocomplete items={[]} onValueChange={(next) => changes.push(next)}>
      <AutocompleteInput />
      <AutocompleteContent>
        <AutocompleteList />
      </AutocompleteContent>
    </Autocomplete>,
  );
  try {
    const input = view.root.querySelector<HTMLInputElement>('input[role="combobox"]')!;
    const win = input.ownerDocument.defaultView!;
    input.dispatchEvent(
      new win.CompositionEvent("compositionstart", { bubbles: true }) as unknown as Event,
    );
    input.value = "draft";
    input.dispatchEvent(
      new win.InputEvent("input", { bubbles: true, isComposing: true }) as unknown as Event,
    );
    expect(input.value).toBe("draft");
    expect(changes).toEqual([]);
    const composingEnter = view.key(input, "Enter", { isComposing: true });
    expect(composingEnter.defaultPrevented).toBe(false);
    input.dispatchEvent(
      new win.CompositionEvent("compositionend", { bubbles: true }) as unknown as Event,
    );
    input.dispatchEvent(new win.InputEvent("input", { bubbles: true }) as unknown as Event);
    expect(changes).toEqual(["draft"]);
    expect(input.value).toBe("draft");
  } finally {
    await view.unmount();
  }
});

test("cancelled changes restore the controlled value and leave disabled items ineligible", async () => {
  const selected = signal("initial");
  const options = signal([{ value: "enabled" }, { value: "blocked", disabled: true }]);
  const view = mount(
    <Autocomplete
      id="disabled"
      value={selected}
      items={options}
      onValueChange={(_next, details) => details.cancel()}
    >
      <AutocompleteInput />
      <AutocompleteContent>
        <AutocompleteList />
      </AutocompleteContent>
    </Autocomplete>,
  );
  try {
    const input = view.root.querySelector<HTMLInputElement>('input[role="combobox"]')!;
    input.value = "rejected";
    input.dispatchEvent(new input.ownerDocument.defaultView!.Event("input", { bubbles: true }));
    await Promise.resolve();
    expect(input.value).toBe("initial");
    expect(input.getAttribute("aria-expanded")).toBe("false");
    view.key(input, "ArrowDown");
    await Promise.resolve();
    await Promise.resolve();
    view.key(input, "ArrowDown");
    await Promise.resolve();
    expect(input.getAttribute("aria-activedescendant")).toBe("disabled-option-enabled");
  } finally {
    await view.unmount();
  }
});

test("a later FieldLabel resolves the deferred input id in static output", () => {
  const output = html(
    <Field>
      <FieldControl>
        <Autocomplete items={[]}>
          <AutocompleteInput />
          <AutocompleteContent>
            <AutocompleteList />
          </AutocompleteContent>
        </Autocomplete>
      </FieldControl>
      <FieldLabel>Path</FieldLabel>
    </Field>,
  );
  const id = /<label for="([^"]+)"/.exec(output)![1]!;
  expect(output).toContain(`id="${id}"`);
  expect(output.match(new RegExp(`id="${id}"`, "g")) ?? []).toHaveLength(1);
});

test("native form reset restores uncontrolled text and preserves controlled ownership", async () => {
  for (const controlled of [false, true]) {
    const value = signal("owner");
    const name = signal("path");
    const view = mount(
      <form>
        <Autocomplete
          name={name}
          items={[]}
          defaultValue="initial"
          value={controlled ? value : undefined}
          onValueChange={() => {}}
        >
          <AutocompleteInput />
          <AutocompleteContent>
            <AutocompleteList />
          </AutocompleteContent>
        </Autocomplete>
      </form>,
    );
    try {
      const input = view.root.querySelector<HTMLInputElement>("input")!;
      await Promise.resolve();
      if (!controlled) {
        input.value = "edited";
        input.dispatchEvent(new input.ownerDocument.defaultView!.Event("input", { bubbles: true }));
      } else value.value = "updated";
      await Promise.resolve();
      input.form!.reset();
      await new Promise((resolve) => setTimeout(resolve, 5));
      expect(input.value).toBe(controlled ? "updated" : "initial");
      expect(new input.ownerDocument.defaultView!.FormData(input.form!).get("path")).toBe(
        input.value,
      );
      name.value = "renamed";
      await Promise.resolve();
      expect([...new input.ownerDocument.defaultView!.FormData(input.form!).entries()]).toEqual([
        ["renamed", input.value],
      ]);
    } finally {
      await view.unmount();
    }
  }
});

test("Autocomplete follows a replacement form and retains a newer controller write", async () => {
  const controller = createAutocompleteController();
  const view = mount(
    <div>
      <form id="paths" />
      <Autocomplete
        form="paths"
        name="path"
        defaultValue="initial"
        items={[]}
        controller={controller}
      >
        <AutocompleteInput />
      </Autocomplete>
    </div>,
  );
  try {
    await Promise.resolve();
    const input = view.root.querySelector("input")!;
    const original = view.root.querySelector("form")!;
    const replacement = original.cloneNode(false) as HTMLFormElement;
    original.replaceWith(replacement);
    expect(input.form === replacement).toBe(true);
    expect(controller.setValue("edited")).toBe(true);
    replacement.reset();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(controller.getValue()).toBe("initial");
    expect(input.value).toBe("initial");

    replacement.reset();
    expect(controller.setValue("newer")).toBe(true);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(input.value).toBe("newer");
    expect(new input.ownerDocument.defaultView!.FormData(replacement).get("path")).toBe("newer");
  } finally {
    await view.unmount();
  }
});

test("controller changes share cancellation and refuse disabled writes", async () => {
  const controller = createAutocompleteController();
  const disabled = signal(false);
  const events: string[] = [];
  const view = mount(
    <Autocomplete
      items={[{ value: "one" }]}
      controller={controller}
      disabled={disabled}
      onValueChange={(next, details) => {
        events.push(`${next}:${details.reason}`);
        details.cancel();
      }}
    >
      <AutocompleteInput />
      <AutocompleteContent>
        <AutocompleteList />
      </AutocompleteContent>
    </Autocomplete>,
  );
  try {
    expect(controller.setValue("one")).toBe(false);
    expect(events).toEqual(["one:imperative"]);
    expect(controller.setOpen(true)).toBe(true);
    disabled.value = true;
    expect(controller.setValue("two")).toBe(false);
    expect(controller.setOpen(true)).toBe(false);
  } finally {
    await view.unmount();
  }
});

test("controlled close keeps the reason and source when the owner updates synchronously", async () => {
  const controller = createAutocompleteController();
  const open = signal(false);
  const view = mount(
    <Autocomplete
      items={[{ value: "one" }]}
      controller={controller}
      open={open}
      onOpenChange={(next) =>
        batch(() => {
          open.value = next;
        })
      }
    >
      <AutocompleteInput />
      <AutocompleteContent>
        <AutocompleteList />
      </AutocompleteContent>
    </Autocomplete>,
  );
  try {
    const input = view.root.querySelector("input")!;
    const result = controller.open();
    expect(controller.isOpen()).toBe(true);
    view.key(input, "Escape");
    expect(await result).toEqual({ reason: "escape-key", source: "keyboard", value: "" });
  } finally {
    await view.unmount();
  }
});

test("a deferred controlled close settles even if suggestions are no longer visible", async () => {
  const controller = createAutocompleteController();
  const open = signal(false);
  const items = signal<readonly { value: string }[]>([{ value: "one" }]);
  const view = mount(
    <Autocomplete
      items={items}
      controller={controller}
      open={open}
      onOpenChange={(next) => {
        if (next) open.value = true;
      }}
    >
      <AutocompleteInput />
      <AutocompleteContent>
        <AutocompleteList />
      </AutocompleteContent>
    </Autocomplete>,
  );
  try {
    const results: unknown[] = [];
    void controller.open().then((result) => results.push(result));
    const input = view.root.querySelector("input")!;
    view.key(input, "ArrowDown");
    await Promise.resolve();
    const active = input.getAttribute("aria-activedescendant");
    expect(active).toBeTruthy();
    view.key(input, "Escape");
    await Promise.resolve();
    expect(input.getAttribute("aria-activedescendant")).toBe(active);
    items.value = [];
    expect(controller.isOpen()).toBe(false);
    await Promise.resolve();
    expect(results).toEqual([]);
    open.value = false;
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(results).toEqual([{ reason: "escape-key", source: "keyboard", value: "" }]);
  } finally {
    await view.unmount();
  }
});

test("a hidden popup waits for a close proposal, and abort and unmount each settle once", async () => {
  const controller = createAutocompleteController();
  const open = signal(false);
  let acceptClose = false;
  const view = mount(
    <Autocomplete
      items={[]}
      controller={controller}
      open={open}
      onOpenChange={(next) => {
        if (next || acceptClose) open.value = next;
      }}
    >
      <AutocompleteInput />
      <AutocompleteContent>
        <AutocompleteList />
      </AutocompleteContent>
    </Autocomplete>,
  );
  let removed = false;
  try {
    const results: unknown[] = [];
    void controller.open().then((result) => results.push(result));
    expect(controller.close()).toBe(true);
    await Promise.resolve();
    expect(results).toEqual([]);
    open.value = false;
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(results).toEqual([{ reason: "imperative", source: "programmatic", value: "" }]);

    acceptClose = true;
    const request = new AbortController();
    const aborted = controller.open({ signal: request.signal });
    request.abort();
    expect(open.value).toBe(false);
    expect(await aborted).toEqual({ reason: "abort", source: "programmatic", value: "" });

    const unmounted = controller.open({ signal: request.signal });
    expect(await unmounted).toEqual({ reason: "abort", source: "programmatic", value: "" });
    const pending = controller.open();
    await view.unmount();
    removed = true;
    expect(await pending).toEqual({ reason: "unmount", source: "programmatic", value: "" });
  } finally {
    if (!removed) await view.unmount();
  }
});

test("an owner's synchronous close is programmatic when the keyboard proposal was canceled", async () => {
  const controller = createAutocompleteController();
  const open = signal(false);
  const view = mount(
    <Autocomplete
      items={[{ value: "one" }]}
      controller={controller}
      open={open}
      onOpenChange={(next, details) => {
        batch(() => {
          open.value = next;
        });
        if (!next) details.cancel();
      }}
    >
      <AutocompleteInput />
      <AutocompleteContent>
        <AutocompleteList />
      </AutocompleteContent>
    </Autocomplete>,
  );
  try {
    const result = controller.open();
    view.key(view.root.querySelector("input")!, "Escape");
    expect(await result).toEqual({ reason: "imperative", source: "programmatic", value: "" });
  } finally {
    await view.unmount();
  }
});

test("controller proposals and the native free-text value use the same single-line text", async () => {
  const controller = createAutocompleteController();
  const proposals: string[] = [];
  const view = mount(
    <Autocomplete
      items={[]}
      controller={controller}
      defaultValue={"initial\nline"}
      onValueChange={(next) => {
        proposals.push(next);
      }}
    >
      <AutocompleteInput />
      <AutocompleteContent>
        <AutocompleteList />
      </AutocompleteContent>
    </Autocomplete>,
  );
  try {
    const input = view.root.querySelector("input")!;
    expect(controller.getValue()).toBe(input.value);
    expect(controller.setValue("free\r\ntext")).toBe(true);
    expect(proposals).toEqual(["freetext"]);
    await Promise.resolve();
    expect(controller.getValue()).toBe(input.value);
  } finally {
    await view.unmount();
  }
});

test("a controlled update during composition does not overwrite the in-progress text", async () => {
  const value = signal("start");
  const view = mount(
    <Autocomplete
      items={[]}
      value={value}
      onValueChange={(next) => {
        value.value = next;
      }}
    >
      <AutocompleteInput />
      <AutocompleteContent>
        <AutocompleteList />
      </AutocompleteContent>
    </Autocomplete>,
  );
  try {
    const input = view.root.querySelector<HTMLInputElement>('input[role="combobox"]')!;
    const win = input.ownerDocument.defaultView!;
    input.dispatchEvent(
      new win.CompositionEvent("compositionstart", { bubbles: true }) as unknown as Event,
    );
    input.value = "draft";
    input.dispatchEvent(
      new win.InputEvent("input", { bubbles: true, isComposing: true }) as unknown as Event,
    );
    value.value = "external";
    await Promise.resolve();
    expect(input.value).toBe("draft");
    input.dispatchEvent(
      new win.CompositionEvent("compositionend", { bubbles: true }) as unknown as Event,
    );
    await Promise.resolve();
    expect(value.value).toBe("draft");
    expect(input.value).toBe("draft");
  } finally {
    await view.unmount();
  }
});

test("a cancelled edit restores the text selection", async () => {
  const view = mount(
    <Autocomplete
      items={[]}
      defaultValue="hello"
      onValueChange={(_next, details) => details.cancel()}
    >
      <AutocompleteInput />
      <AutocompleteContent>
        <AutocompleteList />
      </AutocompleteContent>
    </Autocomplete>,
  );
  try {
    const input = view.root.querySelector<HTMLInputElement>('input[role="combobox"]')!;
    const win = input.ownerDocument.defaultView!;
    input.focus();
    input.setSelectionRange(2, 2);
    input.dispatchEvent(new win.InputEvent("beforeinput", { bubbles: true }) as unknown as Event);
    input.value = "heXllo";
    input.dispatchEvent(new win.InputEvent("input", { bubbles: true }) as unknown as Event);
    expect(input.value).toBe("hello");
    expect(input.selectionStart).toBe(2);
  } finally {
    await view.unmount();
  }
});

test("rejected, prevented, and unchanged compositionend edits do not clear highlight or open popup", async () => {
  const view = mount(
    <Autocomplete
      id="edit-guard"
      items={[{ value: "alpha" }, { value: "beta" }]}
      defaultValue="alpha"
      onValueChange={(_next, details) => details.cancel()}
    >
      <AutocompleteInput />
      <AutocompleteContent>
        <AutocompleteList />
      </AutocompleteContent>
    </Autocomplete>,
  );
  try {
    const input = view.root.querySelector<HTMLInputElement>('input[role="combobox"]')!;
    const win = input.ownerDocument.defaultView!;
    input.focus();

    input.value = "alpha!";
    input.dispatchEvent(new win.InputEvent("input", { bubbles: true }) as unknown as Event);
    expect(input.value).toBe("alpha");
    expect(input.getAttribute("aria-expanded")).toBe("false");

    view.key(input, "ArrowDown");
    await Promise.resolve();
    await Promise.resolve();
    expect(input.getAttribute("aria-activedescendant")).toBe("edit-guard-option-alpha");

    input.value = "alpha!";
    input.dispatchEvent(new win.InputEvent("input", { bubbles: true }) as unknown as Event);
    await Promise.resolve();
    expect(input.getAttribute("aria-activedescendant")).toBe("edit-guard-option-alpha");

    input.dispatchEvent(
      new win.CompositionEvent("compositionstart", { bubbles: true }) as unknown as Event,
    );
    input.value = "draft";
    input.dispatchEvent(
      new win.InputEvent("input", { bubbles: true, isComposing: true }) as unknown as Event,
    );
    input.value = "alpha";
    input.dispatchEvent(
      new win.CompositionEvent("compositionend", {
        bubbles: true,
        data: "alpha",
      }) as unknown as Event,
    );
    await Promise.resolve();
    expect(input.getAttribute("aria-activedescendant")).toBe("edit-guard-option-alpha");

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
    input.value = "alpha";
    input.dispatchEvent(
      new win.CompositionEvent("compositionend", {
        bubbles: true,
        data: "alpha",
      }) as unknown as Event,
    );
    await Promise.resolve();
    expect(input.getAttribute("aria-expanded")).toBe("false");
  } finally {
    await view.unmount();
  }
});

test("modifier arrow, Home, End, and Enter keys preserve native editing shortcuts", async () => {
  const accepted: string[] = [];
  const view = mount(
    <Autocomplete
      id="modifiers"
      items={[{ value: "one" }, { value: "two" }]}
      onValueChange={(next, details) => {
        if (details.reason === "item-press") accepted.push(next);
      }}
    >
      <AutocompleteInput />
      <AutocompleteContent>
        <AutocompleteList />
      </AutocompleteContent>
    </Autocomplete>,
  );
  try {
    const input = view.root.querySelector<HTMLInputElement>('input[role="combobox"]')!;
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

    view.key(input, "ArrowDown");
    await Promise.resolve();
    await Promise.resolve();
    expect(input.getAttribute("aria-activedescendant")).toBe("modifiers-option-one");

    expect(view.key(input, "ArrowDown", { shiftKey: true }).defaultPrevented).toBe(false);
    expect(view.key(input, "ArrowUp", { shiftKey: true }).defaultPrevented).toBe(false);
    expect(view.key(input, "Home", { shiftKey: true }).defaultPrevented).toBe(false);
    expect(view.key(input, "End", { shiftKey: true }).defaultPrevented).toBe(false);
    expect(view.key(input, "Enter", { metaKey: true }).defaultPrevented).toBe(false);
    expect(view.key(input, "Enter", { ctrlKey: true }).defaultPrevented).toBe(false);
    expect(view.key(input, "Enter", { shiftKey: true }).defaultPrevented).toBe(false);
    expect(accepted).toEqual([]);
    expect(input.getAttribute("aria-activedescendant")).toBe("modifiers-option-one");
    expect(view.key(input, "End").defaultPrevented).toBe(true);
    await Promise.resolve();
    expect(input.getAttribute("aria-activedescendant")).toBe("modifiers-option-two");
  } finally {
    await view.unmount();
  }
});

test("ArrowDown/ArrowUp with no popup content do not leave stale localOpen=true", async () => {
  const options = signal<readonly { value: string }[]>([]);
  const controller = createAutocompleteController();
  const view = mount(
    <Autocomplete items={options} controller={controller}>
      <AutocompleteInput />
      <AutocompleteContent>
        <AutocompleteList />
        <AutocompleteEmpty />
      </AutocompleteContent>
    </Autocomplete>,
  );
  try {
    const input = view.root.querySelector<HTMLInputElement>('input[role="combobox"]')!;
    input.focus();
    expect(view.key(input, "ArrowDown").defaultPrevented).toBe(false);
    expect(view.key(input, "ArrowUp").defaultPrevented).toBe(false);
    expect(controller.isOpen()).toBe(false);

    options.value = [{ value: "late" }];
    await Promise.resolve();
    expect(input.getAttribute("aria-expanded")).toBe("false");
    expect(controller.isOpen()).toBe(false);

    expect(view.key(input, "ArrowDown").defaultPrevented).toBe(true);
    await Promise.resolve();
    expect(input.getAttribute("aria-expanded")).toBe("true");
  } finally {
    await view.unmount();
  }
});

test("IME keyCode 229 Escape, Enter, and ArrowDown do not close, commit, or navigate", async () => {
  const accepted: string[] = [];
  const view = mount(
    <Autocomplete
      id="ime-229"
      items={[{ value: "one" }, { value: "two" }]}
      onValueChange={(next, details) => {
        if (details.reason === "item-press") accepted.push(next);
      }}
    >
      <AutocompleteInput />
      <AutocompleteContent>
        <AutocompleteList />
      </AutocompleteContent>
    </Autocomplete>,
  );
  try {
    const input = view.root.querySelector<HTMLInputElement>('input[role="combobox"]')!;
    input.focus();
    expect(view.key(input, "ArrowDown", { keyCode: 229 }).defaultPrevented).toBe(false);
    expect(input.getAttribute("aria-expanded")).toBe("false");

    view.key(input, "ArrowDown");
    await Promise.resolve();
    await Promise.resolve();
    expect(input.getAttribute("aria-expanded")).toBe("true");
    expect(input.getAttribute("aria-activedescendant")).toBe("ime-229-option-one");

    expect(view.key(input, "Escape", { keyCode: 229 }).defaultPrevented).toBe(false);
    expect(view.key(input, "Enter", { keyCode: 229 }).defaultPrevented).toBe(false);
    expect(view.key(input, "ArrowDown", { keyCode: 229 }).defaultPrevented).toBe(false);
    expect(accepted).toEqual([]);
    expect(input.getAttribute("aria-expanded")).toBe("true");
    expect(input.getAttribute("aria-activedescendant")).toBe("ime-229-option-one");
  } finally {
    await view.unmount();
  }
});

test("pointer selection during active IME composition clears stale composition and preserves free-text ownership", async () => {
  const value = signal("");
  const view = mount(
    <form>
      <Autocomplete
        id="ime-click"
        name="path"
        value={value}
        onValueChange={(next) => {
          value.value = next;
        }}
        items={[{ value: "src/index.ts" }, { value: "README.md" }]}
      >
        <AutocompleteInput />
        <AutocompleteContent>
          <AutocompleteList />
        </AutocompleteContent>
      </Autocomplete>
    </form>,
  );
  try {
    const input = view.root.querySelector<HTMLInputElement>('input[role="combobox"]')!;
    const win = input.ownerDocument.defaultView!;
    input.focus();
    view.key(input, "ArrowDown");
    await Promise.resolve();

    input.dispatchEvent(
      new win.CompositionEvent("compositionstart", { bubbles: true }) as unknown as Event,
    );
    input.value = "sr";
    input.dispatchEvent(
      new win.InputEvent("input", { bubbles: true, isComposing: true }) as unknown as Event,
    );

    const option = view.root.querySelector<HTMLElement>('[id="ime-click-option-src%2Findex.ts"]')!;
    option.dispatchEvent(
      new win.MouseEvent("mousedown", { bubbles: true, cancelable: true }) as unknown as Event,
    );
    option.click();
    await Promise.resolve();

    expect(value.value).toBe("src/index.ts");
    expect(input.value).toBe("src/index.ts");
    expect(input.getAttribute("aria-expanded")).toBe("false");

    // Trailing compositionend must not revert or reopen.
    input.value = "sr";
    input.dispatchEvent(
      new win.CompositionEvent("compositionend", { bubbles: true, data: "sr" }) as unknown as Event,
    );
    expect(value.value).toBe("src/index.ts");
    expect(input.value).toBe("src/index.ts");
    expect(input.getAttribute("aria-expanded")).toBe("false");

    // Free text updates value directly and submits without requiring an option match.
    input.value = "docs/custom.md";
    input.dispatchEvent(
      new win.InputEvent("input", { bubbles: true, inputType: "insertText" }) as unknown as Event,
    );
    expect(value.value).toBe("docs/custom.md");
    expect(new win.FormData(input.form!).get("path")).toBe("docs/custom.md");
  } finally {
    await view.unmount();
  }
});

test("uncontrolled localOpen resets when disabled or readOnly toggles to true", async () => {
  const disabled = signal(false);
  const readOnly = signal(false);
  const view = mount(
    <Autocomplete items={[{ value: "one" }]} disabled={disabled} readOnly={readOnly}>
      <AutocompleteInput />
      <AutocompleteContent>
        <AutocompleteList />
      </AutocompleteContent>
    </Autocomplete>,
  );
  try {
    const input = view.root.querySelector<HTMLInputElement>('input[role="combobox"]')!;
    input.focus();
    view.key(input, "ArrowDown");
    await Promise.resolve();
    expect(input.getAttribute("aria-expanded")).toBe("true");
    disabled.value = true;
    await Promise.resolve();
    disabled.value = false;
    await Promise.resolve();
    expect(input.getAttribute("aria-expanded")).toBe("false");

    view.key(input, "ArrowDown");
    await Promise.resolve();
    expect(input.getAttribute("aria-expanded")).toBe("true");
    readOnly.value = true;
    await Promise.resolve();
    readOnly.value = false;
    await Promise.resolve();
    expect(input.getAttribute("aria-expanded")).toBe("false");
  } finally {
    await view.unmount();
  }
});

test("AutocompleteTrigger preserves caller onMouseDown and reopen after Escape works reliably", async () => {
  let called = 0;
  const view = mount(
    <Autocomplete id="reopen" items={[{ value: "one" }, { value: "two" }]} defaultValue="free">
      <AutocompleteInput />
      <AutocompleteTrigger
        onMouseDown={() => {
          called++;
        }}
      />
      <AutocompleteContent>
        <AutocompleteList />
      </AutocompleteContent>
    </Autocomplete>,
  );
  try {
    const input = view.root.querySelector<HTMLInputElement>('input[role="combobox"]')!;
    const trigger = view.root.querySelector<HTMLButtonElement>("button")!;
    const win = trigger.ownerDocument.defaultView!;
    const event = new win.MouseEvent("mousedown", { bubbles: true, cancelable: true });
    trigger.dispatchEvent(event as unknown as Event);
    expect(called).toBe(1);
    expect(event.defaultPrevented).toBe(true);

    trigger.click();
    await Promise.resolve();
    expect(input.getAttribute("aria-expanded")).toBe("true");
    expect(input.hasAttribute("aria-activedescendant")).toBe(false);

    view.key(input, "ArrowDown");
    await Promise.resolve();
    expect(input.getAttribute("aria-activedescendant")).toBe("reopen-option-one");
    view.key(input, "Escape");
    await Promise.resolve();
    expect(input.getAttribute("aria-expanded")).toBe("false");
    expect(input.value).toBe("free");

    view.key(input, "ArrowDown");
    await Promise.resolve();
    await Promise.resolve();
    expect(input.getAttribute("aria-expanded")).toBe("true");
    expect(input.getAttribute("aria-activedescendant")).toBe("reopen-option-one");
  } finally {
    await view.unmount();
  }
});

test("Tab dismisses once even when focusin follows immediately, and Ctrl/Meta/Alt+Tab are ignored", async () => {
  const attempts: string[] = [];
  const view = mount(
    <div>
      <Autocomplete
        items={[{ value: "one" }]}
        dismissible={false}
        onDismissAttempt={(attempt) => attempts.push(attempt.reason)}
      >
        <AutocompleteInput />
        <AutocompleteContent>
          <AutocompleteList />
        </AutocompleteContent>
      </Autocomplete>
      <button type="button">Next</button>
    </div>,
  );
  try {
    const input = view.root.querySelector<HTMLInputElement>('input[role="combobox"]')!;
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
    input.focus();
    next.focus();
    expect(attempts).toEqual(["focus-out", "focus-out"]);
  } finally {
    await view.unmount();
  }
});
