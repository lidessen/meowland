import { expect, test } from "bun:test";
import { createRuntime, h, type Props } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import {
  ContextMenu,
  ContextMenuTrigger,
  MenuContent,
  MenuItem,
  createContextMenuController,
} from "../../../src";
import { createMeowtail } from "../../../src/registry";
import { useMenuScope } from "../../../src/components/menu";
import { mountComponent } from "./mount";

test("context menu opens from the surface and shares menu semantics", () => {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  let surface: Props | undefined;
  const events: string[] = [];
  runtime.use({
    render({ vnode }, next) {
      if (typeof vnode.props.onContextMenu === "function") surface = vnode.props;
      return next(vnode);
    },
  });
  const html = createWebRenderer(runtime).renderToHtml(
    <ContextMenu id="file-actions" onOpenChange={(open) => events.push(String(open))}>
      <ContextMenuTrigger>Region</ContextMenuTrigger>
      <MenuContent>
        <MenuItem>Open</MenuItem>
      </MenuContent>
    </ContextMenu>,
  );
  expect(html).toContain('data-slot="context-menu"');
  expect(html).toContain('role="menu"');
  expect(surface?.["aria-haspopup"]).toBe("menu");
  let prevented = false;
  (surface!.onContextMenu as (event: MouseEvent) => void)({
    type: "contextmenu",
    clientX: 24,
    clientY: 48,
    preventDefault() {
      prevented = true;
    },
  } as MouseEvent);
  expect(events).toEqual(["true"]);
  expect(prevented).toBe(true);
});

test("keyboard context menu entry focuses the first available action", async () => {
  const view = mountComponent(
    <ContextMenu>
      <ContextMenuTrigger id="region" tabIndex={0}>
        Region
      </ContextMenuTrigger>
      <MenuContent>
        <MenuItem hidden>Hidden action</MenuItem>
        <MenuItem id="open">Open</MenuItem>
      </MenuContent>
    </ContextMenu>,
    createRuntime(),
    { popover: true },
  );
  try {
    const document = view.host.ownerDocument;
    const region = document.getElementById("region")!;
    region.focus();
    const event = new document.defaultView!.KeyboardEvent("keydown", {
      key: "F10",
      shiftKey: true,
      bubbles: true,
      cancelable: true,
    });
    region.dispatchEvent(event);
    await Promise.resolve();
    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement?.id).toBe("open");
  } finally {
    view.unmount();
  }
});

test("a primary press on the uncovered trigger closes while secondary press and child clicks are preserved", async () => {
  const events: string[] = [];
  const clicks: string[] = [];
  const view = mountComponent(
    <ContextMenu onOpenChange={(open, details) => events.push(`${open}:${details.reason}`)}>
      <ContextMenuTrigger id="region">
        <button id="child" type="button" onClick={() => clicks.push("child")}>
          Child
        </button>
      </ContextMenuTrigger>
      <MenuContent>
        <MenuItem>Open</MenuItem>
      </MenuContent>
    </ContextMenu>,
    createRuntime(),
    { popover: true },
  );
  try {
    const document = view.host.ownerDocument;
    const win = document.defaultView!;
    const region = document.getElementById("region")!;
    const child = document.getElementById("child")!;
    region.dispatchEvent(
      new win.MouseEvent("contextmenu", {
        clientX: 24,
        clientY: 48,
        bubbles: true,
        cancelable: true,
      }),
    );
    await Promise.resolve();
    expect(events).toEqual(["true:trigger-press"]);
    child.dispatchEvent(new win.PointerEvent("pointerdown", { bubbles: true, button: 2 }));
    await Promise.resolve();
    expect(events).toEqual(["true:trigger-press"]);
    expect(region.getAttribute("aria-expanded")).toBe("true");
    child.dispatchEvent(new win.PointerEvent("pointerdown", { bubbles: true, button: 0 }));
    await Promise.resolve();
    expect(events).toEqual(["true:trigger-press", "false:outside-press"]);
    expect(region.getAttribute("aria-expanded")).toBe("false");
    child.dispatchEvent(new win.MouseEvent("click", { bubbles: true }));
    expect(clicks).toEqual(["child"]);
  } finally {
    view.unmount();
  }
});

