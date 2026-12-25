import { h } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  ActionRow,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Chart,
  DeltaBar,
  Grid,
  Icon,
  Inline,
  NativeSelect,
  NativeSelectOption,
  Page,
  PageHeader,
  PageHeaderCopy,
  PageHeaderDescription,
  PageHeaderTitle,
  PageToolbar,
  Stack,
  Stat,
  StatDetail,
  StatLabel,
  StatValue,
  Switch,
  SwitchInput,
  SwitchLabel,
  SwitchThumb,
  SwitchTrack,
  Table,
  Text,
  type ChartSeries,
  type TableRow,
} from "meowtail";
import { reportFor } from "./report-data";

type ReportData = ReturnType<typeof reportFor>;
type ReportRow = ReportData["rows"][number];
type ReportMode = "daily" | "drivers";

const weeks = [
  { value: "oct-12", label: "Oct 12–18, 2026", index: 0 },
  { value: "oct-19", label: "Oct 19–25, 2026", index: 1 },
] as const;

type WeekValue = (typeof weeks)[number]["value"];

const wholeDollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const exactDollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const quantityFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

function dollars(value: number): string {
  return Number.isInteger(value) ? wholeDollars.format(value) : exactDollars.format(value);
}

function signedDollars(value: number): string {
  if (value > 0) return `+${dollars(value)}`;
  if (value < 0) return `-${dollars(Math.abs(value))}`;
  return dollars(0);
}

function baselineText(value: number | null): string {
  return value === null ? "No baseline" : dollars(value);
}

function deltaText(value: number | null): string {
  return value === null ? "No baseline" : signedDollars(value);
}

function deltaScale(rows: readonly ReportRow[]): { maxAbs: number; known: number; missing: number } {
  let maxAbs = 0;
  let known = 0;
  let missing = 0;
  for (const row of rows) {
    if (row.baseline === null || row.delta === null) {
      missing += 1;
      continue;
    }
    known += 1;
    maxAbs = Math.max(maxAbs, Math.abs(row.delta));
  }
  return { maxAbs, known, missing };
}

function scaleBasisNote(rows: readonly ReportRow[]): string {
  const { known, missing } = deltaScale(rows);
  if (known === 0) return "No service has a baseline on this peak day.";
  if (missing === 0) return "Delta bars share one scale across all services on this peak day.";
  const verb = missing === 1 ? "service has" : "services have";
  const pronoun = missing === 1 ? "is" : "are";
  return `Delta bars share one scale across services with a baseline; ${missing} ${verb} no baseline and ${pronoun} excluded from the scale.`;
}

function isVisibleControl(element: HTMLElement | null | undefined): element is HTMLElement {
  return Boolean(element && element.isConnected && !element.closest("[hidden]"));
}

