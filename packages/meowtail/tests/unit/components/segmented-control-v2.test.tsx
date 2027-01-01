import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { createMeowtail } from "../../../src/registry";
import { segmentedControlStyles } from "../../../src/theme/components/segmented-control.styles";
import { uiTokens } from "../../../src/theme";
import {
  RadioGroup,
  RadioGroupItem,
  RadioGroupItemLabel,
  RadioGroupLabel,
} from "../../../src/components/radio-group";
import {
  SegmentedControl,
  SegmentedControlItem,
  SegmentedControlItemCount,
  SegmentedControlItemLabel,
  SegmentedControlLabel,
  SegmentedControlList,
  createSegmentedControlController,
} from "../../../src/components/segmented-control";
import { createAgentBridge } from "../../../src/agent/bridge";
import { mountComponent } from "./mount";

test("segmented and ordinary radio groups retain separate parts and native names in static HTML", () => {
  const runtime = createRuntime({ plugins: [createMeowtail()] });
  const html = createWebRenderer(runtime).renderToHtml(
    <div>
      <SegmentedControl name="view" defaultValue="list">
        <SegmentedControlLabel>View</SegmentedControlLabel>
        <SegmentedControlList>
          <SegmentedControlItem value="list">
            <SegmentedControlItemLabel>
              List<SegmentedControlItemCount>2</SegmentedControlItemCount>
            </SegmentedControlItemLabel>
          </SegmentedControlItem>
          <SegmentedControlItem value="grid">
            <SegmentedControlItemLabel>Grid</SegmentedControlItemLabel>
          </SegmentedControlItem>
        </SegmentedControlList>
      </SegmentedControl>
      <RadioGroup name="ordinary">
        <RadioGroupLabel>Ordinary</RadioGroupLabel>
        <RadioGroupItem value="one">
          <RadioGroupItemLabel>One</RadioGroupItemLabel>
        </RadioGroupItem>
      </RadioGroup>
    </div>,
  );
  expect(html).toContain('data-slot="segmented-control"');
  expect(html).toContain('data-slot="segmented-control-item"');
  expect(html).toContain('data-slot="radio-group"');
  expect(html).toContain('data-slot="radio-group-item"');
  expect(html).toContain('name="view"');
  expect(html).toContain('value="list" checked');
  expect(html).toContain('aria-labelledby="radio-group-item-label-');
  expect(html).toContain('List<span data-slot="segmented-control-count"> 2</span>');
});

test("controller and agent writes respect disabled items, read-only state, and change cancellation", async () => {
  const controller = createSegmentedControlController();
  const readOnly = signal(false);
  const changes: string[] = [];
  const view = mountComponent(
    <SegmentedControl
      name="view"
      defaultValue="list"
      controller={controller}
      readOnly={readOnly}
      onValueChange={(value, details) => {
        changes.push(`${value}:${details.reason}:${details.source}`);
        if (value === "board") details.cancel();
      }}
    >
      <SegmentedControlLabel>View</SegmentedControlLabel>
      <SegmentedControlList>
        {["list", "grid", "board"].map((value) => (
          <SegmentedControlItem value={value}>
            <SegmentedControlItemLabel>{value}</SegmentedControlItemLabel>
          </SegmentedControlItem>
        ))}
        <SegmentedControlItem value="locked" disabled>
          <SegmentedControlItemLabel>locked</SegmentedControlItemLabel>
        </SegmentedControlItem>
      </SegmentedControlList>
    </SegmentedControl>,
  );
  try {
    expect(controller.getValue()).toBe("list");
    expect(controller.setValue("list")).toBe(false);
    expect(controller.setValue("locked")).toBe(false);
    expect(controller.setValue("board")).toBe(false);
    expect(controller.setValue("grid")).toBe(true);
    expect(controller.getValue()).toBe("grid");
    const bridge = createAgentBridge({ root: view.host, authorize: () => true });
    const group = bridge.query({ part: "segmented-control" })[0]!;
    expect(group.actions).toContain("setValue");
    readOnly.value = true;
    expect(controller.setValue("list")).toBe(false);
    await Promise.resolve();
    await expect(
      bridge.act({ targetRef: group.ref, type: "setValue", value: "list" }),
    ).rejects.toThrow("refused");
    expect(controller.getValue()).toBe("grid");
    readOnly.value = false;
    await Promise.resolve();
    await bridge.act({ targetRef: group.ref, type: "setValue", value: "list" });
    await expect(
      bridge.act({ targetRef: group.ref, type: "setValue", value: "board" }),
    ).rejects.toThrow("refused");
    expect(changes).toEqual([
      "board:imperative:programmatic",
      "grid:imperative:programmatic",
      "list:imperative:agent",
      "board:imperative:agent",
    ]);
  } finally {
    view.unmount();
  }
  expect(controller.setValue("list")).toBe(false);
});

