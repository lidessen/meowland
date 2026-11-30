import { expect, test } from "bun:test";
import { createRuntime, h, type Props } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import {
  ContextMenu,
  ContextMenuTrigger,
  MenuContent,
  MenuItem,
  createMeowtail,
} from "../../../src/index";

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
