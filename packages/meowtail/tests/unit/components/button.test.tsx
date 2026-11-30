import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { mapSignal, signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { Button, createButtonController } from "../../../src/components/button";
import { createMeowtail } from "../../../src/registry";
import { mountComponent } from "./mount";

test("Button keeps form semantics by default and applies the same parts to navigation", () => {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const web = createWebRenderer(runtime);
  const submit = web.renderToHtml(<Button type="submit">Submit</Button>);
  const destination = web.renderToHtml(
    <Button size="large" render={(props) => <a {...props} href="/guide/" />}>
      Guide
    </Button>,
  );
  const inactive = web.renderToHtml(
    <Button
      disabled={signal(true)}
      render={(props, state) => (
        <a
          {...props}
          role="link"
          href={mapSignal(state.disabled, (value) => (value ? undefined : "/guide/"))}
        />
      )}
    >
      Unavailable
    </Button>,
  );
  expect(submit).toMatch(/<button[^>]*type="submit"/);
  expect(destination).toMatch(/<a[^>]*href="\/guide\/"/);
  expect(destination).toContain('data-slot="button"');
  expect(destination).not.toContain("type=");
  expect(inactive).toContain('role="link"');
  expect(inactive).toContain('aria-disabled="true"');
  expect(inactive).not.toContain("href=");
});

test("Button actions keep focus while pending and a controller respects cancellation", async () => {
  const controller = createButtonController();
  const disabled = signal(false);
  const calls: string[] = [];
  const action = Promise.withResolvers<void>();
  let allow = false;
  const view = mountComponent(
    <Button
      controller={controller}
      disabled={disabled}
      onAction={(details) => {
        calls.push(details.source);
        if (!allow) return details.cancel();
        return action.promise;
      }}
    >
      Apply
    </Button>,
  );
  try {
    const button = view.host.querySelector("button")!;
    expect(controller.focus()).toBe(true);
    expect(controller.press()).toBe(false);
    allow = true;
    expect(controller.press()).toBe(true);
    expect(controller.press()).toBe(false);
    await Promise.resolve();
    expect(button.hasAttribute("data-pending")).toBe(true);
    expect(button.ownerDocument.activeElement).toBe(button);
    action.reject(new Error("Rejected"));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(button.hasAttribute("data-error")).toBe(true);
    expect(button.hasAttribute("data-pending")).toBe(false);
    expect(
      button.ownerDocument.querySelector('[data-meowtail-announcer] [role="alert"]')?.textContent,
    ).toBe("Action failed.");
    disabled.value = true;
    expect(controller.press()).toBe(false);
    expect(calls).toEqual(["programmatic", "programmatic"]);
  } finally {
    view.unmount();
  }
  expect(controller.press()).toBe(false);
});
