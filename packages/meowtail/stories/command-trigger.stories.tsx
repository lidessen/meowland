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
    "A button shaped like a field that opens the CommandPalette. The trigger registers a platform-aware shortcut while mounted.",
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
            { id: "new-task", label: "New task", group: "Tasks", shortcut: "c" },
            { id: "inbox", label: "Go to Inbox", group: "Navigate" },
            { id: "runs", label: "Go to Runs", group: "Navigate" },
          ]}
          onRun={() => {}}
        >
          <CommandPaletteTrigger
            render={(bindings) => (
              <CommandTrigger {...bindings} shortcut="mod+k">
                Search or run a command
              </CommandTrigger>
            )}
          />
          <CommandPaletteContent />
        </CommandPalette>
        <CommandTrigger shortcut="mod+k" disabled>
          Search tasks
        </CommandTrigger>
      </Stack>
    );
  },
});
