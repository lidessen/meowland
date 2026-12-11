import { h, keyed, type Child, type Context, type Props } from "meowjsx";
import { batch, derived, signal, unwrap, type MaybeSignal } from "meowjsx/signal";
import { Icon } from "../icons/icon";
import {
  dateInMonth,
  dayOf,
  localToday,
  monthOf,
  monthWeeks,
  shiftDate,
  shiftMonth,
  validDate,
  validMonth,
  weekday,
  type WeekStart,
} from "../internal/calendar-date";
import { defineController } from "../internal/controller";
import {
  createActivationOrigin,
  createChangeDetails,
  type CalendarMonthChangeReason,
  type ChangeDetails,
  type SelectionChangeReason,
} from "../shared/change-details";
import { activeElementInRoot } from "../shared/dom-root";
import { elementId } from "../shared/element-id";

export type CalendarValueChangeReason = Exclude<SelectionChangeReason, "arrow-key">;
export type { CalendarMonthChangeReason };

export interface CalendarLabels {
  previous?: string;
  next?: string;
  today?: string;
  /** Weekday names in Sunday-first order. A short name is shown and a full name is announced. */
  weekdays?: readonly { short: string; full: string }[];
  month?: (month: string) => string;
  date?: (date: string) => string;
}

export interface CalendarController {
  /** Propose a selection or clear it while mounted. */
  setValue(
    value: string | null,
    options?: { reason?: CalendarValueChangeReason; event?: Event },
  ): boolean;
  /** Propose a visible month while mounted. */
  setMonth(month: string, options?: { reason?: CalendarMonthChangeReason; event?: Event }): boolean;
}

const calendarController = defineController<CalendarController>("Calendar", {
  setValue: false,
  setMonth: false,
});

export function createCalendarController(): CalendarController {
  return calendarController.create();
}

export interface CalendarProps extends Props {
  /** Controlled selection as a live YYYY-MM-DD string or null. */
  value?: MaybeSignal<string | null>;
  /** Initial selection when uncontrolled. Fixed for the mount. */
  defaultValue?: string | null;
  /** Proposes a selection before writing it. Call details.cancel() to reject it. Fixed for the mount. */
  onValueChange?: (value: string | null, details: ChangeDetails<CalendarValueChangeReason>) => void;
  /** Controlled visible month as a live YYYY-MM string. */
  month?: MaybeSignal<string>;
  /** Initial visible month. Defaults to the initial selection's month or today's month. Fixed for the mount. */
  defaultMonth?: string;
  /** Proposes navigation before writing the month. Call details.cancel() to reject it. Fixed for the mount. */
  onMonthChange?: (month: string, details: ChangeDetails<CalendarMonthChangeReason>) => void;
  /** First weekday, 0 for Sunday through 6 for Saturday. Defaults to Sunday. */
  weekStartsOn?: MaybeSignal<WeekStart>;
  /** Today's civil date. Defaults to the local date at mount. Pass a Signal to update it. */
  today?: MaybeSignal<string>;
  /** Live predicate for unavailable dates. These remain focusable and cannot be selected. */
  isDateDisabled?: MaybeSignal<(date: string) => boolean>;
  /** Renders a noninteractive summary for each date. Fixed for the mount. */
  renderDaySummary?: (date: string) => Child;
  /** Host-owned event details or other content after the grid. */
  children?: Child;
  /** Live navigation and date labels. Defaults to English. */
  labels?: MaybeSignal<CalendarLabels>;
  /** Optional mounted control. Fixed for the mount. */
  controller?: CalendarController;
  /** Replaces the root element. Forward the bindings. Fixed for the mount. */
  render?: (bindings: Props) => Child;
}

const months = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const weekdays = [
  { short: "Sun", full: "Sunday" },
  { short: "Mon", full: "Monday" },
  { short: "Tue", full: "Tuesday" },
  { short: "Wed", full: "Wednesday" },
  { short: "Thu", full: "Thursday" },
  { short: "Fri", full: "Friday" },
  { short: "Sat", full: "Saturday" },
];

