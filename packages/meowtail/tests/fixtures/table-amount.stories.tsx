import { h } from "meowjsx";
import { defineStory } from "meowbook";
import { Stack, Table, type TableColumn, type TableRow } from "meowtail";

const columns: readonly TableColumn[] = [
  { id: "service", header: "Service", width: 200 },
  { id: "amount", header: "Amount", align: "end", width: 82 },
  { id: "note", header: "Note", minWidth: 120 },
];

const fitRows: readonly TableRow[] = [
  {
    id: "compute",
    cells: [
      "Compute Engine",
      "8,928.00",
      "Ordinary notes with several words that should wrap inside the remaining column.",
    ],
  },
  { id: "workers", cells: ["Batch workers", "1,200.00", "Short note"] },
  {
    id: "storage",
    cells: ["Object Storage", "8,928.00 GB", "Units remain readable beside the figure"],
  },
];

const overflowRows: readonly TableRow[] = [
  {
    id: "ledger",
    cells: [
      "Settlement",
      "123,456,789,012,345,678.90",
      "Ordinary notes still wrap while the table scrolls horizontally inside its frame.",
    ],
  },
  { id: "routine", cells: ["Routing", "8,928.00", "Routine line item"] },
];

export const TableAmountStory = defineStory({
  id: "table-amount",
  title: "Table · Amount columns",
  description:
    "Fixed-width amount columns keep figures whole, wrap ordinary text and scroll internally.",
  render: () => (
    <Stack>
      <div style={{ width: "min(100%, 420px)" }}>
        <Table aria-label="Amount fit" columns={columns} rows={fitRows} />
      </div>
      <div style={{ width: "min(100%, 420px)" }}>
        <Table aria-label="Amount overflow" columns={columns} rows={overflowRows} />
      </div>
    </Stack>
  ),
});
