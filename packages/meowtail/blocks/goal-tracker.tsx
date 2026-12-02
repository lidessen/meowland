import { h } from "meowjsx";
import { mapSignal, signal } from "meowjsx/signal";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Grid,
  Inline,
  LayoutItem,
  Progress,
  SegmentedControl,
  Stack,
  Status,
  StatusDot,
  Badge,
  Text,
} from "meowtail";
import {
  SegmentedControlLabel,
  SegmentedControlList,
  SegmentedControlItem,
  SegmentedControlItemLabel,
  SegmentedControlItemCount,
} from "meowtail";

export interface TrackedGoal {
  id: string;
  title: string;
  /** The goal's own status word, such as active or done; the filter groups by it. */
  status?: "active" | "done" | string;
  milestones: readonly { id: string; label: string; done: boolean }[];
}

const statusMark = (status: string) =>
  status === "active" ? "running" : status === "done" ? "success" : "idle";
const sentence = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);
const percent = (done: number, total: number) => `${Math.round((done / total) * 100)}%`;

function GoalCard({ goal }: { goal: TrackedGoal }) {
  const done = goal.milestones.filter((milestone) => milestone.done).length;
  const total = goal.milestones.length;
  // The first open milestone is what the goal waits on; it is the one the reader looks for.
  const next = goal.milestones.find((milestone) => !milestone.done);
  return (
    <Card>
      <CardHeader>
        <Inline gap="section" align="center" wrap={false}>
          {total ? (
            <Progress shape="ring" aria-label={`${goal.title} milestones`} value={done} max={total}>
              {percent(done, total)}
            </Progress>
          ) : null}
          <LayoutItem grow shrink>
            <Stack gap="none">
              <CardTitle>{goal.title}</CardTitle>
              <Text variant="caption">
                {total ? `${done} of ${total} milestones` : "No milestones found"}
              </Text>
            </Stack>
          </LayoutItem>
          {goal.status ? (
            <Status status={statusMark(goal.status)}>{sentence(goal.status)}</Status>
          ) : null}
        </Inline>
      </CardHeader>
      {total ? (
        <CardContent>
          <Stack gap="group" role="list" aria-label={`${goal.title} milestones`}>
            {goal.milestones.map((milestone) => (
              <Inline gap="group" align="center" wrap={false} role="listitem">
                <StatusDot
                  variant="glyph"
                  status={milestone.done ? "success" : milestone === next ? "running" : "idle"}
                />
                <LayoutItem grow shrink>
                  <Text variant={milestone.done ? "secondary" : undefined}>{milestone.label}</Text>
                </LayoutItem>
                {milestone === next ? <Badge tone="accent">Next</Badge> : null}
              </Inline>
            ))}
          </Stack>
        </CardContent>
      ) : null}
    </Card>
  );
}

/**
 * Goals as cards: a progress ring and count lead each one, its milestones follow with the next
 * open one marked. A strip above filters by status and shows progress across every goal.
 */
export function GoalTracker(props: {
  goals: readonly TrackedGoal[];
  /** Shown when there are no goals at all. */
  empty?: string;
}) {
  const filter = signal("all");
  const count = (status: string) => props.goals.filter((goal) => goal.status === status).length;
  const milestones = props.goals.flatMap((goal) => goal.milestones);
  const done = milestones.filter((milestone) => milestone.done).length;
  return (
    <Stack gap="panel">
      <Inline gap="section" align="center" justify="between" wrap>
        <SegmentedControl
          value={filter}
          onValueChange={(value) => {
            if (value !== null) {
              filter.value = value;
            }
          }}
        >
          <SegmentedControlLabel>{"Filter goals"}</SegmentedControlLabel>
          <SegmentedControlList>
            <SegmentedControlItem value="all">
              <SegmentedControlItemLabel>
                {"All"}
                <SegmentedControlItemCount>{props.goals.length}</SegmentedControlItemCount>
              </SegmentedControlItemLabel>
            </SegmentedControlItem>
            <SegmentedControlItem value="active">
              <SegmentedControlItemLabel>
                {"Active"}
                <SegmentedControlItemCount>{count("active")}</SegmentedControlItemCount>
              </SegmentedControlItemLabel>
            </SegmentedControlItem>
            <SegmentedControlItem value="done">
              <SegmentedControlItemLabel>
                {"Done"}
                <SegmentedControlItemCount>{count("done")}</SegmentedControlItemCount>
              </SegmentedControlItemLabel>
            </SegmentedControlItem>
          </SegmentedControlList>
        </SegmentedControl>
        {milestones.length ? (
          <Inline gap="group" align="center" wrap={false}>
            <div style={{ width: "160px" }}>
              <Progress aria-label="Milestones across goals" value={done} max={milestones.length} />
            </div>
            <Text variant="secondary">{`${done} of ${milestones.length} milestones`}</Text>
          </Inline>
        ) : null}
      </Inline>
      {mapSignal(filter, (selected) => {
        const visible = props.goals.filter(
          (goal) => selected === "all" || goal.status === selected,
        );
        if (!visible.length)
          return (
            <Text variant="secondary">
              {props.goals.length ? "No goals match this filter" : (props.empty ?? "No goals yet")}
            </Text>
          );
        return (
          <Grid columns="auto" minColumnWidth="wide" gap="section">
            {visible.map((goal) => (
              <GoalCard goal={goal} />
            ))}
          </Grid>
        );
      })}
    </Stack>
  );
}
