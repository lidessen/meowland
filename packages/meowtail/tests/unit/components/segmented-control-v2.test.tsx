import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { createMeowtail } from "../../../src/registry";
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
