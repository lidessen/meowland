import { h } from "meowjsx";
import { Icon } from "meowtail/icons";
import { Stack, Status } from "meowtail";
import { SystemStatus, WorkSummary } from "./system-status";
import { consoleShell } from "./console-data";

export function SystemPage() {
  return consoleShell(
    "inbox",
    "System",
    <Stack gap="panel">
      <SystemStatus
        figures={[
          {
            label: "Daemon",
            value: <Status status="success">Running</Status>,
            detail: "Uptime 3h 12m",
          },
          { label: "Needs you", value: "3", detail: "Review, blocked or failed" },
          { label: "Active tasks", value: "3", detail: "2 pending" },
          { label: "Plugins running", value: "2/4", detail: "1 failed" },
        ]}
        attention={[
          {
            id: "t-109",
            title: "Tighten the release checklist",
            state: "review",
            facts: ["t-109", "result ready"],
            age: "8m",
          },
        ]}
        recent={[
          {
            id: "run-5b90",
            title: "nightly-review",
            state: "failed",
            facts: ["run-5b90", "Failed"],
          },
        ]}
        components={[
          {
            id: "task",
            name: "task/local",
            enabled: true,
            state: "success",
            stateLabel: "running",
          },
          {
            id: "agent",
            name: "agent/project-a",
            enabled: true,
            state: "error",
            stateLabel: "failed",
          },
          {
            id: "memory",
            name: "memory/default",
            enabled: false,
            state: "idle",
            stateLabel: "stopped",
          },
        ]}
      />
      <WorkSummary
        icon={<Icon name="list-checks" size={28} />}
        title="3 items wait on you"
        copy="Select one to review it."
        figures={[
          { label: "Daemon", value: "Running" },
          { label: "Active tasks", value: "3" },
          { label: "Running", value: "1" },
        ]}
      />
    </Stack>,
  );
}
