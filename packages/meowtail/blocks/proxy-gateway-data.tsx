import { h, type Child } from "meowjsx";
import { derived, unwrap, type MaybeSignal } from "meowjsx/signal";
import { Icon, Status } from "meowtail";
import { ConsoleShell, type ConsoleShellProps } from "./console-shell";

export type GatewaySection = "overview" | "plans" | "routes" | "usage" | "credentials";
export type Freshness = "unknown" | "fresh" | "stale";
export type PlanState =
  | "disabled"
  | "missingCredential"
  | "ready"
  | "unhealthy"
  | "cooling"
  | "cooldownEnded";
export type KeyState = "disabled" | "missing" | "unhealthy" | "cooling" | "modelCooling" | "ready";
export type QuotaWindowState = "ok" | "warn" | "critical";

export interface QuotaWindowView {
  name: string;
  remainingRatio: number;
  timeLeftRatio?: number;
  surplus?: number;
  mode?: string;
  resetAt?: string;
  source?: string;
}

export interface PlanView {
  id: string;
  name: string;
  state: PlanState;
  endpoints?: readonly string[];
  keyStates?: readonly { id: string; state: KeyState }[];
  quotaWindows: readonly QuotaWindowView[];
  quotaFreshness: Freshness;
  lastQuotaError?: string;
}

export type GatewayProvider = PlanView;

export interface GatewayRouteTarget {
  plan: string;
  model?: string;
  endpointProtocol?: string;
  whenTier?: string;
  enabled: boolean;
}

export interface RouteView {
  id: string;
  name: string;
  family: string;
  preset?: string;
  priority: number;
  protocols?: readonly string[];
  enabled: boolean;
  targets: readonly GatewayRouteTarget[];
}

export type GatewayRoute = RouteView;

export interface GatewayRule {
  id: string;
  scope: string;
  enabled: boolean;
  yaml: string;
  pipeline?: readonly { uses: string }[];
}

export interface ExchangeView {
  id: string;
  startedAt: string;
  method: string;
  url: string;
  status: number;
  durationMs: number;
  headers?: string;
  request?: string;
  response?: string;
  gatewayTrace?: {
    routeId?: string;
    chosenPlan?: string;
    chosenModel?: string;
    attempts?: readonly { plan: string; model: string; status?: number; errorKind?: string }[];
    routeDecision?: {
      candidates?: readonly {
        plan: string;
        model: string;
        protocol: string;
        eligible: boolean;
        rejectReason?: string;
      }[];
    };
  };
}

export type CapturedExchange = ExchangeView & { verdict?: string };

export interface UsageBucketView {
  plan: string;
  model: string;
  requests: number;
  errors: number;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  cacheHitRatio?: number;
}

export interface DaemonListener {
  id: string;
  name: string;
  address: string;
  listening: boolean;
}

export interface DaemonCertificate {
  trusted: boolean;
}

export interface DaemonStatus {
  running: boolean;
  listeners: readonly DaemonListener[];
  certificate?: DaemonCertificate;
}

export function quotaWindowState(remainingRatio: number): QuotaWindowState {
  if (remainingRatio < 0.15) return "critical";
  return remainingRatio < 0.35 ? "warn" : "ok";
}

export const destinations = [
  { id: "requests", label: "Requests", href: "#requests", icon: <Icon name="history" /> },
  { id: "gateway", label: "Gateway", href: "#gateway", icon: <Icon name="gauge" /> },
  { id: "rules", label: "Rules", href: "#rules", icon: <Icon name="list-checks" /> },
  { id: "daemon", label: "Daemon", href: "#daemon", icon: <Icon name="terminal" /> },
];
export const navigation = destinations.map((item) => ({ id: item.id, items: [item] }));
export const exchanges: readonly CapturedExchange[] = [
  {
    id: "1",
    method: "POST",
    url: "https://api.openai.com/v1/responses",
    status: 200,
    durationMs: 842,
    startedAt: "2026-12-08T01:00:01Z",
    headers: "content-type: application/json\nx-request-id: req_83c",
    request: '{ "model": "gpt-4.1", "input": "Hello" }',
    response: '{ "output": "Hello!", "usage": { "total_tokens": 18 } }',
    verdict: "Replay available",
  },
  {
    id: "2",
    method: "POST",
    url: "https://api.anthropic.com/v1/messages",
    status: 429,
    durationMs: 126,
    startedAt: "2026-12-08T01:00:02Z",
    headers: "content-type: application/json\nretry-after: 60",
    request: '{ "model": "claude-sonnet-4", "max_tokens": 256 }',
    response: '{ "error": "rate_limit_error" }',
    verdict: "Rate limited",
  },
  {
    id: "3",
    method: "GET",
    url: "https://api.deepseek.com/models",
    status: 200,
    durationMs: 203,
    startedAt: "2026-12-08T01:00:03Z",
    headers: "content-type: application/json",
    request: "{}",
    response: '{ "data": [{ "id": "deepseek-chat" }] }',
    verdict: "Replay available",
  },
];
export const providers: readonly GatewayProvider[] = [
  {
    id: "openai",
    name: "OpenAI Responses",
    state: "ready",
    quotaFreshness: "fresh",
    quotaWindows: [{ name: "5 hours", remainingRatio: 0.68 }],
  },
  {
    id: "anthropic",
    name: "Anthropic",
    state: "ready",
    quotaFreshness: "fresh",
    quotaWindows: [{ name: "5 hours", remainingRatio: 0.42 }],
  },
  {
    id: "deepseek",
    name: "DeepSeek",
    state: "ready",
    quotaFreshness: "fresh",
    quotaWindows: [{ name: "5 hours", remainingRatio: 0.91 }],
  },
];