test("segmented control arrow navigation fires native input/change once, honors cancellation, and resets", async () => {
  const changes: string[] = [];
  const formEvents: string[] = [];
  const seenKeyEvents: Array<Event | undefined> = [];
  let submits = 0;
  const view = mountComponent(
    <form>
      <SegmentedControl
        name="view"
        defaultValue="list"
        onValueChange={(value, details) => {
          changes.push(`${value}:${details.reason}:${details.source}`);
          seenKeyEvents.push(details.event);
          if (value === "blocked") details.cancel();
        }}
      >
        <SegmentedControlLabel>View</SegmentedControlLabel>
        <SegmentedControlList>
          <SegmentedControlItem value="list">
            <SegmentedControlItemLabel>List</SegmentedControlItemLabel>
          </SegmentedControlItem>
          <SegmentedControlItem value="disabled" disabled>
            <SegmentedControlItemLabel>Disabled</SegmentedControlItemLabel>
          </SegmentedControlItem>
          <SegmentedControlItem value="grid">
            <SegmentedControlItemLabel>Grid</SegmentedControlItemLabel>
          </SegmentedControlItem>
          <SegmentedControlItem value="blocked">
            <SegmentedControlItemLabel>Blocked</SegmentedControlItemLabel>
          </SegmentedControlItem>
        </SegmentedControlList>
      </SegmentedControl>
    </form>,
  );
  try {
    const form = view.host.querySelector("form")!;
    for (const type of ["input", "change"] as const) {
      form.addEventListener(type, (event) => {
        const target = event.target as HTMLInputElement;
        formEvents.push(`${type}:${target.value}:checked=${target.checked}`);
      });
    }
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      submits++;
    });
    const list = view.host.querySelector<HTMLInputElement>('input[value="list"]')!;
    const grid = view.host.querySelector<HTMLInputElement>('input[value="grid"]')!;
    const win = list.ownerDocument.defaultView!;
    list.focus();
    const firstKey = new win.KeyboardEvent("keydown", {
      key: "ArrowRight",
      bubbles: true,
      cancelable: true,
    });
    list.dispatchEvent(firstKey);
    await Promise.resolve();
    expect(grid.checked).toBe(true);
    expect(list.ownerDocument.activeElement).toBe(grid);
    expect(changes).toEqual(["grid:arrow-key:keyboard"]);
    expect(seenKeyEvents[0]).toBe(firstKey);
    expect(formEvents).toEqual(["input:grid:checked=true", "change:grid:checked=true"]);
    expect(submits).toBe(0);
    expect(new win.FormData(form).get("view")).toBe("grid");

    const secondKey = new win.KeyboardEvent("keydown", {
      key: "ArrowRight",
      bubbles: true,
      cancelable: true,
    });
    grid.dispatchEvent(secondKey);
    await Promise.resolve();
    expect(grid.checked).toBe(true);
    expect(list.ownerDocument.activeElement).toBe(grid);
    expect(changes).toEqual(["grid:arrow-key:keyboard", "blocked:arrow-key:keyboard"]);
    expect(seenKeyEvents[1]).toBe(secondKey);
    expect(formEvents).toEqual(["input:grid:checked=true", "change:grid:checked=true"]);

    form.reset();
    await new Promise((resolve) => setTimeout(resolve, 1));
    expect(list.checked).toBe(true);
    expect(grid.checked).toBe(false);
  } finally {
    view.unmount();
  }
});

test("coarse pointer keeps the track inset and stretches the native input to the full control height", () => {
  const css = segmentedControlStyles.text
    .replace(/\s+/g, " ")
    .replace(/\(\s+/g, "(")
    .replace(/\s+\)/g, ")")
    .replace(/\s*\/\s*/g, "/");
  const coarse = css.slice(
    css.indexOf("@media (pointer: coarse)"),
    css.indexOf("@media (forced-colors: active)"),
  );
  expect(coarse).not.toContain("padding-block: 0");
  expect(coarse).toContain(
    `min-height: calc(${uiTokens.control.large} - 2 * ${uiTokens.control.trackInset});`,
  );
  expect(coarse).toContain(
    `padding-block: calc((${uiTokens.control.large} - 2 * ${uiTokens.control.trackInset} - ${uiTokens.type.line.body})/2);`,
  );
  expect(coarse).toContain(
    `top: calc(-1 * ${uiTokens.control.trackInset}); bottom: calc(-1 * ${uiTokens.control.trackInset}); height: auto;`,
  );
});
