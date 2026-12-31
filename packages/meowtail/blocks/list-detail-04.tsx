import { h } from "meowjsx";
import { Alert, Button, Inline, Badge } from "meowtail";
import { CodeBlock } from "meowtail/content";
import { Icon } from "meowtail/icons";
import { AlertTitle, AlertDescription } from "meowtail";
import { ConsoleShell } from "./console-shell";
import { TaskWorkbench } from "./task-workbench";
import { AcceptancePlan, FollowUp, RecordDocument, StateMark } from "./console-parts";
import { agentsNow, navigation, properties, tabs } from "./console-data";

export function InboxPage() {
  return (
    <ConsoleShell
      workspace="Workcells"
      navigationLabel="Console"
      onCommand={() => {}}
      navigation={navigation}
      tabs={tabs}
      activeId="inbox"
      title="Inbox"
      footer={agentsNow}
    >
      <TaskWorkbench
        listLabel="Inbox"
        searchLabel="Search inbox"
        backLabel="Inbox"
        selectedId="t-105"
        groups={[
          {
            label: "Needs a decision",
            records: [
              {
                id: "t-105",
                title: "Fix flaky daemon restart test",
                state: "failed",
                facts: ["Run failed", "test suite timed out"],
                age: "45m",
              },
              {
                id: "t-109",
                title: "Add JSON output to task list",
                state: "review",
                facts: ["Result ready for your review"],
                age: "12m",
              },
              {
                id: "t-103",
                title: "Audit color contrast in dark mode",
                state: "blocked",
                facts: ["Blocked", "waiting for the palette"],
                age: "1h",
              },
            ],
          },
          {
            label: "Earlier",
            records: [
              {
                id: "t-104",
                title: "Add --dry-run to the CLI",
                state: "done",
                facts: ["You accepted the result"],
                age: "1d",
              },
            ],
          },
        ]}
        detail={
          <RecordDocument
            crumbs={["cli", "t-105"]}
            title="Fix flaky daemon restart test"
            state="failed"
            stateLabel="Failed"
            notice={
              <Alert tone="danger">
                <AlertTitle>{"The agent stopped at agent.interactive"}</AlertTitle>
                <AlertDescription>
                  <CodeBlock
                    language="shell"
                    code={
                      "$ go test ./internal/daemon -run TestRestart -count=50\n--- FAIL: TestRestart (600.02s)\npanic: test timed out after 10m0s"
                    }
                  />
                </AlertDescription>
              </Alert>
            }
            actions={[
              <Button size="small">Retry run</Button>,
              <Button size="small" variant="outline">
                Send follow-up
              </Button>,
              <Button size="small" variant="quiet">
                Open run
              </Button>,
            ]}
            footer={<FollowUp placeholder="Tell the agent what to try next…" agent="codex" />}
          >
            <AcceptancePlan
              title="Done when · 0 of 2 verified"
              entries={[
                { id: "a", label: "Test passes 50 runs in a row", state: "failed" },
                { id: "b", label: "No wall-clock sleeps in the test", state: "open" },
              ]}
            />
          </RecordDocument>
        }
        properties={properties([
          [
            "Status",
            <Inline gap="group" align="center">
              <StateMark state="failed" />
              Failed
            </Inline>,
          ],
          ["Priority", <Badge tone="danger">P0</Badge>],
          ["Project", "cli"],
          [
            "Agent",
            <Inline gap="group" align="center">
              <Icon name="terminal" size={14} />
              codex
            </Inline>,
          ],
          ["Run", "run-5b90"],
          ["Updated", "45 min ago"],
        ])}
      />
    </ConsoleShell>
  );
}
