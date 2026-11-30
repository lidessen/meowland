import { h, type Child } from "meowjsx";
import { Grid, Inline, Progress, Section, Stack, Status, Text } from "meowtail";
import { RecordCard, type ConsoleRecord } from "./console-parts";

/** A goal as the board shows it: health, milestone progress and when it last moved. */
export interface BoardGoal {
  id: string;
  title: string;
  health: { state: "success" | "warning" | "danger" | "unknown"; label: string };
  /** Milestones done and in total; leave them out when they cannot be read. */
  done?: number;
  total?: number;
  /** One quiet line under the progress: "Last progress 30m". */
  facts?: string;
}

export interface CoordinationBoardProps {
  /** Warnings above the board, such as a queue that could not be read. */
  notices?: Child;
  goals: readonly BoardGoal[];
  /** Links in the section headers, such as "View goals" and "View runs". */
  goalsAction?: Child;
  runsAction?: Child;
  findings: readonly ConsoleRecord[];
  running: readonly ConsoleRecord[];
  /** Queue records carry their `rank`. */
  queue: readonly ConsoleRecord[];
}

const progressTone = (state: BoardGoal["health"]["state"]) =>
  state === "warning" ? "warning" : state === "danger" ? "danger" : "accent";

/** Goal progress with its count; an unreadable count says so instead of drawing an empty bar. */
export function GoalProgress(props: {
  done?: number;
  total?: number;
  tone?: "accent" | "warning" | "danger";
}) {
  const known =
    props.done !== undefined &&
    props.total !== undefined &&
    Number.isFinite(props.done) &&
    Number.isFinite(props.total) &&
    props.total > 0;
  return known ? (
    <Stack gap="none">
      <Progress label="Milestones" value={props.done!} max={props.total!} tone={props.tone} />
      <Text variant="caption">{`${props.done}/${props.total} milestones`}</Text>
    </Stack>
  ) : (
    <Text variant="caption">Milestones unknown</Text>
  );
}

/**
 * A coordinator's board in two columns on a wide panel: what needs attention (goals off track,
 * open findings) beside what is moving (active runs, the priority queue). One column on a phone.
 */
export function CoordinationBoard(props: CoordinationBoardProps) {
  return (
    <Stack gap="relaxed">
      {props.notices}
      <Grid columns="auto" minColumnWidth="wide" gap="normal" align="start">
        <Stack gap="normal">
          <Section variant="card" title="Goals needing attention" actions={props.goalsAction}>
            {props.goals.length ? (
              <Stack gap="normal">
                {props.goals.map((goal) => (
                  <Stack gap="compact">
                    <Inline gap="compact" align="center" justify="between" wrap={false}>
                      <Text variant="label">{goal.title}</Text>
                      <Status state={goal.health.state} label={goal.health.label} />
                    </Inline>
                    <GoalProgress
                      done={goal.done}
                      total={goal.total}
                      tone={progressTone(goal.health.state)}
                    />
                    {goal.facts ? <Text variant="caption">{goal.facts}</Text> : null}
                  </Stack>
                ))}
              </Stack>
            ) : (
              <Text variant="secondary">No goals need attention</Text>
            )}
          </Section>
          <RecordCard title="Open findings" records={props.findings} empty="No open findings" />
        </Stack>
        <Stack gap="normal">
          <RecordCard
            title="Active runs"
            action={props.runsAction}
            records={props.running}
            empty="Nothing is running"
          />
          <RecordCard
            title="Priority queue"
            description="Next tasks for the coordinator to pick up."
            records={props.queue}
            empty="The queue is empty"
          />
        </Stack>
      </Grid>
    </Stack>
  );
}
