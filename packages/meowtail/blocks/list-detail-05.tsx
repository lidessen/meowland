import { h, keyed } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
import {
  Button,
  Empty,
  Grid,
  Inline,
  Item,
  ItemGroup,
  ItemLine,
  Progress,
  SearchInput,
  Stack,
  Status,
  Tabs,
  TabsList,
  TabsIndicator,
  TabsTab,
  TabsPanel,
  Text,
} from "meowtail";
import { CodeBlock } from "meowtail/content";
import { uiTokens } from "meowtail/theme";
import {
  exchanges,
  gatewayShell,
  observeWidth,
  type CapturedExchange,
  type GatewayShellOptions,
} from "./proxy-gateway-data";

interface RequestsInspectorProps {
  /** Captures supplied for this mount. */
  captures?: readonly CapturedExchange[];
  shell?: GatewayShellOptions;
  onReplay?: (exchange: CapturedExchange) => void;
  /** A host-provided rule associated with an exchange, when one is known. */
  relatedRule?: (exchange: CapturedExchange) => { label: string; href: string } | undefined;
}

function address(url: string): { host: string; path: string } {
  try {
    const parsed = new URL(url);
    return { host: parsed.host, path: `${parsed.pathname}${parsed.search}` };
  } catch {
    return { host: "", path: url };
  }
}

function clock(startedAt: string): string {
  const date = new Date(startedAt);
  return Number.isNaN(date.valueOf())
    ? startedAt
    : date.toLocaleTimeString("en-GB", { hour12: false });
}

