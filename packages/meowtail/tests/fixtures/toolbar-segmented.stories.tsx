import { h } from "meowjsx";
import { defineStory } from "meowbook";
import {
  Button,
  Toolbar,
  ToolbarGroup,
  ToolbarItem,
  ToolbarSeparator,
  SegmentedControl,
  SegmentedControlItem,
  SegmentedControlItemCount,
  SegmentedControlItemLabel,
  SegmentedControlLabel,
  SegmentedControlList,
} from "meowtail";

export const ToolbarSegmented = defineStory({
  id: "toolbar-segmented-contract",
  title: "Toolbar and segmented radio contract",
  render: () => (
    <div>
      <input aria-label="Before controls" />
      <Toolbar aria-label="Editing tools">
        <ToolbarGroup aria-label="Commands">
          <ToolbarItem>Save</ToolbarItem>
          <ToolbarItem render={(props) => <a {...props} href="#guide" />}>Guide</ToolbarItem>
        </ToolbarGroup>
        <ToolbarSeparator />
        <SegmentedControl name="view" form="first-form">
          <SegmentedControlLabel>View mode</SegmentedControlLabel>
          <SegmentedControlList>
            <SegmentedControlItem value="list">
              <SegmentedControlItemLabel>
                List<SegmentedControlItemCount>2</SegmentedControlItemCount>
              </SegmentedControlItemLabel>
            </SegmentedControlItem>
            <SegmentedControlItem value="disabled" disabled>
              <SegmentedControlItemLabel>Disabled</SegmentedControlItemLabel>
            </SegmentedControlItem>
            <SegmentedControlItem value="grid">
              <SegmentedControlItemLabel>Grid</SegmentedControlItemLabel>
            </SegmentedControlItem>
          </SegmentedControlList>
        </SegmentedControl>
      </Toolbar>
      <input aria-label="After controls" />
      <form id="first-form">
        <Button type="reset">Reset first</Button>
      </form>
      <form id="second-form">
        <Button type="reset">Reset second</Button>
      </form>
    </div>
  ),
});