test("a controlled context menu can refuse primary trigger press dismissal", async () => {
  const events: string[] = [];
  let refuse = true;
  const view = mountComponent(
    <ContextMenu
      onOpenChange={(open, details) => {
        events.push(`${open}:${details.reason}`);
        if (!open && refuse) details.cancel();
      }}
    >
      <ContextMenuTrigger id="region">Region</ContextMenuTrigger>
      <MenuContent>
        <MenuItem>Open</MenuItem>
      </MenuContent>
    </ContextMenu>,
    createRuntime(),
    { popover: true },
  );
  try {
    const document = view.host.ownerDocument;
    const win = document.defaultView!;
    const region = document.getElementById("region")!;
    region.dispatchEvent(
      new win.MouseEvent("contextmenu", {
        clientX: 24,
        clientY: 48,
        bubbles: true,
        cancelable: true,
      }),
    );
    await Promise.resolve();
    region.dispatchEvent(new win.PointerEvent("pointerdown", { bubbles: true, button: 0 }));
    await Promise.resolve();
    expect(events).toEqual(["true:trigger-press", "false:outside-press"]);
    expect(region.getAttribute("aria-expanded")).toBe("true");
    refuse = false;
    region.dispatchEvent(new win.PointerEvent("pointerdown", { bubbles: true, button: 0 }));
    await Promise.resolve();
    expect(events).toEqual(["true:trigger-press", "false:outside-press", "false:outside-press"]);
    expect(region.getAttribute("aria-expanded")).toBe("false");
  } finally {
    view.unmount();
  }
});

test("context menu controller opens it at an anchor through the cancelable change path", async () => {
  const controller = createContextMenuController();
  const changes: string[] = [];
  let refuse = true;
  const view = mountComponent(
    <ContextMenu
      controller={controller}
      onOpenChange={(open, details) => {
        changes.push(`${open}:${details.reason}`);
        if (refuse) details.cancel();
      }}
    >
      <ContextMenuTrigger>Region</ContextMenuTrigger>
      <MenuContent>
        <MenuItem>Open</MenuItem>
      </MenuContent>
    </ContextMenu>,
    createRuntime(),
    { popover: true },
  );
  try {
    expect(controller.setOpen(true)).toBe(false);
    expect(controller.isOpen()).toBe(false);
    refuse = false;
    const result = controller.open({ anchor: { x: 24, y: 48 } });
    expect(controller.isOpen()).toBe(true);
    expect(controller.close()).toBe(true);
    expect(await result).toEqual({ reason: "imperative", source: "programmatic" });
    expect(changes).toEqual(["true:imperative", "true:imperative", "false:imperative"]);
  } finally {
    view.unmount();
  }
});

test("a pre-aborted or refused controller open preserves the context menu point", async () => {
  const controller = createContextMenuController();
  let refuse = false;
  let scope: ReturnType<typeof useMenuScope> | undefined;
  const AnchorProbe = () => {
    scope = useMenuScope();
    return null;
  };
  const view = mountComponent(
    <ContextMenu
      controller={controller}
      onOpenChange={(next, details) => {
        if (next && refuse) details.cancel();
      }}
    >
      <ContextMenuTrigger id="region">Region</ContextMenuTrigger>
      <MenuContent>
        <MenuItem>Open</MenuItem>
      </MenuContent>
      <AnchorProbe />
    </ContextMenu>,
    createRuntime(),
    { popover: true },
  );
  try {
    const document = view.host.ownerDocument;
    const event = new document.defaultView!.MouseEvent("contextmenu", {
      clientX: 24,
      clientY: 48,
      bubbles: true,
      cancelable: true,
    });
    document.getElementById("region")!.dispatchEvent(event);
    expect(scope?.point).toEqual({ x: 24, y: 48 });
    const anchor = { x: 96, y: 120 };
    expect(await controller.open({ anchor, signal: AbortSignal.abort() })).toEqual({
      reason: "abort",
      source: "programmatic",
    });
    expect(scope?.point).toEqual({ x: 24, y: 48 });
    expect(scope?.imperativeAnchor).toBeUndefined();
    expect(controller.close()).toBe(true);
    refuse = true;
    expect(await controller.open({ anchor })).toEqual({
      reason: "imperative",
      source: "programmatic",
    });
    expect(scope?.point).toEqual({ x: 24, y: 48 });
    expect(scope?.imperativeAnchor).toBeUndefined();
  } finally {
    view.unmount();
  }
});
