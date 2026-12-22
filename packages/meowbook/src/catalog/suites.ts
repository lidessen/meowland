/** A named set of block scenarios that share a host workflow. */
export interface BlockSuiteDefinition {
  id: string;
  title: string;
  description: string;
  sourceNote: string;
  theme?: string;
  defaultView: string;
  views: readonly string[];
  searchTerms: readonly string[];
  links?: Readonly<Record<string, string>>;
}

export const BLOCK_SUITES = [
  {
    id: "agent-console",
    title: "Agent Console",
    description: "A suite for multi-agent workspaces such as Workcells.",
    sourceNote: "Built for Workcells",
    theme: "iris",
    defaultView: "list-detail-02",
    views: [
      "list-detail-02",
      "chat-01",
      "chat-04",
      "dashboard-03",
      "dashboard-04",
      "table-02",
      "chat-03",
      "list-detail-03",
      "dashboard-02",
      "sidebar-04",
    ],
    searchTerms: ["workcells", "agent console", "agent", "console", "workbench"],
  },
  {
    id: "proxy-gateway",
    title: "Proxy & Gateway",
    description: "A suite for local HTTP/MITM proxies and LLM gateways such as Crabbro.",
    sourceNote: "Built for Crabbro",
    theme: "iris",
    defaultView: "list-detail-05",
    links: {
      "#requests": "list-detail-05",
      "#gateway": "dashboard-05",
      "#rules": "table-03",
      "#daemon": "settings-03",
    },
    views: ["list-detail-05", "dashboard-05", "table-03", "settings-03"],
    searchTerms: ["crabbro", "proxy", "gateway", "mitm", "traffic", "rules", "quota"],
  },
  {
    id: "release-workspace",
    title: "Release Workspace",
    description: "Draft, check and review Atlas 2.4 release notes with an assistant.",
    sourceNote: "Atlas 2.4",
    defaultView: "chat-05",
    views: ["chat-05", "chat-06", "chat-07", "docs-02", "table-04", "docs-03"],
    searchTerms: ["agent", "assistant", "document", "database", "approval", "selection", "tool"],
  },
] as const satisfies readonly BlockSuiteDefinition[];
