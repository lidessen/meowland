import { h } from "meowjsx";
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
  PageFrame,
  PageFrameHeader,
  PageHeader,
  PageHeaderActions,
  PageHeaderCopy,
  PageHeaderDescription,
  PageHeaderTitle,
  Stack,
  Stat,
  StatDetail,
  StatLabel,
  StatValue,
  Status,
  Table,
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

/** A product dashboard: figures, a trend chart and the latest records in one scrolling page. */
export function ProductDashboard() {
  return (
    <PageFrame variant="page" scrollOwner="layout">
      <PageFrameHeader>
        <Container width="wide">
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
        </Container>
      </PageFrameHeader>
      <Container width="wide">
        <Stack gap="panel">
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
          <Card>
            <CardHeader>
              <CardTitle>Recent orders</CardTitle>
              <CardDescription>The five latest orders across all channels.</CardDescription>
            </CardHeader>
            <CardContent>
              <Table
                aria-label="Recent orders"
                columns={[
                  { id: "order", header: "Order", width: 90 },
                  { id: "customer", header: "Customer", width: 180 },
                  { id: "status", header: "Status", width: 120 },
                  { id: "total", header: "Total", align: "end", width: 100 },
                ]}
                rows={rows}
              />
            </CardContent>
          </Card>
        </Stack>
      </Container>
    </PageFrame>
  );
}
