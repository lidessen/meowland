import { h } from "meowjsx";
import { defineStory } from "meowbook";
import { BlockFrame } from "./block-frame";
import { RailWithDrawer } from "../blocks/sidebar-03";

export const RailWithDrawerBlockStory = defineStory({
  id: "block-sidebar-03",
  title: "Navigation Rail With Phone Drawer · Product list",
  group: "Composition examples",
  groupOrder: 110,
  variant: "A rail of icons that opens over the page",
  description:
    "A navigation rail that rests as a column of icons and expands over the page on hover or focus. On a phone the rail gives way to a drawer behind a menu button.",
  covers: ["NavigationRail", "Drawer", "SidebarContent", "AppBar", "Item"],
  render: () => (
    <BlockFrame>
      <RailWithDrawer />
    </BlockFrame>
  ),
});
