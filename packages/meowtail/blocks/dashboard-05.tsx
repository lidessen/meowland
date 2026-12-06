import { h } from "meowjsx";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Grid,
  PageFrame,
  Progress,
  Stack,
  Stat,
  StatLabel,
  StatValue,
  Status,
  Table,
  Text,
} from "meowtail";
import { gatewayShell, providers, routes } from "./proxy-gateway-data";
export function GatewayDashboardPage() {
  return gatewayShell(
    "gateway",
    "LLM gateway overview",
    <PageFrame variant="page">
      <Stack gap="panel">
        <Grid minColumnWidth="compact">
          {[
            ["Active Plan", "Pro"],
            ["5h Quota Headroom", "68%"],
            ["Cache Hit Rate", "31%"],
            ["Failover Rate", "2.4%"],
          ].map(([label, value]) => (
            <Card>
              <CardContent>
                <Stat>
                  <StatLabel>{label}</StatLabel>
                  <StatValue>{value}</StatValue>
                </Stat>
              </CardContent>
            </Card>
          ))}
        </Grid>
        <Card>
          <CardHeader>
            <CardTitle>Provider quotas</CardTitle>
          </CardHeader>
          <CardContent>
            <Stack>
              {providers.map((provider) => (
                <Stack gap="group">
                  <Text>
                    {provider.name} · {provider.detail}
                  </Text>
                  <Progress aria-label={provider.name} value={provider.value} max={100} />
                  <Status status="success">Available</Status>
                </Stack>
              ))}
            </Stack>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Active routes</CardTitle>
          </CardHeader>
          <CardContent>
            <Table
              aria-label="Active routes"
              columns={[
                { id: "route", header: "Route" },
                { id: "target", header: "Provider" },
                { id: "fallback", header: "Fallback" },
              ]}
              rows={routes.map((route) => ({
                id: route.name,
                cells: [route.name, route.target, route.fallback],
              }))}
            />
          </CardContent>
        </Card>
      </Stack>
    </PageFrame>,
  );
}
