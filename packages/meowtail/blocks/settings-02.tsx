import { h } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
import { Stack } from "meowtail";
import { FormCard } from "./form-card";
import { consoleShell } from "./console-data";

export function FormPage() {
  const mode = signal("subscription");
  return consoleShell(
    "cells",
    "Cells",
    <Stack gap="panel">
      <FormCard
        title="Add a cell"
        fields={[
          {
            name: "harness",
            label: "Harness",
            kind: "select",
            options: ["claude", "codex", "cursor"].map((value) => ({ value, label: value })),
          },
          {
            name: "mode",
            label: "Mode",
            kind: "select",
            options: ["subscription", "provider"].map((value) => ({ value, label: value })),
            value: mode,
            onChange: (value) => {
              mode.value = value;
            },
          },
          {
            name: "providerRef",
            label: "Provider reference",
            hidden: derived(() => mode.value !== "provider"),
          },
          { name: "note", label: "Note", placeholder: "Optional" },
        ]}
        submitLabel="Add cell"
        onCancel={() => {}}
        onSubmit={() => {}}
      />
      <FormCard
        title="Run a cell"
        description="Send one prompt to a cell."
        note="The run appears under Runs."
        fields={[
          {
            name: "authId",
            label: "Cell",
            kind: "select",
            options: [
              { value: "", label: "Automatic" },
              { value: "cell-claude-1", label: "cell-claude-1 · claude" },
            ],
          },
          { name: "model", label: "Model", placeholder: "Optional" },
          {
            name: "workdir",
            label: "Working directory",
            placeholder: "/absolute/path/to/project",
            hint: "An absolute path on this machine; the cell works inside it.",
            required: true,
            wide: true,
          },
          { name: "prompt", label: "Prompt", kind: "textarea", required: true, wide: true },
        ]}
        submitLabel="Run cell"
        onSubmit={() => {}}
      />
    </Stack>,
  );
}
