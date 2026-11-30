import { expect, test } from "bun:test";
import { h, defaultRuntime } from "meowjsx";
import { renderToHtml } from "meowjsx/web";
import { Pill, createPillController } from "../../../src/components/pill";
import { createMeowtail } from "../../../src/registry";
import { mountComponent } from "./mount";

defaultRuntime.use(createMeowtail());
test("pill facts remain spans and actions use native buttons", () => {
  const fact = renderToHtml(<Pill>Exit code 1</Pill>);
  expect(fact).toContain("<span");
  expect(fact).not.toContain("aria-pressed");
  const action = renderToHtml(
    <Pill defaultPressed={false} disabled>
      Filter
    </Pill>,
  );
  expect(action).toContain("<button");
  expect(action).toContain('type="button"');
  expect(action).toContain("disabled");
});

test("Pill controller changes the same pressed state and respects cancellation", async () => {
  const controller = createPillController();
  let accepted = false;
  const view = mountComponent(
    <Pill
      controller={controller}
      onPressedChange={(_value, details) => {
        if (!accepted) details.cancel();
      }}
    >
      Filter
    </Pill>,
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
