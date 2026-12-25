import { h, keyed, type Context, type Props } from "meowjsx";
import { derived, isSignal, signal, unwrap, type MaybeSignal } from "meowjsx/signal";
import { Table, type TableRow } from "./table";
import { elementId } from "../shared/element-id";
import {
  admitSeries,
  barRect,
  bandCenter,
  chartSeriesLimit,
  linePath,
  markerPath,
  valueDomain,
  valueY,
  type ChartFrame,
  type ChartSeries,
} from "./chart-scale";
export { admitSeries, chartSeriesLimit, niceTicks, type ChartSeries } from "./chart-scale";

export interface ChartLabels {
  /** The legend list's accessible name. Defaults to "Legend". */
  legend?: string;
  /** Shown in place of a missing value. Defaults to "No value". */
  missing?: string;
  /** The data table's toggle. Defaults to "Show data". */
  data?: string;
  /** Header of the data table's first column. Defaults to "Category". */
  category?: string;
  /** How to read values with the keyboard, read when the plot takes focus. */
  hint?: string;
}

export interface ChartProps extends Props {
  /** Bars compare categories; a line follows a trend. Fixed for the mount. */
  type: "bar" | "line";
  /** Names the figure; shown as its caption. */
  title: string;
  label?: never;
  /** Retired. Use `labels.missing`. */
  missingLabel?: never;
  /** Retired. Use `labels.data`. */
  dataLabel?: never;
  /** Retired. Use `labels.category`. */
  categoryLabel?: never;
  /** Retired. Use `labels.hint`. */
  hint?: never;
  description?: string;
  categories: MaybeSignal<readonly string[]>;
  /** At most eight series, in the fixed color order; later ones are not drawn. */
  series: MaybeSignal<readonly ChartSeries[]>;
  /** Appended to every value, for example "%" or " ms". */
  unit?: string;
  /** Formats ticks, the inspection readout and the table. Overrides `unit`. */
  formatValue?: (value: number) => string;
  /** Plot height in px. The width follows the container. */
  height?: number;
  /** Positional index in `categories` to keep emphasized on a single-series chart. */
  highlightIndex?: MaybeSignal<number | null>;
  /**
   * Direct value labels on a single-series chart: every valid value (`"all"`) or only the
   * persistent highlight (`"highlight"`). Fixed for the mount. Defaults to `"highlight"`.
   */
  valueLabels?: "all" | "highlight";
  /** Live built-in copy: the legend name, a missing value, the data toggle and the keyboard hint. */
  labels?: MaybeSignal<ChartLabels>;
  className?: Props["className"];
}

const defaultWidth = 600;
const plotRightMargin = 12;
const captionCharWidth = 7;
const captionLabelGap = 8;

function resolveHighlightIndex(raw: number | null | undefined, count: number): number | undefined {
  if (typeof raw !== "number" || !Number.isInteger(raw)) return undefined;
  if (raw < 0 || raw >= count) return undefined;
  return raw === 0 ? 0 : raw;
}

/**
 * A bar or line chart of host data. Color is never the only cue: a legend names every series,
 * line markers differ by shape, and a data table carries every value.
 * @keyboard ArrowRight, ArrowLeft | Move between categories and announce their values when the chart has focus.
 * @keyboard Home, End | Read the first or last category.
 * @keyboard Escape | Clear the active category.
 */
