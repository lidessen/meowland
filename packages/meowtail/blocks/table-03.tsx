import { h } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  CheckboxInput,
  CodeBlock,
  Empty,
  Inline,
  Stack,
  Status,
  Table,
  Text,
} from "meowtail";
import {
  gatewayShell,
  rules,
  type GatewayRule,
  type GatewayShellOptions,
} from "./proxy-gateway-data";

const stages = {
  draft: { label: "Draft", status: "idle" },
  validated: { label: "Validated", status: "success" },
  committed: { label: "Committed locally", status: "success" },
} as const;

interface ProxyRulesProps {
  /** The initial rule set for this mount. */
  initialRules?: readonly GatewayRule[];
  shell?: GatewayShellOptions;
}

export function ProxyRulesPage({ initialRules = rules, shell }: ProxyRulesProps = {}) {
  const enabled = initialRules.map((rule) => signal(rule.enabled));
  const stage = signal<keyof typeof stages>("draft");
  return gatewayShell(
    "rules",
    "Proxy rules workbench",
    <Stack gap="panel">
      <Card>
        <CardHeader>
          <CardTitle>Declarative YAML rules</CardTitle>
        </CardHeader>
        <CardContent>
          {initialRules.length ? (
            <Stack>
              <Text>Stage all rule changes together before applying them.</Text>
              <Table
                aria-label="Proxy rules"
                columns={[
                  { id: "rule", header: "Rule", width: 160 },
                  { id: "scope", header: "Match scope", width: 150 },
                  { id: "yaml", header: "YAML", width: 240 },
                  { id: "enabled", header: "Enabled", width: 90, align: "end" },
                ]}
                rows={initialRules.map((rule, index) => {
                  const checked = enabled[index]!;
                  return {
                    id: rule.id,
                    cells: [
                      rule.id,
                      rule.scope,
                      <CodeBlock
                        aria-label={`YAML for ${rule.id}`}
                        code={rule.yaml}
                        language="yaml"
                        density="compact"
                        defaultWrap
                      />,
                      <Checkbox
                        aria-label={`Enable ${rule.id}`}
                        checked={checked}
                        onCheckedChange={(value) => {
                          checked.value = value === true;
                          stage.value = "draft";
                        }}
                      >
                        <CheckboxInput />
                      </Checkbox>,
                    ],
                  };
                })}
              />
              <Inline gap="group" align="center">
                <Status aria-live="polite" status={derived(() => stages[stage.value].status)}>
                  {derived(() => stages[stage.value].label)}
                </Status>
                <Button
                  variant="outline"
                  onClick={() => {
                    stage.value = "validated";
                  }}
                >
                  Validate
                </Button>
                <Button
                  disabled={derived(() => stage.value !== "validated")}
                  onClick={() => {
                    stage.value = "committed";
                  }}
                >
                  Commit
                </Button>
              </Inline>
            </Stack>
          ) : (
            <Empty
              title="No proxy rules"
              copy="Rules will appear when a configuration is loaded."
            />
          )}
        </CardContent>
      </Card>
    </Stack>,
    shell,
  );
}
