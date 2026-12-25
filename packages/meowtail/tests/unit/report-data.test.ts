import { describe, expect, it } from "bun:test";
import { reportFor } from "../../stories/review/report-data.ts";

describe("reportFor", () => {
  it("derives week 0 non-stress metrics and sorts rows by descending delta", () => {
    const report = reportFor(0, false);

    expect(report.label).toBe("Oct 12\u201318, 2026");
    expect(report.categories).toEqual([
      "Mon 12",
      "Tue 13",
      "Wed 14",
      "Thu 15",
      "Fri 16",
      "Sat 17",
      "Sun 18",
    ]);
    expect(report.daily).toEqual([1120, 1180, 2516, 1260, 1210, 1140, 1090]);
    expect(report.total).toBe(9516);
    expect(report.peak).toBe(2);
    expect(report.peakDate).toBe("Wed, Oct 14");

    expect(
      report.rows.map((row) => ({
        id: row.id,
        name: row.name,
        cost: row.cost,
        baseline: row.baseline,
        delta: row.delta,
      })),
    ).toEqual([
      { id: "compute", name: "Compute Engine", cost: 1920, baseline: 580, delta: 1340 },
      { id: "warehouse", name: "Analytics Warehouse", cost: 384, baseline: 320, delta: 64 },
      { id: "storage", name: "Object Storage", cost: 212, baseline: 220, delta: -8 },
    ]);
  });

  it("changes only week 0 compute baseline under stress and keeps numeric delta sort order", () => {
    const normal = reportFor(0, false);
    const stressed = reportFor(0, true);

    expect(stressed.daily).toEqual(normal.daily);
    expect(stressed.total).toBe(normal.total);
    expect(stressed.peak).toBe(normal.peak);
    expect(stressed.peakDate).toBe(normal.peakDate);

    expect(
      stressed.rows.map((row) => ({
        id: row.id,
        cost: row.cost,
        baseline: row.baseline,
        delta: row.delta,
      })),
    ).toEqual([
      { id: "warehouse", cost: 384, baseline: 320, delta: 64 },
      { id: "compute", cost: 1920, baseline: 1900, delta: 20 },
      { id: "storage", cost: 212, baseline: 220, delta: -8 },
    ]);
  });

  it("derives week 1 identically in both stress modes and keeps null/undefined distinct", () => {
    const normal = reportFor(1, false);
    const stressed = reportFor(1, true);

    expect(stressed).toEqual(normal);
    expect(normal.label).toBe("Oct 19\u201325, 2026");
    expect(normal.categories).toEqual([
      "Mon 19",
      "Tue 20",
      "Wed 21",
      "Thu 22",
      "Fri 23",
      "Sat 24",
      "Sun 25",
    ]);
    expect(normal.daily).toEqual([1260, 1310, 1240, 1380, 1290, 3530, 1170]);
    expect(normal.total).toBe(11180);
    expect(normal.peak).toBe(5);
    expect(normal.peakDate).toBe("Sat, Oct 24");

    expect(
      normal.rows.map((row) => ({
        id: row.id,
        cost: row.cost,
        baseline: row.baseline,
        delta: row.delta,
      })),
    ).toEqual([
      { id: "network", cost: 2680, baseline: 420, delta: 2260 },
      { id: "compute", cost: 600, baseline: 560, delta: 40 },
      { id: "audit", cost: 250, baseline: null, delta: null },
    ]);

    const auditUsage = normal.rows[2].usage;
    expect(auditUsage).toHaveLength(2);
    expect(auditUsage[0].region).toBeNull();
    expect("quantity" in auditUsage[0]).toBe(true);
    expect(auditUsage[0].quantity).toBeUndefined();
    expect(auditUsage[1].region).toBe("us-east4");
    expect(auditUsage[1].quantity).toBeNull();
  });

  it("returns fresh arrays and objects on each invocation", () => {
    const first = reportFor(0, false);
    first.categories.push("Extra");
    first.daily[0] = 99999;
    first.rows[0].usage[0].cost = 1;
    first.rows.pop();

    const second = reportFor(0, false);
    expect(second.categories).toHaveLength(7);
    expect(second.daily[0]).toBe(1120);
    expect(second.rows).toHaveLength(3);
    expect(second.rows[0].usage[0].cost).toBe(1440);
  });

  it("throws a RangeError for invalid week indices", () => {
    for (const invalid of [-1, 2, 0.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => reportFor(invalid, false)).toThrow(RangeError);
    }
  });
});
