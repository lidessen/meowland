import { h } from "meowjsx";
import { defineStory } from "meowbook";
import { BlockFrame } from "./block-frame";
import { SettingsWithNavigation } from "../blocks/settings-01";

export const SettingsWithNavigationBlockStory = defineStory({
  id: "block-settings-01",
  title: "Settings With Side Navigation · Delivery preferences",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Sections, a live field error and a sticky save bar",
  description:
    "Settings in sections with a side navigation: edit a draft, submit an invalid email, correct it and save. The field error stays beside the control, and the save bar and its status stay in view.",
  covers: [
    "Fieldset",
    "live Field error",
    "draft editing",
    "save feedback",
    "PageFrame footer",
    "SidebarContent navigation",
  ],
  render: () => (
    <BlockFrame>
      <SettingsWithNavigation />
    </BlockFrame>
  ),
});
