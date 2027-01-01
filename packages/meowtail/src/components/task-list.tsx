import { h, keyed, type Child, type Context, type Props } from "meowjsx";
import { derived, unwrap, type MaybeSignal } from "meowjsx/signal";
import { ChevronDownIcon } from "../internal/chrome-icons";
import { workStatusLabel } from "../shared/work-status";
import type { WorkStatus } from "./status-dot";
import { Badge } from "./badge";
import { Shimmer } from "./shimmer";

/** Explicit host progress for the step that is running. */
export interface TaskListProgress {
  value: number;
  max: number;
}

export interface TaskListEntry {
  /** Stable identity; rows keep their DOM while the state moves on. */
  id: string;
  label: string;
  status: WorkStatus;
  progress?: TaskListProgress;
  /**
   * What the agent reports for this step, such as "done" or "tests pass". It is shown beside the
   * label and never changes `state`: a claim is not a verified result.
   */
  claim?: string;
}

export interface TaskListLabels {
  /** The header text when `title` is not given. Defaults to "Tasks". */
  title?: string;
  /** The finished-step count's accessible name. Defaults to "2 of 5 done". */
  progress?: (done: number, total: number) => string;
}
export interface TaskListProps extends Props {
  /** Live built-in copy: the default header and the progress name. */
  labels?: MaybeSignal<TaskListLabels>;
  /** Wins over `labels.title`. */
  title?: MaybeSignal<string>;
  items: MaybeSignal<readonly TaskListEntry[]>;
  /** Expanded on mount; native details owns expansion afterwards. */
  defaultOpen?: boolean;
  className?: Props["className"];
}

const isDone = (status: WorkStatus) => status === "success";

function checkedProgress(value: TaskListProgress | undefined): number | undefined {
  if (value === undefined) return undefined;
  if (
    !Number.isFinite(value.value) ||
    !Number.isFinite(value.max) ||
    value.max <= 0 ||
    value.value < 0 ||
    value.value > value.max
  ) {
    throw new RangeError(
      "TaskList progress requires finite values with 0 <= value <= max and max > 0.",
    );
  }
  return Math.round((value.value / value.max) * 100);
}

/**
 * An ordered plan of host-reported steps that an agent works through. It is not
 * executable and not a Task record: the host owns every state, and the list
 * only shows them. Markers, strikethrough and the shimmer are visual; each row
 * also carries its state as text for assistive technology.
 */
export function TaskList(
  { title, labels, items, defaultOpen = true, className, children, ref, ...props }: TaskListProps,
  context: Context<typeof TaskList>,
) {
  void children;
  const entries = derived(() => unwrap(items));
  const done = derived(() => entries.value.filter((item) => isDone(item.status)).length);
  const total = derived(() => entries.value.length);
  const rows = keyed(
    entries,
    (entry) => entry.id,
    (entry) => {
      const status = derived(() => entry.value.status);
      const percent = derived(() => checkedProgress(entry.value.progress));
      return (
        <li data-status={status} ref={context.parts.item}>
          <span aria-hidden="true" ref={context.parts.itemMarker} />
          <span ref={context.parts.label}>
            <Shimmer
              text={derived(() => entry.value.label)}
              active={derived(() => status.value === "running")}
            />
          </span>
          <span ref={context.parts.state}>{derived(() => workStatusLabel(status.value))}</span>
          <span hidden={derived(() => !entry.value.claim)} ref={context.parts.claim}>
            {derived(() => entry.value.claim ?? "")}
          </span>
          {derived(() => {
            const value = percent.value;
            return value === undefined ? null : (
              <span ref={context.parts.progress}>
                <Badge>{`${value}%`}</Badge>
              </span>
            );
          })}
        </li>
      );
    },
  );
  return (
    <details {...props} className={className} open={defaultOpen} ref={[context.parts.root, ref]}>
      <summary ref={context.parts.summary}>
        {/* The header donut fills by the share of finished steps. */}
        <span
          aria-hidden="true"
          style={derived(
            () =>
              `--task-list-done: ${total.value === 0 ? 0 : Math.round((done.value / total.value) * 100)}%`,
          )}
          ref={context.parts.marker}
        />
        <span ref={context.parts.title}>
          {title ?? derived(() => unwrap(labels)?.title ?? "Tasks")}
        </span>
        <span
          aria-label={derived(
            () =>
              unwrap(labels)?.progress?.(done.value, total.value) ??
              `${done.value} of ${total.value} done`,
          )}
          ref={context.parts.count}
        >
          {derived(() => `${done.value}/${total.value}`)}
        </span>
        <span aria-hidden="true" ref={context.parts.chevron}>
          <ChevronDownIcon />
        </span>
      </summary>
      <ol ref={context.parts.list}>{rows as unknown as Child}</ol>
    </details>
  );
}
TaskList.meta = {
  name: "task-list",
  parts: [
    "root",
    "summary",
    "marker",
    "title",
    "count",
    "chevron",
    "list",
    "item",
    "itemMarker",
    "label",
    "state",
    "claim",
    "progress",
  ],
} as const;
