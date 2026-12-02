import { h } from "meowjsx";
import { mapSignal, signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Button,
  Command,
  CommandOpener,
  CommandContent,
  type CommandItem,
  type CommandLabels,
} from "meowtail";

const items: readonly CommandItem[] = [
  { id: "success", label: "Save document" },
  { id: "cancel", label: "Cancel action" },
  { id: "fail", label: "Fail action" },
  { id: "wait", label: "Wait for action" },
];
export const CommandV2Story = defineStory({
  id: "command-palette-v2",
  title: "Command · Controlled actions",
  component: "Command",
  render() {
    const open = signal(false),
      refuse = signal(false),
      runs = signal(0),
      receipt = signal("None");
    const mounted = signal(true);
    const liveItems = signal<readonly CommandItem[]>(items);
    const labels = signal<CommandLabels>({ actionError: "The command failed." });
    let settle: ((result: "resolve" | "reject") => void) | undefined;
    return (
      <div>
        <Button
          id="toggle-refusal"
          onAction={() => {
            refuse.value = !refuse.value;
          }}
        >
          Toggle refusal
        </Button>
        <button id="resolve-command" type="button" onClick={() => settle?.("resolve")}>
          Resolve action
        </button>
        <button id="reject-command" type="button" onClick={() => settle?.("reject")}>
          Reject action
        </button>
        <button
          id="change-labels"
          type="button"
          onClick={() => {
            labels.value = {
              ...labels.value,
              search: "Find work",
              actionError: "Action did not finish.",
            };
          }}
        >
          Change labels
        </button>
        <button
          id="update-actions"
          type="button"
          onClick={() => {
            liveItems.value = [
              { id: "new", label: "New action" },
              {
                id: "success",
                label: "Save document",
                disabled: true,
                icon: "box",
                shortcut: "X",
              },
              { id: "duplicate", label: "Duplicate one" },
              { id: "duplicate", label: "Duplicate two" },
            ];
          }}
        >
          Update actions
        </button>
        <button
          id="unmount-palette"
          type="button"
          onClick={() => {
            mounted.value = false;
          }}
        >
          Unmount palette
        </button>
        {mapSignal(mounted, (shown) =>
          shown ? (
            <Command
              items={liveItems}
              open={open}
              labels={labels}
              onOpenChange={(next, details) => {
                if (!next && refuse.value) details.cancel();
                else open.value = next;
              }}
              onRun={(id, details) => {
                runs.value++;
                receipt.value = `${id}:${details.source}`;
                if (id === "cancel") {
                  details.cancel();
                  return;
                }
                if (id === "fail")
                  return new Promise<void>((resolve, reject) => {
                    settle = (result) =>
                      result === "resolve" ? resolve() : reject(new Error("failed"));
                  });
                if (id === "wait")
                  return new Promise<void>((resolve) => {
                    settle = () => resolve();
                  });
              }}
            >
              <CommandOpener>Open command work</CommandOpener>
              <CommandContent />
            </Command>
          ) : null,
        )}
        <output aria-label="Run count">{runs}</output>
        <output aria-label="Run receipt">{receipt}</output>
      </div>
    );
  },
});
