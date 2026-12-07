import { h } from "meowjsx";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Empty,
  Grid,
  Inline,
  Progress,
  Stack,
  Stat,
  StatLabel,
  StatValue,
  Status,
  Table,
  Text,
} from "meowtail";
import {
  gatewayShell,
  providers,
  quotaWindowState,
  routes,
  type GatewayProvider,
  type GatewayRoute,
  type GatewayShellOptions,
  type PlanState,
} from "./proxy-gateway-data";

const planStatus = {
  disabled: { label: "Disabled", status: "idle" },
  missingCredential: { label: "Missing credential", status: "warning" },
  ready: { label: "Ready", status: "success" },
  unhealthy: { label: "Unhealthy", status: "error" },
  cooling: { label: "Cooling", status: "warning" },
  cooldownEnded: { label: "Cooldown ended", status: "idle" },
} as const satisfies Record<PlanState, { label: string; status: string }>;

const demoMetrics = [
  { label: "Active plan", value: "Pro" },
  { label: "5-hour quota headroom", value: "68%" },
  { label: "Cache hit rate", value: "31%" },
  { label: "Failover rate", value: "2.4%" },
];

interface GatewayDashboardProps {
  /** Dashboard snapshot supplied for this mount. */
  snapshot?: {
    gatewayOn: boolean;
    providers: readonly GatewayProvider[];
    routes: readonly GatewayRoute[];
    metrics: readonly { label: string; value: string }[];
  };
  shell?: GatewayShellOptions;
}

export function GatewayDashboardPage({
  snapshot = { gatewayOn: true, providers, routes, metrics: demoMetrics },
  shell,
}: GatewayDashboardProps = {}) {
  const activeRoutes = snapshot.routes.filter((route) => route.enabled);
  const names = new Map(snapshot.providers.map((provider) => [provider.id, provider.name]));
  return gatewayShell(
    "gateway",
    "LLM gateway overview",
    !snapshot.gatewayOn ? (
      <Empty title="Gateway is off" />
    ) : (
      <Stack gap="panel">
        {snapshot.metrics.length ? (
          <Grid minColumnWidth="compact">
            {snapshot.metrics.map(({ label, value }) => (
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
        ) : (
          <Empty title="No gateway metrics" />
        )}
        <Card>
          <CardHeader>
            <CardTitle>Provider quotas</CardTitle>
          </CardHeader>
          <CardContent>
            {snapshot.providers.length ? (
              <Stack>
                {snapshot.providers.map((provider) => {
                  const plan = planStatus[provider.state];
                  return (
                    <Stack gap="group">
                      <Inline gap="group" align="center" justify="between">
                        <Text variant="label">{provider.name}</Text>
                        <Status status={plan.status}>{plan.label}</Status>
                      </Inline>
                      {provider.quotaFreshness === "stale" && (
                        <Status status="warning">Quota data is stale</Status>
                      )}
                      {provider.quotaWindows.length ? (
                        provider.quotaWindows.map((window) => {
                          const level = quotaWindowState(window.remainingRatio);
                          const remaining = Math.round(window.remainingRatio * 100);
                          return (
                            <Stack gap="group">
                              <Inline gap="group" align="center" justify="between">
                                <Text variant="caption">
                                  {window.name} · {remaining}% remaining
                                </Text>
                                {level !== "ok" && (
                                  <Status status={level === "critical" ? "error" : "warning"}>
                                    {level === "critical" ? "Critical quota" : "Low quota"}
                                  </Status>
                                )}
                              </Inline>
                              <Progress
                                aria-label={`${provider.name} ${window.name} quota remaining`}
                                value={remaining}
                                max={100}
                              />
                            </Stack>
                          );
                        })
                      ) : (
                        <Text variant="caption">
                          {provider.quotaFreshness === "unknown"
                            ? "Quota data is unavailable."
                            : "No quota windows."}
                        </Text>
                      )}
                    </Stack>
                  );
                })}
              </Stack>
            ) : (
              <Empty
                title="No providers"
                copy="Provider quotas will appear when a plan is configured."
              />
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Active routes</CardTitle>
          </CardHeader>
          <CardContent>
            {activeRoutes.length ? (
              <Table
                aria-label="Active routes"
                columns={[
                  { id: "route", header: "Route", width: 180 },
                  { id: "targets", header: "Targets in order", width: 250 },
                ]}
                rows={activeRoutes.map((route) => ({
                  id: route.id,
                  cells: [
                    route.name,
                    route.targets
                      .filter((target) => target.enabled)
                      .map((target) => names.get(target.plan) ?? target.plan)
                      .join(" → ") || "No enabled targets",
                  ],
                }))}
              />
            ) : (
              <Empty title="No active routes" copy="Enabled routes will appear here." />
            )}
          </CardContent>
        </Card>
      </Stack>
    ),
    shell,
  );
}
