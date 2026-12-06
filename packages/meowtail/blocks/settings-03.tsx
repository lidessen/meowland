import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Inline,
  PageFrame,
  Stack,
  Status,
  Text,
} from "meowtail";
import { gatewayShell } from "./proxy-gateway-data";
export function DaemonStatusPage() {
  const message = signal("No action requested");
  return gatewayShell(
    "daemon",
    "Daemon and MITM status",
    <PageFrame variant="page">
      <Stack gap="panel">
        <Card>
          <CardHeader>
            <CardTitle>Local listeners</CardTitle>
          </CardHeader>
          <CardContent>
            <Stack>
              <Status status="success">Proxy listening on 127.0.0.1:23880</Status>
              <Status status="success">Gateway listening on 127.0.0.1:23881</Status>
              <Text>Unix socket: /tmp/crabbro.sock</Text>
            </Stack>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>MITM certificate authority</CardTitle>
          </CardHeader>
          <CardContent>
            <Status status="success">CA trusted on this machine</Status>
          </CardContent>
        </Card>
        <Inline gap="group">
          <Button
            variant="outline"
            onClick={() => {
              message.value = "Refresh requested";
            }}
          >
            Refresh status
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              message.value = "Restart requested";
            }}
          >
            Restart daemon
          </Button>
        </Inline>
        <Text>{message}</Text>
      </Stack>
    </PageFrame>,
  );
}
