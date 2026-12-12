import { h } from "meowjsx";
import { defineStory } from "meowbook";
import { BlockFrame } from "./block-frame";
import { RequestsInspectorPage } from "../blocks/list-detail-05";
import { GatewayDashboardPage } from "../blocks/dashboard-05";
import { ProxyRulesPage } from "../blocks/table-03";
import { DaemonStatusPage } from "../blocks/settings-03";

export const RequestsInspectorStory = defineStory({
  id: "block-list-detail-05",
  title: "Request Inspector · Captured exchanges",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Captured exchanges",
  description: "Inspect captured proxy requests.",
  covers: ["PageFrame", "Progress", "Item", "CodeBlock", "Empty"],
  render: () => (
    <BlockFrame>
      <RequestsInspectorPage
        relatedRule={(exchange) =>
          exchange.status === 429 ? { label: "View rules", href: "#rules" } : undefined
        }
      />
    </BlockFrame>
  ),
});
export const GatewayDashboardStory = defineStory({
  id: "block-dashboard-05",
  title: "LLM Gateway Overview · Provider routes",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Gateway overview",
  description: "Provider quotas and routes.",
  covers: ["PageFrame", "Progress", "Stat", "Empty"],
  render: () => (
    <BlockFrame>
      <GatewayDashboardPage />
    </BlockFrame>
  ),
});
export const ProxyRulesStory = defineStory({
  id: "block-table-03",
  title: "Proxy Rules Workbench · Rule staging",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Rule staging",
  description: "Stage declarative proxy rules.",
  covers: ["PageFrame", "Item", "Checkbox", "CodeBlock", "Empty"],
  render: () => (
    <BlockFrame>
      <ProxyRulesPage initialRuleId="rate-limit-guard" />
    </BlockFrame>
  ),
});
export const DaemonStatusStory = defineStory({
  id: "block-settings-03",
  title: "Daemon And MITM Status · Local status",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Local status",
  description: "Inspect local listeners and trust.",
  covers: ["PageFrame", "Status", "Empty"],
  render: () => (
    <BlockFrame>
      <DaemonStatusPage />
    </BlockFrame>
  ),
});
