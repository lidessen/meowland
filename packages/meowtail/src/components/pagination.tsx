import { composePartRef, h, keyed, type Child, type Context, type Props } from "meowjsx";
import { derived, unwrap, type MaybeSignal } from "meowjsx/signal";
import { ChevronLeftIcon, ChevronRightIcon } from "../internal/chrome-icons";
import { defineController } from "../internal/controller";
import { bindAgentActions } from "../internal/agent-actions";
import {
  createActivationOrigin,
  createChangeDetails,
  type ChangeDetails,
} from "../shared/change-details";
import { attachPartAttributes } from "../internal/part-attributes";

export type PaginationEntry =
  | { kind: "page"; page: number }
  | { kind: "gap"; side: "start" | "end" };

export type PaginationChangeReason = "previous-press" | "next-press" | "page-press" | "imperative";

export interface PaginationController {
  /** Request a valid page while mounted. Returns false when the request is rejected. */
  setPage(page: number): boolean;
}

const paginationController = defineController<PaginationController>("Pagination", {
  setPage: false,
});

export function createPaginationController(): PaginationController {
  return paginationController.create();
}

export interface PaginationLabels {
  /** The navigation landmark's accessible name when no `aria-label` or `aria-labelledby` is given. Defaults to "Pagination". */
  navigation?: string;
  previous?: string;
  next?: string;
  page?: (page: number) => string;
  /** The page fact replaces numbered pages when there are none or the bar is narrow. */
  status?: (page: number, pageCount: number | undefined) => string;
}

export interface PaginationProps extends Props {
  /** The current 1-based page. The host commits it after accepting a change request. */
  page: MaybeSignal<number>;
  /**
   * Total pages when the host knows it; numbered pages are shown. Omit it for an unknown total:
   * Previous/Next and the page fact remain, and hasNext decides whether Next acts.
   */
  pageCount?: MaybeSignal<number>;
  /** Whether a later page exists when pageCount is omitted. Ignored when pageCount is given. */
  hasNext?: MaybeSignal<boolean>;
  onPageChange: (page: number, details: ChangeDetails<PaginationChangeReason>) => void;
  /** The host is loading a page: controls keep focus and place but do not act. */
  busy?: MaybeSignal<boolean>;
  disabled?: MaybeSignal<boolean>;
  /** Pages kept on each side of the current one. Fixed for the mount. */
  siblings?: number;
  /** Visible button labels, accessible page labels, and the page status text. */
  labels?: MaybeSignal<PaginationLabels>;
  controller?: PaginationController;
  render?: (bindings: Props) => Child;
  label?: never;
  previousLabel?: never;
  nextLabel?: never;
  pageLabel?: never;
  pageStatus?: never;
  className?: Props["className"];
}

function checkPage(page: number): number {
  if (!Number.isInteger(page) || page < 1) throw new RangeError("Pagination page must be ≥ 1");
  return page;
}

function checkPageCount(count: number): number {
  if (!Number.isInteger(count) || count < 0)
    throw new RangeError("Pagination pageCount must be a whole number ≥ 0");
  return count;
}

/**
 * The entries a known total shows: always the first and last page, the current page with its
 * siblings, and a gap where pages are skipped. The count of entries stays constant once the total
 * exceeds it, so the row does not change width while the reader steps through pages.
 */
export function paginationEntries(
  page: number,
  pageCount: number,
  siblings = 1,
): readonly PaginationEntry[] {
  checkPage(page);
  checkPageCount(pageCount);
  if (!Number.isInteger(siblings) || siblings < 0)
    throw new RangeError("Pagination siblings must be a whole number ≥ 0");
  const pages = (from: number, to: number): PaginationEntry[] =>
    Array.from({ length: to - from + 1 }, (_, index) => ({ kind: "page", page: from + index }));
  // first + last + current + siblings on both sides + two gaps
  const slots = 2 * siblings + 5;
  if (pageCount <= slots) return pages(1, pageCount);
  // A page past the end (the host shrank the total) keeps the window at the last pages.
  const current = Math.min(page, pageCount);
  const start = Math.max(current - siblings, 1);
  const end = Math.min(current + siblings, pageCount);
  const startGap = start > 3;
  const endGap = end < pageCount - 2;
  const edge = slots - 2;
  if (!startGap)
    return [...pages(1, edge), { kind: "gap", side: "end" }, ...pages(pageCount, pageCount)];
  if (!endGap)
    return [
      ...pages(1, 1),
      { kind: "gap", side: "start" },
      ...pages(pageCount - edge + 1, pageCount),
    ];
  return [
    ...pages(1, 1),
    { kind: "gap", side: "start" },
    ...pages(start, end),
    { kind: "gap", side: "end" },
    ...pages(pageCount, pageCount),
  ];
}

/**
 * Moves through pages of a host-owned record set, with a known or unknown total.
 * @keyboard Enter, Space | Request the page named by the focused available button.
 */
