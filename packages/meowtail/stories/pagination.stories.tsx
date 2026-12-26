import { h } from "meowjsx";
import { derived, mapSignal, signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Button,
  Card,
  CardContent,
  Empty,
  EmptyAction,
  Inline,
  LayoutItem,
  NativeSelect,
  NativeSelectOption,
  Pagination,
  SearchInput,
  SegmentedControl,
  SegmentedControlItem,
  SegmentedControlItemLabel,
  SegmentedControlLabel,
  SegmentedControlList,
  Table,
  Text,
  createSearchInputController,
  type TableRow,
} from "meowtail";
import { Note, Specimen, Specimens } from "./specimen";

const pageSize = 5;
const runs = Array.from({ length: 112 }, (_, index) => ({
  id: `run-${index + 1}`,
  name: `Nightly build #${index + 1}`,
  result: index % 7 === 3 ? "Failed" : "Passed",
  duration: `${4 + (index % 5)} min`,
}));

type ResultFilter = "all" | "Passed" | "Failed";
type DatasetMode = "loaded" | "empty";

export const PaginationStory = defineStory({
  id: "pagination",
  title: "Pagination · Known and unknown totals",
  group: "Navigation",
  groupOrder: 20,
  component: "Pagination",
  description:
    "Moves through pages of host records. The build runs report pairs filtering, distinct empty states, and numbered pages while reserving full-page table height across partial last pages. With an unknown total it shows the page and asks the host whether a later page exists.",
  covers: [
    "Pagination known total",
    "Pagination filtering and empty states",
    "Pagination unknown total",
    "Pagination busy",
    "Pagination boundaries",
  ],
  render: () => {
    const dataset = signal<DatasetMode>("loaded");
    const query = signal("");
    const resultFilter = signal<ResultFilter>("all");
    const page = signal(1);
    const searchController = createSearchInputController();

    const sourceRuns = derived(() => (dataset.value === "empty" ? [] : runs));
    const isSourceEmpty = derived(() => sourceRuns.value.length === 0);
    const hasActiveFilters = derived(
      () => query.value.trim() !== "" || resultFilter.value !== "all",
    );
    const matches = derived(() => {
      const needle = query.value.trim().toLowerCase();
      const result = resultFilter.value;
      return sourceRuns.value.filter(
        (run) =>
          (result === "all" || run.result === result) &&
          (needle === "" ||
            run.name.toLowerCase().includes(needle) ||
            run.result.toLowerCase().includes(needle)),
      );
    });
    const emptyKind = derived<"none" | "source" | "filtered">(() => {
      if (isSourceEmpty.value) return "source";
      if (matches.value.length === 0) return "filtered";
      return "none";
    });
    const pageCount = derived(() => Math.ceil(matches.value.length / pageSize));
    const pageRows = derived<TableRow[]>(() =>
      matches.value.slice((page.value - 1) * pageSize, page.value * pageSize).map((run) => ({
        id: run.id,
        cells: [run.name, run.result, run.duration],
      })),
    );
    const rangeSummary = derived(() => {
      const total = matches.value.length;
      if (total === 0) return "";
      const from = (page.value - 1) * pageSize + 1;
      const to = Math.min(page.value * pageSize, total);
      const range = from === to ? `${from}` : `${from}–${to}`;
      if (hasActiveFilters.value) {
        return `Showing ${range} of ${total} matching ${total === 1 ? "run" : "runs"}.`;
      }
      return `Showing ${range} of ${total} runs.`;
    });
    const clearFilters = () => {
      query.value = "";
      resultFilter.value = "all";
      page.value = 1;
      searchController.focus();
    };

    const reservedTableHeight = signal<number | undefined>(undefined);
    let tableRoot: HTMLElement | undefined;
    const measureFullPageHeight = () => {
      if (
        !tableRoot ||
        pageRows.value.length !== pageSize ||
        tableRoot.querySelectorAll("tbody tr").length !== pageSize
      )
        return;
      const height = tableRoot.getBoundingClientRect().height;
      if (height > 0 && height !== reservedTableHeight.value) {
        reservedTableHeight.value = height;
      }
    };

    const cursorPage = signal(1);
    const loading = signal(false);
    const cursorPages = 3;
    let timer: ReturnType<typeof setTimeout> | undefined;

    return (
      <Specimens>
        <Specimen
          label="Known total"
          note="A filterable table page with numbered pages beneath it. Changing filters returns to page 1; empty states distinguish no source data from no matches."
        >
          <Inline gap="group" align="center" wrap>
            <LayoutItem grow basis={220}>
              <SearchInput
                aria-label="Search build runs"
                placeholder="Search runs"
                controller={searchController}
                value={query}
                disabled={isSourceEmpty}
                onValueChange={(next) => {
                  query.value = next;
                  page.value = 1;
                }}
              />
            </LayoutItem>
            <LayoutItem basis={148}>
              <NativeSelect
                aria-label="Filter by result"
                value={resultFilter}
                disabled={isSourceEmpty}
                onValueChange={(next) => {
                  if (next === "all" || next === "Passed" || next === "Failed") {
                    resultFilter.value = next;
                    page.value = 1;
                  }
                }}
              >
                <NativeSelectOption value="all">All results</NativeSelectOption>
                <NativeSelectOption value="Passed">Passed</NativeSelectOption>
                <NativeSelectOption value="Failed">Failed</NativeSelectOption>
              </NativeSelect>
            </LayoutItem>
            <Button
              variant="outline"
              hidden={derived(() => !hasActiveFilters.value || emptyKind.value !== "none")}
              onClick={clearFilters}
            >
              Clear filters
            </Button>
          </Inline>
          <Card>
            <CardContent edge="shared">
              <div
                style={derived(() => ({
                  minWidth: 0,
                  minHeight:
                    pageCount.value > 1 && reservedTableHeight.value !== undefined
                      ? `${reservedTableHeight.value}px`
                      : undefined,
                }))}
              >
                <Table
                  aria-label="Build runs"
                  ref={(element: HTMLElement) => {
                    tableRoot = element;
                    const view = element.ownerDocument?.defaultView;
                    const observer = view?.ResizeObserver
                      ? new view.ResizeObserver(measureFullPageHeight)
                      : undefined;
                    observer?.observe(element);
                    measureFullPageHeight();
                    return () => {
                      observer?.disconnect();
                      if (tableRoot === element) tableRoot = undefined;
                    };
                  }}
                  columns={[
                    { id: "name", header: "Run", width: 200 },
                    { id: "result", header: "Result", width: 120 },
                    { id: "duration", header: "Duration", align: "end", width: 100 },
                  ]}
                  rows={pageRows}
                />
              </div>
              <Empty
                density="compact"
                role="status"
                title="No build runs yet"
                copy="Runs will appear here after the first build completes."
                hidden={derived(() => emptyKind.value !== "source")}
              />
              <Empty
                density="compact"
                role="status"
                title="No matching build runs"
                copy="No runs match the current search or result filter."
                hidden={derived(() => emptyKind.value !== "filtered")}
              >
                <EmptyAction>
                  <Button variant="outline" size="small" onClick={clearFilters}>
                    Clear filters
                  </Button>
                </EmptyAction>
              </Empty>
            </CardContent>
          </Card>
          <Pagination
            aria-label="Build run pages"
            page={page}
            pageCount={pageCount}
            hidden={derived(() => pageCount.value === 0)}
            onPageChange={(next) => {
              page.value = next;
            }}
          />
          <Note role="status" hidden={derived(() => emptyKind.value !== "none")}>
            {rangeSummary}
          </Note>
          <Inline gap="group" align="center" wrap>
            <Text variant="caption">Source data</Text>
            <SegmentedControl
              value={dataset}
              onValueChange={(next) => {
                if (next === "loaded" || next === "empty") {
                  dataset.value = next;
                  page.value = 1;
                }
              }}
            >
              <SegmentedControlLabel>Source data</SegmentedControlLabel>
              <SegmentedControlList>
                <SegmentedControlItem value="loaded">
                  <SegmentedControlItemLabel>Loaded</SegmentedControlItemLabel>
                </SegmentedControlItem>
                <SegmentedControlItem value="empty">
                  <SegmentedControlItemLabel>Empty</SegmentedControlItemLabel>
                </SegmentedControlItem>
              </SegmentedControlList>
            </SegmentedControl>
          </Inline>
        </Specimen>
        <Specimen
          label="Unknown total"
          note="A cursor-based feed: the host says whether a later page exists and reports loading."
          align="start"
        >
          <Pagination
            aria-label="Activity pages"
            page={cursorPage}
            hasNext={mapSignal(cursorPage, (value) => value < cursorPages)}
            busy={loading}
            onPageChange={(next) => {
              loading.value = true;
              clearTimeout(timer);
              timer = setTimeout(() => {
                cursorPage.value = next;
                loading.value = false;
              }, 600);
            }}
          />
          <Note role="status">
            {mapSignal(loading, (value) => (value ? "Loading activity…" : "Activity loaded."))}
          </Note>
        </Specimen>
        <Specimen label="Few pages" align="start">
          <Pagination page={2} pageCount={4} onPageChange={() => {}} />
        </Specimen>
        <Specimen label="Disabled" align="start">
          <Pagination page={6} pageCount={20} disabled onPageChange={() => {}} />
        </Specimen>
      </Specimens>
    );
  },
});
