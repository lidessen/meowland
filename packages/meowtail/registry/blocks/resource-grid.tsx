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
  LayoutItem,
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

const percent = (meter: ResourceMeter) => `${Math.round((meter.value / meter.max) * 100)}%`;
/** Above 80% of a limit a meter turns amber; at the limit, red. */
const tone = (meter: ResourceMeter) =>
  meter.value >= meter.max ? "danger" : meter.value / meter.max > 0.8 ? "warning" : "accent";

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
                <Inline gap="normal" align="center" wrap={false}>
                  <Progress
                    shape="ring"
                    tone={tone(entry.meters[0]!)}
                    label={entry.meters[0]!.label}
                    value={entry.meters[0]!.value}
                    max={entry.meters[0]!.max}
                  >
                    {percent(entry.meters[0]!)}
                  </Progress>
                  <LayoutItem grow shrink>
                    <Stack gap="compact">
                      {entry.meters.map((meter) => (
                        <Stack gap="none">
                          <Inline justify="between" wrap={false}>
                            <Text variant="caption">{meter.label}</Text>
                            <Text variant="caption">
                              {`${percent(meter)}${meter.detail ? ` · ${meter.detail}` : ""}`}
                            </Text>
                          </Inline>
                          <Progress
                            tone={tone(meter)}
                            label={meter.label}
                            value={meter.value}
                            max={meter.max}
                          />
                        </Stack>
                      ))}
                    </Stack>
                  </LayoutItem>
                </Inline>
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
