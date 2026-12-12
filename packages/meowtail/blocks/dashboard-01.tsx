import { h } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Chart,
  Container,
  Grid,
  Icon,
  Inline,
  PageFrame,
  PageHeader,
  PageHeaderActions,
  PageHeaderCopy,
  PageHeaderDescription,
  PageHeaderTitle,
  Separator,
  Stack,
  Stat,
  StatDetail,
  StatLabel,
  StatValue,
  Status,
  Table,
  Text,
  type TableRow,
} from "meowtail";

/* Scenario data. A real app loads these figures and orders from its own backend. */
const figures = [
  { label: "Revenue", value: "$48,290", detail: "+12.4% from the previous 30 days" },
  { label: "Orders", value: "2,310", detail: "+4.1% from the previous 30 days" },
  { label: "New customers", value: "1,284", detail: "+18.9% from the previous 30 days" },
  { label: "Conversion", value: "3.8%", detail: "-0.2 points from the previous 30 days" },
] as const;

const weeks = ["Oct 6", "Oct 13", "Oct 20", "Oct 27", "Nov 3", "Nov 10", "Nov 17", "Nov 24"];

const orders = [
  { id: "#5128", customer: "Priya Nair", status: "success", label: "Paid", total: "$184.00" },
  {
    id: "#5127",
    customer: "Tomas Lindqvist",
    status: "running",
    label: "Shipping",
    total: "$62.50",
  },
  { id: "#5126", customer: "Aiko Tanaka", status: "success", label: "Paid", total: "$329.90" },
  { id: "#5125", customer: "Daniel Okafor", status: "queued", label: "Pending", total: "$47.00" },
  { id: "#5124", customer: "Marta Silva", status: "returned", label: "Refunded", total: "$120.00" },
] as const;

const rows: TableRow[] = orders.map((order) => ({
  id: order.id,
  cells: [
    order.id,
    order.customer,
    <Status status={order.status}>{order.label}</Status>,
    order.total,
  ],
}));

const orderWidth = 124;
const detailWidth = 160;

function RecentOrders() {
  const compact = signal(false);
  const observe = (host: HTMLElement) => {
    const view = host.ownerDocument.defaultView;
    if (!view?.ResizeObserver) return;
    const observer = new view.ResizeObserver(([entry]) => {
      if (entry?.contentRect.width)
        compact.value = entry.contentRect.width < orderWidth + 3 * detailWidth;
    });
    observer.observe(host);
    return () => observer.disconnect();
  };
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent orders</CardTitle>
        <CardDescription>The five latest orders across all channels.</CardDescription>
      </CardHeader>
      <CardContent paint="inset" ref={observe}>
        <Table
          hidden={compact}
          aria-label="Recent orders"
          columns={[
            { id: "order", header: "Order", width: orderWidth, minWidth: 88 },
            { id: "customer", header: "Customer", minWidth: detailWidth },
            { id: "status", header: "Status", minWidth: detailWidth },
            { id: "total", header: "Total", align: "end", minWidth: detailWidth },
          ]}
          rows={rows}
        />
        <Stack
          gap="group"
          role="list"
          aria-label="Recent orders"
          hidden={derived(() => !compact.value)}
        >
          {orders.map((order, index) => (
            <Stack gap="group" role="listitem">
              {index ? <Separator aria-hidden="true" /> : null}
              <Inline justify="between" gap="group" wrap={false}>
                <Stack gap="none">
                  <Text variant="label">{order.customer}</Text>
                  <Text variant="caption">{order.id}</Text>
                </Stack>
                <Stack gap="none" align="end">
                  <Text variant="label">{order.total}</Text>
                  <Status status={order.status}>{order.label}</Status>
                </Stack>
              </Inline>
            </Stack>
          ))}
        </Stack>
      </CardContent>
    </Card>
  );
}

/** A product dashboard: figures, a trend chart and the latest records in one scrolling page. */
export function ProductDashboard() {
  return (
    <PageFrame variant="page" scrollOwner="layout">
      <Container width="wide">
        <Stack gap="panel">
          <PageHeader>
            <PageHeaderCopy>
              <PageHeaderTitle>Overview</PageHeaderTitle>
              <PageHeaderDescription>
                Orders and revenue for the last 30 days.
              </PageHeaderDescription>
            </PageHeaderCopy>
            <PageHeaderActions>
              <Button variant="outline" size="small">
                <Icon name="arrow-down" size={14} />
                Export
              </Button>
            </PageHeaderActions>
          </PageHeader>
          <Grid minColumnWidth="compact" gap="section">
            {figures.map((figure) => (
              <Card>
                <CardContent>
                  <Stat>
                    <StatLabel>{figure.label}</StatLabel>
                    <StatValue>{figure.value}</StatValue>
                    <StatDetail>{figure.detail}</StatDetail>
                  </Stat>
                </CardContent>
              </Card>
            ))}
          </Grid>
          <Card>
            <CardHeader>
              <CardTitle>Revenue by week</CardTitle>
              <CardDescription>Compared with the same weeks a year ago.</CardDescription>
            </CardHeader>
            <CardContent>
              <Chart
                type="line"
                title="Weekly revenue"
                unit="k"
                categories={weeks}
                series={[
                  {
                    id: "this-year",
                    label: "This year",
                    values: [9.8, 10.4, 11.9, 11.2, 13.6, 14.8, 16.1, 15.4],
                  },
                  {
                    id: "last-year",
                    label: "Last year",
                    values: [8.9, 9.1, 9.6, 10.2, 10.8, 11.1, 12.4, 12.9],
                  },
                ]}
              />
            </CardContent>
          </Card>
          <RecentOrders />
        </Stack>
      </Container>
    </PageFrame>
  );
}
