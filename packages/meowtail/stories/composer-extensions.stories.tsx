import { h } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Badge,
  Select,
  SelectContent,
  SelectEmpty,
  SelectIndicator,
  SelectList,
  SelectSearch,
  SelectTrigger,
  SelectValue,
  Menu,
  MenuTrigger,
  MenuContent,
  MenuItem,
  Stack,
  StatusDot,
  Button,
} from "meowtail";
import {
  ComposerPanel,
  type ComposerSuggestion,
  type ComposerTrigger,
  PromptInputHint,
  PromptInputAttachments,
  PromptInputTrailing,
} from "meowtail/chat";
import { Icon } from "meowtail/icons";
import { Measure } from "./specimen";

const tasks = [
  { id: "t-101", label: "Redesign the task workbench", state: "running" as const },
  { id: "t-104", label: "Daemon restarts lose the binding", state: "warning" as const },
  { id: "t-105", label: "Paginate the task list", state: "success" as const },
  { id: "t-106", label: "Add reconnect backoff", state: "idle" as const },
];
const files = ["src/", "src/chat/", "src/chat/composer.tsx", "src/components/", "README.md"];
const models = [
  { value: "fast", label: "Fast", description: "Short answers, lowest latency" },
  { value: "balanced", label: "Balanced", description: "The default for most work" },
  { value: "deep", label: "Deep", description: "Long reasoning, slower" },
];
const projects = ["Global", "meowland", "workcells", "rossovia"].map((name) => ({
  value: name,
  label: name,
}));

export const ComposerExtensionsStory = defineStory({
  id: "composer-extensions",
  title: "Prompt Input · Mentions, commands and choices",
  group: "Agent and conversation",
  groupOrder: 90,
  component: "PromptInput",
  variant: "Triggers, keyboard submit and draft choices",
  description:
    "Triggers turn @, / and # into host suggestions with one keyboard order; choices the whole draft is sent with sit beside Send. The host keeps the text, the references and every value.",
  covers: [
    "PromptInput triggers",
    "PromptInput submitOn",
    "Select description",
    "Select live disabled",
  ],
  render: () => {
    const draft = signal("");
    const refs = signal<readonly string[]>([]);
    const model = signal("balanced");
    const project = signal("meowland");
    const pending = signal(false);
    const log = signal("Nothing sent yet.");
    const mention: ComposerTrigger = {
      char: "@",
      label: "Tasks",
      emptyMessage: "No matching task",
      suggest: (query) =>
        tasks
          .filter((task) => !refs.value.includes(task.id))
          .filter((task) => `${task.id} ${task.label}`.toLowerCase().includes(query.toLowerCase()))
          .map((task) => ({
            id: task.id,
            label: task.label,
            meta: task.id,
            leading: <StatusDot status={task.state} />,
          })),
      onAccept: (suggestion) => {
        refs.value = [...refs.value, suggestion.id];
      },
    };
    const commands: ComposerTrigger = {
      char: "/",
      position: "start",
      label: "Commands",
      disabled: pending,
      suggest: (query) =>
        [
          {
            id: "clear",
            label: "Clear the draft",
            description: "Remove text and references",
            insert: "",
          },
          {
            id: "deep",
            label: "Use the deep model",
            description: "Applies to this draft",
            insert: "",
          },
          {
            id: "plan",
            label: "Plan first",
            description: "Inserts a planning request",
            insert: "Plan first:",
          },
        ].filter((command) => command.id.startsWith(query.toLowerCase())),
      onAccept: (suggestion) => {
        if (suggestion.id === "clear") {
          draft.value = "";
          refs.value = [];
        }
        if (suggestion.id === "deep") model.value = "deep";
      },
    };
    const paths: ComposerTrigger = {
      char: "#",
      label: "Files",
      emptyMessage: "No matching file",
      // An asynchronous lookup: late answers for an older query are dropped.
      suggest: (query, { signal: aborted }) =>
        new Promise<readonly ComposerSuggestion[]>((resolve) => {
          const timer = setTimeout(
            () =>
              resolve(
                files
                  .filter((file) => file.startsWith(query))
                  .map((file) => ({
                    id: file,
                    label: file,
                    insert: `#${file}`,
                    trailingSpace: !file.endsWith("/"),
                  })),
              ),
            250,
          );
          aborted.addEventListener("abort", () => clearTimeout(timer));
        }),
    };
    // References whose token left the text are dropped, so chips follow the draft.
    const visibleRefs = derived(() => refs.value.filter((id) => draft.value.includes(`@${id}`)));
    return (
      <Measure width="content">
        <Stack gap="panel">
          <ComposerPanel
            labels={{ input: "Task draft", submit: "Send draft" }}
            value={draft}
            onValueChange={(text: string) => {
              draft.value = text;
            }}

            placeholder="Describe the work. @ a task, / a command, # a file."

            submitOn="enter"
            submitDisabled={derived(() => pending.value || !draft.value.trim())}
            suggestionSide="bottom"
            triggers={[mention, commands, paths]}
            onSubmit={(event: SubmitEvent) => {
              event.preventDefault();
              pending.value = true;
              log.value = `Sent to ${project.value} with ${model.value}: ${draft.value.trim()} (references: ${visibleRefs.value.join(", ") || "none"})`;
              setTimeout(() => {
                draft.value = "";
                refs.value = [];
                pending.value = false;
              }, 400);
            }}
          >
            <PromptInputHint id="composer-extensions-hint">
              Enter to send · Shift+Enter for a new line
            </PromptInputHint>
            <PromptInputAttachments>
              {derived(() =>
                visibleRefs.value.length ? (
                  <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                    {visibleRefs.value.map((id) => (
                      <Badge variant="mono">@{id}</Badge>
                    ))}
                  </div>
                ) : null,
              )}
            </PromptInputAttachments>
            <PromptInputTrailing>
              <Select
                aria-label="Project"
                items={projects}
                value={project}
                onValueChange={(next) => {
                  if (next !== null)
                    ((value: string) => {
                      project.value = value;
                    })(next);
                }}
                disabled={pending}
              >
                <SelectTrigger>
                  <SelectValue />
                  <SelectIndicator />
                </SelectTrigger>
                <SelectContent side="bottom" style={{ width: "max-content" }}>
                  <SelectSearch />
                  <SelectList />
                  <SelectEmpty />
                </SelectContent>
              </Select>
              <Select
                aria-label="Model"
                items={models}
                value={model}
                onValueChange={(next) => {
                  if (next !== null)
                    ((value: string) => {
                      model.value = value;
                    })(next);
                }}
                disabled={pending}
              >
                <SelectTrigger>
                  <SelectValue />
                  <SelectIndicator />
                </SelectTrigger>
                <SelectContent side="bottom" style={{ width: "max-content" }}>
                  <SelectList />
                </SelectContent>
              </Select>
              <Menu>
                <MenuTrigger
                  render={(bindings) => (
                    <Button
                      {...bindings}
                      variant="quiet"
                      size="icon-small"
                      aria-label="More send options"
                    >
                      <Icon name="chevron-down" />
                    </Button>
                  )}
                />
                <MenuContent align="end">
                  <MenuItem
                    onAction={() => {
                      log.value = "Saved as draft.";
                    }}
                  >
                    Save as draft
                  </MenuItem>
                </MenuContent>
              </Menu>
            </PromptInputTrailing>

            <Button variant="quiet" size="icon" aria-label="Attach">
              <Icon name="paperclip" />
            </Button>
          </ComposerPanel>
          <p id="composer-extensions-log" role="status">
            {log}
          </p>
        </Stack>
      </Measure>
    );
  },
});
