import { h } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Inline,
  PageFrame,
  Stack,
  Table,
  Text,
} from "meowtail";
import { gatewayShell, rules } from "./proxy-gateway-data";
export function ProxyRulesPage() {
  const enabled = signal(rules.map(() => true));
  const stage = signal("Draft");
  return gatewayShell(
    "rules",
    "Proxy rules workbench",
    <PageFrame variant="page">
      <Stack gap="panel">
        <Text>Stage all rule changes together before applying them.</Text>
        <Card>
          <CardHeader>
            <CardTitle>Declarative YAML rules</CardTitle>
          </CardHeader>
          <CardContent>
            <Table
              aria-label="Proxy rules"
              columns={[
                { id: "rule", header: "Rule" },
                { id: "scope", header: "Match scope" },
                { id: "yaml", header: "YAML" },
                { id: "enabled", header: "Enabled" },
              ]}
              rows={rules.map((rule, index) => ({
                id: rule.id,
                cells: [
                  rule.id,
                  <Badge>{rule.scope}</Badge>,
                  rule.yaml,
                  <input
                    type="checkbox"
                    aria-label={`Enable ${rule.id}`}
                    checked={derived(() => enabled.value[index])}
                    onChange={() => {
                      enabled.value = enabled.value.map((value, i) =>
                        i === index ? !value : value,
                      );
                      stage.value = "Draft";
                    }}
                  />,
                ],
              }))}
            />
          </CardContent>
        </Card>
        <Inline gap="group">
          <Text>{stage}</Text>
          <Button
            variant="outline"
            onClick={() => {
              stage.value = "Validated";
            }}
          >
            Validate
          </Button>
          <Button
            disabled={derived(() => stage.value !== "Validated")}
            onClick={() => {
              stage.value = "Committed locally";
            }}
          >
            Commit
          </Button>
        </Inline>
      </Stack>
    </PageFrame>,
  );
}
