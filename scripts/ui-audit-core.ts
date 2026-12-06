export type EngineName = "chromium" | "webkit";
export type SchemeName = "light" | "dark";
export type ViewportName = "phone" | "desktop";
export type AuditCategory =
  | "runtime"
  | "iframe"
  | "overflow"
  | "contrast"
  | "height-parity"
  | "interaction"
  | "overlap"
  | "clipping"
  | "wrap"
  | "structure"
  | "perf";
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

export interface SiblingBoxMeasure {
  parentKey: string;
  selector: string;
  left: number;
  top: number;
  right: number;
  bottom: number;
  text: string;
}
export interface SiblingOverlapIssue {
  parentKey: string;
  first: string;
  second: string;
  overlapWidth: number;
  overlapHeight: number;
  overlapRatio: number;
  text: string;
}
export interface ClipMeasure {
  selector: string;
  scrollWidth: number;
  clientWidth: number;
  text: string;
}
export interface WrapMeasure {
  selector: string;
  height: number;
  lineHeight: number;
  text: string;
}

export function findSiblingOverlaps(
  boxes: readonly SiblingBoxMeasure[],
  opts: { minOverlapPx?: number; minOverlapRatio?: number } = {},
): SiblingOverlapIssue[] {
  const groups = new Map<string, SiblingBoxMeasure[]>();
  for (const box of boxes) {
    const group = groups.get(box.parentKey) ?? [];
    group.push(box);
    groups.set(box.parentKey, group);
  }
  const issues: SiblingOverlapIssue[] = [];
  for (const [parentKey, group] of groups) {
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        const a = group[i]!;
        const b = group[j]!;
        const overlapWidth = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const overlapHeight = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        const areaA = (a.right - a.left) * (a.bottom - a.top);
        const areaB = (b.right - b.left) * (b.bottom - b.top);
        const overlapRatio = (overlapWidth * overlapHeight) / Math.min(areaA, areaB);
        if (
          areaA > 0 &&
          areaB > 0 &&
          overlapWidth > (opts.minOverlapPx ?? 4) &&
          overlapHeight > (opts.minOverlapPx ?? 4) &&
          overlapRatio > (opts.minOverlapRatio ?? 0.05)
        )
          issues.push({
            parentKey,
            first: a.selector,
            second: b.selector,
            overlapWidth,
            overlapHeight,
            overlapRatio,
            text: [a.text, b.text].filter(Boolean).join(" / "),
          });
      }
    }
  }
  return issues;
}
export function findClippedElements(
  elements: readonly ClipMeasure[],
  tolerancePx = 2,
): ClipMeasure[] {
  return elements.filter(
    (element) => element.clientWidth > 0 && element.scrollWidth > element.clientWidth + tolerancePx,
  );
}
export function findAbnormalWraps(
  elements: readonly WrapMeasure[],
  maxLinesRatio = 1.9,
): WrapMeasure[] {
  return elements.filter(
    (element) => element.lineHeight > 0 && element.height > element.lineHeight * maxLinesRatio,
  );
}
export function evaluateDomBudget(
  nodeCount: number,
  opts: { warnAt?: number; errorAt?: number } = {},
): AuditSeverity | null {
  if (nodeCount > (opts.errorAt ?? 5000)) return "error";
  if (nodeCount > (opts.warnAt ?? 3000)) return "warn";
  return null;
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
    overlap: 0,
    clipping: 0,
    wrap: 0,
    structure: 0,
    perf: 0,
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
