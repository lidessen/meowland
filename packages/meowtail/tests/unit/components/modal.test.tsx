import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "../../../src/components/dialog";
import { createMeowtail } from "../../../src/registry";

function html(node: Parameters<ReturnType<typeof createWebRenderer>["renderToHtml"]>[0]) {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  return createWebRenderer(runtime).renderToHtml(node);
}

test("closed native dialog keeps named content when explicitly retained", () => {
  const value = html(
    <Dialog id="rename-workspace" open={false}>
      <DialogContent keepMounted>
        <DialogTitle>Rename workspace</DialogTitle>
        <DialogDescription>The name appears in the sidebar.</DialogDescription>
        <p>Body copy stays inside the review.</p>
        <DialogClose aria-label="Dismiss review">Close</DialogClose>
      </DialogContent>
    </Dialog>,
  );
  expect(value).toContain('aria-labelledby="rename-workspace-title"');
  expect(value).toContain('aria-describedby="rename-workspace-description"');
  expect(value).toContain('aria-label="Dismiss review"');
  expect(value).not.toMatch(/<dialog[^>]*\sopen[\s>]/);
  expect(value).toContain("Body copy stays inside the review.");
});

test("a closed dialog unmounts its content unless keepMounted is requested", () => {
  expect(
    html(
      <Dialog>
        <DialogContent>
          <DialogTitle>Hidden</DialogTitle>
        </DialogContent>
      </Dialog>,
    ),
  ).not.toContain("<dialog");
});
