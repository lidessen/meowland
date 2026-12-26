import { expect, spyOn, test } from "bun:test";
import { createRuntime, h, type Props } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { createAgentBridge } from "../../../src/agent/bridge";
import {
  Menu,
  createMenuController,
  MenuTrigger,
  MenuContent,
  MenuItem,
  MenuGroup,
  MenuGroupLabel,
  MenuSeparator,
  MenuSub,
  MenuSubTrigger,
  MenuSubContent,
} from "../../../src/components/menu";
import { Toolbar, ToolbarItem } from "../../../src/components/toolbar";
import { defineMeowtailTheme } from "../../../src/theme";
import { createMeowtail } from "../../../src/registry/factory";
import { checkSsrPurity } from "../pattern-kit";
import { mountComponent } from "./mount";

function press(element: Element, key: string, shiftKey = false) {
  const KeyboardEvent = element.ownerDocument.defaultView!.KeyboardEvent;
  const event = new KeyboardEvent("keydown", { key, shiftKey, bubbles: true, cancelable: true });
  element.dispatchEvent(event);
  return event.defaultPrevented;
}

test("menu renders groups, disabled items and nested menu semantics on the server", () => {
  const html = checkSsrPurity(() =>
    createWebRenderer(createRuntime()).renderToHtml(
      <Menu id="menu">
        <MenuTrigger>Actions</MenuTrigger>
        <MenuContent id="actions-list">
          <MenuGroup aria-label="File">
            <MenuGroupLabel>File</MenuGroupLabel>
            <MenuItem disabled>Blocked</MenuItem>
          </MenuGroup>
          <MenuSeparator />
          <MenuSub>
            <MenuSubTrigger>Export</MenuSubTrigger>
            <MenuSubContent>
              <MenuItem>Plain text</MenuItem>
            </MenuSubContent>
          </MenuSub>
        </MenuContent>
      </Menu>,
    ),
  );
  expect(html).toContain('aria-controls="actions-list"');
  expect(html).toContain('role="group"');
  expect(html).toContain('role="separator"');
  expect(html).toContain('role="menuitem"');
  expect(html).toContain("Plain text");
});

test("menu uses visible, enabled rows for edge focus, arrows and typeahead", async () => {
  const hidden = signal(true);
  const view = mountComponent(
    <Menu>
      <MenuTrigger id="actions">Actions</MenuTrigger>
      <MenuContent id="actions-list" dir="rtl">
        <MenuItem id="archive-legacy" hidden={hidden}>
          Archive legacy
        </MenuItem>
        <MenuItem id="archive">Archive</MenuItem>
        <MenuItem disabled>Duplicate</MenuItem>
        <MenuGroup inert>
          <MenuItem>Copy internal</MenuItem>
        </MenuGroup>
        <MenuItem id="copy">Copy</MenuItem>
      </MenuContent>
    </Menu>,
    createRuntime(),
    { popover: true },
  );
  try {
    const document = view.host.ownerDocument;
    const trigger = document.getElementById("actions")!;
    const content = document.getElementById("actions-list")!;
    const archive = document.getElementById("archive")!;
    const copy = document.getElementById("copy")!;
    trigger.focus();
    expect(press(trigger, "ArrowDown")).toBe(true);
    await Promise.resolve();
    expect(document.activeElement?.id).toBe("archive");
    expect(press(archive, "ArrowDown", true)).toBe(true);
    expect(document.activeElement?.id).toBe("copy");
    expect(press(copy, "a")).toBe(true);
    expect(document.activeElement?.id).toBe("archive");
    content.focus();
    expect(press(content, "ArrowUp")).toBe(true);
    expect(document.activeElement?.id).toBe("copy");
    content.focus();
    expect(press(content, "ArrowDown")).toBe(true);
    expect(document.activeElement?.id).toBe("archive");
    hidden.value = false;
    await Promise.resolve();
    expect(document.getElementById("archive-legacy")?.hasAttribute("hidden")).toBe(false);
    expect(press(archive, "Home")).toBe(true);
    expect(document.activeElement?.id).toBe("archive-legacy");
    expect(press(document.activeElement!, "End")).toBe(true);
    expect(document.activeElement?.id).toBe("copy");
  } finally {
    view.unmount();
  }
});

