import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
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
} from "../../../src/components/segmented-control";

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
