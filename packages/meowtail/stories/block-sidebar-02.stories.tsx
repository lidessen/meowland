import { h } from "meowjsx";
import { defineStory } from "meowbook";
import { BlockFrame } from "./block-frame";
import { SidebarWithSearch } from "../blocks/sidebar-02";

export const SidebarWithSearchBlockStory = defineStory({
  id: "block-sidebar-02",
  title: "Collapsible Sidebar With Search · Conversation page",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Collapsible groups, search and an account menu",
  description:
    "An app shell: a sidebar with collapsible groups, a search field and an account menu in the footer beside a conversation page whose header, notice and composer belong to PageFrame. On a phone the sidebar moves into a drawer.",
  covers: [
    "Sidebar",
    "Collapsible groups",
    "SearchInput",
    "Menu in the footer",
    "Drawer navigation",
    "PageFrame notice and footer",
    "AppBar title, status and actions",
    "ComposerPanel footer",
    "MessageListDate",
  ],
  render: () => (
    <BlockFrame>
      <SidebarWithSearch />
    </BlockFrame>
  ),
});
