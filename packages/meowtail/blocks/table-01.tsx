import { h } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
import {
  Button,
  Card,
  CardContent,
  Container,
  Empty,
  EmptyAction,
  Inline,
  LayoutItem,
  NativeSelect,
  NativeSelectOption,
  PageFrame,
  PageHeader,
  PageHeaderActions,
  PageHeaderCopy,
  PageHeaderDescription,
  PageHeaderTitle,
  Pagination,
  SearchInput,
  Stack,
  Status,
  Table,
  Text,
  createSearchInputController,
  type TableRow,
  type TableSort,
} from "meowtail";
import { Icon } from "meowtail/icons";

/* Scenario data. A real app queries its backend with the same filter, sort and page. */
interface Customer {
  id: string;
  name: string;
  plan: string;
  status: "Active" | "Invited" | "Suspended";
  joined: string;
}

const customers: readonly Customer[] = [
  { id: "c1", name: "Priya Nair", plan: "Team", status: "Active", joined: "2024-02-12" },
  { id: "c2", name: "Tomas Lindqvist", plan: "Starter", status: "Active", joined: "2024-03-04" },
  { id: "c3", name: "Aiko Tanaka", plan: "Business", status: "Active", joined: "2024-03-19" },
  { id: "c4", name: "Daniel Okafor", plan: "Starter", status: "Invited", joined: "2024-04-02" },
  { id: "c5", name: "Marta Silva", plan: "Team", status: "Suspended", joined: "2024-04-21" },
  { id: "c6", name: "Hannah Weiss", plan: "Business", status: "Active", joined: "2024-05-08" },
  { id: "c7", name: "Omar Haddad", plan: "Team", status: "Active", joined: "2024-05-30" },
  { id: "c8", name: "Lucia Romano", plan: "Starter", status: "Invited", joined: "2024-06-14" },
  { id: "c9", name: "Kenji Watanabe", plan: "Business", status: "Active", joined: "2024-07-01" },
  { id: "c10", name: "Sara Johansson", plan: "Team", status: "Active", joined: "2024-07-23" },
  { id: "c11", name: "Ibrahim Yusuf", plan: "Starter", status: "Suspended", joined: "2024-08-09" },
  { id: "c12", name: "Elena Petrova", plan: "Business", status: "Active", joined: "2024-08-27" },
  { id: "c13", name: "Noah Fischer", plan: "Team", status: "Invited", joined: "2024-09-15" },
  { id: "c14", name: "Zoe Martin", plan: "Starter", status: "Active", joined: "2024-10-03" },
];

const PAGE_SIZE = 5;
const statusTone = { Active: "success", Invited: "waiting", Suspended: "warning" } as const;
const SELECT_PAGE_LABEL = "Select or deselect all customers on this page";

/**
 * A data table page: a filter toolbar, sortable columns, row selection with bulk actions and
 * pagination. The host owns the records; this block filters, sorts and slices a local list the
 * way a backend query would.
 */