test("nested menu arrows stay with the active surface and close to its trigger", async () => {
  const view = mountComponent(
    <Menu>
      <MenuTrigger id="actions">Actions</MenuTrigger>
      <MenuContent>
        <MenuSub>
          <MenuSubTrigger id="formats">Export</MenuSubTrigger>
          <MenuSubContent>
            <MenuItem id="markdown">Markdown</MenuItem>
            <MenuItem id="plain">Plain text</MenuItem>
          </MenuSubContent>
        </MenuSub>
        <MenuItem id="copy">Copy</MenuItem>
      </MenuContent>
    </Menu>,
    createRuntime(),
    { popover: true },
  );
  try {
    const document = view.host.ownerDocument;
    const trigger = document.getElementById("actions")!;
    const formats = document.getElementById("formats")!;
    const markdown = document.getElementById("markdown")!;
    const plain = document.getElementById("plain")!;
    trigger.focus();
    press(trigger, "ArrowDown");
    await Promise.resolve();
    expect(document.activeElement?.id).toBe("formats");
    press(formats, "ArrowRight");
    await Promise.resolve();
    expect(document.activeElement?.id).toBe("markdown");
    press(markdown, "ArrowDown");
    expect(document.activeElement?.id).toBe("plain");
    press(plain, "ArrowDown");
    expect(document.activeElement?.id).toBe("markdown");
    press(markdown, "ArrowLeft");
    expect(document.activeElement?.id).toBe("formats");
    press(formats, "ArrowDown");
    expect(document.activeElement?.id).toBe("copy");
  } finally {
    view.unmount();
  }
});

test("pressing the root trigger while a submenu is open closes the whole tree", async () => {
  const view = mountComponent(
    <Menu>
      <MenuTrigger id="root-trigger">Actions</MenuTrigger>
      <MenuContent id="root-menu">
        <MenuSub>
          <MenuSubTrigger id="sub-trigger">Export</MenuSubTrigger>
          <MenuSubContent id="sub-menu">
            <MenuItem id="plain">Plain text</MenuItem>
          </MenuSubContent>
        </MenuSub>
      </MenuContent>
    </Menu>,
    createRuntime(),
    { popover: true },
  );
  try {
    const document = view.host.ownerDocument;
    const win = document.defaultView!;
    const trigger = document.getElementById("root-trigger")!;
    const subTrigger = document.getElementById("sub-trigger")!;
    const rootContent = document.getElementById("root-menu")!;
    const subContent = document.getElementById("sub-menu")!;
    const press = (target: Element) => {
      target.dispatchEvent(
        new win.PointerEvent("pointerdown", { bubbles: true }) as unknown as Event,
      );
      (target as HTMLElement).click();
    };
    press(trigger);
    await Promise.resolve();
    press(subTrigger);
    await Promise.resolve();
    expect(rootContent.matches(":popover-open")).toBe(true);
    expect(subContent.matches(":popover-open")).toBe(true);
    press(trigger);
    await Promise.resolve();
    expect(rootContent.matches(":popover-open")).toBe(false);
    expect(subContent.matches(":popover-open")).toBe(false);
  } finally {
    view.unmount();
  }
});

test("an approved agent item press keeps its source through both menu closures", async () => {
  const events: string[] = [];
  let approved = false;
  let click: Event | undefined;
  const view = mountComponent(
    <Menu
      defaultOpen
      onOpenChange={(open, details) => {
        events.push(`parent:${open}:${details.reason}:${details.source}:${details.event?.type}`);
      }}
    >
      <MenuTrigger>Actions</MenuTrigger>
      <MenuContent>
        <Menu
          defaultOpen
          onOpenChange={(open, details) => {
            events.push(
              `nested:${open}:${details.reason}:${details.source}:${details.event?.type}`,
            );
            click = details.event;
            click?.preventDefault();
          }}
        >
          <MenuTrigger>More creation options</MenuTrigger>
          <MenuContent>
            <MenuItem
              data-agent-confirm=""
              render={(props) => (
                <a {...props} href="#draft">
                  Save as draft
                </a>
              )}
              onAction={(details) => {
                events.push(`action:${details.reason}:${details.source}:${details.event?.type}`);
              }}
            />
          </MenuContent>
        </Menu>
      </MenuContent>
    </Menu>,
    createRuntime({ plugins: [createMeowtail()] }),
    { popover: true },
  );
  try {
    const bridge = createAgentBridge({ root: view.host, authorize: () => approved });
    const draft = bridge.query({ part: "menu-item", label: "Save as draft" })[0]!;
    expect(draft.confirm).toBe(true);
    const action = { targetRef: draft.ref, type: "press" };
    await expect(bridge.act(action)).rejects.toThrow("permission denied");
    expect(events).toEqual([]);
    approved = true;
    await expect(bridge.act(action)).resolves.toMatchObject({ source: "agent" });
    expect(events).toEqual([
      "action:imperative:agent:undefined",
      "nested:false:close-press:agent:click",
      "parent:false:close-press:agent:click",
    ]);
    expect(click?.defaultPrevented).toBe(true);
  } finally {
    view.unmount();
  }
});

