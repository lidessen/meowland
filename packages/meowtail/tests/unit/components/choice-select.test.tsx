import { expect, test } from "bun:test";
import { Window } from "happy-dom";
import { checkSsrPurity } from "../pattern-kit";
import { createRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import {
  Select,
  SelectContent,
  SelectEmpty,
  SelectIndicator,
  SelectList,
  SelectSearch,
  SelectTrigger,
  SelectValue,
} from "../../../src/components/select";

const options = [
  { value: "draft", label: "Keep draft", group: "Local" },
  { value: "review", label: "Submit for review", group: "Remote" },
  { value: "locked", label: "Currently unavailable", disabled: true },
];

test("controlled opening can complete asynchronously and focus its selected item", async () => {
  const open = signal(false);
  const view = mount(
    <Select items={options} defaultValue="review" open={open} onOpenChange={() => {}}>
      <SelectTrigger>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectList />
      </SelectContent>
    </Select>,
  );
  try {
    view.root.querySelector<HTMLButtonElement>('[data-slot="select-trigger"]')!.click();
    await Promise.resolve();
    expect(open.value).toBe(false);
    open.value = true;
    await Promise.resolve();
    await Promise.resolve();
    expect(view.active()?.textContent).toContain("Submit for review");
  } finally {
    await view.unmount();
  }
});

test("unthemed choices retain native form validation and caller labelling", () => {
  const web = createWebRenderer(createRuntime());
  const html = web.renderToHtml(
    <Select
      id="delivery"
      name="delivery"
      items={options}
      defaultValue="review"
      required
      aria-labelledby="delivery-label"
      aria-describedby="delivery-help"
    >
      <SelectTrigger>
        <SelectValue />
        <SelectIndicator />
      </SelectTrigger>
      <SelectContent>
        <SelectList />
      </SelectContent>
    </Select>,
  );
  expect(html).toContain('name="delivery"');
  expect(html).toContain('value="review" required');
  expect(html).toContain('aria-labelledby="delivery-label"');
  expect(html).toContain('aria-describedby="delivery-help delivery-value delivery-validation"');
  expect(html).toContain('id="delivery-validation" role="alert"');
  expect(html).toContain('<option value="locked" disabled>');
});

test("uncontrolled selection updates the form value while controlled selection remains caller-owned", async () => {
  for (const controlled of [false, true]) {
    const value = signal<string | null>("draft");
    const changes: (string | null)[] = [];
    const view = mount(
      <Select
        items={options}
        defaultValue="draft"
        value={controlled ? value : undefined}
        onValueChange={(next) => changes.push(next)}
      >
        <SelectTrigger>
          <SelectValue />
          <SelectIndicator />
        </SelectTrigger>
        <SelectContent>
          <SelectList />
        </SelectContent>
      </Select>,
    );
    try {
      const trigger = view.root.querySelector<HTMLButtonElement>('[data-slot="select-trigger"]')!;
      trigger.click();
      await Promise.resolve();
      const choices = view.root.querySelectorAll<HTMLButtonElement>('[role="option"]');
      choices[1]!.click();
      await Promise.resolve();
      expect(changes).toEqual(["review"]);
      expect(view.root.querySelector<HTMLSelectElement>('select[aria-hidden="true"]')!.value).toBe(
        controlled ? "draft" : "review",
      );
      choices[2]!.click();
      expect(changes).toEqual(["review"]);
    } finally {
      await view.unmount();
    }
  }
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
      createWebRenderer(createRuntime()).renderToHtml(
        <Select id="choices" items={options}>
          <SelectTrigger>
            <SelectValue />
            <SelectIndicator />
          </SelectTrigger>
          <SelectContent>
            <SelectList />
          </SelectContent>
        </Select>,
      ),
    ),
  ).toContain('role="listbox"');
});

for (const shadow of [false, true]) {
  test(`keeps a single open listbox tab stop in ${shadow ? "shadow root" : "document"}`, async () => {
    const view = mount(
      <Select id="choices" items={options} defaultValue="review">
        <SelectTrigger>
          <SelectValue />
          <SelectIndicator />
        </SelectTrigger>
        <SelectContent>
          <SelectList />
        </SelectContent>
      </Select>,
      shadow,
    );
    try {
      const trigger = view.root.querySelector<HTMLButtonElement>("#choices")!;
      const buttons = [...view.root.querySelectorAll<HTMLButtonElement>('[role="option"]')];
      expect(buttons.map((button) => button.tabIndex)).toEqual([-1, -1, -1]);
      trigger.focus();
      view.key(trigger, "ArrowDown");
      await Promise.resolve();
      expect(view.active() === buttons[1]).toBe(true);
      expect(buttons.map((button) => button.tabIndex)).toEqual([-1, 0, -1]);
      const panel = view.root.querySelector('[role="listbox"]')!;
      expect(trigger.getAttribute("aria-controls")).toBe(panel.id);
      for (const [key, index] of [
        ["ArrowDown", 0],
        ["ArrowUp", 1],
        ["Home", 0],
        ["End", 1],
      ] as const) {
        view.key(view.active()!, key);
        await Promise.resolve();
        expect(view.active() === buttons[index]).toBe(true);
        expect(panel.contains(view.active())).toBe(true);
        expect(buttons.findIndex((button) => button.tabIndex === 0)).toBe(index);
        expect(buttons.filter((button) => button.tabIndex === 0)).toHaveLength(1);
      }
      view.key(view.active()!, " ");
      await Promise.resolve();
      expect(view.active() === trigger).toBe(true);
      expect(buttons.every((button) => button.tabIndex === -1)).toBe(true);
    } finally {
      await view.unmount();
    }
  });
}

