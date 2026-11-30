import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Card,
  ContextMenu,
  ContextMenuTrigger,
  MenuContent,
  MenuItem,
  MenuSub,
  MenuSubTrigger,
  MenuSubContent,
  MenuSeparator,
  Stack,
} from "meowtail";
import { Note } from "./specimen";
export const ContextMenuStory = defineStory({
  id: "context-menu",
  title: "Context Menu · Right-click actions",
  group: "Actions and commands",
  groupOrder: 30,
  component: "ContextMenu",
  description: "Right-click the region, or focus it and press Shift+F10.",
  covers: ["ContextMenu pointer", "Shift+F10", "Menu submenus"],
  render: () => {
    const feedback = signal("No action selected yet.");
    return (
      <Stack align="start">
        <ContextMenu id="file-actions">
          <ContextMenuTrigger tabIndex={0}>
            <Card>
              <p>Right-click this card for file actions.</p>
              <p>Shift+F10 opens the same menu when the region is focused.</p>
            </Card>
          </ContextMenuTrigger>
          <MenuContent>
            <MenuItem
              onAction={() => {
                feedback.value = "Selected Open.";
              }}
            >
              Open
            </MenuItem>
            <MenuSub>
              <MenuSubTrigger>Export</MenuSubTrigger>
              <MenuSubContent>
                <MenuItem
                  onAction={() => {
                    feedback.value = "Selected Markdown.";
                  }}
                >
                  Markdown
                </MenuItem>
                <MenuItem
                  onAction={() => {
                    feedback.value = "Selected Plain text.";
                  }}
                >
                  Plain text
                </MenuItem>
              </MenuSubContent>
            </MenuSub>
            <MenuSeparator />
            <MenuItem
              data-danger="true"
              onAction={() => {
                feedback.value = "Selected Remove.";
              }}
            >
              Remove
            </MenuItem>
          </MenuContent>
        </ContextMenu>
        <Note role="status">{feedback}</Note>
      </Stack>
    );
  },
});
