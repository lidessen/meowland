export interface Usage {
  resource: string;
  sku: string;
  region: string | null;
  quantity: number | null | undefined;
  unit: string;
  cost: number;
}

export interface ReportRow {
  id: string;
  name: string;
  cost: number;
  baseline: number | null;
  delta: number | null;
  usage: Usage[];
}

export interface Report {
  label: string;
  categories: string[];
  daily: number[];
  peak: number;
  peakDate: string;
  total: number;
  rows: ReportRow[];
}

interface ServiceFixture {
  id: string;
  name: string;
  baseline: number | null;
  stressBaseline?: number;
  usage: readonly Usage[];
}

type DayFixture = number | readonly ServiceFixture[];

interface WeekFixture {
  id: string;
  label: string;
  start: number;
  days: readonly DayFixture[];
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

const WEEKS: readonly WeekFixture[] = [
  {
    id: "oct-12",
    label: "Oct 12\u201318, 2026",
    start: 12,
    days: [
      1120,
      1180,
      [
        {
          id: "compute",
          name: "Compute Engine",
          baseline: 580,
          stressBaseline: 1900,
          usage: [
            {
              resource: "Batch inference workers",
              sku: "A100 GPU on demand",
              region: "us-central1",
              quantity: 480,
              unit: "GPU-hours",
              cost: 1440,
            },
            {
              resource: "Orchestration pool",
              sku: "General purpose vCPU",
              region: "us-central1",
              quantity: 12000,
              unit: "vCPU-hours",
              cost: 480,
            },
          ],
        },
        {
          id: "warehouse",
          name: "Analytics Warehouse",
          baseline: 320,
          usage: [
            {
              resource: "Hourly invoice aggregates",
              sku: "On-demand queries",
              region: "us-east4",
              quantity: 64,
              unit: "TiB scanned",
              cost: 384,
            },
          ],
        },
        {
          id: "storage",
          name: "Object Storage",
          baseline: 220,
          usage: [
            {
              resource: "Invoice export archive",
              sku: "Standard storage",
              region: "us-east4",
              quantity: 10600,
              unit: "GiB-days",
              cost: 212,
            },
          ],
        },
      ],
      1260,
      1210,
      1140,
      1090,
    ],
  },
  {
    id: "oct-19",
    label: "Oct 19\u201325, 2026",
    start: 19,
    days: [
      1260,
      1310,
      1240,
      1380,
      1290,
      [
        {
          id: "network",
          name: "Global Cross-Region Replication and Data Transfer",
          baseline: 420,
          usage: [
            {
              resource: "Customer settlement archive replication across continents",
              sku: "Premium intercontinental replication data transfer",
              region: "europe-west1",
              quantity: 14000,
              unit: "GiB transferred",
              cost: 1960,
            },
            {
              resource: "Disaster recovery snapshots for downstream settlement processing",
              sku: "Inter-region snapshot recovery transfer surcharge",
              region: "asia-east1",
              quantity: 6000,
              unit: "GiB transferred",
              cost: 720,
            },
          ],
        },
        {
          id: "compute",
          name: "Compute Engine",
          baseline: 560,
          usage: [
            {
              resource: "Scheduled settlement workers",
              sku: "General purpose vCPU",
              region: "us-central1",
              quantity: 15000,
              unit: "vCPU-hours",
              cost: 600,
            },
          ],
        },
        {
          id: "audit",
          name: "Managed Audit Event Retention and Compliance Export",
          baseline: null,
          usage: [
            {
              resource: "Compliance export for the settlement reconciliation pipeline",
              sku: "Managed audit export processing surcharge",
              region: null,
              quantity: undefined,
              unit: "GiB processed",
              cost: 180,
            },
            {
              resource: "Regional settlement audit retention tier",
              sku: "Extended retention storage",
              region: "us-east4",
              quantity: null,
              unit: "GiB-days",
              cost: 70,
            },
          ],
        },
      ],
      1170,
    ],
  },
];

function sumCosts(items: readonly { cost: number }[]): number {
  return items.reduce((sum, item) => sum + item.cost, 0);
}

function buildRows(day: DayFixture, stress: boolean): ReportRow[] {
  if (typeof day === "number") return [];
  return day
    .map((service): ReportRow => {
      const cost = sumCosts(service.usage);
      const baseline =
        stress && service.stressBaseline !== undefined ? service.stressBaseline : service.baseline;
      return {
        id: service.id,
        name: service.name,
        cost,
        baseline,
        delta: baseline === null ? null : cost - baseline,
        usage: service.usage.map((item) => ({ ...item })),
      };
    })
    .sort((a, b) => {
      if (a.delta === null && b.delta === null) return 0;
      if (a.delta === null) return 1;
      if (b.delta === null) return -1;
      return b.delta - a.delta;
    });
}

/**
 * Returns derived weekly report data with fresh arrays and cloned usage items.
 * Row costs are summed from usage items; detail-day totals are summed from rows.
 */
export function reportFor(weekIndex: number, stress: boolean): Report {
  if (!Number.isInteger(weekIndex) || weekIndex < 0 || weekIndex >= WEEKS.length) {
    throw new RangeError(
      `Invalid weekIndex: ${String(weekIndex)}. Expected an integer between 0 and ${WEEKS.length - 1}.`,
    );
  }

  const week = WEEKS[weekIndex];
  const categories = WEEKDAYS.map((day, index) => `${day} ${week.start + index}`);
  const rowsByDay = week.days.map((day) => buildRows(day, stress));
  const daily = week.days.map((day, index) =>
    typeof day === "number" ? day : sumCosts(rowsByDay[index]),
  );

  let peak = 0;
  for (let i = 1; i < daily.length; i += 1) {
    if (daily[i] > daily[peak]) peak = i;
  }

  return {
    label: week.label,
    categories,
    daily,
    peak,
    peakDate: `${WEEKDAYS[peak]}, Oct ${week.start + peak}`,
    total: daily.reduce((sum, cost) => sum + cost, 0),
    rows: rowsByDay[peak],
  };
}