test("a deferred submenu open leaves its sibling until the owner commits", async () => {
  const open = signal(false);
  const requested: boolean[] = [];
  const first = createMenuController();
  const second = createMenuController();
  const view = mountComponent(
    <Menu defaultOpen>
      <Menu controller={first} />
      <Menu controller={second} open={open} onOpenChange={(next) => requested.push(next)} />
    </Menu>,
  );
  try {
    expect(first.setOpen(true)).toBe(true);
    expect(first.isOpen()).toBe(true);
    expect(second.setOpen(true)).toBe(true);
    expect(requested).toEqual([true]);
    expect(first.isOpen()).toBe(true);
    expect(second.isOpen()).toBe(false);
    open.value = true;
    await Promise.resolve();
    expect(first.isOpen()).toBe(false);
    expect(second.isOpen()).toBe(true);
  } finally {
    view.unmount();
  }
});

test("committing a submenu open proposes sibling closure once even if vetoed", async () => {
  const open = signal(false);
  const proposals: string[] = [];
  const first = createMenuController();
  const second = createMenuController();
  const view = mountComponent(
    <Menu defaultOpen>
      <Menu
        controller={first}
        open={open}
        onOpenChange={(next, details) => {
          if (next) open.value = true;
          else {
            proposals.push(details.reason);
            details.cancel();
          }
        }}
      />
      <Menu controller={second} />
    </Menu>,
  );
  try {
    expect(first.setOpen(true)).toBe(true);
    await Promise.resolve();
    expect(second.setOpen(true)).toBe(true);
    await Promise.resolve();
    expect(proposals).toEqual(["close-press"]);
    expect(open.value).toBe(true);
  } finally {
    view.unmount();
  }
});

test("a deferred parent close leaves its child open until the owner commits", async () => {
  const open = signal(true);
  const requested: boolean[] = [];
  const parent = createMenuController();
  const child = createMenuController();
  const view = mountComponent(
    <Menu controller={parent} open={open} onOpenChange={(next) => requested.push(next)}>
      <Menu controller={child} />
    </Menu>,
  );
  try {
    expect(child.setOpen(true)).toBe(true);
    expect(parent.close()).toBe(true);
    expect(requested).toEqual([false]);
    expect(child.isOpen()).toBe(true);
    open.value = false;
    await Promise.resolve();
    expect(child.isOpen()).toBe(false);
  } finally {
    view.unmount();
  }
});

test("canceling an item action prevents its native default", () => {
  const runtime = createRuntime();
  let item: Props | undefined;
  runtime.use({
    render({ vnode }, next) {
      if (vnode.props.role === "menuitem") item = vnode.props;
      return next(vnode);
    },
  });
  createWebRenderer(runtime).renderToHtml(
    <Menu>
      <MenuContent>
        <MenuItem onAction={(details) => details.cancel()}>Action</MenuItem>
      </MenuContent>
    </Menu>,
  );
  let prevented = false;
  (item!.onClick as (event: MouseEvent) => void)({
    type: "click",
    detail: 1,
    preventDefault() {
      prevented = true;
    },
  } as MouseEvent);
  expect(prevented).toBe(true);
});

test("agent requests use the cancellable state path", async () => {
  const { createAgentBridge } = await import("../../../src/agent/bridge");
  const { mountComponent } = await import("./mount");
  const sources: string[] = [];
  const view = mountComponent(
    <Menu
      onOpenChange={(_next, details) => {
        sources.push(details.source);
        details.cancel();
      }}
    >
      <MenuTrigger>Actions</MenuTrigger>
      <MenuContent>
        <MenuItem>Action</MenuItem>
      </MenuContent>
    </Menu>,
  );
  const bridge = createAgentBridge({ root: view.host });
  const target = bridge.snapshot().find((node) => node.part === "menu")!;
  await expect(bridge.act({ targetRef: target.ref, type: "open" })).rejects.toThrow("refused");
  expect(sources).toEqual(["agent"]);
  const item = bridge.snapshot().find((node) => node.part === "menu-item")!;
  expect(item.actions).toContain("press");
  await expect(bridge.act({ targetRef: item.ref, type: "press" })).rejects.toThrow("refused");
  view.unmount();
});

