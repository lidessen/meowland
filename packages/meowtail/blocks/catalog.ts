import type { GalleryTheme } from "../stories/preview-themes";

/**
 * The block catalog: every complete screen the documentation site shows under Blocks.
 *
 * A block is host code. It composes public Meowtail components, keeps its own scenario data and
 * is copied into an application as source. The docs build, `llms.txt` and the checks read this
 * list; nothing else describes a block. Names are stable once published: `<category>-<nn>`.
 */

export type BlockCategoryId =
  | "sidebar"
  | "dashboard"
  | "chat"
  | "list-detail"
  | "table"
  | "settings"
  | "login"
  | "status"
  | "docs"
  | "studio";

export interface BlockCategory {
  id: BlockCategoryId;
  title: string;
  description: string;
}

/** The categories in the order the site lists them. */
export const blockCategories: readonly BlockCategory[] = [
  { id: "studio", title: "Studio", description: "Media libraries and reference workspaces." },
  {
    id: "sidebar",
    title: "Sidebar",
    description: "Application frames built around navigation.",
  },
  {
    id: "dashboard",
    title: "Dashboard",
    description: "Overview pages: figures, charts, queues and progress.",
  },
  {
    id: "chat",
    title: "Chat",
    description: "Conversations with an agent, prompt composers and run detail.",
  },
  {
    id: "list-detail",
    title: "List-detail",
    description: "A list of records beside the one record that is open.",
  },
  {
    id: "table",
    title: "Table",
    description: "Tabular pages with filters, selection and row actions.",
  },
  {
    id: "settings",
    title: "Settings",
    description: "Forms for preferences and operational settings.",
  },
  {
    id: "login",
    title: "Login",
    description: "Sign-in pages.",
  },
  {
    id: "status",
    title: "Status",
    description: "Not found, error and empty-workspace pages.",
  },
  {
    id: "docs",
    title: "Docs",
    description: "Documentation layouts.",
  },
];

/** The packages every block imports. */
const PACKAGES = ["meowjsx", "meowtail"] as const;

export interface BlockDefinition {
  /** `<category>-<nn>`. The story id is `block-<name>` and the full-screen page is `/view/<name>/`. */
  name: string;
  title: string;
  description: string;
  category: BlockCategoryId;
  /** The height, in pixels, of the preview frame on a category page. */
  height: number;
  /** Target layout width in Fit mode. Defaults to 1120 px. */
  fitWidth?: number;
  /** An initial preview theme. Omit it to follow the documentation site. */
  theme?: GalleryTheme;
  /** What the host connects: data, actions and navigation. */
  host: string;
  /**
   * The files the block needs, relative to the Meowtail package. The first is the block's own file;
   * the rest are shared with other blocks and listed on every block that imports them.
   */
  files: readonly [string, ...string[]];
  dependencies: readonly string[];
}

/** The Meowbook story that renders a block. */
export function blockStoryId(name: string): string {
  return `block-${name}`;
}

/** The blocks the index shows first, in order. */
export const featuredBlocks: readonly string[] = [
  "dashboard-01",
  "chat-01",
  "settings-01",
  "login-01",
];

