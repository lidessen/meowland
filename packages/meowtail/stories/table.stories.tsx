import { h } from "meowjsx";
import { mapSignal, signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  SegmentedControl,
  SegmentedControlItem,
  SegmentedControlItemLabel,
  SegmentedControlLabel,
  SegmentedControlList,
  Stack,
  Table,
  type TableRow,
  type TableSort,
} from "meowtail";
import { Note } from "./specimen";

const files = [
  { id: "alpha", name: "alpha.md", kind: "Markdown", size: 12 },
  { id: "notes", name: "notes.txt", kind: "Plain text", size: 4 },
  { id: "theme", name: "theme.ts", kind: "TypeScript", size: 28 },
  { id: "locked", name: "secrets.env", kind: "Environment", size: 1 },
] as const;

function rowsFor(sort: TableSort | undefined): TableRow[] {
  const rows = files.map((file) => ({
    id: file.id,
    label: `Select ${file.name}`,
    disabled: file.id === "locked",
    cells: [file.name, file.kind, `${file.size} KB`],
  }));
  if (!sort) return rows;
  const factor = sort.direction === "asc" ? 1 : -1;
  const value = (row: (typeof files)[number]) => {
    if (sort.columnId === "kind") return row.kind;
    if (sort.columnId === "size") return row.size;
    return row.name;
  };
  return [...rows].sort((left, right) => {
    const a = files.find((file) => file.id === left.id)!;
    const b = files.find((file) => file.id === right.id)!;
    const av = value(a);
    const bv = value(b);
    if (av < bv) return -1 * factor;
    if (av > bv) return 1 * factor;
    return 0;
  });
}

export const TableStory = defineStory({
  id: "data-table",
  title: "Table · Sort, resize and select",
  group: "Records and surfaces",
  groupOrder: 60,
  component: "Table",
  description:
    "A data table of host records. Column headers sort; their edges resize; checkboxes select several rows. The caller still owns the row order.",
  covers: ["Table sort", "Table resize", "Table multi-select"],
  render: () => {
    const sort = signal<TableSort | undefined>({ columnId: "name", direction: "asc" });
    const selected = signal<readonly string[]>(["alpha"]);
    const rows = mapSignal(sort, rowsFor);
    return (
      <Stack>
        <Table
          aria-label="Workspace files"
          selectable
          columns={[
            { id: "name", header: "Name", sortable: true, width: 180 },
            { id: "kind", header: "Kind", sortable: true, width: 140 },
            { id: "size", header: "Size", sortable: true, align: "end", width: 88 },
          ]}
          rows={rows}
          sort={sort}
          onSortChange={(next) => {
            sort.value = next;
          }}
          selected={selected}
          onSelectedChange={(ids) => {
            selected.value = ids;
          }}
        />
        <Note role="status">
          {mapSignal(selected, (ids) =>
            ids.length === 0 ? "No files selected." : `Selected: ${ids.join(", ")}.`,
          )}
        </Note>
      </Stack>
    );
  },
});

