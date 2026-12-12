import { h, type Child } from "meowjsx";
import {
  Alert,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  Grid,
  Inline,
  Stack,
  Stat,
  StatLabel,
  StatValue,
  StatDetail,
  StatGroup,
  Status,
  Table,
  Text,
} from "meowtail";
import { AlertTitle, AlertDescription } from "meowtail";
import { CardRow, RecordCard, type ConsoleRecord } from "./console-parts";

export interface StatusFigure {
  label: string;
  /** The figure, or "unknown" when it cannot be read; a Status works for a state. */
  value: Child;
  detail?: string;
  href?: string;
}

export interface ComponentInstance {
  id: string;
  name: string;
  /** Whether it is configured to run; leave it out when that cannot be read. */
  enabled?: boolean;
  state: "success" | "warning" | "error" | "idle" | "unknown";
  stateLabel: string;
}

/**
 * The host at a glance: headline figures, what waits on the reader beside what ran recently, and
 * every component instance with whether it is enabled and running.
 */
export function SystemStatus(props: {
  figures: readonly StatusFigure[];
  attention: readonly ConsoleRecord[];
  attentionLink?: { label: string; href: string };
  recent: readonly ConsoleRecord[];
  recentLink?: { label: string; href: string };
  components: readonly ComponentInstance[];
  componentsTitle?: string;
  /** Why the component list cannot be read; shown in its place. */
  componentsUnavailable?: string;
}) {
  const title = props.componentsTitle ?? "Plugin instances";
  return (
    <Stack gap="panel">
      <StatGroup aria-label="System summary">
        {props.figures.map((figure) => (
          <Stat
            render={
              figure.href === undefined ? undefined : (part) => <a {...part} href={figure.href} />
            }
          >
            <StatLabel>{figure.label}</StatLabel>
            <StatValue>{figure.value}</StatValue>
            {figure.detail != null ? <StatDetail>{figure.detail}</StatDetail> : null}
          </Stat>
        ))}
      </StatGroup>
      <Grid columns="auto" minColumnWidth="wide" gap="section" align="start">
        <RecordCard
          title="Needs you"
          description="Results to review, blocked and failed tasks."
          link={props.attentionLink}
          records={props.attention}
          empty="Nothing is waiting on you"
        />
        <RecordCard
          title="Recent runs"
          description="Newest first."
          link={props.recentLink}
          records={props.recent}
          empty="No runs yet"
        />
      </Grid>
      <Card>
        <CardHeader>
          <CardRow title={title} count={props.components.length} />
          {props.components.length ? (
            <CardDescription>
              {`${props.components.filter((component) => component.state === "success").length} running`}
            </CardDescription>
          ) : null}
        </CardHeader>
        <CardContent paint="flush-inline">
          {props.componentsUnavailable ? (
            <Alert tone="warning">
              <AlertTitle>{"Unavailable"}</AlertTitle>
              <AlertDescription>{props.componentsUnavailable}</AlertDescription>
            </Alert>
          ) : props.components.length ? (
            <Table
              aria-label={title}
              columns={[
                { id: "instance", header: "Instance", minWidth: 148 },
                { id: "enabled", header: "Enabled", width: 80 },
                { id: "state", header: "State", width: 116 },
              ]}
              rows={props.components.map((component) => ({
                id: component.id,
                cells: [
                  component.name,
                  component.enabled === undefined ? "unknown" : component.enabled ? "Yes" : "No",
                  <Status status={component.state}>{component.stateLabel}</Status>,
                ],
              }))}
            />
          ) : (
            <Text variant="secondary">None</Text>
          )}
        </CardContent>
      </Card>
    </Stack>
  );
}

/**
 * What a list's detail column shows while nothing is selected: how much waits and how to move
 * through the list, then a few live figures. Quiet and left-aligned, so it reads as a status
 * line, not an empty page.
 */
export function WorkSummary(props: {
  icon?: Child;
  title: string;
  copy?: string;
  figures: readonly StatusFigure[];
}) {
  return (
    <Stack gap="section">
      <Card>
        <CardContent>
          <Inline gap="section" align="start" wrap={false}>
            {props.icon ? (
              <div style={{ flex: "none", paddingTop: "2px" }}>{props.icon}</div>
            ) : null}
            <Stack gap="none">
              <Text variant="label">{props.title}</Text>
              {props.copy ? <Text variant="secondary">{props.copy}</Text> : null}
            </Stack>
          </Inline>
        </CardContent>
      </Card>
      <StatGroup aria-label="Now">
        {props.figures.map((figure) => (
          <Stat
            density="compact"
            render={
              figure.href === undefined ? undefined : (part) => <a {...part} href={figure.href} />
            }
          >
            <StatLabel>{figure.label}</StatLabel>
            <StatValue>{figure.value}</StatValue>
            {figure.detail != null ? <StatDetail>{figure.detail}</StatDetail> : null}
          </Stat>
        ))}
      </StatGroup>
    </Stack>
  );
}