export function RequestsInspectorPage({
  captures = exchanges,
  shell,
  onReplay,
  relatedRule,
}: RequestsInspectorProps = {}) {
  const query = signal("");
  const failuresOnly = signal(false);
  const compact = signal(false);
  const active = signal<string | undefined>(
    (captures.find((capture) => capture.status >= 400) ?? captures[0])?.id,
  );
  const replay = signal("");
  const visible = derived(() => {
    const search = query.value.trim().toLowerCase();
    return captures.filter(
      (item) =>
        (!failuresOnly.value || item.status >= 400) &&
        `${item.method} ${item.url} ${item.status}`.toLowerCase().includes(search),
    );
  });
  const selected = derived(
    () => visible.value.find((item) => item.id === active.value) ?? visible.value[0],
  );
  const hasSelection = derived(() => selected.value !== undefined);
  const rule = derived(() => (selected.value ? relatedRule?.(selected.value) : undefined));
  const maxDuration = captures.reduce((max, item) => Math.max(max, item.durationMs), 1);
  const columns = derived(() =>
    compact.value
      ? "minmax(0, 1fr) auto auto"
      : "minmax(72px, .55fr) minmax(55px, .45fr) minmax(110px, 1fr) minmax(110px, 1fr) minmax(100px, .8fr) 54px",
  );
  const headingStyle = derived(() => ({
    display: compact.value ? "none" : "grid",
    gridTemplateColumns: columns.value,
    gap: String(uiTokens.space.group),
    padding: `${uiTokens.space.group} ${uiTokens.space.insetInline}`,
    color: String(uiTokens.ink.secondary),
    fontSize: String(uiTokens.type.caption),
    background: String(uiTokens.surface.fill),
  }));

  return gatewayShell(
    "requests",
    "Request inspector",
    <Stack
      gap="section"
      ref={observeWidth((width) => {
        compact.value = width < 620;
      })}
    >
      <Inline gap="group" align="center" justify="between">
        <SearchInput
          aria-label="Search requests"
          placeholder="Search requests"
          value={query}
          onValueChange={(value) => {
            query.value = value;
            replay.value = "";
          }}
          style={{ flex: "1 1 150px", maxWidth: "24rem" }}
        />
        <Text
          variant="caption"
          hidden={compact}
          style={{ marginInlineStart: "auto" }}
        >{`${captures.length} requests`}</Text>
        <Button
          variant={derived(() => (failuresOnly.value ? "soft" : "outline"))}
          size="small"
          aria-pressed={derived(() => String(failuresOnly.value))}
          onClick={() => {
            failuresOnly.value = !failuresOnly.value;
            replay.value = "";
          }}
        >
          {`${captures.filter((item) => item.status >= 400).length} failed`}
        </Button>
      </Inline>
      <div hidden={hasSelection}>
        <Empty
          title={captures.length ? "No matching requests" : "No captured requests"}
          copy={
            captures.length
              ? "Change the search or failure filter."
              : "Captured traffic will appear here."
          }
        />
      </div>
      <div hidden={derived(() => !hasSelection.value)}>
        <div aria-hidden="true" style={headingStyle}>
          <span>Time</span>
          <span>Method</span>
          <span>Host</span>
          <span>Path</span>
          <span>Latency</span>
          <span style={{ textAlign: "end" }}>Status</span>
        </div>
        <ItemGroup variant="inset" role="group" aria-label="Captured requests">
          {keyed(
            visible,
            (item) => item.id,
            (item) => {
              const isSelected = derived(() => selected.value?.id === item.value.id);
              const host = derived(() => address(item.value.url).host);
              const path = derived(() => address(item.value.url).path);
              return (
                <Item
                  role="button"
                  density="compact"
                  selected={isSelected}
                  render={(bindings) => (
                    <button
                      {...bindings}
                      type="button"
                      aria-pressed={derived(() => String(isSelected.value))}
                      aria-label={derived(
                        () =>
                          `${item.value.method} ${item.value.url}, ${item.value.status}, ${item.value.durationMs} ms`,
                      )}
                      onClick={() => {
                        active.value = item.value.id;
                        replay.value = "";
                      }}
                    />
                  )}
                >
                  <ItemLine
                    render={(bindings) => <span {...bindings} />}
                    style={derived(() => ({
                      display: "grid",
                      gridTemplateColumns: columns.value,
                      gap: String(uiTokens.space.group),
                      alignItems: "center",
                      fontFamily: String(uiTokens.type.mono),
                      fontSize: String(uiTokens.type.code),
                      textAlign: "start",
                      padding: `${uiTokens.space.group} ${uiTokens.space.insetInline}`,
                    }))}
                  >
                    <span hidden={compact}>{derived(() => clock(item.value.startedAt))}</span>
                    <span hidden={compact}>{derived(() => item.value.method)}</span>
                    <span
                      style={derived(() => ({
                        overflowWrap: "anywhere",
                        ...(compact.value
                          ? {
                              gridColumn: "1 / -1",
                              gridRow: "2",
                              color: String(uiTokens.ink.secondary),
                            }
                          : {}),
                      }))}
                    >
                      {host}
                    </span>
                    <span
                      style={{
                        overflowWrap: "anywhere",
                        fontWeight: String(uiTokens.type.weight.semibold),
                      }}
                    >
                      {derived(() =>
                        compact.value ? `${item.value.method} ${path.value}` : path.value,
                      )}
                    </span>
                    <span
                      style={{
                        display: "flex",
                        gap: String(uiTokens.space.group),
                        alignItems: "center",
                        justifyContent: "end",
                      }}
                    >
                      <span hidden={compact} style={{ flex: "1 1 30px" }}>
                        <Progress
                          aria-label={derived(() => `Relative latency for ${item.value.url}`)}
                          value={derived(() => item.value.durationMs)}
                          max={maxDuration}
                          tone={derived(() => (item.value.status >= 400 ? "warning" : "accent"))}
                        />
                      </span>
                      <span>{derived(() => `${item.value.durationMs} ms`)}</span>
                    </span>
                    <Status
                      style={{ justifySelf: "end" }}
                      status={derived(() =>
                        item.value.status >= 500
                          ? "error"
                          : item.value.status >= 400
                            ? "warning"
                            : "success",
                      )}
                    >
                      {derived(() => String(item.value.status))}
                    </Status>
                  </ItemLine>
                </Item>
              );
            },
          )}
        </ItemGroup>
      </div>
      <div
        hidden={derived(() => !hasSelection.value)}
        style={{
          borderTop: `${uiTokens.line.width} solid ${uiTokens.line.divider}`,
          paddingTop: String(uiTokens.space.section),
        }}
      >
        <Stack gap="section">
          <Inline gap="group" align="center" justify="between" style={{ flexWrap: "wrap" }}>
            <Stack gap="group" style={{ minWidth: 0, overflowWrap: "anywhere" }}>
              <Text
                variant="label"
                style={{
                  fontFamily: String(uiTokens.type.mono),
                  fontWeight: String(uiTokens.type.weight.semibold),
                  fontSize: String(uiTokens.type.title),
                }}
              >
                {derived(() =>
                  selected.value
                    ? `${selected.value.method} ${address(selected.value.url).path}`
                    : "",
                )}
              </Text>
              <Text variant="caption">
                {derived(() =>
                  selected.value
                    ? `${address(selected.value.url).host} · ${selected.value.durationMs} ms`
                    : "",
                )}
              </Text>
            </Stack>
            <Status
              status={derived(() =>
                (selected.value?.status ?? 0) >= 500
                  ? "error"
                  : (selected.value?.status ?? 0) >= 400
                    ? "warning"
                    : "success",
              )}
            >
              {derived(() =>
                selected.value
                  ? `${selected.value.status}${selected.value.verdict ? ` · ${selected.value.verdict}` : ""}`
                  : "",
              )}
            </Status>
          </Inline>
          <Tabs id="exchange-tabs" defaultValue="headers">
            <TabsList aria-label="Exchange details">
              <TabsIndicator />
              <TabsTab value="headers">Headers</TabsTab>
              <TabsTab value="body">Body</TabsTab>
            </TabsList>
            <TabsPanel value="headers">
              <Grid minColumnWidth="normal" gap="section">
                <Stack gap="group">
                  <Text variant="label">Request</Text>
                  <Text
                    variant="caption"
                    style={{ fontFamily: String(uiTokens.type.mono), overflowWrap: "anywhere" }}
                  >
                    {derived(() =>
                      selected.value ? `Host: ${address(selected.value.url).host}` : "",
                    )}
                  </Text>
                  <Text variant="caption">{derived(() => selected.value?.startedAt)}</Text>
                </Stack>
                <Stack gap="group">
                  <Text variant="label">Captured headers</Text>
                  <pre
                    style={{
                      margin: 0,
                      fontFamily: String(uiTokens.type.mono),
                      fontSize: String(uiTokens.type.code),
                      whiteSpace: "pre-wrap",
                      overflowWrap: "anywhere",
                    }}
                  >
                    {derived(() => selected.value?.headers || "No headers captured")}
                  </pre>
                </Stack>
              </Grid>
            </TabsPanel>
            <TabsPanel value="body">
              <Grid minColumnWidth="normal" gap="section">
                <Stack gap="group">
                  <Text variant="label">Request</Text>
                  <CodeBlock
                    aria-label="Request body"
                    density="compact"
                    defaultWrap
                    code={derived(() => selected.value?.request ?? "")}
                  />
                </Stack>
                <Stack gap="group">
                  <Text variant="label">Response</Text>
                  <CodeBlock
                    aria-label="Response body"
                    density="compact"
                    defaultWrap
                    code={derived(() => selected.value?.response ?? "")}
                  />
                </Stack>
              </Grid>
            </TabsPanel>
          </Tabs>
          <Inline gap="group" align="center">
            <span hidden={derived(() => !rule.value)}>
              <Button
                size="small"
                variant="quiet"
                render={(bindings) => <a {...bindings} href={derived(() => rule.value?.href)} />}
              >
                {derived(() => rule.value?.label ?? "")}
              </Button>
            </span>
            <Button
              size="small"
              variant="outline"
              onClick={() => {
                const exchange = selected.value;
                if (!exchange) return;
                onReplay?.(exchange);
                replay.value = "Replay requested";
              }}
            >
              Replay
            </Button>
            <span aria-live="polite">
              <span hidden={derived(() => !replay.value)}>
                <Status status="queued">{replay}</Status>
              </span>
            </span>
          </Inline>
        </Stack>
      </div>
    </Stack>,
    shell,
  );
}
