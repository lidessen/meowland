import { h, keyed, type Child } from "meowjsx";
import {
  derived,
  isSignal,
  mapSignal,
  signal,
  type MaybeSignal,
  type ReadableSignal,
} from "meowjsx/signal";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  DescriptionItem,
  DescriptionItemTerm,
  DescriptionList,
  Inline,
  Item,
  ItemLeading,
  ItemTitle,
  ItemDescription,
  ItemContent,
  ItemTrailing,
  LayoutItem,
  PageHeader,
  Stack,
  StatusDot,
  TaskList,
  Text,
  type WorkStatus,
  type TaskListEntry,
} from "meowtail";
import { Tool, ComposerPanel, PromptInputTrailing } from "meowtail/chat";
import { Icon } from "meowtail/icons";
import { PageHeaderCopy, PageHeaderTitle, PageHeaderDescription } from "meowtail";

/** The record states an agent console shows. Each maps to one work status. */
export type ConsoleState =
  | "running"
  | "pending"
  | "failed"
  | "blocked"
  | "review"
  | "done"
  | "unknown";

const dotStates = {
  running: "running",
  pending: "queued",
  failed: "error",
  blocked: "waiting",
  review: "returned",
  done: "success",
  unknown: "unknown",
} as const;

export function StateMark({ state }: { state: ConsoleState }) {
  return <StatusDot status={dotStates[state]} variant="glyph" />;
}

export interface ConsoleRecord {
  id: string;
  title: string;
  state: ConsoleState;
  /** One line of facts under the title: id, project, reason. */
  facts: readonly string[];
  /** Makes the row a link to the record; the host's router handles the click. */
  href?: string;
  /** Short age such as "3m". */
  age?: string;
  tag?: {
    label: string;
    tone?: "neutral" | "accent" | "warning" | "success" | "danger";
  };
  /** Nesting level under a parent record listed just above it, such as a subtask; 0 by default. */
  depth?: number;
  /** A position in an ordered list, such as a queue, shown in place of the state mark. */
  rank?: number;
}

export interface ConsoleRecordGroup {
  label: string;
  records: readonly ConsoleRecord[];
}

/**
 * Grouped two-line records with a state mark, used by the task and inbox lists. Groups and rows are
 * keyed, so a live update keeps the rows mounted and the focused row keeps its focus.
 */
