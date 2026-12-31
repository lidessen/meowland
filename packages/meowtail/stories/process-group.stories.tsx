import { h } from "meowjsx";
import { defineStory } from "meowbook";
import { Icon } from "meowtail/icons";
import {
  ProcessGroup,
  ProcessGroupBody,
  ProcessGroupStatus,
  ProcessGroupSummary,
  ProcessGroupTitle,
  ProcessGroupTrailing,
  ProcessStep,
  ProcessStepIcon,
  ProcessStepLabel,
  ProcessStepMeta,
  Status,
  Badge,
} from "meowtail";
import { SchemePair } from "./scheme-pair";

export const ProcessGroupStory = defineStory({
  id: "process-group",
  title: "Process Group · Collapsed step record",
  group: "Agent and conversation",
  groupOrder: 90,
  component: "ProcessGroup",
  variant: "Expanded, collapsed, and running",
  description:
    "A process group condenses what the assistant did into one line: name and step count, the state badge, and one quiet closing fact. When expanded, each step gets one line, paths use a monospace font, and durations sit quietly on the right.",
  covers: [
    "ProcessGroup open/closed",
    "ProcessStep icon/meta/code",
    "state badge and closing fact",
    "running and failed steps",
    "light and dark",
  ],
  render() {
    return (
      <SchemePair width={460}>
        {() => (
          <div style={{ display: "grid", gap: "14px" }}>
            <ProcessGroup open>
              <ProcessGroupSummary>
                <ProcessGroupTitle>{"Process · 3 steps"}</ProcessGroupTitle>
                <ProcessGroupStatus>
                  <Status status="success">Completed</Status>
                </ProcessGroupStatus>
                <ProcessGroupTrailing>{"4.2s"}</ProcessGroupTrailing>
              </ProcessGroupSummary>
              <ProcessGroupBody>
                <ProcessStep>
                  <ProcessStepIcon>
                    <Icon name="search" />
                  </ProcessStepIcon>
                  <ProcessStepLabel>
                    Search content <code>workflow-prototype</code>
                  </ProcessStepLabel>
                  <ProcessStepMeta>12 matches</ProcessStepMeta>
                </ProcessStep>
                <ProcessStep>
                  <ProcessStepIcon>
                    <Icon name="file-text" />
                  </ProcessStepIcon>
                  <ProcessStepLabel>
                    Read file <code>docs/records/2026-09-16-workflow-prototype.md</code>
                  </ProcessStepLabel>
                  <ProcessStepMeta>1.1s</ProcessStepMeta>
                </ProcessStep>
                <ProcessStep>
                  <ProcessStepIcon>
                    <Icon name="file-text" />
                  </ProcessStepIcon>
                  <ProcessStepLabel>
                    Read file <code>…workflow-prototype-second-trial.md</code>
                  </ProcessStepLabel>
                  <ProcessStepMeta>0.9s</ProcessStepMeta>
                </ProcessStep>
              </ProcessGroupBody>
            </ProcessGroup>
            <ProcessGroup>
              <ProcessGroupSummary>
                <ProcessGroupTitle>{"Process · 4 steps"}</ProcessGroupTitle>
                <ProcessGroupStatus>
                  <Status status="running">Running</Status>
                </ProcessGroupStatus>
                <ProcessGroupTrailing>{"2 / 4"}</ProcessGroupTrailing>
              </ProcessGroupSummary>
              <ProcessGroupBody>
                <ProcessStep>
                  <ProcessStepIcon>
                    <Icon name="terminal" />
                  </ProcessStepIcon>
                  <ProcessStepLabel>
                    Run command <code>go test ./server/...</code>
                  </ProcessStepLabel>
                  <ProcessStepMeta>2.0s</ProcessStepMeta>
                </ProcessStep>
              </ProcessGroupBody>
            </ProcessGroup>
            <ProcessGroup open>
              <ProcessGroupSummary>
                <ProcessGroupTitle>{"Process · 1 step"}</ProcessGroupTitle>
                <ProcessGroupStatus>
                  <Status status="unknown">Unconfirmed</Status>
                </ProcessGroupStatus>
              </ProcessGroupSummary>
              <ProcessGroupBody>
                <ProcessStep>
                  <ProcessStepIcon>
                    <Icon name="folder-open" />
                  </ProcessStepIcon>
                  <ProcessStepLabel>
                    View directory{" "}
                    <code>
                      apps/meowland/web/src/a/very/long/path/that/keeps/going/and/going/index.ts
                    </code>
                  </ProcessStepLabel>
                  <ProcessStepMeta>
                    <Badge>Not checked</Badge>
                  </ProcessStepMeta>
                </ProcessStep>
              </ProcessGroupBody>
            </ProcessGroup>
          </div>
        )}
      </SchemePair>
    );
  },
});