export function Pagination(
  {
    page,
    pageCount,
    hasNext = false,
    onPageChange,
    busy = false,
    disabled = false,
    siblings = 1,
    labels,
    controller,
    render,
    className,
    ref,
    ...props
  }: PaginationProps,
  context: Context<typeof Pagination>,
) {
  const known = pageCount !== undefined;
  const current = derived(() => checkPage(unwrap(page)));
  const count = derived(() => (known ? checkPageCount(unwrap(pageCount)) : undefined));
  const displayedPage = derived(() =>
    Math.max(1, Math.min(current.value, count.value ?? Infinity)),
  );
  const inert = derived(() => unwrap(busy) || unwrap(disabled));
  const previousPage = derived(() => Math.min(current.value - 1, count.value ?? Infinity));
  const canPrevious = derived(() => previousPage.value >= 1);
  const canNext = derived(() =>
    count.value === undefined ? unwrap(hasNext) : current.value < count.value,
  );
  // aria-disabled keeps focus on a control that reaches a boundary or waits for the host.
  const blocked = (available: { value: boolean }) =>
    derived(() => (inert.value || !available.value ? "true" : undefined));
  const go = (target: number, reason: PaginationChangeReason, event?: Event, source?: "agent") => {
    if (inert.value || !Number.isInteger(target) || target < 1 || target === current.value)
      return false;
    const total = count.value;
    const available =
      total === undefined
        ? target === previousPage.value || (target === current.value + 1 && canNext.value)
        : target <= total;
    if (!available) return false;
    const details = createChangeDetails(reason, event, source);
    onPageChange(target, details);
    return !details.canceled;
  };
  context.onCleanup(
    paginationController.bind(controller, { setPage: (page) => go(page, "imperative") }),
  );
  const controlEvents = (target: () => number, reason: PaginationChangeReason): Props => {
    const origin = createActivationOrigin();
    return {
      onKeyDown: (event: KeyboardEvent) => origin.remember(event),
      onClick: (event: MouseEvent) => go(target(), reason, origin.take(event)),
    };
  };
  const entries = derived(() =>
    count.value === undefined ? [] : paginationEntries(current.value, count.value, siblings),
  );

  const content = [
    <button
      type="button"
      aria-disabled={blocked(canPrevious)}
      {...controlEvents(() => previousPage.value, "previous-press")}
      ref={context.parts.previous}
    >
      <ChevronLeftIcon />
      <span>{derived(() => unwrap(labels)?.previous ?? "Previous")}</span>
    </button>,
    known ? (
      <ul ref={context.parts.list} hidden={derived(() => count.value === 0)}>
        {keyed(
          entries,
          (entry) => (entry.kind === "page" ? entry.page : `gap-${entry.side}`),
          (entry) => {
            const value = entry.value;
            if (value.kind === "gap")
              return (
                <li ref={context.parts.item}>
                  <span aria-hidden="true" ref={context.parts.gap}>
                    {"…"}
                  </span>
                </li>
              );
            const isCurrent = derived(() => displayedPage.value === value.page);
            return (
              <li ref={context.parts.item}>
                <button
                  type="button"
                  aria-label={derived(
                    () => unwrap(labels)?.page?.(value.page) ?? `Page ${value.page}`,
                  )}
                  aria-current={derived(() => (isCurrent.value ? "page" : undefined))}
                  aria-disabled={derived(() => (inert.value ? "true" : undefined))}
                  {...controlEvents(() => value.page, "page-press")}
                  ref={context.parts.page}
                >
                  {String(value.page)}
                </button>
              </li>
            );
          },
        )}
      </ul>
    ) : null,
    <span ref={context.parts.status}>
      {derived(() => {
        const page = displayedPage.value;
        const total = count.value;
        const status =
          total === 0
            ? "No pages"
            : total === undefined
              ? `Page ${page}`
              : `Page ${page} of ${total}`;
        return unwrap(labels)?.status?.(page, total) ?? status;
      })}
    </span>,
    <button
      type="button"
      aria-disabled={blocked(canNext)}
      {...controlEvents(() => current.value + 1, "next-press")}
      ref={context.parts.next}
    >
      <span>{derived(() => unwrap(labels)?.next ?? "Next")}</span>
      <ChevronRightIcon />
    </button>,
  ];
  const bindings: Props = {
    ...props,
    className,
    "aria-label":
      props["aria-label"] ??
      (props["aria-labelledby"] === undefined
        ? derived(() => unwrap(labels)?.navigation ?? "Pagination")
        : undefined),
    "aria-busy": derived(() => (unwrap(busy) ? "true" : undefined)),
    ref: [
      composePartRef(context.parts.root),
      (element: HTMLElement) =>
        bindAgentActions(element, context.parts.root, {
          setPage: (page) => typeof page === "number" && go(page, "imperative", undefined, "agent"),
        }),
      ref,
    ],
    children: content,
  };
  attachPartAttributes(bindings);
  return render ? render(bindings) : <nav {...bindings} />;
}
Pagination.meta = {
  name: "pagination",
  parts: ["root", "previous", "list", "item", "page", "gap", "status", "next"],
  agent: ["setPage"],
} as const;
