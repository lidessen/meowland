import { h, keyed } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CodeBlock,
  Empty,
  Grid,
  Inline,
  Item,
  ItemContent,
  ItemGroup,
  ItemLine,
  ItemMeta,
  ItemStatus,
  ItemTitle,
  SearchInput,
  Stack,
  Status,
  Text,
  Tabs,
  TabsList,
  TabsTab,
  TabsPanel,
} from "meowtail";
import {
  exchanges,
  gatewayShell,
  type CapturedExchange,
  type GatewayShellOptions,
} from "./proxy-gateway-data";

interface RequestsInspectorProps {
  /** Captures supplied for this mount. */
  captures?: readonly CapturedExchange[];
  shell?: GatewayShellOptions;
  onReplay?: (exchange: CapturedExchange) => void;
}

export function RequestsInspectorPage({
  captures = exchanges,
  shell,
  onReplay,
}: RequestsInspectorProps = {}) {
  const query = signal("");
  const active = signal<string | undefined>(captures[0]?.id);
  const replay = signal("");
  const visible = derived(() => {
    const search = query.value.trim().toLowerCase();
    return captures.filter((item) =>
      `${item.method} ${item.url} ${item.status}`.toLowerCase().includes(search),
    );
  });
  const selected = derived(
    () => visible.value.find((item) => item.id === active.value) ?? visible.value[0],
  );
  const hasSelection = derived(() => selected.value !== undefined);

  return gatewayShell(
    "requests",
    "Request inspector",
    <Grid minColumnWidth="normal" gap="section" style={{ alignItems: "start" }}>
      <Stack style={{ minWidth: "0" }}>
        <SearchInput
          aria-label="Search requests"
          placeholder="Search requests"
          value={query}
          onValueChange={(value) => {
            query.value = value;
            replay.value = "";
          }}
        />
        <div hidden={hasSelection}>
          <Empty
            title={captures.length ? "No matching requests" : "No captured requests"}
            copy={
              captures.length
                ? "Try a different method, URL, or status."
                : "Captured traffic will appear here."
            }
          />
        </div>
        <div hidden={derived(() => !hasSelection.value)}>
          <ItemGroup role="group" aria-label="Captured requests">
            {keyed(
              visible,
              (item) => item.id,
              (item) => {
                const isSelected = derived(() => selected.value?.id === item.value.id);
                return (
                  <Item
                    role="button"
                    selected={isSelected}
                    render={(bindings) => (
                      <button
                        {...bindings}
                        type="button"
                        aria-pressed={derived(() => String(isSelected.value))}
                        onClick={() => {
                          active.value = item.value.id;
                          replay.value = "";
                        }}
                      />
                    )}
                  >
                    <ItemLine render={(bindings) => <span {...bindings} />}>
                      <ItemContent style={{ overflowWrap: "anywhere" }}>
                        <ItemMeta>
                          {derived(() => `${item.value.method} · ${item.value.durationMs} ms`)}
                        </ItemMeta>
                        <ItemTitle>{derived(() => item.value.url)}</ItemTitle>
                      </ItemContent>
                      <ItemStatus>
                        <Status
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
                      </ItemStatus>
                    </ItemLine>
                  </Item>
                );
              },
            )}
          </ItemGroup>
        </div>
      </Stack>
      <Card style={{ minWidth: "0", overflowWrap: "anywhere" }}>
        <CardHeader>
          <CardTitle>Captured exchange</CardTitle>
        </CardHeader>
        <CardContent>
          <div hidden={hasSelection}>
            <Empty title="No exchange to inspect" />
          </div>
          <div hidden={derived(() => !hasSelection.value)}>
            <Stack>
              <Text>{derived(() => selected.value?.url)}</Text>
              <Tabs id="exchange-tabs">
                <TabsList aria-label="Exchange details">
                  <TabsTab value="overview">Overview</TabsTab>
                  <TabsTab value="headers">Headers</TabsTab>
                  <TabsTab value="body">Body</TabsTab>
                </TabsList>
                <TabsPanel value="overview">
                  <Stack gap="group">
                    <Text>
                      {derived(() => {
                        const exchange = selected.value;
                        if (!exchange) return "";
                        return [
                          exchange.method,
                          exchange.status,
                          `${exchange.durationMs} ms`,
                          exchange.verdict,
                        ]
                          .filter((part) => part !== undefined)
                          .join(" · ");
                      })}
                    </Text>
                    <Text variant="caption">{derived(() => selected.value?.startedAt)}</Text>
                  </Stack>
                </TabsPanel>
                <TabsPanel value="headers">
                  <CodeBlock
                    aria-label="Headers"
                    density="compact"
                    defaultWrap
                    code={derived(() => selected.value?.headers ?? "")}
                  />
                </TabsPanel>
                <TabsPanel value="body">
                  <Stack>
                    <Text variant="label">Request</Text>
                    <CodeBlock
                      aria-label="Request body"
                      density="compact"
                      defaultWrap
                      code={derived(() => selected.value?.request ?? "")}
                    />
                    <Text variant="label">Response</Text>
                    <CodeBlock
                      aria-label="Response body"
                      density="compact"
                      defaultWrap
                      code={derived(() => selected.value?.response ?? "")}
                    />
                  </Stack>
                </TabsPanel>
              </Tabs>
              <Inline gap="group" align="center">
                <Button
                  size="small"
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
        </CardContent>
      </Card>
    </Grid>,
    shell,
  );
}
