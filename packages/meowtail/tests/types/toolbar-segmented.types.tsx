import { h } from "meowjsx";
import {
  SegmentedControl,
  SegmentedControlItem,
  SegmentedControlItemLabel,
  SegmentedControlLabel,
  SegmentedControlList,
  Toolbar,
  ToolbarGroup,
  ToolbarItem,
  ToolbarSeparator,
} from "../../src/components";

const composed = (
  <Toolbar aria-label="Actions">
    <ToolbarGroup>
      <ToolbarItem>Save</ToolbarItem>
      <ToolbarItem render={(props) => <a {...props} href="/help" />}>Help</ToolbarItem>
    </ToolbarGroup>
    <ToolbarSeparator />
    <SegmentedControl name="view" defaultValue="one">
      <SegmentedControlLabel>View</SegmentedControlLabel>
      <SegmentedControlList>
        <SegmentedControlItem value="one">
          <SegmentedControlItemLabel>One</SegmentedControlItemLabel>
        </SegmentedControlItem>
      </SegmentedControlList>
    </SegmentedControl>
  </Toolbar>
);
void composed;
// @ts-expect-error The root is named through aria-label or aria-labelledby.
const oldToolbar = <Toolbar label="Old name" />;
// @ts-expect-error Use the render binding for a real anchor.
const oldLink = <ToolbarItem href="/help">Help</ToolbarItem>;
// @ts-expect-error Choices are composed rather than supplied as options.
const oldSegmented = <SegmentedControl label="View" options={[]} />;
void [oldToolbar, oldLink, oldSegmented];
