import { h, type Child } from "meowjsx";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Grid,
  Inline,
  Progress,
  Stack,
  Stat,
  StatLabel,
  StatValue,
  StatDetail,
  StatGroup,
  Status,
  Text,
} from "meowtail";
import { Icon } from "meowtail/icons";
import { CardRow, RecordCard, type ConsoleRecord } from "./console-parts";

/** A goal as the board shows it: health, milestone progress and when it last moved. */
export interface BoardGoal {
  id: string;
  title: string;
  health: { state: "success" | "warning" | "error" | "unknown"; label: string };
  /** Milestones done and in total; leave them out when they cannot be read. */
  done?: number;
  total?: number;
  /** A short fact after the milestone count: "moved 30m ago". */
  facts?: string;
  href?: string;
}

export interface CoordinationBoardProps {
  /** Warnings above the board, such as a goal file that could not be read. */
  notices?: Child;
  goals: readonly BoardGoal[];
  goalsLink?: { label: string; href: string };
  runsLink?: { label: string; href: string };
  findings: readonly ConsoleRecord[];
  running: readonly ConsoleRecord[];
  /** Queue records carry their `rank`; leave the queue out when it could not be read. */
  queue?: readonly ConsoleRecord[];
}

const progressTone = (state: BoardGoal["health"]["state"]) =>
  state === "warning" ? "warning" : state === "error" ? "danger" : "accent";
const known = (done?: number, total?: number) =>
  done !== undefined &&
  total !== undefined &&
  Number.isFinite(done) &&
  Number.isFinite(total) &&
  total > 0;

/** Goal progress with its count; an unreadable count says so instead of drawing an empty bar. */
export function GoalProgress(props: {
  done?: number;
  total?: number;
  tone?: "accent" | "warning" | "danger";
  /** A short fact after the count: "moved 30m ago". */
  facts?: string;
}) {
  const count = known(props.done, props.total)
    ? `${props.done} of ${props.total} milestones`
    : "Milestones unknown";
  return (
    <Stack gap="group">
      {known(props.done, props.total) ? (
        <Progress
          aria-label="Milestones"
          value={props.done!}
          max={props.total!}
          tone={props.tone}
        />
      ) : null}
      <Text variant="caption">{props.facts ? `${count} · ${props.facts}` : count}</Text>
    </Stack>
  );
}

/**
 * A coordinator's board. Four figures lead (goals off track, running, queued, open findings), then
 * two columns on a wide panel: what needs attention (goals, findings) beside what is moving (active
 * runs, the ranked queue). One column on a phone. An unreadable queue reads as unknown, not empty.
 */
export function CoordinationBoard(props: CoordinationBoardProps) {
  const goalsLink = props.goalsLink;
  const offTrack = props.goals.filter((goal) => goal.health.state !== "success");
  return (
    <Stack gap="panel">
      {props.notices}
      <StatGroup aria-label="Board summary">
        <Stat density="compact">
          <StatLabel>{"Goals off track"}</StatLabel>
          <StatValue>{`${offTrack.length}/${props.goals.length}`}</StatValue>
          <StatDetail>
            {offTrack.length
              ? offTrack.map((goal) => goal.health.label).join(", ")
              : "All on track"}
          </StatDetail>
        </Stat>
        <Stat density="compact">
          <StatLabel>{"Running"}</StatLabel>
          <StatValue>{String(props.running.length)}</StatValue>
        </Stat>
        <Stat density="compact">
          <StatLabel>{"Queued"}</StatLabel>
          <StatValue>{props.queue ? String(props.queue.length) : "unknown"}</StatValue>
        </Stat>
        <Stat density="compact">
          <StatLabel>{"Open findings"}</StatLabel>
          <StatValue>{String(props.findings.length)}</StatValue>
        </Stat>
      </StatGroup>
      <Grid columns="auto" minColumnWidth="wide" gap="section" align="start">
        <Stack gap="section">
          <Card>
            <CardHeader>
              <CardRow
                title="Goals needing attention"
                count={offTrack.length}
                end={
                  goalsLink ? (
                    <Button
                      variant="quiet"
                      size="small"
                      render={(bindings) => <a {...bindings} href={goalsLink.href} />}
                    >
                      {goalsLink.label}
                      <Icon name="arrow-right" size={14} />
                    </Button>
                  ) : undefined
                }
              />
            </CardHeader>
            <CardContent>
              {props.goals.length ? (
                <Stack gap="panel">
                  {props.goals.map((goal) => (
                    <Stack gap="group">
                      <Inline gap="group" align="center" justify="between" wrap={false}>
                        <Text variant="label">{goal.title}</Text>
                        <Status status={goal.health.state}>{goal.health.label}</Status>
                      </Inline>
                      <GoalProgress
                        done={goal.done}
                        total={goal.total}
                        tone={progressTone(goal.health.state)}
                        facts={goal.facts}
                      />
                    </Stack>
                  ))}
                </Stack>
              ) : (
                <Text variant="secondary">No goals need attention</Text>
              )}
            </CardContent>
          </Card>
          <RecordCard title="Open findings" records={props.findings} empty="No open findings" />
        </Stack>
        <Stack gap="section">
          <RecordCard
            title="Active runs"
            link={props.runsLink}
            records={props.running}
            empty="Nothing is running"
          />
          {props.queue ? (
            <RecordCard
              title="Priority queue"
              description="What the coordinator picks up next."
              records={props.queue}
              empty="The queue is empty"
            />
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>Priority queue</CardTitle>
              </CardHeader>
              <CardContent>
                <Text variant="secondary">The queue could not be read.</Text>
              </CardContent>
            </Card>
          )}
        </Stack>
      </Grid>
    </Stack>
  );
}
