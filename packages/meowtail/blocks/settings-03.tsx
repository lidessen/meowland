import { h } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
import { Button, Empty, Inline, Stack, Status, Text } from "meowtail";
import { uiTokens } from "meowtail/theme";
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
      <Stack gap="section">
        <Text variant="label">Local listeners</Text>
        {snapshot?.listeners.length ? (
          <Stack gap="none">
            {snapshot.listeners.map((listener) => (
              <Inline
                gap="section"
                align="center"
                justify="between"
                style={{
                  padding: `${uiTokens.space.section} 0`,
                  borderBottom: `${uiTokens.line.width} solid ${uiTokens.line.divider}`,
                }}
              >
                <Stack gap="group" style={{ minWidth: 0 }}>
                  <Text variant="caption">{listener.name}</Text>
                  <Text
                    variant="label"
                    style={{ fontFamily: String(uiTokens.type.mono), overflowWrap: "anywhere" }}
                  >
                    {listener.address}
                  </Text>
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
      </Stack>
      <Inline gap="section" align="center" justify="between">
        <Text variant="label">MITM certificate authority</Text>
        {certificate ? (
          <Status status={certificate.trusted ? "success" : "warning"}>
            {certificate.trusted ? "CA trusted on this machine" : "CA trust required"}
          </Status>
        ) : (
          <Text variant="caption">Certificate status unavailable</Text>
        )}
      </Inline>
      <Inline gap="group" align="center">
        <Button
          variant="outline"
          size="small"
          onClick={() => {
            onRefresh?.();
            refreshRequested.value = true;
          }}
        >
          Refresh status
        </Button>
        <Button
          variant="quiet"
          size="small"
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
