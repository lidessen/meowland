import { h } from "meowjsx";
import { defineStory } from "meowbook";
import {
  Button,
  Input,
  SegmentedControl,
  SegmentedControlItem,
  SegmentedControlItemCount,
  SegmentedControlItemLabel,
  SegmentedControlLabel,
  SegmentedControlList,
} from "meowtail";

/** Regression scene for SegmentedControl geometry, sizing and interaction contracts. */
export const SegmentedControlGeometry = defineStory({
  id: "segmented-control-geometry",
  title: "Segmented control geometry contract",
  render: () => (
    <div>
      <input aria-label="Before segmented" data-segmented-before />
      {/* A 220px host with four mixed labels and counts: the group must stay coherent inside. */}
      <div data-segmented-narrow style={{ width: "220px" }}>
        <SegmentedControl defaultValue="all">
          <SegmentedControlLabel>Library filter</SegmentedControlLabel>
          <SegmentedControlList>
            <SegmentedControlItem value="all">
              <SegmentedControlItemLabel>All</SegmentedControlItemLabel>
            </SegmentedControlItem>
            <SegmentedControlItem value="board">
              <SegmentedControlItemLabel>
                Board<SegmentedControlItemCount>12</SegmentedControlItemCount>
              </SegmentedControlItemLabel>
            </SegmentedControlItem>
            <SegmentedControlItem value="notes">
              <SegmentedControlItemLabel>
                Notes<SegmentedControlItemCount>3</SegmentedControlItemCount>
              </SegmentedControlItemLabel>
            </SegmentedControlItem>
            <SegmentedControlItem value="done">
              <SegmentedControlItemLabel>Done</SegmentedControlItemLabel>
            </SegmentedControlItem>
          </SegmentedControlList>
        </SegmentedControl>
      </div>
      {/* Adjacent field, track and action share one control height on the theme's ladder. */}
      <div
        data-segmented-height-row
        style={{ display: "flex", alignItems: "flex-start", gap: "8px", width: "fit-content" }}
      >
        <Input data-segmented-height-field aria-label="Height field" placeholder="Name" />
        <SegmentedControl defaultValue="list">
          <SegmentedControlLabel>Height view</SegmentedControlLabel>
          <SegmentedControlList>
            <SegmentedControlItem value="list">
              <SegmentedControlItemLabel>List</SegmentedControlItemLabel>
            </SegmentedControlItem>
            <SegmentedControlItem value="grid">
              <SegmentedControlItemLabel>Grid</SegmentedControlItemLabel>
            </SegmentedControlItem>
          </SegmentedControlList>
        </SegmentedControl>
        <Button data-segmented-height-button>Apply</Button>
      </div>
      {/* A right-to-left host at the same narrow width. */}
      <div dir="rtl" data-segmented-rtl style={{ width: "220px" }}>
        <SegmentedControl defaultValue="all">
          <SegmentedControlLabel>RTL filter</SegmentedControlLabel>
          <SegmentedControlList>
            <SegmentedControlItem value="all">
              <SegmentedControlItemLabel>All</SegmentedControlItemLabel>
            </SegmentedControlItem>
            <SegmentedControlItem value="board">
              <SegmentedControlItemLabel>
                Board<SegmentedControlItemCount>12</SegmentedControlItemCount>
              </SegmentedControlItemLabel>
            </SegmentedControlItem>
            <SegmentedControlItem value="notes">
              <SegmentedControlItemLabel>
                Notes<SegmentedControlItemCount>3</SegmentedControlItemCount>
              </SegmentedControlItemLabel>
            </SegmentedControlItem>
            <SegmentedControlItem value="done">
              <SegmentedControlItemLabel>Done</SegmentedControlItemLabel>
            </SegmentedControlItem>
          </SegmentedControlList>
        </SegmentedControl>
      </div>
      {/* Group-level and item-level disabled state. */}
      <SegmentedControl disabled defaultValue="snap">
        <SegmentedControlLabel>Snap setting</SegmentedControlLabel>
        <SegmentedControlList>
          <SegmentedControlItem value="snap">
            <SegmentedControlItemLabel>Snap</SegmentedControlItemLabel>
          </SegmentedControlItem>
          <SegmentedControlItem value="free">
            <SegmentedControlItemLabel>Free</SegmentedControlItemLabel>
          </SegmentedControlItem>
        </SegmentedControlList>
      </SegmentedControl>
      <SegmentedControl defaultValue="on">
        <SegmentedControlLabel>Grid lines</SegmentedControlLabel>
        <SegmentedControlList>
          <SegmentedControlItem value="on">
            <SegmentedControlItemLabel>On</SegmentedControlItemLabel>
          </SegmentedControlItem>
          <SegmentedControlItem value="off" disabled>
            <SegmentedControlItemLabel>Off</SegmentedControlItemLabel>
          </SegmentedControlItem>
          <SegmentedControlItem value="auto">
            <SegmentedControlItemLabel>Auto</SegmentedControlItemLabel>
          </SegmentedControlItem>
        </SegmentedControlList>
      </SegmentedControl>
    </div>
  ),
});
