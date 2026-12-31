import { h, type Child } from "meowjsx";
import { derived, signal, unwrap, type MaybeSignal } from "meowjsx/signal";
import {
  Button,
  CommandTrigger,
  Inline,
  PageFrame,
  PageFrameHeader,
  Stack,
  Status,
  Text,
} from "meowtail";
import { Icon } from "meowtail/icons";
import { uiTokens } from "meowtail/theme";
import type { ConsoleShellProps } from "./console-shell";
import type { BlockNavigationItem } from "./navigation-data";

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

/** Each region responds to its own available width, including in an embedded preview. */
export function observeWidth(update: (width: number) => void) {
  return (element: HTMLElement) => {
    const view = element.ownerDocument.defaultView;
    if (!view?.ResizeObserver) return;
    let frame = 0;
    let width = 0;
    const observer = new view.ResizeObserver(([entry]) => {
      if (!entry || !entry.contentRect.width || width === entry.contentRect.width) return;
      width = entry.contentRect.width;
      // Wrapping this same region can change its height during resize delivery.
      view.cancelAnimationFrame(frame);
      frame = view.requestAnimationFrame(() => update(width));
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      view.cancelAnimationFrame(frame);
    };
  };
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
    onCreate,
    createLabel,
    onCommand,
    commandLabel,
    commandShortcut,
    actions,
  }: GatewayShellOptions = {},
) {
  const compact = signal(false);
  const navigationItems: readonly BlockNavigationItem[] = groups
    ? groups.flatMap((group) => group.items)
    : (tabs ?? (onSelect ? destinations.map(({ href: _href, ...item }) => item) : destinations));
  return (
    <PageFrame variant="workspace" scrollOwner="layout">
      <PageFrameHeader>
        <Stack gap="none" style={{ background: String(uiTokens.surface.canvas) }}>
          <Inline
            ref={observeWidth((width) => {
              compact.value = width < 570;
            })}
            gap="group"
            align="center"
            style={{
              padding: `${uiTokens.space.group} ${uiTokens.space.section}`,
              borderBottom: `${uiTokens.line.width} solid ${uiTokens.line.edge}`,
            }}
          >
            <Inline gap="group" align="center">
              <Icon name="box" size={18} />
              <Text variant="label" style={{ fontWeight: String(uiTokens.type.weight.semibold) }}>
                {workspace}
              </Text>
            </Inline>
            <Inline
              gap="none"
              style={derived(() =>
                compact.value
                  ? { order: 1, flex: "1 0 100%", justifyContent: "space-between" }
                  : { flex: "1 1 auto" },
              )}
              render={(bindings) => <nav {...bindings} aria-label={navigationLabel} />}
            >
              {navigationItems.map((item) => (
                <Button
                  variant={derived(() => (unwrap(activeId) === item.id ? "soft" : "quiet"))}
                  size="small"
                  style={{ whiteSpace: "nowrap" }}
                  disabled={item.disabled}
                  aria-current={derived(() => (unwrap(activeId) === item.id ? "page" : undefined))}
                  onClick={item.href === undefined ? () => onSelect?.(item) : undefined}
                  render={
                    item.href !== undefined
                      ? (bindings) => <a {...bindings} href={item.href} />
                      : undefined
                  }
                >
                  {item.label}
                </Button>
              ))}
            </Inline>
            <span style={{ marginInlineStart: "auto" }}>{footer}</span>
            {onCommand ? (
              <CommandTrigger shortcut={commandShortcut ?? "mod+k"} onClick={onCommand}>
                {commandLabel ?? "Search or command"}
              </CommandTrigger>
            ) : null}
            {onCreate ? (
              <Button size="small" onClick={onCreate}>
                {createLabel ?? "New"}
              </Button>
            ) : null}
          </Inline>
          <Inline
            gap="section"
            align="center"
            justify="between"
            style={{ padding: `${uiTokens.space.section} ${uiTokens.space.panel}` }}
          >
            <Text
              variant="label"
              style={{
                fontSize: String(uiTokens.type.heading),
                fontWeight: String(uiTokens.type.weight.semibold),
              }}
              render={(bindings) => <h1 {...bindings} />}
            >
              {title}
            </Text>
            {actions}
          </Inline>
        </Stack>
      </PageFrameHeader>
      <div style={{ padding: `0 ${uiTokens.space.panel} ${uiTokens.space.panel}` }}>{children}</div>
    </PageFrame>
  );
}
