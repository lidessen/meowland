import { h, type Child } from "meowjsx";
import { Alert, Button, CodeBlock, Icon, Section, Stack } from "meowtail";
import {
  PropertiesPanel,
  RecordCard,
  RecordDocument,
  type ConsoleRecord,
  type ConsoleState,
} from "./console-parts";

/**
 * Configured definitions (actions, workflows, schedules): whether the set could be read in full,
 * which definitions failed to load and why, then one row per definition with its trigger and source.
 */
export function DefinitionCatalog(props: {
  title: string;
  description?: string;
  /** False when some sources could not be read, so the list may be missing definitions. */
  complete?: boolean;
  problems?: readonly string[];
  definitions: readonly ConsoleRecord[];
  empty?: string;
}) {
  const problems = props.problems ?? [];
  return (
    <Stack gap="relaxed">
      {props.complete === false ? (
        <Alert tone="warning" layout="bar">
          {`${props.title} are incomplete; some sources could not be read.`}
        </Alert>
      ) : null}
      {problems.length ? (
        <Alert
          tone="danger"
          title={
            problems.length === 1
              ? "1 definition has a problem"
              : `${problems.length} definitions have problems`
          }
        >
          <Stack gap="none">
            {problems.map((problem) => (
              <span>{problem}</span>
            ))}
          </Stack>
        </Alert>
      ) : null}
      <RecordCard
        title={props.title}
        description={props.description}
        records={props.definitions}
        empty={props.empty ?? "Nothing is defined"}
      />
    </Stack>
  );
}

/** One definition: what it is, how it fires, what it recently started and its full source. */
export function DefinitionDetail(props: {
  crumbs: readonly string[];
  title: string;
  state: ConsoleState;
  stateLabel: string;
  /** The way back to the catalog, for a phone that has no list beside it. */
  back?: { label: string; href: string };
  properties: readonly (readonly [string, Child])[];
  runs: readonly ConsoleRecord[];
  runsTitle?: string;
  /** The definition as stored, shown as JSON. */
  source: unknown;
}) {
  return (
    <RecordDocument
      crumbs={props.crumbs}
      title={props.title}
      state={props.state}
      stateLabel={props.stateLabel}
      actions={
        props.back ? (
          <Button variant="quiet" size="small" href={props.back.href}>
            <Icon name="arrow-left" size={14} />
            {props.back.label}
          </Button>
        ) : undefined
      }
    >
      <PropertiesPanel label="Definition" rows={props.properties} />
      <RecordCard
        title={props.runsTitle ?? "Recent runs"}
        description="Newest first."
        records={props.runs}
        empty="No runs yet"
      />
      <Section variant="card" title="Source">
        <CodeBlock language="json" code={JSON.stringify(props.source, null, 2)} />
      </Section>
    </RecordDocument>
  );
}
