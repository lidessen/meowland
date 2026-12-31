import { h, type Child } from "meowjsx";
import {
  Alert,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  DescriptionItem,
  DescriptionItemTerm,
  DescriptionList,
  Grid,
  Inline,
  Link,
  Stack,
  Table,
  Badge,
  Text,
} from "meowtail";
import { Icon } from "meowtail/icons";
import { JsonTree } from "meowtail/content";
import { AlertDescription, AlertTitle } from "meowtail";
import {
  CardRow,
  RecordCard,
  RecordDocument,
  StateMark,
  type ConsoleRecord,
  type ConsoleState,
} from "./console-parts";

/** One configured definition as the catalog lists it. */
export interface CatalogDefinition {
  id: string;
  name: string;
  href?: string;
  /** Whether it is on; leave it out when that cannot be read. */
  enabled?: boolean;
  /** How it fires, as written: "on task.status_changed", "cron 0 3 * * *". */
  trigger?: string;
  workflow?: string;
  version?: string;
  /** Where it comes from: "local", "plugin:memory". */
  source: string;
}

/**
 * Configured definitions (actions, workflows, schedules) as a table: whether the set could be read
 * in full, which definitions failed to load and why, then one row per definition with its state,
 * trigger, workflow, version and source.
 */
export function DefinitionCatalog(props: {
  title: string;
  description?: string;
  /** False when some sources could not be read, so the list may be missing definitions. */
  complete?: boolean;
  problems?: readonly string[];
  definitions: readonly CatalogDefinition[];
  empty?: string;
}) {
  const problems = props.problems ?? [];
  const enabled = props.definitions.filter((definition) => definition.enabled).length;
  const enabledText = props.definitions.some((definition) => definition.enabled === undefined)
    ? "Enabled count unknown."
    : `${enabled} of ${props.definitions.length} enabled.`;
  return (
    <Stack gap="panel">
      {props.complete === false ? (
        <Alert tone="warning" layout="bar">
          <AlertDescription>
            {`${props.title} are incomplete; some sources could not be read.`}
          </AlertDescription>
        </Alert>
      ) : null}
      {problems.length ? (
        <Alert tone="danger">
          <AlertTitle>
            {problems.length === 1
              ? "1 definition did not load"
              : `${problems.length} definitions did not load`}
          </AlertTitle>
          <AlertDescription>
            <Stack gap="none">
              {problems.map((problem) => (
                <code>{problem}</code>
              ))}
            </Stack>
          </AlertDescription>
        </Alert>
      ) : null}
      <Card>
        <CardHeader>
          <CardRow title={props.title} count={props.definitions.length} />
          <CardDescription>
            {props.description ? `${props.description} ${enabledText}` : enabledText}
          </CardDescription>
        </CardHeader>
        <CardContent edge="bleed-inline">
          {props.definitions.length ? (
            <Table
              aria-label={props.title}
              columns={[
                { id: "name", header: "Name", minWidth: 180 },
                { id: "trigger", header: "Trigger", minWidth: 200 },
                { id: "workflow", header: "Workflow", width: 140 },
                { id: "version", header: "Version", width: 80 },
                { id: "source", header: "Source", width: 140 },
              ]}
              rows={props.definitions.map((definition) => ({
                id: definition.id,
                cells: [
                  <Inline gap="group" align="center" wrap={false}>
                    <StateMark
                      state={
                        definition.enabled === undefined
                          ? "unknown"
                          : definition.enabled
                            ? "done"
                            : "pending"
                      }
                    />
                    {definition.href ? (
                      <Link href={definition.href}>{definition.name}</Link>
                    ) : (
                      definition.name
                    )}
                  </Inline>,
                  definition.trigger ? (
                    <Badge variant="mono">{definition.trigger}</Badge>
                  ) : (
                    "unknown"
                  ),
                  definition.workflow ?? "inline steps",
                  definition.version ?? "unknown",
                  <Badge>{definition.source}</Badge>,
                ],
              }))}
            />
          ) : (
            <Text variant="secondary">{props.empty ?? "Nothing is defined"}</Text>
          )}
        </CardContent>
      </Card>
    </Stack>
  );
}

/**
 * One definition: where it lives and whether it is on, how it fires beside what it recently
 * started, and its stored source folded away until asked for.
 */
export function DefinitionDetail(props: {
  crumbs: readonly string[];
  title: string;
  state: ConsoleState;
  stateLabel: string;
  /** The way back to the catalog, for a phone that has no list beside it. */
  back?: { label: string; href: string };
  properties: readonly (readonly [string, Child])[];
  /** Runs it started; leave them out when they cannot be read, and the card is left out too. */
  runs?: readonly ConsoleRecord[];
  runsTitle?: string;
  runsLink?: { label: string; href: string };
  /** The definition as stored, shown as JSON. */
  source: unknown;
}) {
  const back = props.back;
  return (
    <RecordDocument
      crumbs={props.crumbs}
      title={props.title}
      state={props.state}
      stateLabel={props.stateLabel}
      actions={
        back ? (
          <Button
            variant="quiet"
            size="small"
            render={(bindings) => <a {...bindings} href={back.href} />}
          >
            <Icon name="arrow-left" size={14} />
            {back.label}
          </Button>
        ) : undefined
      }
    >
      <Grid columns="auto" minColumnWidth="normal" gap="section" align="start">
        <Card>
          <CardHeader>
            <CardTitle>How it fires</CardTitle>
          </CardHeader>
          <CardContent>
            <DescriptionList layout="properties">
              {props.properties.map(([term, value]) => (
                <DescriptionItem>
                  <DescriptionItemTerm>{term}</DescriptionItemTerm>
                  {value}
                </DescriptionItem>
              ))}
            </DescriptionList>
          </CardContent>
        </Card>
        {props.runs ? (
          <RecordCard
            title={props.runsTitle ?? "Recent runs"}
            description="Newest first."
            link={props.runsLink}
            records={props.runs}
            empty="It has not started a run yet"
          />
        ) : null}
      </Grid>
      <JsonTree variant="disclosure" payload={props.source}>
        Stored definition
      </JsonTree>
    </RecordDocument>
  );
}
