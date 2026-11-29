import { h, type Child } from "meowjsx";
import {
  Alert,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  Grid,
  Icon,
  Inline,
  Progress,
  Stack,
  Status,
  Text,
} from "meowtail";

export interface ResourceMeter {
  label: string;
  value: number;
  max: number;
  detail?: string;
}

export interface ResourceEntry {
  id: string;
  name: string;
  facts: string;
  state: "success" | "warning" | "danger" | "idle";
  stateLabel: string;
  meters?: readonly ResourceMeter[];
  /** A note shown in place of meters, such as how to sign in. */
  note?: Child;
  actions?: Child;
}

/** Cards for capacity-limited resources (agent cells, runners): state, meters and actions. */
export function ResourceGrid(props: {
  label: string;
  entries: readonly ResourceEntry[];
  footer?: Child;
}) {
  return (
    <Stack gap="normal" aria-label={props.label}>
      <Grid columns="auto" minColumnWidth="normal" gap="compact">
        {props.entries.map((entry) => (
          <Card>
            <CardHeader>
              <Inline gap="compact" align="center" justify="between">
                <Inline gap="compact" align="center">
                  <Icon name="terminal" size={16} />
                  <Stack gap="none">
                    <CardTitle>{entry.name}</CardTitle>
                    <Text variant="caption">{entry.facts}</Text>
                  </Stack>
                </Inline>
                <Status state={entry.state} label={entry.stateLabel} />
              </Inline>
            </CardHeader>
            <CardContent>
              {entry.meters?.length ? (
                <Stack gap="compact">
                  {entry.meters.map((meter) => (
                    <Stack gap="none">
                      <Inline justify="between">
                        <Text variant="caption">{meter.label}</Text>
                        <Text variant="caption">
                          {`${Math.round((meter.value / meter.max) * 100)}%${meter.detail ? ` · ${meter.detail}` : ""}`}
                        </Text>
                      </Inline>
                      <Progress label={meter.label} value={meter.value} max={meter.max} />
                    </Stack>
                  ))}
                </Stack>
              ) : entry.note ? (
                <Alert tone="warning">{entry.note}</Alert>
              ) : null}
            </CardContent>
            {entry.actions ? <CardFooter>{entry.actions}</CardFooter> : null}
          </Card>
        ))}
      </Grid>
      {props.footer}
    </Stack>
  );
}
