export type EngineName = "chromium" | "webkit";
export type SchemeName = "light" | "dark";
export type ViewportName = "phone" | "desktop";
export type AuditCategory =
  | "runtime"
  | "iframe"
  | "overflow"
  | "contrast"
  | "height-parity"
  | "interaction";
export type AuditSeverity = "error" | "warn";
export interface ShardSpec {
  index: number;
  total: number;
}
export interface SlotMeasure {
  slot: string;
  index: number;
  width: number;
  height: number;
  text: string;
}
export interface AuditFinding {
  target: string;
  engine: EngineName;
  scheme: SchemeName;
  viewport: ViewportName;
  category: AuditCategory;
  severity: AuditSeverity;
  message: string;
  details?: Record<string, unknown>;
}
export interface AuditReport {
  baseUrl: string;
  shard: ShardSpec;
  targets: string[];
  durationMs: number;
  findings: AuditFinding[];
  screenshots: string[];
  summary: {
    targetCount: number;
    errorCount: number;
    warnCount: number;
    byCategory: Record<AuditCategory, number>;
  };
}
export interface RgbaColor {
  r: number;
  g: number;
  b: number;
  a: number;
}
export interface HeightParityOptions {
  minAbsDiffPx?: number;
  minRatioDiff?: number;
  minWidthPx?: number;
}
export interface HeightParityIssue {
  slot: string;
  index: number;
  chromeHeight: number;
  webkitHeight: number;
  absDiff: number;
  ratioDiff: number;
  text: string;
}

export function parseShard(spec: string): ShardSpec {
  const match = /^(\d+)\/(\d+)$/.exec(spec);
  const index = Number(match?.[1]);
  const total = Number(match?.[2]);
  if (
    !match ||
    !Number.isSafeInteger(index) ||
    !Number.isSafeInteger(total) ||
    index < 1 ||
    total < 1 ||
    index > total
  )
    throw new Error(`Invalid shard: ${spec}; expected index/total with 1 <= index <= total`);
  return { index, total };
}
export function selectShard<T>(items: readonly T[], shard: ShardSpec): T[] {
  return items.filter((_, index) => index % shard.total === shard.index - 1);
}
export function parseCssColor(input: string): RgbaColor | null {
  const value = input.trim().toLowerCase();
  if (value === "transparent") return { r: 0, g: 0, b: 0, a: 0 };
  const match = /^(rgba?|color)\((.*)\)$/.exec(value);
  if (!match) return null;
  let body = match[2]!.trim();
  const srgb = match[1] === "color";
  if (srgb) {
    if (!body.startsWith("srgb ")) return null;
    body = body.slice(5).trim();
  }
  const parts = body.replaceAll(",", " ").replaceAll("/", " ").trim().split(/\s+/);
  if (parts.length < 3 || parts.length > 4) return null;
  const number = (part: string, scale: number) => {
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)%?$/.test(part)) return NaN;
    return part.endsWith("%")
      ? (Number(part.slice(0, -1)) * scale) / 100
      : Number(part) * (srgb && scale === 255 ? 255 : 1);
  };
  const [r, g, b] = parts.slice(0, 3).map((part) => number(part, 255));
  const a = parts[3] === undefined ? 1 : number(parts[3], 1);
  if (
    [r, g, b, a].some((n) => n === undefined || !Number.isFinite(n)) ||
    r! < 0 ||
    r! > 255 ||
    g! < 0 ||
    g! > 255 ||
    b! < 0 ||
    b! > 255 ||
    a < 0 ||
    a > 1
  )
    return null;
  return { r: r!, g: g!, b: b!, a };
}
export function compositeOver(fg: RgbaColor, bg: RgbaColor): RgbaColor {
  const a = fg.a + bg.a * (1 - fg.a);
  const channel = (f: number, b: number) => (a === 0 ? 0 : (f * fg.a + b * bg.a * (1 - fg.a)) / a);
  return { r: channel(fg.r, bg.r), g: channel(fg.g, bg.g), b: channel(fg.b, bg.b), a };
}
export function relativeLuminance(rgb: RgbaColor): number {
  const linear = (c: number) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(rgb.r) + 0.7152 * linear(rgb.g) + 0.0722 * linear(rgb.b);
}
export function contrastRatio(fg: RgbaColor, bg: RgbaColor): number {
  const a = relativeLuminance(compositeOver(fg, bg));
  const b = relativeLuminance(bg);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
export function findHeightParityIssues(
  chromeSlots: readonly SlotMeasure[],
  webkitSlots: readonly SlotMeasure[],
  opts: HeightParityOptions = {},
): HeightParityIssue[] {
  const chrome = new Map(chromeSlots.map((s) => [`${s.slot}#${s.index}`, s]));
  const issues: HeightParityIssue[] = [];
  for (const webkit of webkitSlots) {
    const c = chrome.get(`${webkit.slot}#${webkit.index}`);
    if (
      !c ||
      c.width < (opts.minWidthPx ?? 20) ||
      webkit.width < (opts.minWidthPx ?? 20) ||
      c.height <= 0 ||
      webkit.height <= 0
    )
      continue;
    const absDiff = Math.abs(webkit.height - c.height);
    const ratioDiff = absDiff / Math.max(1, Math.min(c.height, webkit.height));
    if (absDiff > (opts.minAbsDiffPx ?? 16) && ratioDiff > (opts.minRatioDiff ?? 0.2))
      issues.push({
        slot: c.slot,
        index: c.index,
        chromeHeight: c.height,
        webkitHeight: webkit.height,
        absDiff,
        ratioDiff,
        text: c.text,
      });
  }
  return issues;
}
export function summarizeFindings(
  findings: readonly AuditFinding[],
  targetCount: number,
): AuditReport["summary"] {
  const byCategory: Record<AuditCategory, number> = {
    runtime: 0,
    iframe: 0,
    overflow: 0,
    contrast: 0,
    "height-parity": 0,
    interaction: 0,
  };
  let errorCount = 0;
  let warnCount = 0;
  for (const finding of findings) {
    byCategory[finding.category]++;
    if (finding.severity === "error") errorCount++;
    else warnCount++;
  }
  return { targetCount, errorCount, warnCount, byCategory };
}
