import { h } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  ActionRow,
  Button,
  CardContent,
  Chart,
  Container,
  DeltaBar,
  Grid,
  Icon,
  Inline,
  Item,
  ItemContent,
  ItemTitle,
  ItemTrailing,
  LayoutItem,
  NativeSelect,
  NativeSelectOption,
  PageHeader,
  PageHeaderActions,
  PageHeaderCopy,
  PageHeaderTitle,
  Section,
  SectionDescription,
  SectionHeader,
  SectionTitle,
  Separator,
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

function signedDollars(value: number, format = dollars): string {
  return value > 0 ? `+${format(value)}` : format(value);
}

function baselineText(value: number | null): string {
  return value === null ? "No baseline" : exactDollars.format(value);
}

function deltaText(value: number | null): string {
  return value === null ? "No baseline" : signedDollars(value, exactDollars.format);
}

function deltaScale(rows: readonly ReportRow[]): {
  maxAbs: number;
  known: number;
  missing: number;
} {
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
  if (known === 0) return "No baseline data for delta bars.";
  if (missing === 0) return "Shared peak-day scale.";
  const noun = missing === 1 ? "service" : "services";
  return `Shared scale excludes ${missing} ${noun} without a baseline.`;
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

  const serviceLink = (row: ReportRow) => (
    <Item
      size="small"
      render={(part) => (
        <button
          {...part}
          type="button"
          title={row.name}
          aria-label={`${row.name}, inspect usage`}
          onClick={(event: MouseEvent) => openUsage(row.id, event)}
        />
      )}
      ref={(element: HTMLElement) => {
        rowTriggers.set(row.id, element);
        return () => {
          if (rowTriggers.get(row.id) === element) rowTriggers.delete(row.id);
        };
      }}
    >
      <ItemContent>
        <ItemTitle>{row.name}</ItemTitle>
      </ItemContent>
      <ItemTrailing>
        <Icon name="arrow-right" size={14} />
      </ItemTrailing>
    </Item>
  );

  const serviceRows = derived<TableRow[]>(() => {
    const { maxAbs } = deltaScale(report.value.rows);
    return report.value.rows.map((row) => ({
      id: row.id,
      cells: [
        serviceLink(row),
        exactDollars.format(row.cost),
        baselineText(row.baseline),
        mode === "drivers" ? (
          <DeltaBar
            value={row.delta}
            maxAbs={maxAbs}
            formatValue={dollars}
            missingLabel="No baseline"
          />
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
        exactDollars.format(entry.cost),
      ],
    }));
  });

  const inspectButton = (variant: "quiet" | "outline") => (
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

  const peakDayDescription = (
    <Text variant="secondary">
      {derived(
        () => `${report.value.peakDate} · Service costs on the highest-spend day of the week.`,
      )}
    </Text>
  );

  const baselineControls = (
    <Stack gap="group">
      <Separator />
      <Inline align="center" justify="between" gap="group">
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
        <Text variant="caption" render={(part) => <span {...part} />}>
          Applies to Oct 12–18 only.
        </Text>
      </Inline>
    </Stack>
  );

  return (
    <Container width="page">
      <Stack gap="panel">
        <PageHeader>
          <PageHeaderCopy>
            <PageHeaderTitle>Cloud costs</PageHeaderTitle>
          </PageHeaderCopy>
          <PageHeaderActions>
            <LayoutItem basis={200}>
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
            </LayoutItem>
          </PageHeaderActions>
        </PageHeader>

        <div hidden={showingUsage}>
          {mode === "daily" ? (
            <Stack gap="panel">
              <Stat>
                <StatLabel>Weekly total</StatLabel>
                <StatValue>{derived(() => dollars(report.value.total))}</StatValue>
              </Stat>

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

              <Inline align="center" justify="between" gap="group">
                <Inline align="baseline" gap="group">
                  <Text variant="caption" render={(part) => <span {...part} />}>
                    Largest increase
                  </Text>
                  <Text variant="label" render={(part) => <span {...part} />}>
                    {derived(() => topDriver.value?.name ?? "No baseline")}
                  </Text>
                  <Text variant="body" render={(part) => <strong {...part} />}>
                    {derived(() => {
                      const driver = topDriver.value;
                      return driver && driver.delta !== null ? signedDollars(driver.delta) : "";
                    })}
                  </Text>
                  <Text variant="caption" render={(part) => <span {...part} />}>
                    {derived(() => report.value.peakDate)}
                  </Text>
                </Inline>
                {inspectButton("outline")}
              </Inline>

              <CardContent edge="shared">
                {peakDayDescription}
                <Table
                  aria-label="Peak day service costs"
                  narrow="stack"
                  columns={[
                    { id: "service", header: "Service", minWidth: 160 },
                    { id: "cost", header: "Peak-day cost", align: "end", width: 120, minWidth: 96 },
                    { id: "baseline", header: "Baseline", align: "end", width: 128, minWidth: 104 },
                    { id: "delta", header: "vs baseline", align: "end", width: 128, minWidth: 104 },
                  ]}
                  rows={serviceRows}
                />
              </CardContent>

              {baselineControls}
            </Stack>
          ) : (
            <Stack gap="panel">
              <Grid minColumnWidth="wide" gap="panel" align="start">
                <Stack gap="section" align="start">
                  <Section titled>
                    <SectionHeader>
                      <SectionTitle>
                        {derived(() => topDriver.value?.name ?? "No baseline")}
                      </SectionTitle>
                    </SectionHeader>
                    <Stat>
                      <StatLabel>Largest increase</StatLabel>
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
                            return "No baseline for comparison.";
                          }
                          return `${report.value.peakDate} · ${dollars(driver.cost)} spent vs ${dollars(driver.baseline)} baseline`;
                        })}
                      </StatDetail>
                    </Stat>
                  </Section>
                  {inspectButton("quiet")}
                </Stack>

                <Stack gap="group">
                  <Stat density="compact">
                    <Inline align="baseline" gap="group">
                      <StatLabel>Weekly total</StatLabel>
                      <StatValue>{derived(() => dollars(report.value.total))}</StatValue>
                    </Inline>
                  </Stat>
                  <Chart
                    type="line"
                    title="Daily trend"
                    categories={categories}
                    series={dailySeries}
                    highlightIndex={peak}
                    valueLabels="highlight"
                    formatValue={dollars}
                    height={160}
                  />
                </Stack>
              </Grid>

              <CardContent edge="shared">
                {peakDayDescription}
                <Table
                  aria-label="Service cost drivers"
                  narrow="stack"
                  columns={[
                    { id: "service", header: "Service", minWidth: 160 },
                    { id: "cost", header: "Peak-day cost", align: "end", width: 112, minWidth: 96 },
                    { id: "baseline", header: "Baseline", align: "end", width: 120, minWidth: 104 },
                    { id: "delta", header: "Change vs baseline", minWidth: 220 },
                  ]}
                  rows={serviceRows}
                />
                <Text variant="caption">{derived(() => scaleBasisNote(report.value.rows))}</Text>
              </CardContent>

              {baselineControls}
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

            <Section titled>
              <SectionHeader>
                <SectionTitle>
                  {derived(() => detailRow.value?.name ?? "Service usage")}
                </SectionTitle>
                <SectionDescription>
                  {derived(() => {
                    const row = detailRow.value;
                    if (!row) return "";
                    const base =
                      row.baseline === null ? "no baseline" : `${dollars(row.baseline)} baseline`;
                    const change =
                      row.delta === null ? "no baseline delta" : signedDollars(row.delta);
                    return `${report.value.peakDate} · ${dollars(row.cost)} peak · ${base} · ${change}`;
                  })}
                </SectionDescription>
              </SectionHeader>
            </Section>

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
          </Stack>
        </div>
      </Stack>
    </Container>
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
