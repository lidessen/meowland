import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Button,
  Menu,
  MenuTrigger,
  MenuContent,
  MenuItem,
  MenuSub,
  MenuSubTrigger,
  MenuSubContent,
  Stack,
} from "meowtail";
import { Note } from "./specimen";
export const MenuButtonStory = defineStory({
  id: "menu-button",
  title: "Menu · Button trigger",
  group: "Actions and commands",
  groupOrder: 30,
  component: "Menu",
  description: "A button opens a menu with nested items.",
  covers: ["Menu trigger", "Menu items", "nested Menu"],
  render: () => {
    const feedback = signal("No format selected yet.");
    return (
      <Stack align="start">
        <Menu id="export-menu">
          <MenuTrigger
            render={(bindings) => (
              <Button variant="outline" {...bindings}>
                Export
              </Button>
            )}
          />
          <MenuContent>
            <MenuItem
              onAction={() => {
                feedback.value = "Selected Markdown.";
              }}
            >
              Markdown
            </MenuItem>
            <MenuSub>
              <MenuSubTrigger>More formats</MenuSubTrigger>
              <MenuSubContent>
                <MenuItem
                  onAction={() => {
                    feedback.value = "Selected Plain text.";
                  }}
                >
                  Plain text
                </MenuItem>
              </MenuSubContent>
            </MenuSub>
          </MenuContent>
        </Menu>
        <Note role="status">{feedback}</Note>
      </Stack>
    );
  },
});
