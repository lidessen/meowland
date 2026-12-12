import { h } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
import {
  Empty,
  Grid,
  Inline,
  Progress,
  Stack,
  Stat,
  StatLabel,
  StatValue,
  Status,
  Text,
} from "meowtail";
import { uiTokens } from "meowtail/theme";
import {
  gatewayShell,
  observeWidth,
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
  const readyCount = snapshot.providers.filter((provider) => provider.state === "ready").length;
  const names = new Map(snapshot.providers.map((provider) => [provider.id, provider.name]));
  const columns = signal(2);
  const observeMetrics = observeWidth((width) => {
    columns.value = width >= 720 ? 4 : width >= 280 ? 2 : 1;
  });
  return gatewayShell(
    "gateway",
    "LLM gateway overview",
    !snapshot.gatewayOn ? (
      <Empty title="Gateway is off" />
    ) : (
      <Stack gap="panel">
        <Inline gap="group" align="center">
          <Text variant="label">Plan health</Text>
          <Status
            status={
              snapshot.providers.length === 0
                ? "unknown"
                : readyCount === snapshot.providers.length
                  ? "success"
                  : "warning"
            }
          >
            {snapshot.providers.length
              ? `${readyCount} of ${snapshot.providers.length} plans ready`
              : "No providers"}
          </Status>
        </Inline>
        {snapshot.metrics.length ? (
          <div
            ref={observeMetrics}
            style={{
              display: "grid",
              gridTemplateColumns: derived(() => `repeat(${columns.value}, minmax(0, 1fr))`),
              gap: String(uiTokens.space.section),
              padding: String(uiTokens.space.section),
              background: String(uiTokens.surface.raised),
              borderRadius: String(uiTokens.radius.card),
            }}
          >
            {snapshot.metrics.map(({ label, value }) => (
              <Stat>
                <StatLabel>{label}</StatLabel>
                <StatValue>{value}</StatValue>
              </Stat>
            ))}
          </div>
        ) : (
          <Empty title="No gateway metrics" />
        )}
        <Grid minColumnWidth="wide" gap="panel" align="start">
          <Stack gap="section">
            <Text variant="label" style={{ fontSize: String(uiTokens.type.title) }}>
              Provider quotas
            </Text>
            {snapshot.providers.length ? (
              <Stack gap="section">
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
          </Stack>
          <Stack gap="section">
            <Text variant="label" style={{ fontSize: String(uiTokens.type.title) }}>
              Active routes · targets in order
            </Text>
            {activeRoutes.length ? (
              activeRoutes.map((route) => (
                <Stack
                  gap="group"
                  style={{
                    borderBottom: `${uiTokens.line.width} solid ${uiTokens.line.divider}`,
                    paddingBottom: String(uiTokens.space.section),
                  }}
                >
                  <Text variant="label">{route.name}</Text>
                  <Text variant="caption">
                    {route.targets
                      .filter((target) => target.enabled)
                      .map((target) => names.get(target.plan) ?? target.plan)
                      .join(" → ") || "No enabled targets"}
                  </Text>
                </Stack>
              ))
            ) : (
              <Empty title="No active routes" copy="Enabled routes will appear here." />
            )}
          </Stack>
        </Grid>
      </Stack>
    ),
    shell,
  );
}