function CostReport({ mode }: { mode: ReportMode }) {
  const week = signal<WeekValue>("oct-12");
  const stress = signal(false);
  const inspectedId = signal<string | null>(null);

  let backButton: HTMLElement | null = null;
  let summaryTrigger: HTMLElement | null = null;
  let returnTarget: HTMLElement | null = null;
  const rowTriggers = new Map<string, HTMLElement>();

  const report = derived(() => {
    const selected = weeks.find((entry) => entry.value === week.value) ?? weeks[0];
    return reportFor(selected.index, stress.value);
  });
  const categories = derived(() => report.value.categories);
  const peak = derived(() => report.value.peak);
  const dailySeries = derived<readonly ChartSeries[]>(() => [
    { id: "daily-cost", label: "Daily cost", values: report.value.daily },
  ]);
  const topDriver = derived<ReportRow | undefined>(() =>
    report.value.rows.find((row) => row.baseline !== null && row.delta !== null),
  );
  const detailRow = derived<ReportRow | undefined>(() =>
    inspectedId.value === null
      ? undefined
      : report.value.rows.find((row) => row.id === inspectedId.value),
  );
  const showingUsage = derived(() => detailRow.value !== undefined);
  const weekStatus = derived(() => {
    const data = report.value;
    if (week.value === "oct-12" && stress.value) {
      return `${data.label} · Peak day ${data.peakDate} · Higher compute baseline active`;
    }
    if (week.value === "oct-19" && stress.value) {
      return `${data.label} · Peak day ${data.peakDate} · Baseline shift applies to Oct 12–18, 2026 only`;
    }
    return `${data.label} · Peak day ${data.peakDate}`;
  });

  const openUsage = (serviceId: string, event: Event) => {
    returnTarget = event.currentTarget instanceof HTMLElement ? event.currentTarget : null;
    inspectedId.value = serviceId;
    queueMicrotask(() => backButton?.focus());
  };

  const closeUsage = () => {
    const serviceId = inspectedId.value;
    inspectedId.value = null;
    queueMicrotask(() => {
      const candidate = isVisibleControl(returnTarget)
        ? returnTarget
        : serviceId !== null && isVisibleControl(rowTriggers.get(serviceId))
          ? rowTriggers.get(serviceId)
          : isVisibleControl(summaryTrigger)
            ? summaryTrigger
            : null;
      candidate?.focus();
    });
  };

  const serviceButton = (row: ReportRow) => (
    <Button
      variant="quiet"
      size="small"
      aria-label={`${row.name}, inspect usage`}
      ref={(element: HTMLElement) => {
        rowTriggers.set(row.id, element);
        return () => {
          if (rowTriggers.get(row.id) === element) rowTriggers.delete(row.id);
        };
      }}
      onClick={(event: MouseEvent) => openUsage(row.id, event)}
    >
      {row.name}
    </Button>
  );

  const serviceRows = derived<TableRow[]>(() => {
    const { maxAbs } = deltaScale(report.value.rows);
    return report.value.rows.map((row) => ({
      id: row.id,
      cells: [
        serviceButton(row),
        dollars(row.cost),
        baselineText(row.baseline),
        mode === "drivers" ? (
          <DeltaBar value={row.delta} maxAbs={maxAbs} formatValue={signedDollars} />
        ) : (
          deltaText(row.delta)
        ),
      ],
    }));
  });

  const usageRows = derived<TableRow[]>(() => {
    const row = detailRow.value;
    if (!row) return [];
    return row.usage.map((entry, index) => ({
      id: `${row.id}-${entry.resource}-${entry.sku}-${index}`,
      cells: [
        entry.resource,
        entry.sku,
        entry.region ?? "No region",
        entry.quantity == null
          ? "No quantity"
          : `${quantityFormat.format(entry.quantity)} ${entry.unit}`,
        dollars(entry.cost),
      ],
    }));
  });

  const inspectButton = (variant: "solid" | "outline") => (
    <span hidden={derived(() => topDriver.value === undefined)}>
      <Button
        variant={variant}
        size="small"
        ref={(element: HTMLElement) => {
          summaryTrigger = element;
          return () => {
            if (summaryTrigger === element) summaryTrigger = null;
          };
        }}
        onClick={(event: MouseEvent) => {
          const driver = topDriver.value;
          if (driver) openUsage(driver.id, event);
        }}
      >
        Inspect usage
      </Button>
    </span>
  );

  return (
    <Page width="wide">
      <PageHeader>
        <PageHeaderCopy>
          <PageHeaderTitle>Cloud costs</PageHeaderTitle>
          <PageHeaderDescription>{weekStatus}</PageHeaderDescription>
        </PageHeaderCopy>
      </PageHeader>

      <PageToolbar>
        <Inline align="center" gap="section">
          <NativeSelect
            aria-label="Week"
            value={week}
            onValueChange={(next) => {
              if (next === "oct-12" || next === "oct-19") week.value = next;
            }}
          >
            {weeks.map((option) => (
              <NativeSelectOption value={option.value}>{option.label}</NativeSelectOption>
            ))}
          </NativeSelect>
          <Switch
            checked={stress}
            onCheckedChange={(next) => {
              stress.value = next === true;
            }}
          >
            <SwitchInput />
            <SwitchTrack>
              <SwitchThumb />
            </SwitchTrack>
            <SwitchLabel>Higher compute baseline</SwitchLabel>
          </Switch>
        </Inline>
      </PageToolbar>

      <div hidden={showingUsage}>
        {mode === "daily" ? (
          <Stack gap="section">
            <Card>
              <CardContent>
                <Grid minColumnWidth="wide" gap="section">
                  <Stat>
                    <StatLabel>Weekly total</StatLabel>
                    <StatValue>{derived(() => dollars(report.value.total))}</StatValue>
                    <StatDetail>{derived(() => report.value.label)}</StatDetail>
                  </Stat>
                  <Stack gap="group" align="start">
                    <Stat density="compact">
                      <StatLabel>
                        {derived(() => `Largest increase · ${report.value.peakDate}`)}
                      </StatLabel>
                      <StatValue>{derived(() => topDriver.value?.name ?? "No baseline")}</StatValue>
                      <StatDetail>
                        {derived(() => {
                          const driver = topDriver.value;
                          if (!driver || driver.baseline === null || driver.delta === null) {
                            return "No service has a baseline for comparison.";
                          }
                          return `${signedDollars(driver.delta)} vs ${dollars(driver.baseline)} baseline`;
                        })}
                      </StatDetail>
                    </Stat>
                    {inspectButton("outline")}
                  </Stack>
                </Grid>
              </CardContent>
            </Card>

            <Card>
              <CardContent>
                <Chart
                  type="bar"
                  title="Daily spend"
                  categories={categories}
                  series={dailySeries}
                  highlightIndex={peak}
                  valueLabels="all"
                  formatValue={dollars}
                  height={240}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Peak day by service</CardTitle>
                <CardDescription>
                  {derived(
                    () =>
                      `${report.value.peakDate} compared against each service baseline. Select a service to inspect usage.`,
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent edge="shared">
                <Table
                  aria-label="Peak day service costs"
                  narrow="stack"
                  columns={[
                    { id: "service", header: "Service", minWidth: 160 },
                    { id: "cost", header: "Peak cost", align: "end", width: 116, minWidth: 96 },
                    { id: "baseline", header: "Baseline", align: "end", width: 124, minWidth: 104 },
                    { id: "delta", header: "vs baseline", align: "end", width: 124, minWidth: 104 },
                  ]}
                  rows={serviceRows}
                />
              </CardContent>
            </Card>
          </Stack>
        ) : (
          <Stack gap="section">
            <Grid minColumnWidth="wide" gap="section">
              <Card>
                <CardContent>
                  <Stack gap="section" align="start">
                    <Text variant="eyebrow">Top driver on peak day</Text>
                    <Stat>
                      <StatLabel>
                        {derived(() => {
                          const driver = topDriver.value;
                          return driver
                            ? `${driver.name} · ${report.value.peakDate}`
                            : report.value.peakDate;
                        })}
                      </StatLabel>
                      <StatValue>
                        {derived(() => {
                          const driver = topDriver.value;
                          return driver && driver.delta !== null
                            ? signedDollars(driver.delta)
                            : "No baseline";
                        })}
                      </StatValue>
                      <StatDetail>
                        {derived(() => {
                          const driver = topDriver.value;
                          if (!driver || driver.baseline === null) {
                            return "No service has a baseline for comparison.";
                          }
                          return `${dollars(driver.cost)} peak vs ${dollars(driver.baseline)} baseline`;
                        })}
                      </StatDetail>
                    </Stat>
                    {inspectButton("solid")}
                  </Stack>
                </CardContent>
              </Card>

              <Card>
                <CardContent>
                  <Stack gap="group">
                    <Stat density="compact">
                      <StatLabel>Weekly total</StatLabel>
                      <StatValue>{derived(() => dollars(report.value.total))}</StatValue>
                      <StatDetail>{derived(() => report.value.label)}</StatDetail>
                    </Stat>
                    <Chart
                      type="line"
                      title="Daily trend"
                      categories={categories}
                      series={dailySeries}
                      highlightIndex={peak}
                      valueLabels="highlight"
                      formatValue={dollars}
                      height={180}
                    />
                  </Stack>
                </CardContent>
              </Card>
            </Grid>

            <Card>
              <CardHeader>
                <CardTitle>Service cost drivers</CardTitle>
                <CardDescription>
                  {derived(() => scaleBasisNote(report.value.rows))}
                </CardDescription>
              </CardHeader>
              <CardContent edge="shared">
                <Table
                  aria-label="Service cost drivers"
                  narrow="stack"
                  columns={[
                    { id: "service", header: "Service", minWidth: 160 },
                    { id: "cost", header: "Peak cost", align: "end", width: 112, minWidth: 96 },
                    { id: "baseline", header: "Baseline", align: "end", width: 120, minWidth: 104 },
                    { id: "delta", header: "Change vs baseline", minWidth: 200 },
                  ]}
                  rows={serviceRows}
                />
              </CardContent>
            </Card>
          </Stack>
        )}
      </div>

      <div hidden={derived(() => !showingUsage.value)}>
        <Stack gap="section">
          <ActionRow>
            <Button
              variant="outline"
              size="small"
              ref={(element: HTMLElement) => {
                backButton = element;
                return () => {
                  if (backButton === element) backButton = null;
                };
              }}
              onClick={closeUsage}
            >
              <Icon name="arrow-left" size={14} />
              Back to overview
            </Button>
          </ActionRow>

          <Card>
            <CardHeader>
              <CardTitle>{derived(() => detailRow.value?.name ?? "Service usage")}</CardTitle>
              <CardDescription>
                {derived(() => {
                  const row = detailRow.value;
                  if (!row) return "";
                  const base =
                    row.baseline === null ? "no baseline" : `${dollars(row.baseline)} baseline`;
                  const change =
                    row.delta === null ? "no baseline delta" : `${signedDollars(row.delta)}`;
                  return `${report.value.peakDate} · ${dollars(row.cost)} peak · ${base} · ${change}`;
                })}
              </CardDescription>
            </CardHeader>
            <CardContent edge="shared">
              <Table
                aria-label="Service usage breakdown"
                narrow="stack"
                columns={[
                  { id: "resource", header: "Resource", minWidth: 140 },
                  { id: "sku", header: "SKU", minWidth: 140 },
                  { id: "region", header: "Region", width: 116, minWidth: 104 },
                  { id: "quantity", header: "Quantity", align: "end", width: 132, minWidth: 112 },
                  { id: "cost", header: "Cost", align: "end", width: 104, minWidth: 96 },
                ]}
                rows={usageRows}
              />
            </CardContent>
          </Card>
        </Stack>
      </div>
    </Page>
  );
}

export const DailyCostsStory = defineStory({
  id: "report-daily-costs",
  title: "Report Composition · Daily costs overview",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Daily costs",
  description:
    "Weekly cloud spend with direct bar labels, the largest peak-day driver, and service usage drill-down.",
  covers: ["Stat", "Chart bar", "Table", "NativeSelect", "Switch", "usage drill-down"],
  render: () => <CostReport mode="daily" />,
});

export const CostDriversStory = defineStory({
  id: "report-cost-drivers",
  title: "Report Composition · Peak day cost drivers",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Cost drivers",
  description:
    "Peak-day top growth driver paired with the weekly trend line, shared-scale DeltaBar table, and usage drill-down.",
  covers: ["Stat", "Chart line", "DeltaBar", "Table", "NativeSelect", "Switch", "usage drill-down"],
  render: () => <CostReport mode="drivers" />,
});
