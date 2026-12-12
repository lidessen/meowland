import { h } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Container,
  Empty,
  Inline,
  LayoutItem,
  PageFrame,
  PageHeader,
  PageHeaderCopy,
  PageHeaderDescription,
  PageHeaderTitle,
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
  SearchInput,
  Stack,
  Table,
  Text,
  type TableRow,
} from "meowtail";

type ReleaseState = "Draft" | "In review" | "Ready";
interface ReleaseRecord {
  id: string;
  title: string;
  owner: string;
  area: string;
  updated: string;
  summary: string;
  state: ReleaseState;
}
const records: readonly ReleaseRecord[] = [
  {
    id: "AT-241",
    title: "Workspace activity",
    owner: "Maya Chen",
    area: "Workspace",
    updated: "Dec 10",
    state: "In review",
    summary: "A shared activity view brings updates and decisions together for every workspace.",
  },
  {
    id: "AT-242",
    title: "Saved views",
    owner: "Avery Hall",
    area: "Database",
    updated: "Dec 9",
    state: "Ready",
    summary: "Save filters and sort order to return to the records that matter.",
  },
  {
    id: "AT-243",
    title: "Document comments",
    owner: "Sam Rivera",
    area: "Documents",
    updated: "Dec 8",
    state: "Draft",
    summary: "Discuss changes alongside the document and keep decisions in context.",
  },
  {
    id: "AT-244",
    title: "Faster search",
    owner: "Jordan Lee",
    area: "Search",
    updated: "Dec 6",
    state: "Ready",
    summary: "Find pages and records across a workspace with fewer steps.",
  },
];
const states: readonly ReleaseState[] = ["Draft", "In review", "Ready"];

/** A local release database with independent record inspection, checked rows and cell editing. */
export function Table04() {
  const query = signal("");
  const checked = signal<readonly string[]>([]);
  const inspected = signal(records[0]!.id);
  const currentStates = records.map((record) => signal<ReleaseState>(record.state));

  const matches = derived(() => {
    const needle = query.value.trim().toLowerCase();
    return records.filter((record) =>
      `${record.title} ${record.owner} ${record.area}`.toLowerCase().includes(needle),
    );
  });
  const selectedRecord = derived(
    () =>
      matches.value.find((record) => record.id === inspected.value) ??
      matches.value[0] ??
      records[0]!,
  );
  const selectedState = derived(() => currentStates[records.indexOf(selectedRecord.value)]!.value);
  // Each cell stays mounted while a status changes, so the open popover and row selection survive.
  const cells = records.map((record, index) => {
    const open = signal(false);
    return {
      id: record.id,
      label: `Select ${record.title}`,
      cells: [
        <Button
          variant={derived(() => (selectedRecord.value.id === record.id ? "soft" : "quiet"))}
          size="small"
          aria-pressed={derived(() => String(selectedRecord.value.id === record.id))}
          onClick={() => {
            inspected.value = record.id;
          }}
        >
          {record.title}
        </Button>,
        <Popover
          open={open}
          onOpenChange={(next) => {
            open.value = next;
          }}
          presentation="auto"
        >
          <PopoverTrigger
            render={(bindings) => (
              <Button
                {...bindings}
                variant="outline"
                size="small"
                aria-label={`Edit status for ${record.title}`}
              >
                {currentStates[index]}
              </Button>
            )}
          />
          <PopoverContent keepMounted>
            <Stack gap="group">
              <PopoverTitle>Change status</PopoverTitle>
              {states.map((state) => (
                <Button
                  variant="quiet"
                  size="small"
                  aria-pressed={derived(() => String(currentStates[index]!.value === state))}
                  onClick={() => {
                    currentStates[index]!.value = state;
                    open.value = false;
                  }}
                >
                  {state}
                </Button>
              ))}
            </Stack>
          </PopoverContent>
        </Popover>,
        record.owner,
        record.updated,
      ],
    } satisfies TableRow;
  });
  const rows = derived(() => cells.filter((_, index) => matches.value.includes(records[index]!)));
  return (
    <PageFrame scrollOwner="layout">
      <Container width="wide">
        <Stack gap="section">
          <Inline gap="group">
            <Badge>Atlas</Badge>
            <Text variant="caption">Workspace / Release planning</Text>
          </Inline>
          <PageHeader>
            <PageHeaderCopy>
              <PageHeaderTitle>Atlas 2.4 release notes</PageHeaderTitle>
              <PageHeaderDescription>
                Track the updates that will appear in the next release.
              </PageHeaderDescription>
            </PageHeaderCopy>
          </PageHeader>
          <Inline gap="group" wrap align="center">
            <LayoutItem grow basis={220}>
              <SearchInput
                aria-label="Filter release notes"
                placeholder="Filter by update, owner or area"
                value={query}
                onValueChange={(value) => {
                  query.value = value;
                }}
              />
            </LayoutItem>
            <Text variant="caption" role="status">
              {derived(() => `${rows.value.length} updates · ${checked.value.length} selected`)}
            </Text>
          </Inline>
          <Inline wrap gap="section" align="start">
            <LayoutItem grow basis={580}>
              <Stack gap="group">
                <div hidden={derived(() => rows.value.length === 0)}>
                  <Table
                    aria-label="Release notes"
                    selectable
                    columns={[
                      { id: "title", header: "Update", width: 184 },
                      { id: "status", header: "Status", width: 130 },
                      { id: "owner", header: "Owner", width: 125 },
                      { id: "updated", header: "Updated", width: 85 },
                    ]}
                    rows={rows}
                    selected={checked}
                    onSelectedChange={(ids) => {
                      checked.value = ids;
                    }}
                  />
                </div>
                <div hidden={derived(() => rows.value.length !== 0)}>
                  <Empty title="No matching updates" copy="Try another update, owner or area." />
                </div>
              </Stack>
            </LayoutItem>
            <LayoutItem grow basis={260} hidden={derived(() => !rows.value.length)}>
              <Card>
                <CardHeader>
                  <CardTitle>{derived(() => selectedRecord.value.title)}</CardTitle>
                  <CardDescription>
                    {derived(() => `${selectedRecord.value.id} · ${selectedRecord.value.area}`)}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Stack gap="section">
                    <Text>{derived(() => selectedRecord.value.summary)}</Text>
                    <Stack gap="group">
                      <Text variant="caption">Status</Text>
                      <Text variant="label">{selectedState}</Text>
                    </Stack>
                    <Stack gap="group">
                      <Text variant="caption">Owner</Text>
                      <Text>{derived(() => selectedRecord.value.owner)}</Text>
                    </Stack>
                    <Text variant="caption">
                      {derived(() => `Updated ${selectedRecord.value.updated}`)}
                    </Text>
                  </Stack>
                </CardContent>
              </Card>
            </LayoutItem>
          </Inline>
        </Stack>
      </Container>
    </PageFrame>
  );
}
