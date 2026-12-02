import { h } from "meowjsx";
import { Stack } from "meowtail";
import { DefinitionCatalog, DefinitionDetail } from "./definition-catalog";
import { consoleShell } from "./console-data";

export function DefinitionsPage() {
  return consoleShell(
    "cells",
    "Actions",
    <Stack gap="panel">
      <DefinitionCatalog
        title="Action definitions"
        description="Actions start runs when their trigger fires."
        problems={['actions/legacy.yaml: unknown field "retries"']}
        definitions={[
          {
            id: "herdr-work",
            name: "herdr-work",
            href: "#herdr-work",
            enabled: true,
            trigger: "on task.status_changed",
            workflow: "herdr-task",
            version: "3",
            source: "local",
          },
          {
            id: "nightly-review",
            name: "nightly-review",
            href: "#nightly-review",
            enabled: true,
            trigger: "cron 0 3 * * *",
            version: "1",
            source: "local",
          },
          {
            id: "sync-memory",
            name: "sync-memory",
            enabled: false,
            version: "2",
            source: "plugin:memory",
          },
        ]}
      />
      <DefinitionDetail
        crumbs={["Actions", "local"]}
        title="herdr-work"
        state="done"
        stateLabel="Enabled"
        back={{ label: "All actions", href: "#actions" }}
        properties={[
          ["Trigger", <code>on task.status_changed</code>],
          ["Workflow", <code>herdr-task</code>],
          ["Version", "3"],
        ]}
        runs={[
          {
            id: "run-7f3a",
            title: "run-7f3a",
            state: "running",
            facts: ["Running", "3m 17s"],
            age: "3m",
          },
        ]}
        source={{ id: "herdr-work", version: 3, trigger: { on: "task.status_changed" } }}
      />
    </Stack>,
  );
}
