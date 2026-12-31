import { createRuntime, h } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { applyTheme, mountStyles } from "meowcss/web";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Container,
  Grid,
  PageFrame,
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
  type TableColumn,
  type TableRow,
} from "meowtail";
import { Chart } from "meowtail/content";
import { Icon } from "meowtail/icons";
import { createMeowtail } from "meowtail/registry";
import { defineMeowtailTheme, type MeowtailTheme } from "meowtail/theme";
import { installFocusModality } from "meowtail/web";

const columns: readonly TableColumn[] = [
  { id: "order", header: "Order", width: 120, minWidth: 88 },
  { id: "customer", header: "Customer", minWidth: 160 },
  { id: "status", header: "Status", minWidth: 120 },
  { id: "total", header: "Total", align: "end", minWidth: 100 },
];

const rows: readonly TableRow[] = [
  {
    id: "5128",
    cells: ["#5128", "Priya Nair", <Status status="success">Paid</Status>, "$184.00"],
  },
  {
    id: "5127",
    cells: ["#5127", "Tomas Lindqvist", <Status status="running">Shipping</Status>, "$62.50"],
  },
];

export function mountDashboardPage(root: HTMLElement, theme: MeowtailTheme): () => void {
  const doc = root.ownerDocument;
  const runtime = createRuntime({ plugins: [createMeowtail()] });
  const web = createWebRenderer(runtime);
  const stopStyles = mountStyles(doc, theme.cssText);
  const stopTheme = applyTheme(root, theme);
  const stopFocus = installFocusModality(doc);

  const period = signal<"30d" | "7d">("30d");
  const description = derived(() =>
    period.value === "30d" ? "Orders and revenue for the last 30 days." : "Last 7 days.",
  );

  try {
    const view = web.render(
      <PageFrame variant="page" scrollOwner="layout">
        <Container width="wide">
          <Stack gap="panel">
            <PageHeader>
              <PageHeaderCopy>
                <PageHeaderTitle>Overview</PageHeaderTitle>
                <PageHeaderDescription>{description}</PageHeaderDescription>
              </PageHeaderCopy>
              <PageHeaderActions>
                <Button
                  variant="outline"
                  onClick={() => {
                    period.value = period.value === "30d" ? "7d" : "30d";
                  }}
                >
                  <Icon name="arrow-down" />
                  Export
                </Button>
              </PageHeaderActions>
            </PageHeader>
            <Grid minColumnWidth="compact" gap="section">
              <Card>
                <CardContent>
                  <Stat>
                    <StatLabel>Revenue</StatLabel>
                    <StatValue>$48,290</StatValue>
                    <StatDetail>+12.4%</StatDetail>
                  </Stat>
                </CardContent>
              </Card>
              <Card>
                <CardContent>
                  <Stat>
                    <StatLabel>Orders</StatLabel>
                    <StatValue>2,310</StatValue>
                    <StatDetail>+4.1%</StatDetail>
                  </Stat>
                </CardContent>
              </Card>
            </Grid>
            <Card>
              <CardHeader>
                <CardTitle>Weekly revenue</CardTitle>
                <CardDescription>Compared with last year.</CardDescription>
              </CardHeader>
              <CardContent>
                <Chart
                  type="line"
                  title="Weekly revenue"
                  unit="k"
                  categories={["W1", "W2", "W3"]}
                  series={[
                    { id: "current", label: "Current", values: [12, 18, 21] },
                    { id: "previous", label: "Previous", values: [10, 14, 17] },
                  ]}
                />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Recent orders</CardTitle>
              </CardHeader>
              <CardContent edge="shared">
                <Table aria-label="Recent orders" narrow="stack" columns={columns} rows={rows} />
              </CardContent>
            </Card>
          </Stack>
        </Container>
      </PageFrame>,
      root,
    );

    return () => {
      view.unmount();
      stopFocus();
      stopTheme();
      stopStyles();
    };
  } catch (error) {
    stopFocus();
    stopTheme();
    stopStyles();
    throw error;
  }
}

export function mountDashboard(root: HTMLElement): () => void {
  return mountDashboardPage(root, defineMeowtailTheme());
}