test("controller opens, closes and toggles through the cancelable change path", async () => {
  const changes: string[] = [];
  const controller = createMenuController();
  let block = false;
  const view = mountComponent(
    <Menu
      controller={controller}
      onOpenChange={(open, details) => {
        changes.push(`${open}:${details.reason}:${details.source}`);
        if (block) details.cancel();
      }}
    >
      <MenuTrigger>Actions</MenuTrigger>
      <MenuContent>
        <MenuItem>Open</MenuItem>
      </MenuContent>
    </Menu>,
    createRuntime(),
    { popover: true },
  );
  try {
    expect(controller.isOpen()).toBe(false);
    expect(controller.close()).toBe(false);
    block = true;
    expect(controller.setOpen(true)).toBe(false);
    expect(controller.isOpen()).toBe(false);
    block = false;
    const result = controller.open();
    expect(controller.isOpen()).toBe(true);
    expect(controller.setOpen(true)).toBe(false);
    expect(controller.toggle()).toBe(true);
    expect(controller.isOpen()).toBe(false);
    expect(await result).toEqual({ reason: "imperative", source: "programmatic" });
    expect(changes).toEqual([
      "true:imperative:programmatic",
      "true:imperative:programmatic",
      "false:imperative:programmatic",
    ]);
  } finally {
    view.unmount();
  }
  expect(controller.setOpen(true)).toBe(false);
  expect(await controller.open()).toEqual({ reason: "unmount", source: "programmatic" });
});

test("controller select runs an open item by value through its action path", async () => {
  const controller = createMenuController();
  const actions: string[] = [];
  let block = false;
  const view = mountComponent(
    <Menu controller={controller}>
      <MenuTrigger>Actions</MenuTrigger>
      <MenuContent>
        <MenuItem
          value="rename"
          onAction={(details) => {
            actions.push(`rename:${details.reason}:${details.source}`);
            if (block) details.cancel();
          }}
        >
          Rename
        </MenuItem>
        <MenuItem
          value="delete"
          disabled
          onAction={() => {
            actions.push("delete");
          }}
        >
          Delete
        </MenuItem>
      </MenuContent>
    </Menu>,
    createRuntime(),
    { popover: true },
  );
  try {
    expect(controller.select("rename")).toBe(false);
    const closed = controller.open();
    expect(controller.select("missing")).toBe(false);
    expect(controller.select("delete")).toBe(false);
    block = true;
    expect(controller.select("rename")).toBe(false);
    expect(controller.isOpen()).toBe(true);
    block = false;
    expect(controller.select("rename")).toBe(true);
    expect(controller.isOpen()).toBe(false);
    expect(await closed).toEqual({ reason: "close-press", source: "programmatic" });
    expect(actions).toEqual(["rename:imperative:programmatic", "rename:imperative:programmatic"]);
  } finally {
    view.unmount();
  }
  expect(controller.select("rename")).toBe(false);
});

test("controller selection searches open submenus for a value", () => {
  const controller = createMenuController();
  const selected: string[] = [];
  const view = mountComponent(
    <Menu defaultOpen controller={controller}>
      <MenuContent>
        <MenuSub>
          <MenuSubTrigger id="local">Local actions</MenuSubTrigger>
          <MenuSubContent>
            <MenuItem
              value="save"
              onAction={() => {
                selected.push("local");
              }}
            >
              Save locally
            </MenuItem>
          </MenuSubContent>
        </MenuSub>
        <MenuSub>
          <MenuSubTrigger id="remote">Remote actions</MenuSubTrigger>
          <MenuSubContent>
            <MenuItem
              value="save"
              onAction={() => {
                selected.push("remote");
              }}
            >
              Save remotely
            </MenuItem>
          </MenuSubContent>
        </MenuSub>
      </MenuContent>
    </Menu>,
    createRuntime(),
    { popover: true },
  );
  try {
    expect(controller.select("save")).toBe(false);
    view.host.ownerDocument.getElementById("remote")!.click();
    expect(controller.select("save")).toBe(true);
    expect(controller.setOpen(true)).toBe(true);
    view.host.ownerDocument.getElementById("local")!.click();
    expect(controller.select("save")).toBe(true);
    expect(selected).toEqual(["remote", "local"]);
  } finally {
    view.unmount();
  }
});