export const routes: readonly GatewayRoute[] = [
  {
    id: "responses",
    name: "OpenAI Responses",
    family: "openai",
    priority: 1,
    enabled: true,
    targets: [
      { plan: "openai", enabled: true },
      { plan: "deepseek", enabled: true },
    ],
  },
  {
    id: "messages",
    name: "Anthropic",
    family: "anthropic",
    priority: 2,
    enabled: true,
    targets: [
      { plan: "anthropic", enabled: true },
      { plan: "deepseek", enabled: true },
    ],
  },
  {
    id: "claude-code",
    name: "Claude Code Offload",
    family: "anthropic",
    priority: 3,
    enabled: true,
    targets: [
      { plan: "deepseek", enabled: true },
      { plan: "anthropic", enabled: true },
    ],
  },
];

export const rules: readonly GatewayRule[] = [
  {
    id: "scrub-oauth",
    scope: "Request headers",
    enabled: true,
    yaml: "match: authorization\naction: redact",
  },
  {
    id: "rewrite-host",
    scope: "Host",
    enabled: true,
    yaml: "match: api.example.com\naction: rewrite-host",
  },
  {
    id: "rate-limit-guard",
    scope: "Response",
    enabled: true,
    yaml: "match: status == 429\naction: cooldown",
  },
  {
    id: "offload-claude",
    scope: "Gateway",
    enabled: true,
    yaml: "match: claude-code\naction: offload",
  },
];

export const daemon: DaemonStatus = {
  running: true,
  listeners: [
    { id: "proxy", name: "Proxy", address: "127.0.0.1:23880", listening: true },
    { id: "gateway", name: "Gateway", address: "127.0.0.1:23881", listening: true },
    { id: "socket", name: "Unix socket", address: "/tmp/crabbro.sock", listening: true },
  ],
  certificate: { trusted: true },
};

export interface GatewayShellOptions extends Partial<
  Omit<ConsoleShellProps, "activeId" | "title" | "children">
> {
  daemonRunning?: MaybeSignal<boolean | undefined>;
}

export function gatewayShell(
  activeId: ConsoleShellProps["activeId"],
  title: Child,
  children: Child,
  {
    workspace = "Crabbro",
    navigationLabel = "Proxy and gateway",
    navigation: groups,
    tabs,
    onSelect,
    daemonRunning = daemon.running,
    footer = (
      <Status
        status={derived(() => {
          const running = unwrap(daemonRunning);
          return running === undefined ? "unknown" : running ? "success" : "error";
        })}
      >
        {derived(() => {
          const running = unwrap(daemonRunning);
          return running === undefined
            ? "Daemon status unknown"
            : running
              ? "Daemon running"
              : "Daemon stopped";
        })}
      </Status>
    ),
    ...options
  }: GatewayShellOptions = {},
) {
  const defaultTabs = onSelect
    ? destinations.map(({ href: _href, ...item }) => item)
    : destinations;
  const defaultGroups = onSelect
    ? defaultTabs.map((item) => ({ id: item.id, items: [item] }))
    : navigation;
  return (
    <ConsoleShell
      {...options}
      workspace={workspace}
      navigationLabel={navigationLabel}
      navigation={groups ?? defaultGroups}
      tabs={tabs ?? defaultTabs}
      onSelect={onSelect}
      activeId={activeId}
      title={title}
      footer={footer}
    >
      {children}
    </ConsoleShell>
  );
}
