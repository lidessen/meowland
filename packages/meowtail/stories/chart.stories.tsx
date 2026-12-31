import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import { ActionRow, Button } from "meowtail";
import { Chart, type ChartSeries } from "meowtail/content";
import { Specimen, Specimens } from "./specimen";

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const weekDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const weekDates = ["Dec 14", "Dec 15", "Dec 16", "Dec 17", "Dec 18", "Dec 19", "Dec 20"];
const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const formatUsd = (value: number) => usd.format(value);

export const ChartStory = defineStory({
  id: "chart",
  title: "Chart · Compare and follow a trend",
  group: "Content and inspection",
  groupOrder: 70,
  component: "Chart",
  description:
    "Bars compare categories and a line follows a trend. A legend names each series, line markers differ by shape, arrow keys read each category aloud, and Show data opens every value as a table. Single-series charts can keep a persistent highlight and direct value labels.",
  covers: [
    "Chart bar",
    "Chart line",
    "missing value",
    "keyboard readout",
    "data table",
    "persistent highlight",
    "value labels",
  ],
  render: () => {
    const latency = signal<readonly ChartSeries[]>([
      { id: "p50", label: "Median", values: [120, 118, 131, 125, 140, 138, 129] },
      { id: "p95", label: "95th percentile", values: [310, 290, 355, 330, 402, 380, 344] },
    ]);
    const targetDay = signal<number | null>(3);
    const dailyRevenue = signal<readonly ChartSeries[]>([
      { id: "revenue", label: "Daily revenue", values: [1240, 1420, 1310, 1840, 1690, 1520, 1730] },
    ]);
    return (
      <Specimens>
        <Specimen label="Comparison">
          <Chart
            type="bar"
            title="Tasks completed by team"
            description="This quarter; Support has not reported March yet."
            categories={["Design", "Platform", "Support", "Research"]}
            highlightIndex={1}
            valueLabels="all"
            series={[
              { id: "jan", label: "January", values: [42, 61, 38, 17] },
              { id: "feb", label: "February", values: [48, 57, 44, 21] },
              { id: "mar", label: "March", values: [51, 66, null, 25] },
            ]}
          />
        </Specimen>
        <Specimen
          label="Daily spend (all labels)"
          note="Single-series bar chart with valueLabels='all' and a persistent target."
        >
          <Chart
            type="bar"
            title="Daily spend"
            description="Seven-day total with Thursday highlighted."
            categories={weekDays}
            formatValue={formatUsd}
            highlightIndex={3}
            valueLabels="all"
            series={[
              {
                id: "spend",
                label: "Spend",
                values: [1240, 980, 1520, 2150, 1890, 1120, 1460],
              },
            ]}
          />
        </Specimen>
        <Specimen
          label="Daily revenue (highlight)"
          note="Single-series line chart; target and data update deterministically through signals."
        >
          <Chart
            type="line"
            title="Daily revenue"
            description="The summary stays readable when narrow axis labels thin out."
            categories={weekDates}
            formatValue={formatUsd}
            highlightIndex={targetDay}
            valueLabels="highlight"
            series={dailyRevenue}
          />
          <ActionRow>
            <Button
              variant="outline"
              size="small"
              onClick={() => {
                targetDay.value = 3;
              }}
            >
              Target Dec 17
            </Button>
            <Button
              variant="outline"
              size="small"
              onClick={() => {
                targetDay.value = 5;
              }}
            >
              Target Dec 19
            </Button>
            <Button
              variant="outline"
              size="small"
              onClick={() => {
                dailyRevenue.value = [
                  {
                    id: "revenue",
                    label: "Daily revenue",
                    values: [1310, 1490, 1280, 2040, 1750, 1610, 1820],
                  },
                ];
              }}
            >
              Update revenue
            </Button>
            <Button
              variant="outline"
              size="small"
              onClick={() => {
                targetDay.value = null;
              }}
            >
              Clear target
            </Button>
          </ActionRow>
        </Specimen>
        <Specimen label="Trend">
          <Chart
            type="line"
            title="Monthly active readers"
            unit="k"
            categories={months}
            series={[
              {
                id: "readers",
                label: "Readers",
                values: [12.4, 13.1, 14.8, 14.2, 16.9, 18.3, 17.7, 19.2, 21.4, 22.8, 24.1, 26.5],
              },
            ]}
          />
        </Specimen>
        <Specimen
          label="Host updates"
          note="The host replaces the values; marks keep their identity."
        >
          <Chart
            type="line"
            title="Response time"
            unit=" ms"
            height={200}
            categories={["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]}
            series={latency}
          />
          <ActionRow>
            <Button
              variant="outline"
              size="small"
              onClick={() => {
                latency.value = latency.value.map((entry) => ({
                  ...entry,
                  values: entry.values.map((value) =>
                    value === null ? null : Math.round(value * (0.85 + Math.random() * 0.3)),
                  ),
                }));
              }}
            >
              New week
            </Button>
          </ActionRow>
        </Specimen>
      </Specimens>
    );
  },
});
