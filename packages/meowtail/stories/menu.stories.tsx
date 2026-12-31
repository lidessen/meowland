import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Button,
  Stack,
  Menu,
  MenuTrigger,
  MenuContent,
  MenuItem,
  MenuGroup,
  MenuGroupLabel,
  MenuSeparator,
  MenuSub,
  MenuSubTrigger,
  MenuSubContent,
  MenuLabel,
  MenuIcon,
  MenuShortcut,
} from "meowtail";
import { Icon } from "meowtail/icons";
import { Note } from "./specimen";

export const MenuStory = defineStory({
  id: "menu-actions",
  title: "Menu · Groups and keyboard operation",
  group: "Actions and commands",
  groupOrder: 30,
  component: "Menu",
  description:
    "Arrow keys and Home/End move focus, typing text jumps to an item; Escape returns to the trigger button.",
  render() {
    const feedback = signal("No action selected yet.");
    return (
      <Stack align="start">
        <Menu id="story-actions">
          <MenuTrigger
            render={(bindings) => (
              <Button variant="outline" {...bindings}>
                Actions
                <Icon name="chevron-down" />
              </Button>
            )}
          />
          <MenuContent>
            <MenuGroup aria-label="File">
              <MenuGroupLabel>File</MenuGroupLabel>
              <MenuItem
                onAction={() => {
                  feedback.value = "Selected Open.";
                }}
              >
                <MenuIcon>
                  <Icon name="file" />
                </MenuIcon>
                <MenuLabel>Open</MenuLabel>
                <MenuShortcut>↵</MenuShortcut>
              </MenuItem>
              <MenuItem
                onAction={() => {
                  feedback.value = "Selected Copy.";
                }}
              >
                <MenuIcon>
                  <Icon name="copy" />
                </MenuIcon>
                <MenuLabel>Copy</MenuLabel>
              </MenuItem>
              <MenuItem disabled>Export (unavailable)</MenuItem>
            </MenuGroup>
            <MenuSeparator />
            <MenuItem
              data-danger="true"
              onAction={() => {
                feedback.value = "Selected Remove sample.";
              }}
            >
              Remove
            </MenuItem>
          </MenuContent>
        </Menu>
        <Note role="status">{feedback}</Note>
      </Stack>
    );
  },
});
export const NestedMenuStory = defineStory({
  id: "menu-nested",
  title: "Menu · Nesting and touch",
  group: "Actions and commands",
  groupOrder: 30,
  component: "Menu",
  description:
    "Hover or click to open a submenu; the right-arrow direction enters it, the left-arrow direction goes back, and Escape closes one level at a time.",
  render() {
    const feedback = signal("No format selected yet.");
    return (
      <Stack align="start">
        <Menu id="nested-actions">
          <MenuTrigger
            render={(bindings) => (
              <Button variant="outline" {...bindings}>
                Format actions
              </Button>
            )}
          />
          <MenuContent>
            <MenuSub>
              <MenuSubTrigger>Export format</MenuSubTrigger>
              <MenuSubContent>
                <MenuItem
                  onAction={() => {
                    feedback.value = "Selected Markdown.";
                  }}
                >
                  Markdown
                </MenuItem>
                <MenuItem disabled>PDF (unavailable)</MenuItem>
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
              </MenuSubContent>
            </MenuSub>
            <MenuSub>
              <MenuSubTrigger disabled>Unavailable submenu</MenuSubTrigger>
              <MenuSubContent>
                <MenuItem>Unreachable item</MenuItem>
              </MenuSubContent>
            </MenuSub>
            <MenuItem
              onAction={() => {
                feedback.value = "Selected Copy.";
              }}
            >
              Copy
            </MenuItem>
          </MenuContent>
        </Menu>
        <Note role="status">{feedback}</Note>
      </Stack>
    );
  },
});