test("menu item values are unique within a menu", () => {
  expect(() =>
    mountComponent(
      <Menu>
        <MenuTrigger>Actions</MenuTrigger>
        <MenuContent>
          <MenuItem value="same">One</MenuItem>
          <MenuItem value="same">Two</MenuItem>
        </MenuContent>
      </Menu>,
      createRuntime(),
      { popover: true },
    ),
  ).toThrow('Menu item value "same" is already in use');
});

test("a controlled menu reports acceptance once its owner is asked, and open settles on unmount", async () => {
  const open = signal(false);
  const controller = createMenuController();
  const asked: boolean[] = [];
  const view = mountComponent(
    <Menu open={open} controller={controller} onOpenChange={(next) => asked.push(next)}>
      <MenuTrigger>Actions</MenuTrigger>
      <MenuContent>
        <MenuItem>Open</MenuItem>
      </MenuContent>
    </Menu>,
    createRuntime(),
    { popover: true },
  );
  const result = controller.open();
  expect(asked).toEqual([true]);
  expect(controller.isOpen()).toBe(false);
  view.unmount();
  expect(await result).toEqual({ reason: "unmount", source: "programmatic" });
  const readOnly = mountComponent(
    <Menu open={open} controller={controller}>
      <MenuTrigger>Actions</MenuTrigger>
    </Menu>,
    createRuntime(),
    { popover: true },
  );
  expect(controller.setOpen(true)).toBe(false);
  readOnly.unmount();
});

test("an aborted open request closes the menu and settles as aborted", async () => {
  const controller = createMenuController();
  const view = mountComponent(
    <Menu controller={controller}>
      <MenuTrigger>Actions</MenuTrigger>
      <MenuContent>
        <MenuItem>Open</MenuItem>
      </MenuContent>
    </Menu>,
    createRuntime(),
    { popover: true },
  );
  try {
    const abort = new AbortController();
    const result = controller.open({ signal: abort.signal });
    expect(controller.isOpen()).toBe(true);
    abort.abort();
    expect(await result).toEqual({ reason: "abort", source: "programmatic" });
    expect(controller.isOpen()).toBe(false);
    abort.abort();
    expect(await controller.open({ signal: abort.signal })).toEqual({
      reason: "abort",
      source: "programmatic",
    });
  } finally {
    view.unmount();
  }
});

test("a menu inside a toolbar roves its own items and Escape returns to the toolbar trigger", async () => {
  const view = mountComponent(
    <Toolbar aria-label="Document actions">
      <ToolbarItem id="toolbar-act">Save</ToolbarItem>
      <Menu id="document-menu">
        <MenuTrigger id="document-trigger">Document</MenuTrigger>
        <MenuContent id="document-content">
          <MenuItem id="document-rename">Rename</MenuItem>
          <MenuItem id="document-duplicate">Duplicate</MenuItem>
        </MenuContent>
      </Menu>
    </Toolbar>,
    createRuntime(),
    { popover: true },
  );
  try {
    const document = view.host.ownerDocument;
    const trigger = document.getElementById("document-trigger")!;
    trigger.focus();
    trigger.click();
    await Promise.resolve();
    // Menu items rove the menu surface, not the toolbar's actions.
    expect(press(document.getElementById("document-rename")!, "ArrowDown")).toBe(true);
    expect(document.activeElement?.id).toBe("document-duplicate");
    // Escape closes the menu and hands focus back to the trigger inside the toolbar.
    expect(press(document.activeElement!, "Escape")).toBe(true);
    await Promise.resolve();
    expect(document.activeElement?.id).toBe("document-trigger");
    expect(trigger.getAttribute("tabindex")).toBe("0");
    // The toolbar's arrows keep moving along its own actions afterwards.
    expect(press(trigger, "ArrowRight")).toBe(true);
    expect(document.activeElement?.id).toBe("toolbar-act");
  } finally {
    view.unmount();
  }
});

test("menu styles align item text with the reading direction and keep shortcut hints intact", () => {
  const css = defineMeowtailTheme().cssText;
  // Logical start alignment keeps labels beside their icon when the menu inherits RTL.
  expect(/\[data-slot="menu-item"\][^{}]*\{[^}]*text-align: start;/.test(css)).toBe(true);
  // Long labels truncate inside the row instead of pushing shortcut hints out of the panel.
  expect(/\[data-slot="menu-label"\][^{}]*\{[^}]*min-width: 0;/.test(css)).toBe(true);
  expect(/\[data-slot="menu-label"\][^{}]*\{[^}]*text-overflow: ellipsis;/.test(css)).toBe(true);
  expect(/\[data-slot="menu-shortcut"\][^{}]*\{[^}]*white-space: nowrap;/.test(css)).toBe(true);
});

