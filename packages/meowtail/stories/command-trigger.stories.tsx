import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  CommandPalette,
  CommandPaletteTrigger,
  CommandPaletteContent,
  CommandTrigger,
  Stack,
} from "meowtail";

export const CommandTriggerStory = defineStory({
  id: "command-trigger",
  title: "Command Trigger · Opening a command palette",
  group: "Actions and commands",
  groupOrder: 30,
  component: "CommandTrigger",
  variant: "Field-shaped opener with its shortcut",
  description:
    "A button shaped like a field that opens the CommandPalette. The host chooses the shortcut labels for the platform and registers the shortcut itself; the trigger only shows it.",
  covers: ["field shape", "shortcut labels", "opens a CommandPalette", "disabled"],
  render: () => {
    const open = signal(false);
    return (
      <Stack gap="section" style={{ width: "min(100%, 320px)" }}>
        <CommandPalette
          open={open}
          onOpenChange={(next) => {
            open.value = next;
          }}
          items={[
            { id: "new-task", label: "New task", group: "Tasks", shortcut: ["C"] },
            { id: "inbox", label: "Go to Inbox", group: "Navigate" },
            { id: "runs", label: "Go to Runs", group: "Navigate" },
          ]}
          onRun={() => {}}
        >
          <CommandPaletteTrigger
            render={(bindings) => (
              <CommandTrigger {...bindings} label="Search or run a command" shortcut={["⌘", "K"]} />
            )}
          />
          <CommandPaletteContent />
        </CommandPalette>
        <CommandTrigger label="Search tasks" shortcut={["Ctrl", "K"]} disabled />
      </Stack>
    );
  },
});
