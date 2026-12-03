import { h } from "meowjsx";
import { defineStory } from "meowbook";
import { BlockFrame } from "./block-frame";
import { RailWithDrawer } from "../blocks/sidebar-03";

export const RailWithDrawerBlockStory = defineStory({
  id: "block-sidebar-03",
  title: "Icon Sidebar With Phone Drawer · Product list",
  group: "Composition examples",
  groupOrder: 110,
  variant: "A sidebar that collapses to icons",
  description:
    "A sidebar that rests as a column of icons, each showing its name in a tooltip. The trigger at the start of the page header expands it to the full list. On a phone the same sidebar opens as a drawer.",
  covers: ["SidebarProvider", "Sidebar collapsible icon", "SidebarTrigger", "AppBar", "Item"],
  render: () => (
    <BlockFrame>
      <RailWithDrawer />
    </BlockFrame>
  ),
});
