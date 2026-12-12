import { h } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
import {
  Button,
  Checkbox,
  CheckboxInput,
  CodeBlock,
  Empty,
  Grid,
  Inline,
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemLine,
  ItemTitle,
  Stack,
  Status,
  Text,
} from "meowtail";
import { uiTokens } from "meowtail/theme";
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
  /** Open this rule first when arriving from the inspector. */
  initialRuleId?: string;
  shell?: GatewayShellOptions;
}

export function ProxyRulesPage({
  initialRules = rules,
  initialRuleId,
  shell,
}: ProxyRulesProps = {}) {
  const enabled = initialRules.map((rule) => signal(rule.enabled));
  const active = signal(
    initialRules.find((rule) => rule.id === initialRuleId)?.id ?? initialRules[0]?.id,
  );
  const stage = signal<keyof typeof stages>("draft");
  const selected = derived(() => initialRules.find((rule) => rule.id === active.value));
  const enabledCount = derived(() => enabled.filter((entry) => entry.value).length);
  return gatewayShell(
    "rules",
    "Proxy rules workbench",
    initialRules.length ? (
      <Stack gap="section">
        <Text variant="caption">
          {derived(() => `${enabledCount.value} enabled · ${initialRules.length} rules`)}
        </Text>
        <Grid minColumnWidth="normal" gap="section" align="start">
          <ItemGroup role="group" aria-label="Proxy rules">
            {initialRules.map((rule, index) => (
              <Inline
                gap="group"
                align="center"
                style={{
                  paddingInlineEnd: String(uiTokens.space.group),
                  borderBottom: `${uiTokens.line.width} solid ${uiTokens.line.divider}`,
                }}
              >
                <Item
                  role="button"
                  density="compact"
                  selected={derived(() => active.value === rule.id)}
                  style={{ flex: "1 1 0", minWidth: "0" }}
                  render={(bindings) => (
                    <button
                      {...bindings}
                      type="button"
                      aria-pressed={derived(() => String(active.value === rule.id))}
                      onClick={() => {
                        active.value = rule.id;
                      }}
                    />
                  )}
                >
                  <ItemLine render={(bindings) => <span {...bindings} />}>
                    <ItemContent>
                      <ItemTitle>{rule.id}</ItemTitle>
                      <ItemDescription>{rule.scope}</ItemDescription>
                    </ItemContent>
                  </ItemLine>
                </Item>
                <Checkbox
                  aria-label={`Enable ${rule.id}`}
                  checked={enabled[index]}
                  onCheckedChange={(value) => {
                    enabled[index]!.value = value === true;
                    stage.value = "draft";
                  }}
                >
                  <CheckboxInput />
                </Checkbox>
              </Inline>
            ))}
          </ItemGroup>
          <Stack gap="section" style={{ minWidth: "0" }}>
            <Stack gap="group">
              <Text
                variant="label"
                style={{
                  fontSize: String(uiTokens.type.title),
                  fontWeight: String(uiTokens.type.weight.semibold),
                }}
              >
                {derived(() => selected.value?.id ?? "")}
              </Text>
              <Text variant="caption">{derived(() => selected.value?.scope ?? "")}</Text>
            </Stack>
            <CodeBlock
              aria-label="Selected rule YAML"
              code={derived(() => selected.value?.yaml ?? "")}
              language="yaml"
              density="compact"
              defaultWrap
            />
            <Inline gap="group" align="center" style={{ flexWrap: "wrap" }}>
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
              <Status aria-live="polite" status={derived(() => stages[stage.value].status)}>
                {derived(() => stages[stage.value].label)}
              </Status>
            </Inline>
          </Stack>
        </Grid>
      </Stack>
    ) : (
      <Empty title="No proxy rules" copy="Rules will appear when a configuration is loaded." />
    ),
    shell,
  );
}