export const blocks: readonly BlockDefinition[] = [
  {
    name: "studio-01",
    title: "Media studio",
    description: "Browse media, inspect assets and assemble references.",
    category: "studio",
    height: 900,
    host: "Supply media records, file handling and reference persistence.",
    files: ["blocks/studio-01.tsx"],
    dependencies: PACKAGES,
  },
  {
    name: "chat-05",
    title: "Agent transcript",
    description:
      "Review the sources, edit a release draft and ask a follow-up without losing your place.",
    category: "chat",
    height: 680,
    fitWidth: 960,
    host: "Provide public activity summaries, tool events and delivery of follow-ups.",
    files: ["blocks/chat-05.tsx", "blocks/release-chat.tsx", "blocks/release-draft.tsx"],
    dependencies: PACKAGES,
  },
  {
    name: "chat-06",
    title: "Tool execution",
    description: "Inspect the failed release check, review its output and retry.",
    category: "chat",
    height: 760,
    host: "Provide execution events, output limits and a retry handler.",
    files: ["blocks/chat-06.tsx", "blocks/release-chat.tsx"],
    dependencies: PACKAGES,
  },
  {
    name: "chat-07",
    title: "Approval",
    description: "Review a proposed change and confirm a decision with a note.",
    category: "chat",
    height: 760,
    host: "Supply the target revision, approval policy and confirmed decision.",
    files: ["blocks/chat-07.tsx", "blocks/release-chat.tsx"],
    dependencies: PACKAGES,
  },
  {
    name: "docs-02",
    title: "Document blocks",
    description: "Arrange release notes and select adjacent paragraphs for review.",
    category: "docs",
    height: 760,
    host: "Supply ordered paragraphs, selection and revision history.",
    files: ["blocks/docs-02.tsx"],
    dependencies: PACKAGES,
  },
  {
    name: "table-04",
    title: "Database workspace",
    description: "Inspect a release task, check records and edit a field independently.",
    category: "table",
    height: 760,
    host: "Supply records, filtering and authorized field updates.",
    files: ["blocks/table-04.tsx"],
    dependencies: PACKAGES,
  },
  {
    name: "docs-03",
    title: "Document assistant",
    description: "Ask for a rewrite and compare it with the current paragraph before applying it.",
    category: "docs",
    height: 900,
    host: "Connect document revisions, suggestion generation and application of changes.",
    files: ["blocks/docs-03.tsx"],
    dependencies: PACKAGES,
  },
  {
    name: "list-detail-05",
    theme: "iris",
    title: "Request inspector",
    description: "Compare latency and status, then inspect a captured exchange.",
    category: "list-detail",
    height: 760,
    host: "Supply captured exchanges, replay handling, and console navigation.",
    files: [
      "blocks/list-detail-05.tsx",
      "blocks/proxy-gateway-data.tsx",
      "blocks/console-shell.tsx",
      "blocks/navigation-data.tsx",
    ],
    dependencies: PACKAGES,
  },
  {
    name: "dashboard-05",
    theme: "iris",
    title: "LLM gateway overview",
    description: "Check plan health, quota windows and route targets.",
    category: "dashboard",
    height: 760,
    host: "Supply provider plans, quota windows, ordered route targets, and gateway metrics.",
    files: [
      "blocks/dashboard-05.tsx",
      "blocks/proxy-gateway-data.tsx",
      "blocks/console-shell.tsx",
      "blocks/navigation-data.tsx",
    ],
    dependencies: PACKAGES,
  },
  {
    name: "table-03",
    theme: "iris",
    title: "Proxy rules workbench",
    description: "Review one rule at a time and stage changes together.",
    category: "table",
    height: 760,
    host: "Supply the initial enabled rules and YAML. Connect validation and commit to the host configuration workflow.",
    files: [
      "blocks/table-03.tsx",
      "blocks/proxy-gateway-data.tsx",
      "blocks/console-shell.tsx",
      "blocks/navigation-data.tsx",
    ],
    dependencies: PACKAGES,
  },
  {
    name: "settings-03",
    theme: "iris",
    title: "Daemon and MITM status",
    description: "Inspect listeners and certificate trust.",
    category: "settings",
    height: 760,
    host: "Supply daemon health, listener and certificate status, and refresh and restart handlers.",
    files: [
      "blocks/settings-03.tsx",
      "blocks/proxy-gateway-data.tsx",
      "blocks/console-shell.tsx",
      "blocks/navigation-data.tsx",
    ],
    dependencies: PACKAGES,
  },
  {
    name: "sidebar-01",
    title: "Workbench with grouped navigation",
    description:
      "Grouped navigation in a sidebar that opens as a drawer when narrow, and a main content region.",
    category: "sidebar",
    height: 640,
    host: "Supply the brand, the navigation groups, the active destination, the header actions and the main content.",
    files: [
      "blocks/sidebar-01.tsx",
      "blocks/activity-list.tsx",
      "blocks/navigation-data.tsx",
      "blocks/workbench-shell.tsx",
    ],
    dependencies: PACKAGES,
  },
  {
    name: "sidebar-02",
    title: "Collapsible sidebar with search and account menu",
    description: "Collapsible groups, search and a user menu in the footer.",
    category: "sidebar",
    height: 700,
    host: "Supply the navigation groups, the search handling, the signed-in user and the page content.",
    files: ["blocks/sidebar-02.tsx"],
    dependencies: PACKAGES,
  },
  {
    name: "sidebar-03",
    title: "Icon sidebar with a phone drawer",
    description: "A sidebar that collapses to a column of icons, with a drawer on phones.",
    category: "sidebar",
    height: 640,
    host: "Supply the destinations, the current one and the page content; the host owns routing.",
    files: ["blocks/sidebar-03.tsx"],
    dependencies: PACKAGES,
  },
  {
    name: "sidebar-04",
    title: "Console frame",
    description: "The console frame: sidebar on the canvas, content on an inset panel.",
    category: "sidebar",
    height: 680,
    host: "Supply navigation, the active destination, page content, and navigation actions.",
    files: [
      "blocks/sidebar-04.tsx",
      "blocks/activity-list.tsx",
      "blocks/console-shell.tsx",
      "blocks/navigation-data.tsx",
    ],
    dependencies: PACKAGES,
  },
  {
    name: "dashboard-01",
    title: "Product dashboard",
    description: "Stat cards, a chart and a data table: the general product dashboard.",
    category: "dashboard",
    height: 760,
    host: "Supply the figures, the chart series and the order records, and the handler for Export.",
    files: ["blocks/dashboard-01.tsx"],
    dependencies: PACKAGES,
  },
  {
    name: "dashboard-02",
    title: "System status",
    description: "System figures, waiting work and recent runs.",
    category: "dashboard",
    height: 760,
    host: "Supply system figures, waiting work, recent runs, component instances, and actions.",
    files: [
      "blocks/dashboard-02.tsx",
      "blocks/console-data.tsx",
      "blocks/console-parts.tsx",
      "blocks/console-shell.tsx",
      "blocks/navigation-data.tsx",
      "blocks/system-status.tsx",
    ],
    dependencies: PACKAGES,
  },
  {
    name: "dashboard-03",
    title: "Coordination board",
    description: "Goals off track and findings beside active runs and the queue.",
    category: "dashboard",
    height: 760,
    host: "Supply goals, findings, active runs, queue entries, and the corresponding actions.",
    files: [
      "blocks/dashboard-03.tsx",
      "blocks/console-data.tsx",
      "blocks/console-parts.tsx",
      "blocks/console-shell.tsx",
      "blocks/coordination-board.tsx",
      "blocks/navigation-data.tsx",
    ],
    dependencies: PACKAGES,
  },
  {
    name: "dashboard-04",
    title: "Goal tracker",
    description: "Goal cards with milestones, filtered by status.",
    category: "dashboard",
    height: 720,
    host: "Supply goals, milestones, status choices, and actions for opening a goal.",
    files: [
      "blocks/dashboard-04.tsx",
      "blocks/console-data.tsx",
      "blocks/console-parts.tsx",
      "blocks/console-shell.tsx",
      "blocks/goal-tracker.tsx",
      "blocks/navigation-data.tsx",
    ],
    dependencies: PACKAGES,
  },
  {
    name: "chat-01",
    title: "Agent chat",
    description: "A conversation with a coding agent: reasoning, tools, plan.",
    category: "chat",
    height: 780,
    host: "Supply conversation turns, agent activity, optional context, and message submission.",
    files: [
      "blocks/chat-01.tsx",
      "blocks/agent-chat.tsx",
      "blocks/console-data.tsx",
      "blocks/console-parts.tsx",
      "blocks/console-shell.tsx",
      "blocks/navigation-data.tsx",
    ],
    dependencies: PACKAGES,
  },
  {
    name: "chat-02",
    title: "Chat with history",
    description: "A chat page with conversation history in a sidebar and a prompt input.",
    category: "chat",
    height: 720,
    host: "Supply the conversation history, the open conversation's messages and the submit handler that calls your model.",
    files: ["blocks/chat-02.tsx"],
    dependencies: PACKAGES,
  },
  {
    name: "chat-03",
    title: "Task composer",
    description: "Starting work from one prompt, with references and run choices.",
    category: "chat",
    height: 720,
    host: "Supply the draft, context references, execution choices, and submission handling.",
    files: [
      "blocks/chat-03.tsx",
      "blocks/console-data.tsx",
      "blocks/console-parts.tsx",
      "blocks/console-shell.tsx",
      "blocks/navigation-data.tsx",
      "blocks/task-composer.tsx",
    ],
    dependencies: PACKAGES,
  },
  {
    name: "chat-04",
    title: "Run detail",
    description: "One agent run: figures, progress, steps and the step log.",
    category: "chat",
    height: 720,
    host: "Supply run statistics, progress, steps, and the selected step's output.",
    files: [
      "blocks/chat-04.tsx",
      "blocks/console-data.tsx",
      "blocks/console-parts.tsx",
      "blocks/console-shell.tsx",
      "blocks/navigation-data.tsx",
      "blocks/run-detail.tsx",
    ],
    dependencies: PACKAGES,
  },
  {
    name: "list-detail-01",
    title: "Searchable list with detail",
    description: "A searchable list with a detail pane; on a narrow screen they take turns.",
    category: "list-detail",
    height: 560,
    host: "Supply the list groups, the selection and search state, and the detail content.",
    files: [
      "blocks/list-detail-01.tsx",
      "blocks/list-and-detail.tsx",
      "blocks/navigation-data.tsx",
    ],
    dependencies: PACKAGES,
  },
  {
    name: "list-detail-02",
    title: "Task workbench",
    description: "Grouped records beside a document and its properties.",
    category: "list-detail",
    height: 760,
    host: "Supply grouped records, selection and search state, detail content, and back navigation.",
    files: [
      "blocks/list-detail-02.tsx",
      "blocks/console-data.tsx",
      "blocks/console-parts.tsx",
      "blocks/console-shell.tsx",
      "blocks/navigation-data.tsx",
      "blocks/task-workbench.tsx",
    ],
    dependencies: PACKAGES,
  },
  {
    name: "list-detail-03",
    title: "Definition catalog",
    description: "Definitions with load problems and one definition's detail.",
    category: "list-detail",
    height: 760,
    host: "Supply definitions, load problems, selected details, and the host's navigation actions.",
    files: [
      "blocks/list-detail-03.tsx",
      "blocks/console-data.tsx",
      "blocks/console-parts.tsx",
      "blocks/console-shell.tsx",
      "blocks/definition-catalog.tsx",
      "blocks/navigation-data.tsx",
    ],
    dependencies: PACKAGES,
  },
  {
    name: "list-detail-04",
    title: "Inbox triage",
    description: "An inbox that puts decisions first.",
    category: "list-detail",
    height: 760,
    host: "Supply the inbox records grouped by what needs a decision, the selection, and the open record's actions.",
    files: [
      "blocks/list-detail-04.tsx",
      "blocks/console-data.tsx",
      "blocks/console-parts.tsx",
      "blocks/console-shell.tsx",
      "blocks/navigation-data.tsx",
      "blocks/task-workbench.tsx",
    ],
    dependencies: PACKAGES,
  },
  {
    name: "table-01",
    title: "Data table",
    description: "A data table page: filter toolbar, row selection, actions, pagination.",
    category: "table",
    height: 720,
    host: "Supply the customer query (filter, sort and page), the selection handling and the bulk actions.",
    files: ["blocks/table-01.tsx"],
    dependencies: PACKAGES,
  },
  {
    name: "table-02",
    title: "Resource list",
    description: "Capacity-limited resources counted by state, with row actions.",
    category: "table",
    height: 760,
    host: "Supply resource records, their limits and states, and the actions available for each.",
    files: [
      "blocks/table-02.tsx",
      "blocks/console-data.tsx",
      "blocks/console-parts.tsx",
      "blocks/console-shell.tsx",
      "blocks/navigation-data.tsx",
      "blocks/resource-list.tsx",
    ],
    dependencies: PACKAGES,
  },
  {
    name: "settings-01",
    title: "Settings with side navigation",
    description: "Settings in sections with a side navigation and sticky save.",
    category: "settings",
    height: 720,
    host: "Supply the saved values, the validation rules and the handler that saves a draft.",
    files: ["blocks/settings-01.tsx"],
    dependencies: PACKAGES,
  },
  {
    name: "settings-02",
    title: "Operational form",
    description: "A short operational form in a card.",
    category: "settings",
    height: 640,
    host: "Supply fields and their values, submission handling, and optional cancel behavior.",
    files: [
      "blocks/settings-02.tsx",
      "blocks/console-data.tsx",
      "blocks/console-parts.tsx",
      "blocks/console-shell.tsx",
      "blocks/form-card.tsx",
      "blocks/navigation-data.tsx",
    ],
    dependencies: PACKAGES,
  },
  {
    name: "login-01",
    title: "Sign-in card",
    description: "A sign-in card: email, password, error and pending states.",
    category: "login",
    height: 600,
    host: "Supply the sign-in request, the error it returns and the links to password reset and sign-up.",
    files: ["blocks/login-01.tsx"],
    dependencies: PACKAGES,
  },
  {
    name: "login-02",
    title: "Sign-in with product panel",
    description: "Two columns: the form beside a product panel, with provider buttons.",
    category: "login",
    height: 640,
    host: "Supply the providers, the sign-in request and the product copy for the side panel.",
    files: ["blocks/login-02.tsx"],
    dependencies: PACKAGES,
  },
  {
    name: "status-01",
    title: "Status pages",
    description: "Not found, error and empty-workspace pages built on Empty.",
    category: "status",
    height: 560,
    host: "Supply the route or data state that selects a page, the retry handler and the error reference.",
    files: ["blocks/status-01.tsx"],
    dependencies: PACKAGES,
  },
  {
    name: "docs-01",
    title: "Documentation layout",
    description:
      "Documentation navigation in a drawer when narrow, content, and an outline beside it or above it.",
    category: "docs",
    height: 640,
    host: "Supply the navigation and outline groups, the active page, and the page content.",
    files: ["blocks/docs-01.tsx", "blocks/docs-shell.tsx", "blocks/navigation-data.tsx"],
    dependencies: PACKAGES,
  },
];

/** A block by name, or undefined. */
export function findBlock(name: string): BlockDefinition | undefined {
  return blocks.find((block) => block.name === name);
}
