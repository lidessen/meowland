import { h } from "meowjsx";
import { mapSignal, signal } from "meowjsx/signal";
import { Grid, Inline, Section, SegmentedControl, Stack, Status, StatusDot, Text } from "meowtail";
import { GoalProgress } from "./coordination-board";

export interface TrackedGoal {
  id: string;
  title: string;
  /** The goal's own status word, such as active or done; the filter groups by it. */
  status?: "active" | "done" | string;
  milestones: readonly { id: string; label: string; done: boolean }[];
}

const statusMark = (status: string) =>
  status === "active" ? "processing" : status === "done" ? "success" : "idle";

/**
 * Goals as cards with their milestones checked off, filtered by status, and the milestone total
 * across every goal beside the filter.
 */
export function GoalTracker(props: {
  goals: readonly TrackedGoal[];
  /** Shown when there are no goals at all. */
  empty?: { title: string; copy?: string };
}) {
  const filter = signal("all");
  const count = (status: string) => props.goals.filter((goal) => goal.status === status).length;
  const milestones = props.goals.flatMap((goal) => goal.milestones);
  return (
    <Stack gap="relaxed">
      <Inline gap="normal" align="center" justify="between" wrap>
        <SegmentedControl
          label="Filter goals"
          value={filter}
          onValueChange={(value) => {
            filter.value = value;
          }}
          options={[
            { value: "all", label: "All", count: props.goals.length },
            { value: "active", label: "Active", count: count("active") },
            { value: "done", label: "Done", count: count("done") },
          ]}
        />
        <Text variant="secondary">
          {`${milestones.filter((milestone) => milestone.done).length}/${milestones.length} milestones done`}
        </Text>
      </Inline>
      {mapSignal(filter, (selected) => {
        const visible = props.goals.filter(
          (goal) => selected === "all" || goal.status === selected,
        );
        if (!visible.length)
          return (
            <Text variant="secondary">
              {props.goals.length
                ? "No goals match this filter"
                : (props.empty?.title ?? "No goals yet")}
            </Text>
          );
        return (
          <Grid columns="auto" minColumnWidth="wide" gap="normal" align="start">
            {visible.map((goal) => {
              const done = goal.milestones.filter((milestone) => milestone.done).length;
              return (
                <Section
                  variant="card"
                  title={goal.title}
                  actions={
                    goal.status ? (
                      <Status state={statusMark(goal.status)} label={goal.status} />
                    ) : undefined
                  }
                >
                  {goal.milestones.length ? (
                    <Stack gap="normal">
                      <GoalProgress done={done} total={goal.milestones.length} />
                      <Stack gap="compact" role="list">
                        {goal.milestones.map((milestone) => (
                          <Inline gap="compact" align="center" wrap={false} role="listitem">
                            <StatusDot
                              appearance="glyph"
                              state={milestone.done ? "success" : "idle"}
                            />
                            <Text variant={milestone.done ? "secondary" : undefined}>
                              {milestone.label}
                            </Text>
                          </Inline>
                        ))}
                      </Stack>
                    </Stack>
                  ) : (
                    <Text variant="secondary">No milestones found.</Text>
                  )}
                </Section>
              );
            })}
          </Grid>
        );
      })}
    </Stack>
  );
}
