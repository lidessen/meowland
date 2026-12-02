import { h } from "meowjsx";
import { defineStory } from "meowbook";
import { BlockFrame } from "./block-frame";
import { CustomersTable } from "../blocks/table-01";

export const CustomersTableBlockStory = defineStory({
  id: "block-table-01",
  title: "Data Table · Customers",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Filters, selection, bulk actions and pages",
  description:
    "A data table page: a search field and a status filter, sortable columns, row selection with bulk actions, and numbered pages. Filtering, sorting and paging run over a local list the way a backend query would.",
  covers: [
    "Table sort",
    "Table multi-select",
    "Pagination known total",
    "SearchInput",
    "NativeSelect",
  ],
  render: () => (
    <BlockFrame>
      <CustomersTable />
    </BlockFrame>
  ),
});
