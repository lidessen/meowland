import { expect, test } from "bun:test";
import { h, defaultRuntime } from "meowjsx";
import { renderToHtml } from "meowjsx/web";
import { Toggle, createToggleController } from "../../../src/components/toggle";
import { createMeowtail } from "../../../src/registry";
import { mountComponent } from "./mount";

defaultRuntime.use(createMeowtail());
test("pill facts remain spans and actions use native buttons", () => {
  const fact = renderToHtml(<Toggle>Exit code 1</Toggle>);
  expect(fact).toContain("<span");
  expect(fact).not.toContain("aria-pressed");
  const action = renderToHtml(
    <Toggle defaultPressed={false} disabled>
      Filter
    </Toggle>,
  );
  expect(action).toContain("<button");
  expect(action).toContain('type="button"');
  expect(action).toContain("disabled");
});

test("Toggle controller changes the same pressed state and respects cancellation", async () => {
  const controller = createToggleController();
  let accepted = false;
  const view = mountComponent(
    <Toggle
      controller={controller}
      onPressedChange={(_value, details) => {
        if (!accepted) details.cancel();
      }}
    >
      Filter
    </Toggle>,
  );
  try {
    expect(controller.toggle()).toBe(false);
    accepted = true;
    expect(controller.setPressed(true)).toBe(true);
    expect(controller.setPressed(true)).toBe(false);
    await Promise.resolve();
    expect(view.host.querySelector("button")?.getAttribute("aria-pressed")).toBe("true");
    expect(view.host.querySelector("button")?.hasAttribute("data-pressed")).toBe(true);
  } finally {
    view.unmount();
  }
});

test("an aria-disabled Toggle blocks activation and controller writes", () => {
  const controller = createToggleController();
  let changes = 0;
  const view = mountComponent(
    <Toggle
      controller={controller}
      aria-disabled="true"
      onPressedChange={() => changes++}
      render={(props) => <button {...props} />}
    >
      Locked filter
    </Toggle>,
  );
  try {
    view.host.querySelector("button")!.click();
    expect(controller.toggle()).toBe(false);
    expect(controller.isPressed()).toBe(false);
    expect(changes).toBe(0);
  } finally {
    view.unmount();
  }
});