test("menu styles paint submenu chevrons, distinct open/focus states, and per-level icon alignment", () => {
  const css = defineMeowtailTheme().cssText.replace(/\s+/g, " ");
  // Per-level leading icon inset resets on every menu popup so nested levels stay isolated.
  expect(css).toContain("--menu-icon-inset: 0px;");
  expect(css).toContain("--menu-icon-inset: calc(var(--ui-icon-size) + var(--ui-space-group));");
  expect(css).toContain("padding-inline-start: calc(10px + var(--menu-icon-inset));");
  expect(css).not.toMatch(
    /\[data-slot="menu-content"\][^}]*:has\(\s*:where\(\[data-slot="menu-icon"/,
  );
  // Keep shortcut hints flush to the trailing edge even without a MenuLabel wrapper.
  expect(
    /\[data-slot="menu-shortcut"\][^{}]*\{[^}]*flex: none; margin-inline-start: auto;/.test(css),
  ).toBe(true);
  // Submenu chevrons attach only to submenu menu-items, skip custom chevrons, and mirror in RTL.
  expect(css).toContain(
    '[aria-haspopup="menu"]:not(:has(> :is([data-icon="chevron-right"], [data-icon="chevron-left"])',
  );
  expect(css).not.toMatch(/\[data-slot="menu-trigger"\][^{]*::after/);
  expect(css).toContain(
    "mask: var(--ui-glyph-chevron) center / var(--ui-icon-small) var(--ui-icon-small) no-repeat;",
  );
  expect(css).toContain(":dir(rtl)::after { transform: scaleX(-1); }");
  expect(css).toMatch(/\[data-slot="menu-shortcut"\][^{]*::after \{ margin-inline-start: 0; \}/);
  // Open parent rows keep subtle feedback; keyboard focus uses accent/danger fills without an outline.
  expect(css).toContain(
    '[aria-haspopup="menu"]:is([data-open], [aria-expanded="true"]):not(:disabled, [aria-disabled="true"]):not(:focus-visible) { background: var(--ui-state-hover); }',
  );
  expect(css).toContain(
    ':focus-visible:not(:disabled, [aria-disabled="true"]) { background: var(--ui-accent-selected); outline: none; }',
  );
  expect(css).toContain(
    '[data-danger="true"]:focus-visible:not(:disabled, [aria-disabled="true"]) { background: color-mix(in srgb, var(--ui-status-danger) 17%, transparent); }',
  );
  // Hovering a focused row must not override its focus accent or danger fill.
  expect(css).not.toContain(":focus-visible:hover");
  // Hovering another row while keyboard focus is inside the menu uses lighter feedback without overriding open parent triggers.
  expect(css).toContain(
    ':has(:where([data-slot="menu-item"],[data-meowcss-part~="menu-item"]):where(:scope,*):focus-visible:not(:disabled, [aria-disabled="true"])) :where([data-slot="menu-item"],[data-meowcss-part~="menu-item"]):where(:scope,*):hover:not(:disabled, [aria-disabled="true"]):not(:focus-visible, [aria-haspopup="menu"]:is([data-open], [aria-expanded="true"])) { background: color-mix(in srgb, var(--ui-state-hover) 50%, transparent); }',
  );
  expect(css).toContain(
    '[data-danger="true"]:hover:not(:disabled, [aria-disabled="true"]):not(:focus-visible) { background: color-mix(in srgb, var(--ui-status-danger) 5%, transparent); }',
  );
  // Forced colors preserve submenu arrows, open parent vs focus distinction, and readable disabled state.
  expect(css).toContain("background-color: CanvasText;");
  expect(css).toContain("background-color: GrayText;");
  expect(css).toContain(
    '[aria-haspopup="menu"]:is([data-open], [aria-expanded="true"]):not(:disabled, [aria-disabled="true"]):not(:focus-visible) { outline: 1px solid CanvasText; outline-offset: -1px; }',
  );
  expect(css).toContain(
    ':focus-visible:not(:disabled, [aria-disabled="true"]) { outline: 2px solid Highlight; outline-offset: -2px; }',
  );
});

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

test("submenu ignores touch hover events while preserving mouse hover open and close", async () => {
  const view = mountComponent(
    <Menu>
      <MenuTrigger id="actions">Actions</MenuTrigger>
      <MenuContent>
        <MenuSub>
          <MenuSubTrigger id="formats">Export format</MenuSubTrigger>
          <MenuSubContent>
            <MenuItem id="markdown">Markdown</MenuItem>
          </MenuSubContent>
        </MenuSub>
      </MenuContent>
    </Menu>,
    createRuntime(),
    { popover: true },
  );
  try {
    const document = view.host.ownerDocument;
    const Pointer = document.defaultView!.PointerEvent;
    const rootTrigger = document.getElementById("actions")!;
    const branch = document.querySelector<HTMLElement>('[data-slot="menu-branch"]')!;
    const trigger = document.getElementById("formats")!;

    rootTrigger.focus();
    press(rootTrigger, "ArrowDown");
    await Promise.resolve();
    expect(document.activeElement?.id).toBe("formats");

    branch.dispatchEvent(new Pointer("pointerenter", { pointerType: "touch" }));
    await Promise.resolve();
    expect(trigger.getAttribute("aria-expanded")).toBe("false");

    // Touch tap fires pointerleave(touch) right before click; the submenu must stay open.
    branch.dispatchEvent(new Pointer("pointerleave", { pointerType: "touch" }));
    trigger.click();
    await Promise.resolve();
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    await wait(240);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");

    press(document.getElementById("markdown")!, "ArrowLeft");
    await Promise.resolve();
    expect(trigger.getAttribute("aria-expanded")).toBe("false");

    branch.dispatchEvent(new Pointer("pointerenter", { pointerType: "mouse" }));
    await Promise.resolve();
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    branch.dispatchEvent(new Pointer("pointerleave", { pointerType: "mouse" }));
    await wait(240);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
  } finally {
    view.unmount();
  }
});

test("submenu opened by click or keyboard stays open when mouse leaves its branch", async () => {
  const view = mountComponent(
    <Menu>
      <MenuTrigger id="actions">Actions</MenuTrigger>
      <MenuContent>
        <MenuSub>
          <MenuSubTrigger id="formats">Export format</MenuSubTrigger>
          <MenuSubContent>
            <MenuItem id="markdown">Markdown</MenuItem>
          </MenuSubContent>
        </MenuSub>
      </MenuContent>
    </Menu>,
    createRuntime(),
    { popover: true },
  );
  try {
    const document = view.host.ownerDocument;
    const Pointer = document.defaultView!.PointerEvent;
    const rootTrigger = document.getElementById("actions")!;
    const branch = document.querySelector<HTMLElement>('[data-slot="menu-branch"]')!;
    const trigger = document.getElementById("formats")!;
    const markdown = document.getElementById("markdown")!;

    rootTrigger.focus();
    press(rootTrigger, "ArrowDown");
    await Promise.resolve();
    expect(document.activeElement?.id).toBe("formats");

    // Opened via keyboard ArrowRight, then hovered and left by mouse.
    press(trigger, "ArrowRight");
    await Promise.resolve();
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    branch.dispatchEvent(new Pointer("pointerenter", { pointerType: "mouse" }));
    branch.dispatchEvent(new Pointer("pointerleave", { pointerType: "mouse" }));
    await wait(240);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    press(markdown, "ArrowLeft");
    await Promise.resolve();
    expect(trigger.getAttribute("aria-expanded")).toBe("false");

    // Hovered open on desktop, then clicked before mouse leaves.
    branch.dispatchEvent(new Pointer("pointerenter", { pointerType: "mouse" }));
    await Promise.resolve();
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    trigger.click();
    await Promise.resolve();
    branch.dispatchEvent(new Pointer("pointerleave", { pointerType: "mouse" }));
    await wait(240);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    press(markdown, "ArrowLeft");
    await Promise.resolve();
    expect(trigger.getAttribute("aria-expanded")).toBe("false");

    // Hovered open, then entered via keyboard ArrowRight before mouse leaves.
    branch.dispatchEvent(new Pointer("pointerenter", { pointerType: "mouse" }));
    await Promise.resolve();
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    press(trigger, "ArrowRight");
    await Promise.resolve();
    branch.dispatchEvent(new Pointer("pointerleave", { pointerType: "mouse" }));
    await wait(240);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
  } finally {
    view.unmount();
  }
});

test("menu handles multi-word typeahead across buttons and links, prevents no-match Space click, and resets on close", async () => {
  let now = 2000;
  const clock = spyOn(Date, "now").mockImplementation(() => now);
  const actions: string[] = [];
  const view = mountComponent(
    <Menu>
      <MenuTrigger id="places">Places</MenuTrigger>
      <MenuContent id="places-list">
        <MenuItem
          id="new-jersey"
          onAction={() => {
            actions.push("nj");
          }}
        >
          New Jersey
        </MenuItem>
        <MenuItem
          id="new-disabled"
          disabled
          onAction={() => {
            actions.push("disabled");
          }}
        >
          New Yard
        </MenuItem>
        <MenuItem
          id="new-aria-disabled"
          aria-disabled="true"
          onAction={() => {
            actions.push("aria");
          }}
        >
          New Yacht
        </MenuItem>
        <MenuItem
          id="new-york"
          onAction={() => {
            actions.push("ny");
          }}
          render={(props) => (
            <a {...props} href="#ny">
              New York
            </a>
          )}
        />
        <MenuItem
          id="alpha"
          onAction={() => {
            actions.push("alpha");
          }}
        >
          Alpha
        </MenuItem>
        <MenuItem
          id="alpine"
          onAction={() => {
            actions.push("alpine");
          }}
        >
          Alpine
        </MenuItem>
        <input id="menu-note" type="text" />
      </MenuContent>
    </Menu>,
    createRuntime(),
    { popover: true },
  );
  try {
    const document = view.host.ownerDocument;
    const KeyboardEvent = document.defaultView!.KeyboardEvent;
    const fire = (target: Element, key: string, extra: KeyboardEventInit = {}) => {
      const event = new KeyboardEvent("keydown", {
        key,
        bubbles: true,
        cancelable: true,
        ...extra,
      });
      target.dispatchEvent(event);
      return event;
    };
    const trigger = document.getElementById("places")!;
    const nj = document.getElementById("new-jersey")!;
    const ny = document.getElementById("new-york")!;
    const alpha = document.getElementById("alpha")!;
    const alpine = document.getElementById("alpine")!;
    const note = document.getElementById("menu-note")!;
    // Multi-word search ("new y") skips disabled/aria-disabled items and focuses <a href>.
    trigger.focus();
    fire(trigger, "ArrowDown");
    await Promise.resolve();
    expect(document.activeElement).toBe(nj);
    for (const ch of ["n", "e", "w"]) fire(document.activeElement!, ch);
    expect(fire(nj, " ").defaultPrevented).toBe(true);
    expect(actions).toEqual([]);
    fire(nj, "y");
    expect(document.activeElement).toBe(ny);
    // Active typeahead Space on <a href> must not activate the link.
    expect(fire(ny, " ").defaultPrevented).toBe(true);
    expect(actions).toEqual([]);
    // No-match Space on both <a> and <button> prevents default to block activation.
    fire(ny, "z");
    expect(fire(ny, " ").defaultPrevented).toBe(true);
    expect(actions).toEqual([]);
    nj.focus();
    expect(fire(nj, " ").defaultPrevented).toBe(true);
    expect(actions).toEqual([]);
    // After timeout, Space activates the focused <a href> and closes the menu.
    ny.focus();
    now += 501;
    expect(fire(ny, " ").defaultPrevented).toBe(true);
    await Promise.resolve();
    expect(actions).toEqual(["ny"]);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    // Reopening resets the buffer; repeated "a" cycles Alpha -> Alpine -> Alpha.
    now += 50;
    fire(trigger, "ArrowDown");
    await Promise.resolve();
    fire(document.activeElement!, "a");
    expect(document.activeElement).toBe(alpha);
    fire(document.activeElement!, "a");
    expect(document.activeElement).toBe(alpine);
    // Arrow navigation resets active typeahead so an immediately following Space activates.
    fire(alpine, "ArrowUp");
    expect(document.activeElement).toBe(alpha);
    // Editable target and IME composition (isComposing / keyCode 229) are ignored.
    note.focus();
    expect(fire(note, "a").defaultPrevented).toBe(false);
    expect(fire(note, " ").defaultPrevented).toBe(false);
    ny.focus();
    expect(fire(ny, " ", { isComposing: true }).defaultPrevented).toBe(false);
    expect(fire(ny, " ", { keyCode: 229 }).defaultPrevented).toBe(false);
    expect(actions).toEqual(["ny"]);
    // Standalone Space after ArrowUp activates the focused <a href> link.
    expect(fire(ny, " ").defaultPrevented).toBe(true);
    expect(actions).toEqual(["ny", "ny"]);
  } finally {
    clock.mockRestore();
    view.unmount();
  }
});