test("search input filters and enters the list without taking its tab stop", async () => {
  const view = mount(
    <Select id="search-choice" items={options}>
      <SelectTrigger>
        <SelectValue />
        <SelectIndicator />
      </SelectTrigger>
      <SelectContent>
        <SelectSearch />
        <SelectList />
        <SelectEmpty />
      </SelectContent>
    </Select>,
  );
  try {
    const trigger = view.root.querySelector<HTMLButtonElement>("#search-choice")!;
    trigger.click();
    await Promise.resolve();
    const search = view.root.querySelector<HTMLInputElement>('input[type="search"]')!;
    expect(view.active() === search).toBe(true);
    search.value = "review";
    search.dispatchEvent(new search.ownerDocument.defaultView!.Event("input", { bubbles: true }));
    await Promise.resolve();
    const buttons = [...view.root.querySelectorAll<HTMLButtonElement>('[role="option"]')];
    expect(buttons.findIndex((button) => button.tabIndex === 0)).toBe(1);
    view.key(search, "ArrowDown");
    await Promise.resolve();
    expect(view.active() === buttons[1]).toBe(true);
  } finally {
    await view.unmount();
  }
});

test("typeahead opens at the first matching option and Shift-Tab closes", async () => {
  const view = mount(
    <Select id="typeahead" items={options} defaultValue="review">
      <SelectTrigger>
        <SelectValue />
        <SelectIndicator />
      </SelectTrigger>
      <SelectContent>
        <SelectList />
      </SelectContent>
    </Select>,
  );
  try {
    const trigger = view.root.querySelector<HTMLButtonElement>("#typeahead")!;
    trigger.focus();
    view.key(trigger, "k");
    await Promise.resolve();
    const buttons = [...view.root.querySelectorAll<HTMLButtonElement>('[role="option"]')];
    expect(view.active() === buttons[0]).toBe(true);
    view.key(buttons[0]!, "Tab", { shiftKey: true });
    await Promise.resolve();
    expect(buttons.every((button) => button.tabIndex === -1)).toBe(true);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
  } finally {
    await view.unmount();
  }
});

test("an open list follows changed items without selecting stale or duplicate records", async () => {
  const rows = signal([
    { value: "one", label: "One" },
    { value: "two", label: "Two" },
  ]);
  const changes: (string | null)[] = [];
  const view = mount(
    <Select id="live" items={rows} defaultValue="one" onValueChange={(next) => changes.push(next)}>
      <SelectTrigger>
        <SelectValue />
        <SelectIndicator />
      </SelectTrigger>
      <SelectContent>
        <SelectList />
      </SelectContent>
    </Select>,
  );
  try {
    const trigger = view.root.querySelector<HTMLButtonElement>("#live")!;
    trigger.click();
    await Promise.resolve();
    const one = view.root.querySelector<HTMLButtonElement>('[role="option"]')!;
    rows.value = [
      { value: "one", label: "One updated" },
      { value: "three", label: "Three" },
    ];
    await Promise.resolve();
    await Promise.resolve();
    const updated = [...view.root.querySelectorAll<HTMLButtonElement>('[role="option"]')];
    expect(updated).toHaveLength(2);
    expect(updated[0]).toBe(one);
    expect(updated[0]!.textContent).toContain("One updated");
    expect(view.root.textContent).not.toContain("Two");
    updated[1]!.click();
    await Promise.resolve();
    expect(changes).toEqual(["three"]);
    trigger.click();
    rows.value = [
      { value: "three", label: "Duplicate A" },
      { value: "three", label: "Duplicate B" },
    ];
    await Promise.resolve();
    await Promise.resolve();
    expect(view.root.querySelectorAll('[role="option"]')).toHaveLength(0);
    expect(changes).toEqual(["three"]);
  } finally {
    await view.unmount();
  }
});
