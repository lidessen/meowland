import { h } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Empty,
  Inline,
  Stack,
  Status,
  Text,
} from "meowtail";
import {
  daemon,
  gatewayShell,
  type DaemonStatus,
  type GatewayShellOptions,
} from "./proxy-gateway-data";

interface DaemonStatusProps {
  /** Daemon snapshot supplied for this mount. Pass null while status is unavailable. */
  snapshot?: DaemonStatus | null;
  shell?: GatewayShellOptions;
  onRefresh?: () => void;
  onRestart?: () => void;
}

export function DaemonStatusPage({
  snapshot = daemon,
  shell,
  onRefresh,
  onRestart,
}: DaemonStatusProps = {}) {
  const refreshRequested = signal(false);
  const restartRequested = signal(false);
  const certificate = snapshot?.certificate;
  return gatewayShell(
    "daemon",
    "Daemon and MITM status",
    <Stack gap="panel">
      <Card>
        <CardHeader>
          <CardTitle>Local listeners</CardTitle>
        </CardHeader>
        <CardContent>
          {snapshot?.listeners.length ? (
            <Stack>
              {snapshot.listeners.map((listener) => (
                <Inline gap="group" align="center" justify="between">
                  <Stack gap="group">
                    <Text variant="label">{listener.name}</Text>
                    <Text variant="caption">{listener.address}</Text>
                  </Stack>
                  <Status status={listener.listening ? "success" : "idle"}>
                    {listener.listening ? "Listening" : "Stopped"}
                  </Status>
                </Inline>
              ))}
            </Stack>
          ) : (
            <Empty title={snapshot ? "No local listeners" : "Listener status unavailable"} />
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>MITM certificate authority</CardTitle>
        </CardHeader>
        <CardContent>
          {certificate ? (
            <Status status={certificate.trusted ? "success" : "warning"}>
              {certificate.trusted ? "CA trusted on this machine" : "CA trust required"}
            </Status>
          ) : (
            <Empty title="Certificate status unavailable" />
          )}
        </CardContent>
      </Card>
      <Inline gap="group" align="center">
        <Button
          variant="outline"
          onClick={() => {
            onRefresh?.();
            refreshRequested.value = true;
          }}
        >
          Refresh status
        </Button>
        <Button
          tone="danger"
          onClick={() => {
            onRestart?.();
            restartRequested.value = true;
          }}
        >
          Restart daemon
        </Button>
      </Inline>
      <div aria-live="polite">
        <Inline gap="group">
          <span hidden={derived(() => !refreshRequested.value)}>
            <Status status="queued">Refresh requested</Status>
          </span>
          <span hidden={derived(() => !restartRequested.value)}>
            <Status status="queued">Restart requested</Status>
          </span>
        </Inline>
      </div>
    </Stack>,
    { daemonRunning: derived(() => snapshot?.running), ...shell },
  );
}