function monthLabel(month: string): string {
  return `${months[Number(month.slice(5)) - 1]} ${month.slice(0, 4)}`;
}

function dateLabel(date: string): string {
  return `${weekdays[weekday(date)]!.full}, ${months[Number(date.slice(5, 7)) - 1]} ${dayOf(date)}, ${date.slice(0, 4)}`;
}

/**
 * Shows one month with independent date focus and single-date selection.
 * @keyboard Tab | Enters the grid at its single date tab stop, then continues to content after the grid.
 * @keyboard ArrowRight, ArrowLeft | Move one day in the reading direction, across months.
 * @keyboard ArrowUp, ArrowDown | Move one week, across months.
 * @keyboard Home, End | Move to the first or last day of the week.
 * @keyboard PageUp, PageDown | Move one month, clamping the day at the end of shorter months.
 * @keyboard Enter, Space | Select the focused date when available.
 */
export function Calendar(
  {
    value,
    defaultValue,
    onValueChange,
    month,
    defaultMonth,
    onMonthChange,
    weekStartsOn = 0,
    today = localToday(),
    isDateDisabled,
    renderDaySummary,
    labels,
    controller,
    render,
    children,
    ref,
    ...props
  }: CalendarProps,
  context: Context<typeof Calendar>,
) {
  const nodeEnv = (globalThis as { process?: { env?: { NODE_ENV?: string } } }).process?.env
    ?.NODE_ENV;
  if (nodeEnv !== "production") {
    if (value !== undefined && defaultValue !== undefined)
      console.warn("Calendar received both value and defaultValue; value owns the selection.");
    if (month !== undefined && defaultMonth !== undefined)
      console.warn("Calendar received both month and defaultMonth; month owns the visible month.");
  }
  const localValue = signal(defaultValue ?? null);
  const selected = derived(() => {
    const date = value === undefined ? localValue.value : unwrap(value);
    if (date !== null && !validDate(date))
      throw new RangeError("Calendar value must be YYYY-MM-DD or null");
    return date;
  });
  const currentDay = derived(() => {
    const date = unwrap(today);
    if (!validDate(date)) throw new RangeError("Calendar today must be YYYY-MM-DD");
    return date;
  });
  const localMonth = signal(defaultMonth ?? monthOf(selected.value ?? currentDay.value));
  const visible = derived(() => {
    const next = unwrap(month ?? localMonth);
    if (!validMonth(next)) throw new RangeError("Calendar month must be YYYY-MM");
    return next;
  });
  const weekStart = derived(() => {
    const start = unwrap(weekStartsOn);
    if (!Number.isInteger(start) || start < 0 || start > 6)
      throw new RangeError("Calendar weekStartsOn must be a weekday from 0 to 6");
    return start;
  });
  const words = derived(() => unwrap(labels));
  const title = derived(() => words.value?.month?.(visible.value) ?? monthLabel(visible.value));
  const preferred = signal<string | undefined>(undefined);
  const stop = derived(
    () =>
      [preferred.value, selected.value, currentDay.value].find(
        (date) => date && monthOf(date) === visible.value,
      ) ?? dateInMonth(visible.value, 1),
  );
  const unavailable = (date: string) => unwrap(isDateDisabled)?.(date) ?? false;
  const elements = new Map<string, HTMLElement>();
  const id = elementId("calendar");
  const titleId = `${id}-month`;
  let mounted = true;
  let grid: HTMLElement | undefined;
  let focusedDay: HTMLElement | undefined;
  context.onCleanup(() => {
    mounted = false;
  });

  const select = (next: string | null, reason: CalendarValueChangeReason, event?: Event) => {
    if (next === selected.value || (value !== undefined && !onValueChange)) return false;
    if (next !== null && (!validDate(next) || unavailable(next))) return false;
    const details = createChangeDetails(reason, event);
    onValueChange?.(next, details);
    if (details.canceled) return false;
    if (value === undefined) localValue.value = next;
    return true;
  };

  const navigate = (
    next: string,
    reason: CalendarMonthChangeReason,
    event?: Event,
    date?: string,
  ) => {
    if (!validMonth(next) || next === visible.value || (month !== undefined && !onMonthChange))
      return false;
    const details = createChangeDetails(reason, event);
    onMonthChange?.(next, details);
    if (details.canceled) return false;
    batch(() => {
      if (month === undefined) localMonth.value = next;
      if (date && visible.value === next) preferred.value = date;
    });
    return true;
  };

  context.onCleanup(
    calendarController.bind(controller, {
      setValue: (next, options) => select(next, options?.reason ?? "imperative", options?.event),
      setMonth: (next, options) => navigate(next, options?.reason ?? "imperative", options?.event),
    }),
  );

  const focusDate = (date: string) => {
    const element = elements.get(date);
    if (!element) return;
    preferred.value = date;
    element.focus();
  };

  const onDayKey = (event: KeyboardEvent, date: string) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (!event.repeat) select(date, "item-press", event);
      return;
    }
    const column = (weekday(date) - weekStart.value + 7) % 7;
    let target: string | undefined;
    let reason: CalendarMonthChangeReason = "arrow-key";
    switch (event.key) {
      case "ArrowLeft":
      case "ArrowRight": {
        const el = event.currentTarget as HTMLElement;
        const rtl = el.ownerDocument.defaultView?.getComputedStyle(el).direction === "rtl";
        target = shiftDate(date, (event.key === "ArrowRight") !== rtl ? 1 : -1);
        break;
      }
      case "ArrowUp":
        target = shiftDate(date, -7);
        break;
      case "ArrowDown":
        target = shiftDate(date, 7);
        break;
      case "Home":
        target = shiftDate(date, -column);
        reason = "home-key";
        break;
      case "End":
        target = shiftDate(date, 6 - column);
        reason = "end-key";
        break;
      case "PageUp":
      case "PageDown": {
        const next = shiftMonth(monthOf(date), event.key === "PageUp" ? -1 : 1);
        target = next && dateInMonth(next, dayOf(date));
        reason = event.key === "PageUp" ? "page-up-key" : "page-down-key";
        break;
      }
      default:
        return;
    }
    event.preventDefault();
    if (!target) return;
    const next = monthOf(target);
    if (next === visible.value || navigate(next, reason, event, target)) focusDate(target);
  };

  const canNavigate = (next: string | undefined, reason: CalendarMonthChangeReason) => {
    if (next === undefined) return false;
    if (next === visible.value) return reason === "today-press" && stop.value !== currentDay.value;
    return month === undefined || !!onMonthChange;
  };
  const navigation = (
    label: MaybeSignal<string>,
    target: () => string | undefined,
    reason: CalendarMonthChangeReason,
    part: (typeof context.parts)["previous" | "today" | "next"],
    content?: Child,
  ) => {
    const origin = createActivationOrigin();
    return (
      <button
        ref={part}
        type="button"
        aria-label={label}
        aria-disabled={derived(() => String(!canNavigate(target(), reason)))}
        onKeyDown={(event: KeyboardEvent) => origin.remember(event)}
        onClick={(event: MouseEvent) => {
          const input = origin.take(event);
          const next = target();
          if (!next || !canNavigate(next, reason)) return;
          const date = reason === "today-press" ? currentDay.value : undefined;
          if (next === visible.value) preferred.value = date;
          else navigate(next, reason, input, date);
        }}
      >
        {content ?? label}
      </button>
    );
  };

  const weeks = derived(() =>
    monthWeeks(visible.value, weekStart.value).map((week, index) => ({
      index,
      dates: week.map((date, column) =>
        date && monthOf(date) === visible.value
          ? { key: date, date }
          : { key: `empty-${column}`, date: undefined },
      ),
    })),
  );
  context.effect(() => {
    void weeks.value;
    queueMicrotask(() => {
      if (!mounted || !grid || !focusedDay || focusedDay.isConnected) return;
      const active = activeElementInRoot(grid);
      if (!active || active === grid.ownerDocument.body) focusDate(stop.value);
    });
  });
  const bindings: Props = {
    ...props,
    ref: [context.parts.root, ref],
    children: [
      <div ref={context.parts.header}>
        <span ref={context.parts.title} id={titleId} aria-live="polite" aria-atomic="true">
          {title}
        </span>
        <div ref={context.parts.actions}>
          {navigation(
            derived(() => words.value?.previous ?? "Previous month"),
            () => shiftMonth(visible.value, -1),
            "previous-press",
            context.parts.previous,
            <Icon name="chevron-left" />,
          )}
          {navigation(
            derived(() => words.value?.today ?? "Today"),
            () => monthOf(currentDay.value),
            "today-press",
            context.parts.today,
          )}
          {navigation(
            derived(() => words.value?.next ?? "Next month"),
            () => shiftMonth(visible.value, 1),
            "next-press",
            context.parts.next,
            <Icon name="chevron-right" />,
          )}
        </div>
      </div>,
      <table
        ref={[
          context.parts.grid,
          (element: HTMLElement) => {
            grid = element;
          },
        ]}
        role="grid"
        aria-labelledby={titleId}
        onFocusOut={(event: FocusEvent) => {
          if (event.relatedTarget || focusedDay?.isConnected) focusedDay = undefined;
        }}
      >
        <thead>
          <tr>
            {weekdays.map((_, column) => {
              const day = derived(() => {
                const index = (weekStart.value + column) % 7;
                return words.value?.weekdays?.[index] ?? weekdays[index]!;
              });
              return (
                <th
                  ref={context.parts.weekday}
                  scope="col"
                  aria-label={derived(() => day.value.full)}
                >
                  {derived(() => day.value.short)}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {keyed(
            weeks,
            (week) => week.index,
            (week) => (
              <tr ref={context.parts.row}>
                {keyed(
                  derived(() => week.value.dates),
                  (cell) => cell.key,
                  (cell) => {
                    const date = cell.value.date;
                    if (!date) return <td role="gridcell" />;
                    const summaryId = renderDaySummary && `${id}-${date}-summary`;
                    const isSelected = derived(() => selected.value === date);
                    const isToday = derived(() => currentDay.value === date);
                    const disabled = derived(() => unavailable(date));
                    return (
                      <td
                        ref={[
                          context.parts.day,
                          (element: HTMLElement) => {
                            elements.set(date, element);
                            return () => {
                              if (elements.get(date) === element) elements.delete(date);
                            };
                          },
                        ]}
                        role="gridcell"
                        tabIndex={derived(() => (stop.value === date ? 0 : -1))}
                        aria-label={derived(() => words.value?.date?.(date) ?? dateLabel(date))}
                        aria-describedby={summaryId}
                        aria-selected={derived(() => String(isSelected.value))}
                        aria-current={derived(() => (isToday.value ? "date" : undefined))}
                        aria-disabled={derived(() => (disabled.value ? "true" : undefined))}
                        data-selected={isSelected}
                        data-today={isToday}
                        data-disabled={disabled}
                        onFocus={(event: FocusEvent) => {
                          focusedDay = event.currentTarget as HTMLElement;
                          preferred.value = date;
                        }}
                        onKeyDown={(event: KeyboardEvent) => onDayKey(event, date)}
                        onClick={(event: MouseEvent) => {
                          focusDate(date);
                          select(date, "item-press", event);
                        }}
                      >
                        <span ref={context.parts.number}>{dayOf(date)}</span>
                        {renderDaySummary && (
                          <div ref={context.parts.summary} id={summaryId}>
                            {renderDaySummary(date)}
                          </div>
                        )}
                      </td>
                    );
                  },
                )}
              </tr>
            ),
          )}
        </tbody>
      </table>,
      children,
    ],
  };
  return render ? render(bindings) : <div {...bindings} />;
}

Calendar.meta = {
  name: "calendar",
  parts: [
    "root",
    "header",
    "title",
    "actions",
    "previous",
    "today",
    "next",
    "grid",
    "weekday",
    "row",
    "day",
    "number",
    "summary",
  ],
} as const;