export function RecordList(props: {
  label: string;
  groups: MaybeSignal<readonly ConsoleRecordGroup[]>;
  selectedId?: MaybeSignal<string>;
  onSelect?: (record: ConsoleRecord, event: MouseEvent) => void;
}) {
  const current = props.selectedId;
  const selected = (id: string) =>
    isSignal(current) ? mapSignal(current, (value) => value === id) : current === id;
  const row = (entry: ReadableSignal<ConsoleRecord>) => {
    const record = entry.value;
    const field = <T,>(read: (value: ConsoleRecord) => T) => derived(() => read(entry.value));
    return (
      <div
        role="listitem"
        style={record.depth ? { paddingInlineStart: `${record.depth * 20}px` } : undefined}
      >
        <Item
          density="compact"
          onClick={
            props.onSelect
              ? (event: MouseEvent) => {
                  if (
                    record.href &&
                    (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
                  )
                    return;
                  if (record.href) event.preventDefault();
                  props.onSelect?.(entry.value, event);
                }
              : undefined
          }
          render={(part) =>
            record.href === undefined ? (
              <button {...part} type="button" />
            ) : (
              <a {...part} href={record.href} />
            )
          }
          selected={record.href === undefined ? selected(record.id) : false}
          current={record.href === undefined ? false : selected(record.id)}
        >
          <ItemLeading>
            {mapSignal(
              field((value) => value.state),
              (state) => (
                <StateMark state={state} />
              ),
            )}
          </ItemLeading>
          <ItemContent>
            <ItemTitle>{field((value) => value.title)}</ItemTitle>
            <ItemDescription>{field((value) => value.facts.join(" · "))}</ItemDescription>
          </ItemContent>
          <ItemTrailing>
            <Inline gap="group" align="center">
              {mapSignal(
                field((value) => value.tag),
                (tag) => (tag ? <Badge tone={tag.tone}>{tag.label}</Badge> : null),
              )}
              <span>{field((value) => value.age ?? "")}</span>
            </Inline>
          </ItemTrailing>
        </Item>
      </div>
    );
  };
  return (
    <Stack gap="group" role="group" aria-label={props.label}>
      {keyed(
        props.groups,
        (group) => group.label,
        (group) => {
          const records = derived(() => group.value.records);
          return (
            <Stack gap="none">
              <Inline gap="group" align="center">
                <Text variant="eyebrow">{derived(() => group.value.label)}</Text>
                <Badge size="small">{derived(() => group.value.records.length)}</Badge>
              </Inline>
              <Stack gap="none" role="list" aria-label={derived(() => group.value.label)}>
                {keyed(records, (record) => record.id, row)}
              </Stack>
            </Stack>
          );
        },
      )}
    </Stack>
  );
}

/** One record as a static row: state mark (or rank), title, facts, tag and age. */
export function RecordRow({ record }: { record: ConsoleRecord }) {
  return (
    <div role="listitem">
      <Item
        density="compact"
        render={
          record.href === undefined ? undefined : (part) => <a {...part} href={record.href} />
        }
      >
        <ItemLeading>
          {record.rank !== undefined ? (
            <Badge variant="mono">{record.rank}</Badge>
          ) : (
            <StateMark state={record.state} />
          )}
        </ItemLeading>
        <ItemContent>
          <ItemTitle>{record.title}</ItemTitle>
          {record.facts.length ? (
            <ItemDescription>{record.facts.join(" · ")}</ItemDescription>
          ) : null}
        </ItemContent>
        <ItemTrailing>
          {record.tag || record.age ? (
            <Inline gap="group" align="center">
              {record.tag ? <Badge tone={record.tag.tone}>{record.tag.label}</Badge> : null}
              {record.age ? <span>{record.age}</span> : null}
            </Inline>
          ) : undefined}
        </ItemTrailing>
      </Item>
    </div>
  );
}

/**
 * A card header's first line: the title and how many, with one small control at the end. It stays
 * one line at any card width (CardHeader's own action slot moves a long action under the title).
 */
export function CardRow(props: { title: Child; count?: number; end?: Child }) {
  return (
    <Inline gap="group" align="center" justify="between" wrap={false}>
      <LayoutItem grow shrink>
        <Inline gap="group" align="center" wrap={false}>
          <CardTitle>{props.title}</CardTitle>
          {props.count ? <Badge size="small">{props.count}</Badge> : null}
        </Inline>
      </LayoutItem>
      {/* The title wraps first; the control keeps its one line. */}
      {props.end ? (
        <LayoutItem shrink={false} style={{ whiteSpace: "nowrap" }}>
          {props.end}
        </LayoutItem>
      ) : null}
    </Inline>
  );
}

/**
 * A titled card holding a short list of records: the title with how many there are, an optional
 * line under it, one quiet link to the full list, and a calm line with a check when it is empty.
 * The building piece of boards and overviews.
 */
export function RecordCard(props: {
  title: string;
  description?: string;
  /** A link to the full list, such as "View all"; shown as a quiet link with an arrow. */
  link?: { label: string; href: string };
  /** Any other control at the end of the header, in place of the link. */
  action?: Child;
  records: readonly ConsoleRecord[];
  empty: string;
  /** Hide the count beside the title, such as for a list that is only a sample. */
  count?: boolean;
}) {
  const destination = props.link;
  const link = destination ? (
    <Button
      variant="quiet"
      size="small"
      render={(bindings) => <a {...bindings} href={destination.href} />}
    >
      {destination.label}
      <Icon name="arrow-right" size={14} />
    </Button>
  ) : (
    props.action
  );
  return (
    <Card>
      <CardHeader>
        <CardRow
          title={props.title}
          count={props.count === false ? undefined : props.records.length}
          end={link}
        />
        {props.description ? <CardDescription>{props.description}</CardDescription> : null}
      </CardHeader>
      <CardContent>
        {props.records.length ? (
          <Stack gap="none" role="list" aria-label={props.title}>
            {props.records.map((record) => (
              <RecordRow record={record} />
            ))}
          </Stack>
        ) : (
          <Inline gap="group" align="center" wrap={false}>
            <StatusDot status="success" variant="glyph" />
            <Text variant="secondary">{props.empty}</Text>
          </Inline>
        )}
      </CardContent>
    </Card>
  );
}

/** Facts about one record, read top to bottom in a side panel. */
export function PropertiesPanel(props: {
  label: string;
  rows: readonly (readonly [string, Child])[];
}) {
  return (
    <Stack gap="group" aria-label={props.label}>
      <Text variant="caption">{props.label}</Text>
      <DescriptionList layout="properties">
        {props.rows.map(([term, value]) => (
          <DescriptionItem>
            <DescriptionItemTerm>{term}</DescriptionItemTerm>
            {value}
          </DescriptionItem>
        ))}
      </DescriptionList>
    </Stack>
  );
}

export interface PlanEntry {
  id: string;
  label: string;
  /** Verified result: done, open, checking, failed. */
  state: "done" | "open" | "checking" | "failed";
  /** What the agent says, kept apart from the verified state. */
  claim?: string;
}

const planStates: Record<PlanEntry["state"], WorkStatus> = {
  done: "success",
  open: "queued",
  checking: "running",
  failed: "error",
};

/** Acceptance criteria as an agent plan. A claim never marks an entry done. */
export function AcceptancePlan(props: { title: string; entries: readonly PlanEntry[] }) {
  const items: TaskListEntry[] = props.entries.map((entry) => ({
    id: entry.id,
    label: entry.label,
    status: planStates[entry.state],
    claim: entry.claim ? `Agent: ${entry.claim}` : undefined,
  }));
  return <TaskList title={props.title} items={items} defaultOpen />;
}

export interface RunStep {
  id: string;
  label: string;
  summary?: string;
  state: WorkStatus;
  duration?: string;
}

/** One agent run: its tool calls in order and the live tail of the running step. */
export function AgentRun(props: {
  title: Child;
  facts: string;
  /** One quiet control at the end of the header, such as a link to the full run. */
  action?: Child;
  steps: readonly RunStep[];
  /** The latest output of the running step, shown under it. */
  live?: readonly string[];
}) {
  return (
    <Card>
      <CardHeader>
        <Inline gap="group" align="center" justify="between" wrap={false}>
          <LayoutItem grow shrink>
            <Stack gap="none">
              <CardTitle>{props.title}</CardTitle>
              <Text variant="caption">{props.facts}</Text>
            </Stack>
          </LayoutItem>
          {props.action ? <LayoutItem shrink={false}>{props.action}</LayoutItem> : null}
        </Inline>
      </CardHeader>
      <CardContent>
        <Stack gap="group">
          {props.steps.map((step) => (
            <Tool
              density="row"
              tool={step.label}
              summary={step.summary}
              duration={step.duration}
              status={step.state}
              output={
                step.state === "running" && props.live?.length ? props.live.join("\n") : undefined
              }
              maxLines={6}
              collapsible={false}
            />
          ))}
        </Stack>
      </CardContent>
    </Card>
  );
}

/** The follow-up writing bar under a record. */
export function FollowUp(props: {
  placeholder: string;
  agent?: string;
  onSend?: (text: string) => void;
}) {
  const draft = signal("");
  return (
    <ComposerPanel
      labels={{ input: "Follow-up", submit: "Send follow-up" }}
      layout="bar"

      placeholder={props.placeholder}
      value={draft}
      onValueChange={(value: string) => {
        draft.value = value;
      }}

      onSubmit={(event: SubmitEvent) => {
        event.preventDefault();
        if (!draft.value.trim()) return;
        props.onSend?.(draft.value);
        draft.value = "";
      }}
    >
      <PromptInputTrailing>
        {props.agent ? (
          <Inline gap="group" align="center">
            <Icon name="terminal" size={14} />
            <Text variant="caption">{props.agent}</Text>
          </Inline>
        ) : undefined}
      </PromptInputTrailing>
    </ComposerPanel>
  );
}

/** A record's document: where it sits, what it is, then the host's sections in order. */
export function RecordDocument(props: {
  crumbs: readonly string[];
  title: string;
  state: ConsoleState;
  stateLabel: string;
  lead?: string;
  notice?: Child;
  actions?: Child;
  children?: Child;
  footer?: Child;
}) {
  return (
    <Stack gap="section">
      {/* Where the record sits and what state it is in share one quiet line above the title. */}
      <Inline gap="group" align="center" justify="between" wrap={false}>
        <Text variant="caption">{props.crumbs.join(" / ")}</Text>
        <Inline gap="group" align="center" wrap={false}>
          <StateMark state={props.state} />
          <Text variant="label">{props.stateLabel}</Text>
        </Inline>
      </Inline>
      <PageHeader>
        <PageHeaderCopy>
          <PageHeaderTitle>{props.title}</PageHeaderTitle>
          {props.lead !== undefined ? (
            <PageHeaderDescription>{props.lead}</PageHeaderDescription>
          ) : null}
        </PageHeaderCopy>
      </PageHeader>
      {props.notice}
      {props.actions ? (
        <Inline gap="group" wrap>
          {props.actions}
        </Inline>
      ) : null}
      {props.children}
      {props.footer}
    </Stack>
  );
}
