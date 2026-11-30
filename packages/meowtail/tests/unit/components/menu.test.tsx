import { expect, test } from "bun:test";
import { createRuntime, h, type Props } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import {
  Menu,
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
import { checkSsrPurity } from "../pattern-kit";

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