export function Chart(
  {
    type,
    title,
    description,
    categories,
    series,
    unit = "",
    formatValue,
    height = 240,
    highlightIndex,
    valueLabels = "highlight",
    labels,
    className,
    ref,
    ...props
  }: ChartProps,
  context: Context<typeof Chart>,
) {
  const words = derived(() => ({
    legend: "Legend",
    missing: "No value",
    data: "Show data",
    category: "Category",
    hint: "Use the left and right arrow keys to read each category.",
    ...unwrap(labels),
  }));
  const numbers = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });
  const format = formatValue ?? ((value: number) => `${numbers.format(value)}${unit}`);
  const width = signal(defaultWidth);
  const hintId = elementId("chart-hint");
  const highlightId = elementId("chart-highlight");
  const cursor = signal<number | undefined>(undefined);
  const trackTarget =
    isSignal(highlightIndex) ||
    (typeof highlightIndex === "number" && Number.isInteger(highlightIndex) && highlightIndex >= 0);
  const showAllLabels = valueLabels === "all";
  let warned = false;

  const names = derived(() => unwrap(categories));
  const admitted = derived(() => {
    const given = unwrap(series);
    if (given.length > chartSeriesLimit && !warned) {
      warned = true;
      console.warn(`Chart "${title}" draws ${chartSeriesLimit} series; the rest are left out.`);
    }
    return admitSeries(given, names.value.length);
  });
  const isSingleSeries = derived(() => admitted.value.length === 1);
  const targetIndex = derived(() => {
    if (!isSingleSeries.value) return undefined;
    return resolveHighlightIndex(unwrap(highlightIndex), names.value.length);
  });
  const targetSummary = derived(() => {
    const index = targetIndex.value;
    if (index === undefined) return undefined;
    const entry = admitted.value[0]!;
    const value = entry.values[index] ?? null;
    return {
      index,
      category: names.value[index]!,
      series: entry.label,
      value: value === null ? words.value.missing : format(value),
      missing: value === null,
    };
  });
  const hasTarget = derived(() => targetSummary.value !== undefined);
  const hasTargetValue = derived(
    () => targetSummary.value !== undefined && !targetSummary.value.missing,
  );
  const ticks = derived(() => valueDomain(admitted.value, type === "bar"));
  const plotLeft = derived(() => {
    const longestTick = Math.max(...ticks.value.map((tick) => format(tick).length));
    return Math.min(96, 12 + longestTick * captionCharWidth);
  });
  const barLabelsFit = derived(() => {
    if (!isSingleSeries.value || !showAllLabels || type !== "bar") return true;
    const entry = admitted.value[0]!;
    const count = names.value.length;
    const formatted = entry.values
      .filter((value): value is number => value !== null)
      .map((value) => format(value));
    if (formatted.length === 0) return true;
    const left = plotLeft.value;
    const band = (width.value - left - plotRightMargin) / Math.max(1, count);
    const longestLabel = Math.max(...formatted.map((text) => text.length));
    if (band < longestLabel * captionCharWidth + captionLabelGap) return false;
    let previousEnd = Number.NEGATIVE_INFINITY;
    for (let index = 0; index < entry.values.length; index++) {
      const value = entry.values[index];
      if (value === null || value === undefined) continue;
      const half = (format(value).length * captionCharWidth) / 2;
      const center = left + band * (index + 0.5);
      const start =
        center - half < 0
          ? 0
          : center + half > width.value
            ? width.value - half * 2
            : center - half;
      if (start < previousEnd + captionLabelGap) return false;
      previousEnd = start + half * 2;
    }
    return true;
  });
  const effectiveShowAll = derived(() => showAllLabels && barLabelsFit.value);
  const labelsActive = derived(
    () => isSingleSeries.value && (effectiveShowAll.value || hasTargetValue.value),
  );
  const hasNegativeLabeledBar = derived(() => {
    if (type !== "bar" || !labelsActive.value) return false;
    const entry = admitted.value[0]!;
    if (effectiveShowAll.value) return entry.values.some((value) => value !== null && value < 0);
    const index = targetIndex.value;
    if (index === undefined) return false;
    const value = entry.values[index];
    return value !== null && value !== undefined && value < 0;
  });
  const describedBy = derived(() => (hasTarget.value ? `${hintId} ${highlightId}` : hintId));
  const frame = derived<ChartFrame>(() => ({
    width: width.value,
    height,
    // Room for the longest tick label at the caption size.
    left: plotLeft.value,
    right: plotRightMargin,
    top: labelsActive.value ? 28 : 12,
    bottom: hasNegativeLabeledBar.value ? 44 : 28,
  }));
  // Category labels thin out when the bands are narrower than the labels.
  const labelStep = derived(() => {
    const count = names.value.length;
    const band = (frame.value.width - frame.value.left - frame.value.right) / Math.max(1, count);
    const longest = Math.max(1, ...names.value.map((name) => name.length));
    return Math.max(
      1,
      Math.ceil((longest * captionCharWidth + captionLabelGap) / Math.max(1, band)),
    );
  });
  const readout = derived(() => {
    const index = cursor.value;
    if (index === undefined || index >= names.value.length) return "";
    const values = admitted.value.map(
      (entry) =>
        `${entry.label}: ${entry.values[index] === null ? words.value.missing : format(entry.values[index]!)}`,
    );
    return `${names.value[index]}. ${values.join(", ")}`;
  });

  const move = (index: number) => {
    const count = names.value.length;
    if (count === 0) return;
    cursor.value = Math.min(count - 1, Math.max(0, index));
  };
  // The plot is one focusable group with a virtual cursor over its categories. No category is a
  // focusable element, and the cursor clamps at both ends, so the roving focus engine (which moves
  // DOM focus between registered elements and wraps) does not apply.
  const keydown = (event: KeyboardEvent) => {
    const index = cursor.value;
    const last = names.value.length - 1;
    const next =
      event.key === "ArrowRight"
        ? index === undefined
          ? 0
          : index + 1
        : event.key === "ArrowLeft"
          ? index === undefined
            ? last
            : index - 1
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : undefined;
    if (next === undefined) {
      if (event.key === "Escape" && cursor.value !== undefined) {
        event.preventDefault();
        cursor.value = undefined;
      }
      return;
    }
    event.preventDefault();
    move(next);
  };
  const pointer = (event: PointerEvent) => {
    const target = event.currentTarget as HTMLElement;
    const bounds = target.getBoundingClientRect();
    const x = ((event.clientX - bounds.left) / bounds.width) * frame.value.width;
    const plot = frame.value.width - frame.value.left - frame.value.right;
    const count = names.value.length;
    if (count === 0 || x < frame.value.left || x > frame.value.left + plot) {
      cursor.value = undefined;
      return;
    }
    move(Math.floor(((x - frame.value.left) / plot) * count));
  };

  const categoryEntries = derived(() =>
    names.value.map((name, index) => ({ key: index, name, index })),
  );
  const seriesEntries = derived(() =>
    admitted.value.map((entry, slot) => ({ key: entry.id, entry, slot })),
  );
  const barEntries = derived(() =>
    admitted.value.flatMap((entry, slot) =>
      entry.values.map((value, index) => ({ key: `${entry.id}:${index}`, slot, index, value })),
    ),
  );
  const valueLabelEntries = derived(() => {
    if (!isSingleSeries.value) return [];
    if (!effectiveShowAll.value && !hasTargetValue.value) return [];
    const entry = admitted.value[0]!;
    const count = names.value.length;
    const indices = effectiveShowAll.value
      ? entry.values.map((_, index) => index)
      : [targetIndex.value!];
    const results: {
      key: string | number;
      index: number;
      x: number;
      y: number;
      text: string;
      baseline: "auto" | "hanging";
      anchor: "start" | "middle" | "end";
      target: boolean;
    }[] = [];
    for (const index of indices) {
      const value = entry.values[index];
      if (value === null || value === undefined) continue;
      const text = format(value);
      const center = bandCenter(frame.value, count, index);
      const half = (text.length * captionCharWidth) / 2;
      const anchor: "start" | "middle" | "end" =
        center - half < 0 ? "start" : center + half > frame.value.width ? "end" : "middle";
      const x = anchor === "start" ? 0 : anchor === "end" ? frame.value.width : center;
      const target = targetIndex.value === index;
      let y: number;
      let baseline: "auto" | "hanging" = "auto";
      if (type === "bar") {
        const rect = barRect(frame.value, ticks.value, count, 1, index, 0, value);
        if (value < 0) {
          y = rect.y + rect.height + 6;
          baseline = "hanging";
        } else {
          y = rect.y - 6;
        }
      } else {
        y = valueY(frame.value, ticks.value, value) - (target ? 10 : 8);
      }
      results.push({
        key: showAllLabels ? index : "target",
        index,
        x,
        y,
        text,
        baseline,
        anchor,
        target,
      });
    }
    return results;
  });
  const tableColumns = derived(
    () =>
      `${words.value.category}\u0002${admitted.value.map((entry) => `${entry.id}\u0000${entry.label}`).join("\u0001")}`,
  );
  const tableRows = derived<TableRow[]>(() =>
    names.value.map((name, index) => ({
      id: String(index),
      cells: [
        name,
        ...admitted.value.map((entry) =>
          entry.values[index] === null ? words.value.missing : format(entry.values[index]!),
        ),
      ],
    })),
  );

  return (
    <figure {...props} className={className} ref={[context.parts.root, ref]}>
      <figcaption ref={context.parts.caption}>
        <span ref={context.parts.title}>{title}</span>
        {description ? <span ref={context.parts.description}>{description}</span> : null}
      </figcaption>
      <ul
        aria-label={derived(() => words.value.legend)}
        hidden={derived(() => admitted.value.length < 2)}
        ref={context.parts.legend}
      >
        {keyed(
          seriesEntries,
          (item) => item.key,
          (item) => (
            <li ref={context.parts.legendItem}>
              <svg
                viewBox="0 0 12 12"
                width="12"
                height="12"
                aria-hidden="true"
                data-series={derived(() => String(item.value.slot + 1))}
                ref={context.parts.swatch}
              >
                {type === "line" ? (
                  <path d={derived(() => markerPath(item.value.slot, 6, 6, 4))} />
                ) : (
                  <rect x="1" y="1" width="10" height="10" rx="2" />
                )}
              </svg>
              <span>{derived(() => item.value.entry.label)}</span>
            </li>
          ),
        )}
      </ul>
      {trackTarget ? (
        <p id={highlightId} hidden={derived(() => !hasTarget.value)} ref={context.parts.highlight}>
          {derived(() =>
            targetSummary.value
              ? `${targetSummary.value.category} · ${targetSummary.value.series}: `
              : "",
          )}
          <strong data-missing={derived(() => (targetSummary.value?.missing ? "" : undefined))}>
            {derived(() => targetSummary.value?.value ?? "")}
          </strong>
        </p>
      ) : null}
      <div
        role="group"
        aria-label={title}
        aria-describedby={describedBy}
        tabIndex={0}
        onKeyDown={keydown}
        onPointerMove={pointer}
        onPointerLeave={(event: PointerEvent) => {
          if (
            event.currentTarget !== (event.currentTarget as HTMLElement).ownerDocument.activeElement
          )
            cursor.value = undefined;
        }}
        onBlur={() => {
          cursor.value = undefined;
        }}
        ref={[
          context.parts.plot,
          (element: HTMLElement) => {
            const measure = () => {
              const next = Math.round(element.clientWidth);
              if (next > 0 && next !== width.value) width.value = next;
            };
            measure();
            if (typeof ResizeObserver === "undefined") return;
            const observer = new ResizeObserver(measure);
            observer.observe(element);
            return () => observer.disconnect();
          },
        ]}
      >
        <svg
          aria-hidden="true"
          width="100%"
          height={String(height)}
          viewBox={derived(() => `0 0 ${frame.value.width} ${height}`)}
          preserveAspectRatio="none"
          ref={context.parts.svg}
        >
          <g ref={context.parts.grid}>
            {keyed(
              ticks,
              (tick) => tick,
              (tick) => {
                const y = derived(() => valueY(frame.value, ticks.value, tick.value).toFixed(1));
                return (
                  <g>
                    <line
                      x1={derived(() => String(frame.value.left))}
                      x2={derived(() => String(frame.value.width - frame.value.right))}
                      y1={y}
                      y2={y}
                      data-zero={derived(() => (tick.value === 0 ? "true" : undefined))}
                      ref={context.parts.gridLine}
                    />
                    <text
                      x={derived(() => String(frame.value.left - 8))}
                      y={y}
                      text-anchor="end"
                      dominant-baseline="middle"
                      ref={context.parts.tick}
                    >
                      {derived(() => format(tick.value))}
                    </text>
                  </g>
                );
              },
            )}
          </g>
          <line
            y1={derived(() => String(frame.value.top))}
            y2={derived(() => String(frame.value.height - frame.value.bottom))}
            x1={derived(() =>
              cursor.value === undefined
                ? "0"
                : bandCenter(frame.value, names.value.length, cursor.value).toFixed(1),
            )}
            x2={derived(() =>
              cursor.value === undefined
                ? "0"
                : bandCenter(frame.value, names.value.length, cursor.value).toFixed(1),
            )}
            visibility={derived(() => (cursor.value === undefined ? "hidden" : "visible"))}
            ref={context.parts.cursor}
          />
          <g>
            {type === "bar"
              ? keyed(
                  barEntries,
                  (item) => item.key,
                  (item) => {
                    const rect = derived(() =>
                      barRect(
                        frame.value,
                        ticks.value,
                        names.value.length,
                        admitted.value.length,
                        item.value.index,
                        item.value.slot,
                        item.value.value,
                      ),
                    );
                    return (
                      <rect
                        x={derived(() => rect.value.x.toFixed(1))}
                        y={derived(() => rect.value.y.toFixed(1))}
                        width={derived(() => rect.value.width.toFixed(1))}
                        height={derived(() => rect.value.height.toFixed(1))}
                        rx="2"
                        data-series={derived(() => String(item.value.slot + 1))}
                        data-highlighted={derived(() =>
                          cursor.value === item.value.index ? "" : undefined,
                        )}
                        data-target={derived(() =>
                          hasTargetValue.value &&
                          item.value.slot === 0 &&
                          item.value.index === targetIndex.value
                            ? ""
                            : undefined,
                        )}
                        ref={context.parts.bar}
                      />
                    );
                  },
                )
              : keyed(
                  seriesEntries,
                  (item) => item.key,
                  (item) => (
                    <g
                      data-series={derived(() => String(item.value.slot + 1))}
                      ref={context.parts.series}
                    >
                      {trackTarget ? (
                        <line
                          x1={derived(() =>
                            hasTargetValue.value && item.value.slot === 0
                              ? bandCenter(
                                  frame.value,
                                  names.value.length,
                                  targetIndex.value!,
                                ).toFixed(1)
                              : "0",
                          )}
                          x2={derived(() =>
                            hasTargetValue.value && item.value.slot === 0
                              ? bandCenter(
                                  frame.value,
                                  names.value.length,
                                  targetIndex.value!,
                                ).toFixed(1)
                              : "0",
                          )}
                          y1={derived(() => {
                            if (!hasTargetValue.value || item.value.slot !== 0) return "0";
                            const value = item.value.entry.values[targetIndex.value!];
                            if (value === null || value === undefined) return "0";
                            return valueY(frame.value, ticks.value, value).toFixed(1);
                          })}
                          y2={derived(() => String(frame.value.height - frame.value.bottom))}
                          visibility={derived(() =>
                            hasTargetValue.value && item.value.slot === 0 ? "visible" : "hidden",
                          )}
                          data-target={derived(() =>
                            hasTargetValue.value && item.value.slot === 0 ? "" : undefined,
                          )}
                        />
                      ) : null}
                      <path
                        d={derived(() =>
                          linePath(frame.value, ticks.value, item.value.entry.values),
                        )}
                        fill="none"
                        ref={context.parts.line}
                      />
                      <path
                        d={derived(() => {
                          const activeTarget = hasTargetValue.value ? targetIndex.value : undefined;
                          return item.value.entry.values
                            .map((value, index) => {
                              if (
                                value === null ||
                                (item.value.slot === 0 && activeTarget === index)
                              )
                                return "";
                              return markerPath(
                                item.value.slot,
                                bandCenter(frame.value, names.value.length, index),
                                valueY(frame.value, ticks.value, value),
                                cursor.value === index ? 5 : 3.5,
                              );
                            })
                            .join("");
                        })}
                        ref={context.parts.marker}
                      />
                      {trackTarget ? (
                        <path
                          d={derived(() => {
                            if (!hasTargetValue.value || item.value.slot !== 0) return "";
                            const index = targetIndex.value!;
                            const value = item.value.entry.values[index];
                            if (value === null || value === undefined) return "";
                            return markerPath(
                              item.value.slot,
                              bandCenter(frame.value, names.value.length, index),
                              valueY(frame.value, ticks.value, value),
                              cursor.value === index ? 6 : 5.5,
                            );
                          })}
                          data-target={derived(() =>
                            hasTargetValue.value && item.value.slot === 0 ? "" : undefined,
                          )}
                          ref={context.parts.marker}
                        />
                      ) : null}
                    </g>
                  ),
                )}
          </g>
          {trackTarget || showAllLabels ? (
            <g>
              {keyed(
                valueLabelEntries,
                (item) => item.key,
                (item) => (
                  <text
                    x={derived(() => item.value.x.toFixed(1))}
                    y={derived(() => item.value.y.toFixed(1))}
                    text-anchor={derived(() => item.value.anchor)}
                    dominant-baseline={derived(() => item.value.baseline)}
                    data-target={derived(() => (item.value.target ? "" : undefined))}
                    ref={context.parts.valueLabel}
                  >
                    {derived(() => item.value.text)}
                  </text>
                ),
              )}
            </g>
          ) : null}
          <g>
            {keyed(
              categoryEntries,
              (item) => item.key,
              (item) => (
                <text
                  x={derived(() =>
                    bandCenter(frame.value, names.value.length, item.value.index).toFixed(1),
                  )}
                  y={String(height - 8)}
                  text-anchor="middle"
                  visibility={derived(() =>
                    item.value.index % labelStep.value === 0 ? "visible" : "hidden",
                  )}
                  data-target={derived(() =>
                    targetIndex.value === item.value.index ? "" : undefined,
                  )}
                  ref={context.parts.category}
                >
                  {derived(() => item.value.name)}
                </text>
              ),
            )}
          </g>
        </svg>
        <div
          aria-hidden="true"
          hidden={derived(() => cursor.value === undefined)}
          style={derived(() => {
            const index = cursor.value ?? 0;
            const x = bandCenter(frame.value, names.value.length, index);
            const left = (x / frame.value.width) * 100;
            // Near an edge the readout grows inward so it never leaves the plot.
            const shift = left < 25 ? "-12px" : left > 75 ? "calc(12px - 100%)" : "-50%";
            return `left: ${left.toFixed(2)}%; transform: translateX(${shift})`;
          })}
          ref={context.parts.tooltip}
        >
          {derived(() => readout.value)}
        </div>
      </div>
      <span id={hintId} hidden>
        {derived(() => words.value.hint)}
      </span>
      {/* The readout reaches assistive technology politely as the cursor moves. */}
      <p role="status" ref={context.parts.live}>
        {readout}
      </p>
      <details ref={context.parts.data}>
        <summary ref={context.parts.dataToggle}>{derived(() => words.value.data)}</summary>
        {keyed(
          derived(() => [tableColumns.value]),
          (signature) => signature,
          () => (
            <Table
              aria-label={title}
              columns={[
                { id: "category", header: words.value.category },
                ...admitted.value.map((entry) => ({
                  id: entry.id,
                  header: entry.label,
                  align: "end" as const,
                })),
              ]}
              rows={tableRows}
            />
          ),
        )}
      </details>
    </figure>
  );
}
Chart.meta = {
  name: "chart",
  parts: [
    "root",
    "caption",
    "title",
    "description",
    "legend",
    "legendItem",
    "swatch",
    "highlight",
    "plot",
    "svg",
    "grid",
    "gridLine",
    "tick",
    "cursor",
    "bar",
    "series",
    "line",
    "marker",
    "valueLabel",
    "category",
    "tooltip",
    "live",
    "data",
    "dataToggle",
  ],
} as const;
