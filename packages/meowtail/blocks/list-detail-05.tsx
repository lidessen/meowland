import { h, keyed } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Grid,
  Inline,
  SearchInput,
  Stack,
  Text,
  Tabs,
  TabsList,
  TabsTab,
  TabsPanel,
} from "meowtail";
import { exchanges, gatewayShell } from "./proxy-gateway-data";

export function RequestsInspectorPage() {
  const query = signal("");
  const active = signal(exchanges[0]!.id);
  const replay = signal("");
  const selected = derived(
    () => exchanges.find((item) => item.id === active.value) ?? exchanges[0]!,
  );
  const visible = derived(() =>
    exchanges.filter((item) =>
      `${item.method} ${item.url} ${item.status}`.toLowerCase().includes(query.value.toLowerCase()),
    ),
  );
  return gatewayShell(
    "requests",
    "Request inspector",
    <Grid minColumnWidth="normal" gap="section">
      <Stack style={{ minWidth: "0" }}>
        <SearchInput
          aria-label="Search requests"
          placeholder="Search requests"
          value={query}
          onValueChange={(value) => {
            query.value = value;
          }}
        />
        {keyed(
          visible,
          (item) => item.id,
          (item) => (
            <Card>
              <CardContent>
                <Stack gap="group">
                  <Inline gap="group">
                    <Badge>{item.value.method}</Badge>
                    <Badge tone={item.value.status >= 400 ? "danger" : "success"}>
                      {item.value.status}
                    </Badge>
                  </Inline>
                  <Button
                    variant="quiet"
                    style={{
                      justifyContent: "flex-start",
                      width: "100%",
                      paddingInline: "0",
                      height: "auto",
                      minHeight: "unset",
                      textAlign: "left",
                      whiteSpace: "normal",
                      overflowWrap: "anywhere",
                    }}
                    onClick={() => {
                      active.value = item.value.id;
                      replay.value = "";
                    }}
                  >
                    {item.value.url}
                  </Button>
                  <Text variant="caption">{item.value.duration}</Text>
                </Stack>
              </CardContent>
            </Card>
          ),
        )}
      </Stack>
      <Card style={{ minWidth: "0", overflowWrap: "anywhere" }}>
        <CardHeader>
          <CardTitle>Captured exchange</CardTitle>
        </CardHeader>
        <CardContent>
          <Stack>
            <Text>{derived(() => selected.value.url)}</Text>
            <Tabs id="exchange-tabs">
              <TabsList aria-label="Exchange details">
                <TabsTab value="overview">Overview</TabsTab>
                <TabsTab value="headers">Headers</TabsTab>
                <TabsTab value="body">Body</TabsTab>
              </TabsList>
              <TabsPanel value="overview">
                <Text>
                  {derived(
                    () =>
                      `${selected.value.method} · ${selected.value.status} · ${selected.value.duration} · ${selected.value.verdict}`,
                  )}
                </Text>
              </TabsPanel>
              <TabsPanel value="headers">
                <Text
                  style={{
                    fontFamily: "var(--meowtail-font-mono, monospace)",
                    whiteSpace: "pre-wrap",
                  }}
                >
                  {derived(() => selected.value.headers)}
                </Text>
              </TabsPanel>
              <TabsPanel value="body">
                <Stack>
                  <Text
                    style={{
                      fontFamily: "var(--meowtail-font-mono, monospace)",
                      whiteSpace: "pre-wrap",
                    }}
                  >
                    {derived(() => `Request: ${selected.value.request}`)}
                  </Text>
                  <Text
                    style={{
                      fontFamily: "var(--meowtail-font-mono, monospace)",
                      whiteSpace: "pre-wrap",
                    }}
                  >
                    {derived(() => `Response: ${selected.value.response}`)}
                  </Text>
                </Stack>
              </TabsPanel>
            </Tabs>
            <Button
              size="small"
              onClick={() => {
                replay.value = `Replay requested: ${selected.value.verdict}`;
              }}
            >
              Replay
            </Button>
            <Text>{replay}</Text>
          </Stack>
        </CardContent>
      </Card>
    </Grid>,
  );
}
