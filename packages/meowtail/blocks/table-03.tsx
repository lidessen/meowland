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
              { id: "rule", header: "Rule", width: 160 },
              { id: "scope", header: "Match scope", width: 150 },
              { id: "yaml", header: "YAML", width: 240 },
              { id: "enabled", header: "Enabled", width: 90, align: "end" },
            ]}
            rows={rules.map((rule, index) => ({
              id: rule.id,
              cells: [
                rule.id,
                <Badge>{rule.scope}</Badge>,
                <span
                  style={{
                    fontFamily: "var(--meowtail-font-mono, monospace)",
                    whiteSpace: "pre-wrap",
                    wordBreak: "break-word",
                  }}
                >
                  {rule.yaml}
                </span>,
                <input
                  type="checkbox"
                  aria-label={`Enable ${rule.id}`}
                  checked={derived(() => enabled.value[index])}
                  onChange={() => {
                    enabled.value = enabled.value.map((value, i) => (i === index ? !value : value));
                    stage.value = "Draft";
                  }}
                />,
              ],
            }))}
          />
        </CardContent>
      </Card>
      <Inline gap="group" align="center">
        <Badge
          tone={derived(() =>
            stage.value === "Validated"
              ? "accent"
              : stage.value === "Committed locally"
                ? "success"
                : "neutral",
          )}
        >
          {stage}
        </Badge>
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
    </Stack>,
  );
}