export function CustomersTable() {
  const query = signal("");
  const status = signal("all");
  const sort = signal<TableSort | undefined>({ columnId: "name", direction: "asc" });
  const selected = signal<readonly string[]>([]);
  const bulkNotice = signal("");
  const page = signal(1);
  const searchController = createSearchInputController();
  let tableRoot: HTMLElement | undefined;

  const matches = derived(() => {
    const needle = query.value.trim().toLowerCase();
    const current = sort.value;
    const factor = current?.direction === "desc" ? -1 : 1;
    const key = (customer: Customer) =>
      current?.columnId === "plan"
        ? customer.plan
        : current?.columnId === "joined"
          ? customer.joined
          : customer.name;
    return customers
      .filter(
        (customer) =>
          (status.value === "all" || customer.status === status.value) &&
          (needle === "" || customer.name.toLowerCase().includes(needle)),
      )
      .sort((left, right) =>
        key(left) < key(right) ? -1 * factor : key(left) > key(right) ? factor : 0,
      );
  });
  const noMatches = derived(() => matches.value.length === 0);
  const emptyKind = derived<"none" | "source" | "filtered">(() => {
    if (customers.length === 0) return "source";
    if (noMatches.value) return "filtered";
    return "none";
  });
  const pageCount = derived(() => Math.ceil(matches.value.length / PAGE_SIZE));
  const pageRecords = derived(() =>
    matches.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE),
  );
  const noSelection = derived(() => selected.value.length === 0);
  const onPageIds = derived(() => new Set(pageRecords.value.map((customer) => customer.id)));
  const pageSelected = derived(() => selected.value.filter((id) => onPageIds.value.has(id)));
  const offPageText = derived(() => {
    const other = selected.value.length - pageSelected.value.length;
    return other === 0 ? "" : `${other} on ${other === 1 ? "another page" : "other pages"}`;
  });
  const rows = derived<TableRow[]>(() =>
    pageRecords.value.map((customer) => ({
      id: customer.id,
      label: `Select ${customer.name}`,
      cells: [
        customer.name,
        customer.plan,
        <Status status={statusTone[customer.status]}>{customer.status}</Status>,
        customer.joined,
      ],
    })),
  );
  const summary = derived(() => {
    const total = matches.value.length;
    const count = selected.value.length;
    if (count === 0) return `${total} ${total === 1 ? "customer" : "customers"}`;
    const other = offPageText.value;
    return `${count} of ${total} selected${other ? ` · ${other}` : ""}`;
  });
  const applyPageSelection = (ids: readonly string[]) => {
    const onPage = onPageIds.value;
    selected.value = [...new Set([...selected.value.filter((id) => !onPage.has(id)), ...ids])];
    bulkNotice.value = "";
  };
  const reset = () => {
    page.value = 1;
    selected.value = [];
    bulkNotice.value = "";
    const scroller = tableRoot?.querySelector<HTMLElement>('[data-slot="table-scroller"]');
    if (scroller) scroller.scrollLeft = 0;
  };
  const clearFilters = () => {
    query.value = "";
    status.value = "all";
    reset();
    searchController.focus();
  };
  const clearSelection = () => {
    selected.value = [];
    bulkNotice.value = "";
    const headerCheckbox = tableRoot?.querySelector<HTMLInputElement>(
      'thead input[type="checkbox"]',
    );
    if (headerCheckbox) headerCheckbox.focus();
    else searchController.focus();
  };
  const previewBulkAction = (action: "Send reminder" | "Suspend") => {
    const count = selected.value.length;
    const customers = `${count} selected ${count === 1 ? "customer" : "customers"}`;
    const other = offPageText.value;
    const scope = other ? `${customers}, including ${other}` : customers;
    bulkNotice.value = `${action} would apply to ${scope}. No requests were sent.`;
  };

  return (
    <PageFrame variant="page" scrollOwner="layout">
      <Container width="wide">
        <Stack gap="section">
          <PageHeader>
            <PageHeaderCopy>
              <PageHeaderTitle>Customers</PageHeaderTitle>
              <PageHeaderDescription>
                Everyone with an account, their plan and where they are in onboarding.
              </PageHeaderDescription>
            </PageHeaderCopy>
            <PageHeaderActions>
              <Button size="small" variant="solid">
                <Icon name="plus" size={14} />
                Invite customer
              </Button>
            </PageHeaderActions>
          </PageHeader>
          <Stack gap="group">
            <Inline gap="group" align="center" wrap>
              <LayoutItem grow basis={240}>
                <SearchInput
                  aria-label="Search customers"
                  placeholder="Search by name"
                  controller={searchController}
                  value={query}
                  onValueChange={(next) => {
                    query.value = next ?? "";
                    reset();
                  }}
                />
              </LayoutItem>
              <LayoutItem basis={180}>
                <NativeSelect
                  aria-label="Filter by status"
                  value={status}
                  onValueChange={(next) => {
                    status.value = next ?? "all";
                    reset();
                  }}
                >
                  <NativeSelectOption value="all">All statuses</NativeSelectOption>
                  <NativeSelectOption value="Active">Active</NativeSelectOption>
                  <NativeSelectOption value="Invited">Invited</NativeSelectOption>
                  <NativeSelectOption value="Suspended">Suspended</NativeSelectOption>
                </NativeSelect>
              </LayoutItem>
            </Inline>
            <Inline gap="group" align="center" justify="between" wrap hidden={noMatches}>
              <LayoutItem grow basis={240}>
                <Text variant="caption" role="status" hidden={noMatches}>
                  {summary}
                </Text>
              </LayoutItem>
              <LayoutItem>
                <Inline gap="group" align="center" wrap>
                  <Button
                    variant="outline"
                    size="small"
                    disabled={noSelection}
                    hidden={noMatches}
                    onClick={() => previewBulkAction("Send reminder")}
                  >
                    Send reminder
                  </Button>
                  <Button
                    variant="outline"
                    size="small"
                    disabled={noSelection}
                    hidden={noMatches}
                    onClick={() => previewBulkAction("Suspend")}
                  >
                    Suspend
                  </Button>
                  <Button
                    variant="quiet"
                    size="small"
                    aria-label="Clear selection on all pages"
                    disabled={noSelection}
                    hidden={noMatches}
                    onClick={clearSelection}
                  >
                    Clear
                  </Button>
                </Inline>
              </LayoutItem>
            </Inline>
            <Text
              variant="caption"
              aria-live="polite"
              hidden={derived(() => bulkNotice.value === "")}
            >
              {bulkNotice}
            </Text>
          </Stack>
          <Card>
            <CardContent edge="shared">
              <Table
                aria-label="Customers"
                selectable
                ref={(element: HTMLElement) => {
                  tableRoot = element;
                  return () => {
                    if (tableRoot === element) tableRoot = undefined;
                  };
                }}
                columns={[
                  { id: "name", header: "Name", sortable: true, width: 190 },
                  { id: "plan", header: "Plan", sortable: true, width: 110 },
                  { id: "status", header: "Status", width: 130 },
                  { id: "joined", header: "Joined", sortable: true, align: "end", width: 120 },
                ]}
                rows={rows}
                sort={sort}
                onSortChange={(next) => {
                  sort.value = next;
                  page.value = 1;
                  bulkNotice.value = "";
                }}
                selected={pageSelected}
                onSelectedChange={applyPageSelection}
                labels={{ selectAll: SELECT_PAGE_LABEL }}
              />
              <Empty
                density="compact"
                role="status"
                title="No customers yet"
                copy="Customers will appear here once an account is added or invited."
                hidden={derived(() => emptyKind.value !== "source")}
              />
              <Empty
                density="compact"
                role="status"
                title="No matching customers"
                copy="Try another name or status."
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
            aria-label="Customer pages"
            page={page}
            pageCount={pageCount}
            hidden={derived(() => pageCount.value <= 1)}
            onPageChange={(next) => {
              page.value = next;
              bulkNotice.value = "";
            }}
          />
        </Stack>
      </Container>
    </PageFrame>
  );
}
