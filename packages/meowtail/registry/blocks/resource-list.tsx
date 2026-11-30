import { h, type Child } from "meowjsx";
import {
  Card,
  CardContent,
  Grid,
  Inline,
  LayoutItem,
  Progress,
  Separator,
  Stack,
  Status,
  StatusDot,
  Tag,
  Text,
} from "meowtail";

/** One limit the resource draws down: a usage window, a quota, a balance. */
export interface ResourceMeter {
  label: string;
  value: number;
  max: number;
  /** When it resets: "resets in 3h", "18:00". */
  detail?: string;
}

/** Something to act on or wait for: sign in, a cooldown, the last error. */
export interface ResourceNotice {
  tone: "info" | "warning" | "danger";
  content: Child;
}

export interface ResourceEntry {
  id: string;
  name: string;
  /** What it is, as short tags beside the name: ["claude", "subscription"]. */
  tags?: readonly string[];
  state: "success" | "warning" | "danger" | "idle";
  stateLabel: string;
  meters?: readonly ResourceMeter[];
  /** Short facts in one quiet line: "Plan max", "Synced 3m ago". */
  facts?: readonly string[];
  notices?: readonly ResourceNotice[];
  /** One or two controls at the end of the name line, such as a run button and a menu. */
  actions?: Child;
}

const share = (meter: ResourceMeter) => (meter.max > 0 ? meter.value / meter.max : 0);
const percent = (meter: ResourceMeter) => `${Math.round(share(meter) * 100)}%`;
/** Above 80% of a limit a meter turns amber; at the limit, red. */
const tone = (meter: ResourceMeter) =>
  meter.value >= meter.max ? "danger" : share(meter) > 0.8 ? "warning" : "accent";
const noticeDot = { info: "idle", warning: "warning", danger: "error" } as const;

function Meter(props: { meter: ResourceMeter }) {
  const { meter } = props;
  return (
    <Stack gap="none">
      <Inline justify="between" gap="group" wrap={false}>
        <Text variant="caption">{meter.label}</Text>
        <Text variant="caption">
          {meter.detail ? `${percent(meter)} · ${meter.detail}` : percent(meter)}
        </Text>
      </Inline>
      <Progress tone={tone(meter)} label={meter.label} value={meter.value} max={meter.max} />
    </Stack>
  );
}

function ResourceRow(props: { entry: ResourceEntry }) {
  const { entry } = props;
  return (
    <Stack gap="group" role="listitem" aria-label={entry.name}>
      <Inline gap="group" align="center" justify="between">
        <LayoutItem grow shrink>
          <Inline gap="group" align="center">
            <Text render={(part) => <span {...part} />}>
              <strong>{entry.name}</strong>
            </Text>
            {(entry.tags ?? []).map((tag) => (
              <Tag>{tag}</Tag>
            ))}
          </Inline>
        </LayoutItem>
        <Inline gap="group" align="center" wrap={false}>
          <Status state={entry.state} label={entry.stateLabel} />
          {entry.actions}
        </Inline>
      </Inline>
      {entry.meters?.length ? (
        <Grid columns="auto" minColumnWidth="compact" gap="section">
          {entry.meters.map((meter) => (
            <Meter meter={meter} />
          ))}
        </Grid>
      ) : null}
      {entry.facts?.length ? <Text variant="caption">{entry.facts.join(" · ")}</Text> : null}
      {(entry.notices ?? []).map((notice) => (
        <Inline gap="group" align="center" wrap={false}>
          <StatusDot status={noticeDot[notice.tone]} />
          <Text
            render={(part) => <span {...part} />}
            variant={notice.tone === "info" ? "secondary" : undefined}
          >
            {notice.content}
          </Text>
        </Inline>
      ))}
    </Stack>
  );
}

/**
 * Capacity-limited resources (agent cells, runners) as one list: a line that counts them by state
 * beside the host's actions, then a row per resource with its name and tags, state and actions, a
 * bar per limit, its facts on one quiet line, and what needs doing.
 */
export function ResourceList(props: {
  label: string;
  /** Host actions for the whole set, such as refresh and add. */
  actions?: Child;
  entries: readonly ResourceEntry[];
  /** Shown in place of the list when there are none. */
  empty?: Child;
}) {
  const counts = new Map<string, { state: ResourceEntry["state"]; count: number }>();
  for (const entry of props.entries) {
    const held = counts.get(entry.stateLabel);
    if (held) held.count++;
    else counts.set(entry.stateLabel, { state: entry.state, count: 1 });
  }
  return (
    <Stack gap="section">
      <Inline gap="group" align="center" justify="between">
        <Inline gap="section" align="center">
          {[...counts].map(([stateLabel, { state, count }]) => (
            <Inline gap="group" align="center" wrap={false}>
              <StatusDot status={state === "danger" ? "error" : state} />
              <Text
                render={(part) => <span {...part} />}
                variant="secondary"
              >{`${count} ${stateLabel.toLowerCase()}`}</Text>
            </Inline>
          ))}
        </Inline>
        {props.actions ? (
          <Inline gap="group" align="center">
            {props.actions}
          </Inline>
        ) : null}
      </Inline>
      {props.entries.length ? (
        <Card>
          <CardContent>
            <Stack gap="section" role="list" aria-label={props.label}>
              {props.entries.map((entry, index) => [
                index ? <Separator /> : null,
                <ResourceRow entry={entry} />,
              ])}
            </Stack>
          </CardContent>
        </Card>
      ) : (
        props.empty
      )}
    </Stack>
  );
}
