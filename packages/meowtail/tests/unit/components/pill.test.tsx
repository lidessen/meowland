import { expect, test } from "bun:test";
import { h, defaultRuntime } from "meowjsx";
import { renderToHtml } from "meowjsx/web";
import { Pill } from "../../../src/components/pill";
import { installMeowtail, meowtailComponents } from "../../../src/registry";

installMeowtail({ components: meowtailComponents }, defaultRuntime);
test("pill facts remain spans and actions use native buttons", () => {
  const fact = renderToHtml(<Pill active>Exit code 1</Pill>);
  expect(fact).toContain("<span");
  expect(fact).toContain('data-state="active"');
  const action = renderToHtml(
    <Pill onClick={() => {}} disabled aria-pressed="false">
      Filter
    </Pill>,
  );
  expect(action).toContain("<button");
  expect(action).toContain('type="button"');
  expect(action).toContain("disabled");
});
