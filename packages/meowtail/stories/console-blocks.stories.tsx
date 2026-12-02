import { h } from "meowjsx";
import { defineStory } from "meowbook";
import { BlockFrame } from "./block-frame";
import { TasksPage } from "../blocks/list-detail-02";
import { InboxPage } from "../blocks/list-detail-04";
import { RunPage } from "../blocks/chat-04";
import { CellsPage } from "../blocks/table-02";
import { AgentChatPage } from "../blocks/chat-01";
import { ComposerPage } from "../blocks/chat-03";
import { BoardPage } from "../blocks/dashboard-03";
import { GoalsPage } from "../blocks/dashboard-04";
import { DefinitionsPage } from "../blocks/list-detail-03";
import { SystemPage } from "../blocks/dashboard-02";
import { FormPage } from "../blocks/settings-02";

export const ConsoleTasksBlockStory = defineStory({
  id: "block-list-detail-02",
  title: "Task Workbench · Task list, document and properties",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Task list, document and properties",
  description:
    "ConsoleShell, TaskWorkbench and the console parts assembled into the task screen of an agent console, from public exports only. On a phone the list and the document take turns.",
  covers: [
    "ConsoleShell",
    "TaskWorkbench",
    "RecordList",
    "AcceptancePlan",
    "AgentRun",
    "FollowUp",
    "PropertiesPanel",
  ],
  render: () => (
    <BlockFrame>
      <TasksPage />
    </BlockFrame>
  ),
});

export const ConsoleInboxBlockStory = defineStory({
  id: "block-list-detail-04",
  title: "Inbox Triage · Decisions first",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Decisions first, with the failed run open",
  description:
    "An inbox grouped by what needs a decision; the open record leads with the failed run and its next actions.",
  covers: ["ConsoleShell", "TaskWorkbench", "Alert with an excerpt", "AcceptancePlan", "FollowUp"],
  render: () => (
    <BlockFrame>
      <InboxPage />
    </BlockFrame>
  ),
});

export const ConsoleRunBlockStory = defineStory({
  id: "block-chat-04",
  title: "Run Detail · Steps and step log",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Running run with steps and log",
  description:
    "RunDetail inside the console shell: summary figures, a progress strip, the steps as tool calls and the log of the running step.",
  covers: ["ConsoleShell", "RunDetail", "Stat", "Progress", "Tool", "Terminal"],
  render: () => (
    <BlockFrame>
      <RunPage />
    </BlockFrame>
  ),
});

export const ConsoleCellsBlockStory = defineStory({
  id: "block-table-02",
  title: "Resource List · Cells by state",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Agent cells with allowance meters",
  description:
    "ResourceList inside the console shell: cells counted by state beside the page actions, then one row per cell with its tags, state, actions, a bar per allowance window, its facts and what needs doing.",
  covers: ["ConsoleShell", "ResourceList", "Status", "StatusDot", "Progress", "Badge", "Separator"],
  render: () => (
    <BlockFrame>
      <CellsPage />
    </BlockFrame>
  ),
});

export const ConsoleChatBlockStory = defineStory({
  id: "block-chat-01",
  title: "Agent Chat · Reasoning, tools and plan",
  group: "Composition examples",
  groupOrder: 110,
  variant: "A conversation with a working agent",
  description:
    "AgentChat inside the console shell: a full round. Each agent turn folds how it worked (thinking and one-line tool calls) under one line, then shows its reply and the result it submitted for review; a follow-up carries what it references; the running turn keeps its steps open with live output, and a live line sits above the composer. The task's properties sit beside it on a wide screen.",
  covers: [
    "AgentChat",
    "ChatProcess",
    "Task result",
    "Reasoning",
    "Tool row",
    "TaskList claims",
    "ComposerPanel bar",
    "context panel",
  ],
  render: () => (
    <BlockFrame>
      <AgentChatPage />
    </BlockFrame>
  ),
});

export const ConsoleComposerBlockStory = defineStory({
  id: "block-chat-03",
  title: "Task Composer · References and run choices",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Starting agent work from one prompt",
  description:
    "TaskComposer inside the console shell: a heading for where the task goes, the composer with context chips for its parent and references, project, runner and model choices in its bottom row, more ways to submit behind a menu, and starter prompts while the draft is empty.",
  covers: ["TaskComposer", "ComposerPanel", "Select", "context chips", "starter prompts"],
  render: () => (
    <BlockFrame>
      <ComposerPage />
    </BlockFrame>
  ),
});

export const ConsoleBoardBlockStory = defineStory({
  id: "block-dashboard-03",
  title: "Coordination Board · Goals, findings and runs",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Attention beside what is moving",
  description:
    "CoordinationBoard inside the console shell: goals off track with their milestone progress and open findings beside active runs and the ranked priority queue.",
  covers: ["CoordinationBoard", "RecordCard", "GoalProgress", "ranked records"],
  render: () => (
    <BlockFrame>
      <BoardPage />
    </BlockFrame>
  ),
});

export const ConsoleGoalsBlockStory = defineStory({
  id: "block-dashboard-04",
  title: "Goal Tracker · Milestones by status",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Goals with their milestones",
  description:
    "GoalTracker inside the console shell: goals as cards with milestones checked off, a status filter with counts and the milestone total.",
  covers: ["GoalTracker", "SegmentedControl count", "milestones"],
  render: () => (
    <BlockFrame>
      <GoalsPage />
    </BlockFrame>
  ),
});

export const ConsoleDefinitionsBlockStory = defineStory({
  id: "block-list-detail-03",
  title: "Definition Catalog · Load problems and detail",
  group: "Composition examples",
  groupOrder: 110,
  variant: "A catalog and one definition",
  description:
    "DefinitionCatalog and DefinitionDetail inside the console shell: definitions with a load problem and their triggers, then one definition's properties, recent runs and source.",
  covers: ["DefinitionCatalog", "DefinitionDetail", "load problems", "source JSON"],
  render: () => (
    <BlockFrame>
      <DefinitionsPage />
    </BlockFrame>
  ),
});

export const ConsoleSystemBlockStory = defineStory({
  id: "block-dashboard-02",
  title: "System Status · Figures and recent runs",
  group: "Composition examples",
  groupOrder: 110,
  variant: "The host at a glance",
  description:
    "SystemStatus inside the console shell: daemon, attention, tasks and plugins as figures, what waits beside what ran, and every plugin instance; WorkSummary is the same facts for an empty detail column.",
  covers: ["SystemStatus", "WorkSummary", "Table", "StatGroup"],
  render: () => (
    <BlockFrame>
      <SystemPage />
    </BlockFrame>
  ),
});

export const ConsoleFormBlockStory = defineStory({
  id: "block-settings-02",
  title: "Operational Form · Short form in a card",
  group: "Composition examples",
  groupOrder: 110,
  variant: "An operational form",
  description:
    "FormCard inside the console shell: short fields share rows, the working directory and prompt take a row each, and a field appears only when another value needs it.",
  covers: ["FormCard", "conditional field", "wide fields"],
  render: () => (
    <BlockFrame>
      <FormPage />
    </BlockFrame>
  ),
});
