import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import {
  Dialog,
  DialogContent,
  DialogTrigger,
  DialogTitle,
  DialogDescription,
} from "../../../src/components/dialog";
import { createMeowtail } from "../../../src/registry";
import { defineMeowtailTheme } from "../../../src/theme";

function html(node: Parameters<ReturnType<typeof createWebRenderer>["renderToHtml"]>[0]) {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  return createWebRenderer(runtime).renderToHtml(node);
}

test("native dialog references custom content, title and description on the server", () => {
  const text = html(
    <Dialog>
      <DialogTrigger>Review</DialogTrigger>
      <DialogContent id="custom-dialog" keepMounted>
        <DialogTitle id="custom-title">Title</DialogTitle>
        <DialogDescription id="custom-description">Description</DialogDescription>
      </DialogContent>
    </Dialog>,
  );
  expect(text).toContain('aria-controls="custom-dialog"');
  expect(text).toContain('aria-labelledby="custom-title"');
  expect(text).toContain('aria-describedby="custom-description"');
  expect(text).toContain("<dialog");
});

test("a dialog with an aria-label and no trigger needs no generated id", () => {
  const text = html(
    <Dialog>
      <DialogContent keepMounted aria-label="Activity" />
    </Dialog>,
  );
  expect(text).toContain('aria-label="Activity"');
  expect(text).not.toContain('id="dialog-');
});

test("the trigger follows content even when rendered later", () => {
  const text = html(
    <Dialog>
      <DialogContent keepMounted>
        <DialogTitle>Title</DialogTitle>
      </DialogContent>
      <DialogTrigger>Review</DialogTrigger>
    </Dialog>,
  );
  const target = /aria-controls="([^"]+)"/.exec(text)?.[1];
  expect(target).toBeDefined();
  expect(text).toContain(`id="${target}"`);
});

test("dialog theme pads plain content and resets padding only for direct DialogPanel children", () => {
  const compact = defineMeowtailTheme().cssText.replace(/\s+/g, "");
  expect(compact).toContain(
    "width:min(380px,calc(100vw-48px));max-height:calc(100dvh-48px);padding:var(--ui-space-panel);",
  );
  expect(compact).toContain(
    ':has(>:where([data-slot="dialog-panel"],[data-meowcss-part~="dialog-panel"]):where(:scope,*)){padding:0;}',
  );
  expect(compact).not.toContain(
    ':where([data-slot="alert-dialog-content"],[data-meowcss-part~="alert-dialog-content"]):where(:scope,*){padding:var(--ui-space-panel);}',
  );
});