export const ProcessGroupNarrowStory = defineStory({
  id: "process-group-narrow",
  title: "Process Group · Narrow rows and long sequences",
  group: "Agent and conversation",
  groupOrder: 90,
  component: "ProcessGroup",
  variant: "Narrow rows and long sequences",
  description:
    "In a narrow container, the name and the closing fact stay on the first line while the state badge gets its own second line; a long sequence is summarized as a count, not a row of marks.",
  covers: [
    "ProcessGroup narrow summary",
    "title never wraps",
    "separate outcome row",
    "long sequence as a count",
  ],
  render() {
    return (
      <SchemePair width={340}>
        {() => (
          <ProcessGroup>
            <ProcessGroupSummary>
              <ProcessGroupTitle>{"Process · 13 steps"}</ProcessGroupTitle>
              <ProcessGroupStatus>
                <Status status="success">Completed</Status>
              </ProcessGroupStatus>
              <ProcessGroupTrailing>{"12.4s"}</ProcessGroupTrailing>
            </ProcessGroupSummary>
            <ProcessGroupBody>
              <ProcessStep>
                <ProcessStepIcon>
                  <Icon name="terminal" />
                </ProcessStepIcon>
                <ProcessStepLabel>
                  Run command <code>go test ./server/...</code>
                </ProcessStepLabel>
                <ProcessStepMeta>2.0s</ProcessStepMeta>
              </ProcessStep>
            </ProcessGroupBody>
          </ProcessGroup>
        )}
      </SchemePair>
    );
  },
});

export const ProcessStepStory = defineStory({
  id: "process-step",
  title: "Process Step · Icon, one line and a quiet fact",
  group: "Agent and conversation",
  groupOrder: 90,
  component: "ProcessStep",
  variant: "Step rows",
  description:
    "One step of public work is one line: an icon for the kind of action, what was done, and a quiet fact such as a duration or a count. A long target truncates instead of wrapping.",
  render: () => (
    <div style={{ maxWidth: "560px" }}>
      <ProcessGroup open>
        <ProcessGroupSummary>
          <ProcessGroupTitle>{"Process · 4 steps"}</ProcessGroupTitle>
          <ProcessGroupTrailing>{"3.6s"}</ProcessGroupTrailing>
        </ProcessGroupSummary>
        <ProcessGroupBody>
          <ProcessStep>
            <ProcessStepIcon>
              <Icon name="search" />
            </ProcessStepIcon>
            <ProcessStepLabel>
              Search content <code>retryPolicy</code>
            </ProcessStepLabel>
            <ProcessStepMeta>8 matches</ProcessStepMeta>
          </ProcessStep>
          <ProcessStep>
            <ProcessStepIcon>
              <Icon name="file-text" />
            </ProcessStepIcon>
            <ProcessStepLabel>
              Read file <code>src/network/retry-policy.ts</code>
            </ProcessStepLabel>
            <ProcessStepMeta>0.4s</ProcessStepMeta>
          </ProcessStep>
          <ProcessStep>
            <ProcessStepIcon>
              <Icon name="terminal" />
            </ProcessStepIcon>
            <ProcessStepLabel>
              Run command{" "}
              <code>bun test tests/network/retry-policy-and-backoff-limits.test.ts</code>
            </ProcessStepLabel>
            <ProcessStepMeta>2.9s</ProcessStepMeta>
          </ProcessStep>
          <ProcessStep>
            <ProcessStepIcon>
              <Icon name="folder" />
            </ProcessStepIcon>
            <ProcessStepLabel>
              List directory <code>src/network</code>
            </ProcessStepLabel>
          </ProcessStep>
        </ProcessGroupBody>
      </ProcessGroup>
    </div>
  ),
});