export const TableCardStory = defineStory({
  id: "table-card",
  title: "Table · Share the card frame",
  component: "Table",
  group: "Records and surfaces",
  groupOrder: 60,
  variant: "Inside CardContent",
  description:
    "Select a file, then change the card layout. The table keeps its selection and sort order.",
  render() {
    const edge = signal<"contained" | "shared" | "bleed-inline">("shared");
    const sort = signal<TableSort | undefined>(undefined);
    return (
      <Stack>
        <SegmentedControl
          value={edge}
          onValueChange={(value) => {
            if (value === "contained" || value === "shared" || value === "bleed-inline")
              edge.value = value;
          }}
        >
          <SegmentedControlLabel>Table layout</SegmentedControlLabel>
          <SegmentedControlList>
            <SegmentedControlItem value="contained">
              <SegmentedControlItemLabel>Contained</SegmentedControlItemLabel>
            </SegmentedControlItem>
            <SegmentedControlItem value="shared">
              <SegmentedControlItemLabel>Inset</SegmentedControlItemLabel>
            </SegmentedControlItem>
            <SegmentedControlItem value="bleed-inline">
              <SegmentedControlItemLabel>Flush</SegmentedControlItemLabel>
            </SegmentedControlItem>
          </SegmentedControlList>
        </SegmentedControl>
        <Card>
          <CardHeader>
            <CardTitle>Workspace files</CardTitle>
          </CardHeader>
          <CardContent edge={edge}>
            <p>Choose files to include in the handoff.</p>
            <Table
              aria-label="Files for handoff"
              selectable
              defaultSelected={["alpha"]}
              columns={[
                { id: "name", header: "Name", sortable: true, width: 180 },
                { id: "kind", header: "Kind", sortable: true, width: 140 },
                { id: "size", header: "Size", sortable: true, align: "end", width: 100 },
              ]}
              rows={mapSignal(sort, rowsFor)}
              sort={sort}
              onSortChange={(next) => {
                sort.value = next;
              }}
            />
          </CardContent>
        </Card>
      </Stack>
    );
  },
});

export const TableStackStory = defineStory({
  id: "table-stack",
  title: "Table · Stack when narrow",
  component: "Table",
  group: "Records and surfaces",
  groupOrder: 60,
  variant: "narrow=stack",
  description:
    'narrow="stack" reflows the same cells into labeled rows when the container drops below the columns\' combined minimum. The single DOM keeps every cell mounted, so selection, sort, focus and drafts survive the transition.',
  covers: ["Table narrow stack"],
  render: () => {
    const sort = signal<TableSort | undefined>(undefined);
    const selected = signal<readonly string[]>(["alpha"]);
    return (
      <Card>
        <CardHeader>
          <CardTitle>Workspace files</CardTitle>
        </CardHeader>
        <CardContent edge="shared">
          <Table
            aria-label="Workspace files"
            narrow="stack"
            selectable
            columns={[
              { id: "name", header: "Name", sortable: true, width: 180 },
              { id: "kind", header: "Kind", sortable: true, width: 140 },
              { id: "size", header: "Size", sortable: true, align: "end", width: 100 },
            ]}
            rows={mapSignal(sort, rowsFor)}
            sort={sort}
            onSortChange={(next) => {
              sort.value = next;
            }}
            selected={selected}
            onSelectedChange={(ids) => {
              selected.value = ids;
            }}
          />
        </CardContent>
      </Card>
    );
  },
});

export const TableRequestsStory = defineStory({
  id: "table-change-requests",
  title: "Table · Change requests",
  group: "Records and surfaces",
  groupOrder: 60,
  component: "Table",
  description: "The host can reject a change or apply it after the interaction.",
  render() {
    const blocked = signal(true);
    const selected = signal<readonly string[]>(["alpha"]);
    const sort = signal<TableSort | undefined>({ columnId: "name", direction: "asc" });
    const selectionEvent = signal("");
    const sortEvent = signal("");
    return (
      <Stack>
        <button
          type="button"
          onClick={() => {
            blocked.value = false;
          }}
        >
          Allow changes
        </button>
        <Table
          aria-label="Request files"
          selectable
          rows={rowsFor(undefined)}
          columns={[
            { id: "name", header: "Name", sortable: true },
            { id: "kind", header: "Kind" },
          ]}
          selected={selected}
          sort={sort}
          onSelectedChange={(next, details) => {
            selectionEvent.value = `${details.reason}:${details.source}`;
            if (blocked.value) details.cancel();
            else
              requestAnimationFrame(() => {
                selected.value = next;
              });
          }}
          onSortChange={(next, details) => {
            sortEvent.value = `${details.reason}:${details.source}`;
            if (blocked.value) details.cancel();
            else
              requestAnimationFrame(() => {
                sort.value = next;
              });
          }}
        />
        <output id="table-selection-event" hidden>
          {selectionEvent}
        </output>
        <output id="table-sort-event" hidden>
          {sortEvent}
        </output>
      </Stack>
    );
  },
});
