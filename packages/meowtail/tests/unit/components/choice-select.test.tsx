import { expect, spyOn, test } from "bun:test";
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
  SelectItem,
  type SelectItemData,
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
    pointerMove(target: Element, pointerType = "mouse") {
      const Pointer = (dom.PointerEvent ?? dom.MouseEvent) as unknown as typeof PointerEvent;
      const event = new Pointer("pointermove", {
        bubbles: true,
        cancelable: true,
        composed: true,
        pointerType,
      });
      target.dispatchEvent(event as unknown as Event);
      return event;
    },
    input(target: HTMLInputElement, value: string) {
      target.value = value;
      target.dispatchEvent(new dom.Event("input", { bubbles: true }) as unknown as Event);
    },
    outsideClick(target: Element) {
      const Pointer = (dom.PointerEvent ?? dom.MouseEvent) as unknown as typeof PointerEvent;
      target.dispatchEvent(
        new Pointer("pointerdown", {
          bubbles: true,
          cancelable: true,
          composed: true,
          pointerType: "mouse",
        }) as unknown as Event,
      );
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

test("defaultOpen and external controlled open sync highlight and clear stale search query", async () => {
  const mountedDefault = mount(
    <Select id="def-open" items={options} defaultValue="review" defaultOpen>
      <SelectTrigger>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectList />
      </SelectContent>
    </Select>,
  );
  try {
    const buttons = [...mountedDefault.root.querySelectorAll<HTMLButtonElement>('[role="option"]')];
    expect(buttons[1]!.hasAttribute("data-highlighted")).toBe(true);
    expect(buttons.map((button) => button.tabIndex)).toEqual([-1, 0, -1]);
  } finally {
    await mountedDefault.unmount();
  }

  const open = signal(false);
  const selected = signal<string | null>("review");
  const controlled = mount(
    <Select id="ext-open" items={options} value={selected} open={open} onOpenChange={() => {}}>
      <SelectTrigger>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectSearch />
        <SelectList />
        <SelectEmpty />
      </SelectContent>
    </Select>,
  );
  try {
    open.value = true;
    await Promise.resolve();
    const search = controlled.root.querySelector<HTMLInputElement>('input[type="search"]')!;
    const buttons = [...controlled.root.querySelectorAll<HTMLButtonElement>('[role="option"]')];
    expect(buttons[1]!.hasAttribute("data-highlighted")).toBe(true);
    controlled.input(search, "draft");
    await Promise.resolve();
    expect(buttons[0]!.hasAttribute("data-highlighted")).toBe(true);
    expect(buttons[1]!.hidden).toBe(true);
    open.value = false;
    await Promise.resolve();
    expect(buttons.every((button) => !button.hasAttribute("data-highlighted"))).toBe(true);
    selected.value = "review";
    open.value = true;
    await Promise.resolve();
    expect(search.value).toBe("");
    expect(buttons[1]!.hidden).toBe(false);
    expect(buttons[1]!.hasAttribute("data-highlighted")).toBe(true);
  } finally {
    await controlled.unmount();
  }
});

test("controlled value changes while open keep highlight and in-list focus in sync", async () => {
  const selected = signal<string | null>("draft");
  const view = mount(
    <Select id="live-val" items={options} value={selected} onValueChange={() => {}}>
      <SelectTrigger>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectList />
      </SelectContent>
    </Select>,
  );
  try {
    const trigger = view.root.querySelector<HTMLButtonElement>("#live-val")!;
    trigger.click();
    await Promise.resolve();
    const buttons = [...view.root.querySelectorAll<HTMLButtonElement>('[role="option"]')];
    expect(view.active()).toBe(buttons[0]);
    selected.value = "review";
    await Promise.resolve();
    expect(buttons[1]!.hasAttribute("data-highlighted")).toBe(true);
    expect(view.active()).toBe(buttons[1]);
    // Disabled values do not steal highlight.
    selected.value = "locked";
    await Promise.resolve();
    expect(buttons[1]!.hasAttribute("data-highlighted")).toBe(true);
    expect(buttons[2]!.hasAttribute("data-highlighted")).toBe(false);
  } finally {
    await view.unmount();
  }
});

test("pointer move keeps hover independent from keyboard highlight and focus", async () => {
  const rows = [
    { value: "alpha", label: "Alpha" },
    { value: "beta", label: "Beta" },
    { value: "locked", label: "Locked", disabled: true },
    { value: "gamma", label: "Gamma" },
  ];
  const changes: (string | null)[] = [];
  const pointerMoves: string[] = [];
  const explicitClicks: string[] = [];
  const view = mount(
    <Select
      id="pointer-sync"
      items={rows}
      defaultValue="alpha"
      onValueChange={(next) => changes.push(next)}
    >
      <SelectTrigger>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectList>
          {rows.map((row) => (
            <SelectItem
              value={row.value}
              onPointerMove={() => pointerMoves.push(row.value)}
              onClick={() => explicitClicks.push(row.value)}
            />
          ))}
        </SelectList>
      </SelectContent>
    </Select>,
  );
  try {
    const trigger = view.root.querySelector<HTMLButtonElement>("#pointer-sync")!;
    trigger.click();
    await Promise.resolve();
    const buttons = [...view.root.querySelectorAll<HTMLButtonElement>('[role="option"]')];
    expect(view.active()).toBe(buttons[0]);
    // Touch pointer move is ignored for highlight/focus while still firing explicit handler.
    view.pointerMove(buttons[1]!, "touch");
    expect(view.active()).toBe(buttons[0]);
    expect(buttons[0]!.hasAttribute("data-highlighted")).toBe(true);
    expect(buttons[1]!.hasAttribute("data-highlighted")).toBe(false);
    // Disabled option pointer move and click do not move highlight or select.
    view.pointerMove(buttons[2]!, "mouse");
    expect(view.active()).toBe(buttons[0]);
    buttons[2]!.click();
    await Promise.resolve();
    expect(changes).toEqual([]);
    // Mouse move does NOT change keyboard highlight or focus; explicit handler still runs.
    view.pointerMove(buttons[1]!, "mouse");
    await Promise.resolve();
    expect(buttons[0]!.hasAttribute("data-highlighted")).toBe(true);
    expect(buttons[1]!.hasAttribute("data-highlighted")).toBe(false);
    expect(view.active()).toBe(buttons[0]);
    expect(pointerMoves).toEqual(["beta", "locked", "beta"]);
    // ArrowDown continues from keyboard target (alpha -> beta), not hovered item.
    view.key(buttons[0]!, "ArrowDown");
    await Promise.resolve();
    expect(view.active()).toBe(buttons[1]);
    // Hovering gamma while beta is focused does not change Enter target.
    view.pointerMove(buttons[3]!, "mouse");
    await Promise.resolve();
    expect(buttons[1]!.hasAttribute("data-highlighted")).toBe(true);
    expect(buttons[3]!.hasAttribute("data-highlighted")).toBe(false);
    expect(view.active()).toBe(buttons[1]);
    view.key(buttons[1]!, "Enter");
    await Promise.resolve();
    expect(changes).toEqual(["beta"]);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    // Reopen and verify click selection still works alongside explicit onClick.
    trigger.click();
    await Promise.resolve();
    buttons[3]!.click();
    await Promise.resolve();
    expect(explicitClicks).toEqual(["gamma"]);
    expect(changes).toEqual(["beta", "gamma"]);
  } finally {
    await view.unmount();
  }

  const searchable = mount(
    <Select id="pointer-search" items={rows} defaultValue="alpha">
      <SelectTrigger>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectSearch />
        <SelectList />
      </SelectContent>
    </Select>,
  );
  try {
    const trigger = searchable.root.querySelector<HTMLButtonElement>("#pointer-search")!;
    trigger.click();
    await Promise.resolve();
    const search = searchable.root.querySelector<HTMLInputElement>('input[type="search"]')!;
    const buttons = [...searchable.root.querySelectorAll<HTMLButtonElement>('[role="option"]')];
    expect(searchable.active()).toBe(search);
    searchable.pointerMove(buttons[3]!, "mouse");
    await Promise.resolve();
    expect(buttons[0]!.hasAttribute("data-highlighted")).toBe(true);
    expect(buttons[3]!.hasAttribute("data-highlighted")).toBe(false);
    expect(searchable.active()).toBe(search);
    searchable.key(search, "ArrowDown");
    await Promise.resolve();
    expect(searchable.active()).toBe(buttons[0]);
  } finally {
    await searchable.unmount();
  }
});

test("dynamic item updates move focus off a removed or disabled focused option", async () => {
  const rows = signal<SelectItemData[]>([
    { value: "one", label: "One" },
    { value: "two", label: "Two" },
    { value: "three", label: "Three" },
  ]);
  const view = mount(
    <Select id="live-focus" items={rows} defaultValue="two">
      <SelectTrigger>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectList />
      </SelectContent>
    </Select>,
  );
  try {
    const trigger = view.root.querySelector<HTMLButtonElement>("#live-focus")!;
    trigger.click();
    await Promise.resolve();
    const initial = [...view.root.querySelectorAll<HTMLButtonElement>('[role="option"]')];
    expect(view.active()).toBe(initial[1]);
    rows.value = [
      { value: "one", label: "One" },
      { value: "two", label: "Two", disabled: true },
      { value: "three", label: "Three" },
    ];
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
    const updated = [...view.root.querySelectorAll<HTMLButtonElement>('[role="option"]')];
    expect(updated[1]!.disabled).toBe(true);
    expect(view.active()).toBe(updated[0]);
    expect(updated[0]!.hasAttribute("data-highlighted")).toBe(true);
  } finally {
    await view.unmount();
  }
});

test("searchable Select recovers list focus on focused option removal without stealing search focus", async () => {
  const rows = signal<SelectItemData[]>([
    { value: "one", label: "One" },
    { value: "two", label: "Two" },
    { value: "three", label: "Three" },
  ]);
  const view = mount(
    <Select id="live-search-focus" items={rows}>
      <SelectTrigger>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectSearch />
        <SelectList />
      </SelectContent>
    </Select>,
  );
  try {
    const trigger = view.root.querySelector<HTMLButtonElement>("#live-search-focus")!;
    const search = view.root.querySelector<HTMLInputElement>('input[type="search"]')!;
    const list = view.root.querySelector<HTMLElement>('[role="listbox"]')!;
    trigger.click();
    await Promise.resolve();
    expect(view.active()).toBe(search);
    // Enter the list via ArrowDown and move to the second option.
    view.key(search, "ArrowDown");
    await Promise.resolve();
    const initial = [...view.root.querySelectorAll<HTMLButtonElement>('[role="option"]')];
    expect(view.active()).toBe(initial[0]);
    view.key(initial[0]!, "ArrowDown");
    await Promise.resolve();
    expect(view.active()).toBe(initial[1]);
    // Remove the focused option; focus recovers inside the list (not document.body).
    rows.value = [
      { value: "one", label: "One" },
      { value: "three", label: "Three" },
    ];
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
    const remaining = [...view.root.querySelectorAll<HTMLButtonElement>('[role="option"]')];
    expect(remaining).toHaveLength(2);
    expect(view.active()).not.toBe(view.root.ownerDocument.body);
    expect(list.contains(view.active())).toBe(true);
    expect(view.active()).toBe(remaining[0]);
    expect(remaining[0]!.hasAttribute("data-highlighted")).toBe(true);
    // When search input holds focus, removing an option must preserve search focus.
    search.focus();
    expect(view.active()).toBe(search);
    rows.value = [{ value: "three", label: "Three" }];
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
    expect(view.active()).toBe(search);
  } finally {
    await view.unmount();
  }
});

test("typing on a closed searchable Select highlights the first match and never picks a hidden value", async () => {
  const changes: (string | null)[] = [];
  const view = mount(
    <Select
      id="search-typeahead"
      items={options}
      defaultValue="draft"
      onValueChange={(next) => changes.push(next)}
    >
      <SelectTrigger>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectSearch />
        <SelectList />
        <SelectEmpty />
      </SelectContent>
    </Select>,
  );
  try {
    const trigger = view.root.querySelector<HTMLButtonElement>("#search-typeahead")!;
    const search = view.root.querySelector<HTMLInputElement>('input[type="search"]')!;
    const buttons = [...view.root.querySelectorAll<HTMLButtonElement>('[role="option"]')];
    const empty = view.root.querySelector<HTMLElement>('[data-slot="select-empty"]')!;
    // Non-matching letter opens with no highlight and Enter does not select hidden "draft".
    trigger.focus();
    view.key(trigger, "z");
    await Promise.resolve();
    expect(search.value).toBe("z");
    expect(view.active()).toBe(search);
    expect(empty.hidden).toBe(false);
    expect(buttons.every((button) => !button.hasAttribute("data-highlighted"))).toBe(true);
    view.key(search, "Enter");
    await Promise.resolve();
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(changes).toEqual([]);
    // Escape closes and returns focus to trigger.
    view.key(search, "Escape");
    await Promise.resolve();
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(view.active()).toBe(trigger);
    // Matching letter opens with "review" highlighted and caret at end; Enter selects it.
    view.key(trigger, "v");
    await Promise.resolve();
    expect(search.value).toBe("v");
    expect(search.selectionStart).toBe(1);
    expect(search.selectionEnd).toBe(1);
    expect(buttons[0]!.hidden).toBe(true);
    expect(buttons[1]!.hasAttribute("data-highlighted")).toBe(true);
    view.key(search, "Enter");
    await Promise.resolve();
    expect(changes).toEqual(["review"]);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(view.active()).toBe(trigger);
  } finally {
    await view.unmount();
  }
});

test("filtering hides empty auto-generated group labels and clearing restores selected highlight", async () => {
  const view = mount(
    <Select id="search-groups" items={options} defaultValue="review">
      <SelectTrigger>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectSearch />
        <SelectList />
        <SelectEmpty />
      </SelectContent>
    </Select>,
  );
  try {
    const trigger = view.root.querySelector<HTMLButtonElement>("#search-groups")!;
    const search = view.root.querySelector<HTMLInputElement>('input[type="search"]')!;
    const labels = [...view.root.querySelectorAll<HTMLElement>('[data-slot="select-group-label"]')];
    const buttons = [...view.root.querySelectorAll<HTMLButtonElement>('[role="option"]')];
    const empty = view.root.querySelector<HTMLElement>('[data-slot="select-empty"]')!;
    expect(labels.map((label) => label.textContent)).toEqual(["Local", "Remote"]);
    trigger.click();
    await Promise.resolve();
    // ArrowDown from search enters at selected "review", not index 0 ("draft").
    view.key(search, "ArrowDown");
    await Promise.resolve();
    expect(view.active()).toBe(buttons[1]);
    // Filtering to Remote hides Local heading.
    search.focus();
    view.input(search, "review");
    await Promise.resolve();
    expect(labels.map((label) => label.hidden)).toEqual([true, false]);
    expect(empty.hidden).toBe(true);
    // Filtering to no matches hides all group labels and shows empty status.
    view.input(search, "no-such-option");
    await Promise.resolve();
    expect(labels.map((label) => label.hidden)).toEqual([true, true]);
    expect(empty.hidden).toBe(false);
    // Clearing restores both group labels and selected value highlight.
    view.input(search, "");
    await Promise.resolve();
    expect(labels.map((label) => label.hidden)).toEqual([false, false]);
    expect(buttons[1]!.hasAttribute("data-highlighted")).toBe(true);
    // Outside click closes without pulling focus back to trigger.
    const outside = view.root.ownerDocument.createElement("button");
    outside.textContent = "Outside";
    view.root.append(outside);
    outside.focus();
    view.outsideClick(outside);
    await Promise.resolve();
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(view.active()).toBe(outside);
  } finally {
    await view.unmount();
  }
});

test("non-matching typeahead fallback, ArrowUp with disabled value, and disabled defaultValue protection", async () => {
  const changes: (string | null)[] = [];
  const view = mount(
    <Select
      id="disabled-edge"
      items={[
        { value: "locked", label: "Locked", disabled: true },
        { value: "first", label: "First" },
        { value: "skip", label: "Skip", disabled: true },
        { value: "last", label: "Last" },
      ]}
      defaultValue="locked"
      onValueChange={(next) => changes.push(next)}
    >
      <SelectTrigger>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectList />
      </SelectContent>
    </Select>,
  );
  try {
    const trigger = view.root.querySelector<HTMLButtonElement>("#disabled-edge")!;
    const buttons = [...view.root.querySelectorAll<HTMLButtonElement>('[role="option"]')];
    // Disabled defaultValue cannot be selected or close the popup via Enter.
    trigger.click();
    await Promise.resolve();
    expect(view.active()).toBe(buttons[1]);
    expect(buttons[0]!.hasAttribute("data-highlighted")).toBe(false);
    buttons[0]!.click();
    await Promise.resolve();
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(changes).toEqual([]);
    view.key(buttons[1]!, "Escape");
    await Promise.resolve();
    expect(view.active()).toBe(trigger);
    // Non-matching typeahead on closed non-searchable Select falls back to first enabled option.
    view.key(trigger, "z");
    await Promise.resolve();
    await Promise.resolve();
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(view.active()).toBe(buttons[1]);
    expect(buttons[1]!.tabIndex).toBe(0);
    // Skip disabled options on ArrowDown / ArrowUp / typeahead.
    view.key(buttons[1]!, "ArrowDown");
    await Promise.resolve();
    expect(view.active()).toBe(buttons[3]);
    view.key(buttons[3]!, "ArrowUp");
    await Promise.resolve();
    expect(view.active()).toBe(buttons[1]);
    view.key(buttons[1]!, "s");
    await Promise.resolve();
    expect(view.active()).toBe(buttons[1]);
    view.key(buttons[1]!, "Escape");
    await Promise.resolve();
    // ArrowUp on closed Select with disabled value opens at last enabled option.
    view.key(trigger, "ArrowUp");
    await Promise.resolve();
    expect(view.active()).toBe(buttons[3]);
  } finally {
    await view.unmount();
  }
});

test("disabling Select closes an open popup and all-disabled options navigate safely", async () => {
  const disabled = signal(false);
  const view = mount(
    <Select
      id="all-disabled"
      disabled={disabled}
      items={[
        { value: "a", label: "Alpha", disabled: true },
        { value: "b", label: "Beta", disabled: true },
      ]}
    >
      <SelectTrigger>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectList />
      </SelectContent>
    </Select>,
  );
  try {
    const trigger = view.root.querySelector<HTMLButtonElement>("#all-disabled")!;
    trigger.focus();
    trigger.click();
    await Promise.resolve();
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    for (const key of ["ArrowDown", "ArrowUp", "Home", "End", "PageDown", "PageUp", "Enter", "a"]) {
      view.key(trigger, key);
      await Promise.resolve();
    }
    const buttons = [...view.root.querySelectorAll<HTMLButtonElement>('[role="option"]')];
    expect(buttons.every((button) => button.tabIndex === -1)).toBe(true);
    disabled.value = true;
    await Promise.resolve();
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(trigger.disabled).toBe(true);
    trigger.click();
    await Promise.resolve();
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
  } finally {
    await view.unmount();
  }
});

test("long list scrolls selected and keyboard-active options into view inside padding box", async () => {
  const rows = Array.from({ length: 20 }, (_, index) => ({
    value: `item-${index}`,
    label: `Item ${index}`,
  }));
  const view = mount(
    <Select id="long-list" items={rows} defaultValue="item-18">
      <SelectTrigger>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectList />
      </SelectContent>
    </Select>,
  );
  try {
    const trigger = view.root.querySelector<HTMLButtonElement>("#long-list")!;
    const panel = view.root.querySelector<HTMLElement>('[data-slot="select-content"]')!;
    const buttons = [...view.root.querySelectorAll<HTMLButtonElement>('[role="option"]')];
    const rowHeight = 32;
    const viewportHeight = 160;
    const pad = 6;
    panel.style.paddingTop = `${pad}px`;
    panel.style.paddingBottom = `${pad}px`;
    Object.defineProperties(panel, {
      scrollHeight: { configurable: true, get: () => rows.length * rowHeight + pad * 2 },
      clientHeight: { configurable: true, get: () => viewportHeight },
      offsetHeight: { configurable: true, get: () => viewportHeight },
    });
    panel.getBoundingClientRect = () =>
      ({
        top: 0,
        bottom: viewportHeight,
        left: 0,
        right: 200,
        width: 200,
        height: viewportHeight,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      }) as DOMRect;
    buttons.forEach((button, index) => {
      button.getBoundingClientRect = () => {
        const top = pad + index * rowHeight - panel.scrollTop;
        return {
          top,
          bottom: top + rowHeight,
          left: 0,
          right: 200,
          width: 200,
          height: rowHeight,
          x: 0,
          y: top,
          toJSON: () => ({}),
        } as DOMRect;
      };
    });

    trigger.click();
    await Promise.resolve();
    expect(view.active()).toBe(buttons[18]);
    const item18Rect = buttons[18]!.getBoundingClientRect();
    expect(item18Rect.top).toBeGreaterThanOrEqual(pad);
    expect(item18Rect.bottom).toBeLessThanOrEqual(viewportHeight - pad);

    view.key(buttons[18]!, "Home");
    await Promise.resolve();
    expect(view.active()).toBe(buttons[0]);
    expect(panel.scrollTop).toBe(0);

    view.key(buttons[0]!, "End");
    await Promise.resolve();
    expect(view.active()).toBe(buttons[19]);
    const item19Rect = buttons[19]!.getBoundingClientRect();
    expect(item19Rect.top).toBeGreaterThanOrEqual(pad);
    expect(item19Rect.bottom).toBeLessThanOrEqual(viewportHeight - pad);

    view.key(buttons[19]!, "PageUp");
    await Promise.resolve();
    expect(view.active()).toBe(buttons[9]);
    const item9Rect = buttons[9]!.getBoundingClientRect();
    expect(item9Rect.top).toBeGreaterThanOrEqual(pad);
    expect(item9Rect.bottom).toBeLessThanOrEqual(viewportHeight - pad);
  } finally {
    await view.unmount();
  }
});

test("filtering in a scrolled searchable long list resets scrollTop to keep search and top matches visible", async () => {
  const rows = Array.from({ length: 20 }, (_, index) => ({
    value: `item-${index}`,
    label: `Item ${index}`,
  }));
  const view = mount(
    <Select id="long-search" items={rows}>
      <SelectTrigger>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectSearch />
        <SelectList />
        <SelectEmpty />
      </SelectContent>
    </Select>,
  );
  try {
    const trigger = view.root.querySelector<HTMLButtonElement>("#long-search")!;
    const panel = view.root.querySelector<HTMLElement>('[data-slot="select-content"]')!;
    const search = view.root.querySelector<HTMLInputElement>('input[type="search"]')!;
    trigger.click();
    await Promise.resolve();
    panel.scrollTop = 240;
    view.input(search, "item-1");
    await Promise.resolve();
    expect(panel.scrollTop).toBe(0);
    panel.scrollTop = 180;
    view.key(search, "Escape");
    await Promise.resolve();
    trigger.click();
    await Promise.resolve();
    expect(panel.scrollTop).toBe(0);
    expect(search.value).toBe("");
  } finally {
    await view.unmount();
  }
});

test("SelectValue marks unselected state with data-empty until an item is selected", async () => {
  const view = mount(
    <Select id="empty-state" items={options}>
      <SelectTrigger>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectList />
      </SelectContent>
    </Select>,
  );
  try {
    const trigger = view.root.querySelector<HTMLButtonElement>("#empty-state")!;
    const value = view.root.querySelector<HTMLElement>('[data-slot="select-value"]')!;
    expect(value.hasAttribute("data-empty")).toBe(true);
    trigger.click();
    await Promise.resolve();
    view.root.querySelectorAll<HTMLButtonElement>('[role="option"]')[1]!.click();
    await Promise.resolve();
    expect(value.hasAttribute("data-empty")).toBe(false);
    expect(value.textContent).toBe("Submit for review");
  } finally {
    await view.unmount();
  }
});

test("Select supports multi-word typeahead, preserves standalone/timeout Space, prevents no-match Space click, and resets on close", async () => {
  let now = 1000;
  const clock = spyOn(Date, "now").mockImplementation(() => now);
  const cities: SelectItemData[] = [
    { value: "nj", label: "New Jersey" },
    { value: "ny-disabled", label: "New York", disabled: true },
    { value: "ny", label: "New Yard" },
    { value: "alpha", label: "Alpha" },
    { value: "alpine", label: "Alpine" },
  ];
  const changes: (string | null)[] = [];
  const view = mount(
    <Select id="city-typeahead" items={cities} onValueChange={(next) => changes.push(next)}>
      <SelectTrigger>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <input id="custom-note" type="text" />
        <SelectList />
      </SelectContent>
    </Select>,
  );
  try {
    const trigger = view.root.querySelector<HTMLButtonElement>("#city-typeahead")!;
    const buttons = [...view.root.querySelectorAll<HTMLButtonElement>('[role="option"]')];
    const note = view.root.querySelector<HTMLInputElement>("#custom-note")!;
    // Multi-word search ("new y") skips disabled "New York", lands on "New Yard",
    // and Space during active search does not select or close.
    trigger.click();
    await Promise.resolve();
    expect(view.active()).toBe(buttons[0]);
    for (const ch of ["n", "e", "w"]) view.key(view.active()!, ch);
    const midSpace = view.key(view.active()!, " ");
    expect(midSpace.defaultPrevented).toBe(true);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(changes).toEqual([]);
    view.key(view.active()!, "y");
    expect(view.active()).toBe(buttons[2]);
    // No-match Space still prevents default so a native button cannot click on keyup.
    view.key(view.active()!, "z");
    const noMatchSpace = view.key(view.active()!, " ");
    expect(noMatchSpace.defaultPrevented).toBe(true);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(changes).toEqual([]);
    // After timeout, Space selects the highlighted option and closes.
    now += 701;
    view.key(view.active()!, " ");
    await Promise.resolve();
    expect(changes).toEqual(["ny"]);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    // Reopening resets typeahead buffer so pressing "a" matches "Alpha" instead of "ny za".
    // Repeated "a" cycles to "Alpine".
    now += 50;
    trigger.click();
    await Promise.resolve();
    view.key(view.active()!, "a");
    expect(view.active()).toBe(buttons[3]);
    view.key(view.active()!, "a");
    expect(view.active()).toBe(buttons[4]);
    // Close via Escape and immediately reopen with "a": buffer must be clean.
    view.key(view.active()!, "Escape");
    await Promise.resolve();
    now += 50;
    view.key(trigger, "a");
    await Promise.resolve();
    expect(view.active()).toBe(buttons[3]);
    // Arbitrary editable input and IME keyCode 229 are left untouched.
    note.focus();
    expect(view.key(note, "n").defaultPrevented).toBe(false);
    expect(view.key(note, " ").defaultPrevented).toBe(false);
    expect(view.active()).toBe(note);
    buttons[3]!.focus();
    expect(view.key(buttons[3]!, "a", { isComposing: true }).defaultPrevented).toBe(false);
    expect(view.key(buttons[3]!, "a", { keyCode: 229 }).defaultPrevented).toBe(false);
    expect(view.active()).toBe(buttons[3]);
    // Standalone Space on a freshly focused option (after arrow navigation) selects it.
    view.key(buttons[3]!, "ArrowDown");
    expect(view.active()).toBe(buttons[4]);
    view.key(buttons[4]!, " ");
    await Promise.resolve();
    expect(changes).toEqual(["ny", "alpine"]);
  } finally {
    clock.mockRestore();
    await view.unmount();
  }
});
